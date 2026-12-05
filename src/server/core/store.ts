/**
 * Redis persistence layer for Lumen.
 *
 * Keys:
 * - play:{userId}:{date}  JSON PlayRecord (finished result for the day)
 * - lb:{date}             sorted set userId -> composite score (see below)
 * - lbmeta:{date}         hash userId -> JSON LeaderboardMeta
 * - streak:{userId}       JSON StreakRecord (persists, no TTL)
 * - stats:{userId}        JSON StatsRecord (persists, no TTL)
 * - streaklb              sorted set userId -> best streak (all time)
 * - streakmeta            hash userId -> username
 * - posted:{date}         marker set by the scheduler once the daily post exists
 * - lightlog:{date}       JSON array of the last 20 LightLogEntry rows
 * - boardstats:{date}:solves / :atPar / :totalMirrors  integers (INCRBY)
 *
 * Daily keys expire after 48h. Streak/stats keys persist indefinitely.
 *
 * Leaderboard ordering is score desc, finish time asc. The sorted-set score
 * is a composite: `score * 1e13 - finishedAtMs`. The scale (1e13) exceeds any
 * realistic finish timestamp in ms (~1.8e12 in 2026), so the game score
 * always dominates the ordering and the earlier finisher wins ties. The
 * composite stays below 2^53 (max 450 * 1e13 = 4.5e15), so it is exact in a
 * double. The true score is also stored in lbmeta and is authoritative; the
 * composite is only ever decoded as a fallback if the meta entry is missing.
 *
 * The light log is a JSON string (the Devvit Redis client has no list
 * commands); a read-modify-write can rarely drop a row when two solves land
 * at the same instant — the log is a display, never the score, so a dropped
 * row is cosmetic only.
 */
import { redis } from '@devvit/web/server';
import type { BoardMood, LightLogEntry, PlayerStats } from '../../shared/api';

/** A player's day: the finished result (one finish per day). */
export type PlayRecord = {
  finished: boolean;
  score: number;
  crystalsLit: number;
  mirrorsUsed: number;
  par: number;
  moves: number;
  timeMs: number;
  finishedAt: number | undefined;
  /** Streak after this game — stored at finish so /today can rebuild the result exactly. */
  streak: number;
  flairEarned: string | undefined;
  flairAwarded: boolean;
};

export type StreakRecord = {
  current: number;
  best: number;
  /** UTC date (YYYY-MM-DD) of the last finished game, if any. */
  lastPlayed: string | undefined;
};

export type StatsRecord = {
  games: number;
  totalScore: number;
  totalMirrors: number;
  perfectDays: number;
};

export type LeaderboardMeta = {
  username: string;
  finishedAt: number;
  score: number;
  mirrorsUsed: number;
  perfect: boolean;
};

export type TopEntry = {
  userId: string;
  score: number;
  mirrorsUsed: number;
  perfect: boolean;
  username: string;
  finishedAt: number;
};

export type StreakTopEntry = {
  userId: string;
  username: string;
  bestStreak: number;
};

/** The board mood counters for one day, read straight from Redis. */
export type BoardStats = {
  solves: number;
  atPar: number;
  totalMirrors: number;
};

/** Daily keys live 48h — long enough for the next day's "yesterday" view. */
export const DAY_TTL_SECONDS = 48 * 60 * 60;

/** Composite-score scale for lb:{date}. See the header comment. */
const LEADERBOARD_SCALE = 10_000_000_000_000;

export const STREAK_LEADERBOARD_KEY = 'streaklb';
export const STREAK_META_KEY = 'streakmeta';

export const playKey = (userId: string, date: string): string =>
  `play:${userId}:${date}`;

export const leaderboardKey = (date: string): string => `lb:${date}`;

export const leaderboardMetaKey = (date: string): string => `lbmeta:${date}`;

export const streakKey = (userId: string): string => `streak:${userId}`;

export const statsKey = (userId: string): string => `stats:${userId}`;

export const postedKey = (date: string): string => `posted:${date}`;

export const lightLogKey = (date: string): string => `lightlog:${date}`;

export const boardStatsSolvesKey = (date: string): string =>
  `boardstats:${date}:solves`;

export const boardStatsAtParKey = (date: string): string =>
  `boardstats:${date}:atPar`;

export const boardStatsMirrorsKey = (date: string): string =>
  `boardstats:${date}:totalMirrors`;

// ---------------------------------------------------------------------------
// Stored-JSON parsing (defensive: corrupt data logs and falls back, never throws)
// ---------------------------------------------------------------------------

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseStoredJson = (raw: string | undefined, label: string): unknown => {
  if (raw === undefined) {
    return undefined;
  }
  try {
    // JSON.parse returns any; the declared unknown return type keeps it
    // untrusted until the per-type validators below narrow it.
    return JSON.parse(raw);
  } catch (error) {
    console.error(`Corrupt stored JSON for ${label}:`, error);
    return undefined;
  }
};

const parsePlayRecord = (raw: string | undefined): PlayRecord | undefined => {
  const parsed = parseStoredJson(raw, 'play record');
  if (parsed === undefined || !isRecord(parsed)) {
    return undefined;
  }
  const { finished, score, crystalsLit, mirrorsUsed, par, moves, timeMs, finishedAt, streak } =
    parsed;
  if (
    typeof finished !== 'boolean' ||
    typeof score !== 'number' ||
    typeof crystalsLit !== 'number' ||
    typeof mirrorsUsed !== 'number' ||
    typeof par !== 'number' ||
    typeof moves !== 'number' ||
    typeof timeMs !== 'number' ||
    typeof streak !== 'number'
  ) {
    return undefined;
  }
  if (finishedAt !== undefined && typeof finishedAt !== 'number') {
    return undefined;
  }
  const flairEarned =
    typeof parsed.flairEarned === 'string' ? parsed.flairEarned : undefined;
  return {
    finished,
    score,
    crystalsLit,
    mirrorsUsed,
    par,
    moves,
    timeMs,
    finishedAt: typeof finishedAt === 'number' ? finishedAt : undefined,
    streak,
    flairEarned,
    flairAwarded: parsed.flairAwarded === true,
  };
};

const parseStreakRecord = (raw: string | undefined): StreakRecord => {
  const parsed = parseStoredJson(raw, 'streak record');
  if (!isRecord(parsed)) {
    return emptyStreakRecord();
  }
  const { current, best, lastPlayed } = parsed;
  if (typeof current !== 'number' || typeof best !== 'number') {
    return emptyStreakRecord();
  }
  return {
    current,
    best,
    lastPlayed: typeof lastPlayed === 'string' ? lastPlayed : undefined,
  };
};

const parseStatsRecord = (raw: string | undefined): StatsRecord => {
  const parsed = parseStoredJson(raw, 'stats record');
  if (!isRecord(parsed)) {
    return emptyStatsRecord();
  }
  const { games, totalScore, totalMirrors, perfectDays } = parsed;
  if (
    typeof games !== 'number' ||
    typeof totalScore !== 'number' ||
    typeof totalMirrors !== 'number' ||
    typeof perfectDays !== 'number'
  ) {
    return emptyStatsRecord();
  }
  return { games, totalScore, totalMirrors, perfectDays };
};

const parseLeaderboardMeta = (
  raw: string | undefined
): LeaderboardMeta | undefined => {
  const parsed = parseStoredJson(raw, 'leaderboard meta');
  if (!isRecord(parsed)) {
    return undefined;
  }
  const { username, finishedAt, score, mirrorsUsed, perfect } = parsed;
  if (
    typeof username !== 'string' ||
    typeof finishedAt !== 'number' ||
    typeof score !== 'number' ||
    typeof mirrorsUsed !== 'number' ||
    typeof perfect !== 'boolean'
  ) {
    return undefined;
  }
  return { username, finishedAt, score, mirrorsUsed, perfect };
};

const parseLightLog = (raw: string | undefined): LightLogEntry[] => {
  const parsed = parseStoredJson(raw, 'light log');
  if (!Array.isArray(parsed)) {
    return [];
  }
  const log: LightLogEntry[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) {
      continue;
    }
    const { mirrorsUsed, par, at } = entry;
    if (
      typeof mirrorsUsed !== 'number' ||
      typeof par !== 'number' ||
      typeof at !== 'number'
    ) {
      continue;
    }
    log.push({ mirrorsUsed, par, at });
  }
  return log;
};

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

export const newPlayRecord = (): PlayRecord => ({
  finished: false,
  score: 0,
  crystalsLit: 0,
  mirrorsUsed: 0,
  par: 0,
  moves: 0,
  timeMs: 0,
  finishedAt: undefined,
  streak: 0,
  flairEarned: undefined,
  flairAwarded: false,
});

export const emptyStreakRecord = (): StreakRecord => ({
  current: 0,
  best: 0,
  lastPlayed: undefined,
});

export const emptyStatsRecord = (): StatsRecord => ({
  games: 0,
  totalScore: 0,
  totalMirrors: 0,
  perfectDays: 0,
});

export const emptyPlayerStats: PlayerStats = {
  gamesPlayed: 0,
  avgScore: 0,
  avgMirrors: 0,
  bestStreak: 0,
  currentStreak: 0,
  perfectDays: 0,
};

export const toPlayerStats = (
  streak: StreakRecord,
  stats: StatsRecord
): PlayerStats => ({
  gamesPlayed: stats.games,
  avgScore:
    stats.games > 0
      ? Math.round((stats.totalScore / stats.games) * 10) / 10
      : 0,
  avgMirrors:
    stats.games > 0
      ? Math.round((stats.totalMirrors / stats.games) * 10) / 10
      : 0,
  bestStreak: streak.best,
  currentStreak: streak.current,
  perfectDays: stats.perfectDays,
});

// ---------------------------------------------------------------------------
// Play records
// ---------------------------------------------------------------------------

export const getPlay = async (
  userId: string,
  date: string
): Promise<PlayRecord | undefined> =>
  parsePlayRecord(await redis.get(playKey(userId, date)));

export const savePlay = async (
  userId: string,
  date: string,
  record: PlayRecord
): Promise<void> => {
  const key = playKey(userId, date);
  await redis.set(key, JSON.stringify(record));
  await redis.expire(key, DAY_TTL_SECONDS);
};

// ---------------------------------------------------------------------------
// Streaks and stats (persist, no TTL)
// ---------------------------------------------------------------------------

export const getStreak = async (userId: string): Promise<StreakRecord> =>
  parseStreakRecord(await redis.get(streakKey(userId)));

export const saveStreak = async (
  userId: string,
  record: StreakRecord
): Promise<void> => {
  await redis.set(streakKey(userId), JSON.stringify(record));
};

export const getStats = async (userId: string): Promise<StatsRecord> =>
  parseStatsRecord(await redis.get(statsKey(userId)));

export const saveStats = async (
  userId: string,
  record: StatsRecord
): Promise<void> => {
  await redis.set(statsKey(userId), JSON.stringify(record));
};

// ---------------------------------------------------------------------------
// Daily leaderboard
// ---------------------------------------------------------------------------

export const addLeaderboardEntry = async (
  date: string,
  userId: string,
  score: number,
  mirrorsUsed: number,
  perfect: boolean,
  finishedAt: number,
  username: string
): Promise<void> => {
  const composite = score * LEADERBOARD_SCALE - finishedAt;
  const key = leaderboardKey(date);
  const metaKey = leaderboardMetaKey(date);
  await redis.zAdd(key, { member: userId, score: composite });
  await redis.hSet(metaKey, {
    [userId]: JSON.stringify({
      username,
      finishedAt,
      score,
      mirrorsUsed,
      perfect,
    } satisfies LeaderboardMeta),
  });
  await redis.expire(key, DAY_TTL_SECONDS);
  await redis.expire(metaKey, DAY_TTL_SECONDS);
};

/** Top N entries for a day, ordered score desc, finish time asc. */
export const getTopEntries = async (
  date: string,
  limit: number
): Promise<TopEntry[]> => {
  const rows = await redis.zRange(leaderboardKey(date), 0, limit - 1, {
    reverse: true,
    by: 'rank',
  });
  if (rows.length === 0) {
    return [];
  }
  const meta = await redis.hGetAll(leaderboardMetaKey(date));
  const entries: TopEntry[] = [];
  for (const row of rows) {
    const parsed = parseLeaderboardMeta(meta[row.member]);
    entries.push({
      userId: row.member,
      // Meta holds the authoritative score; the composite decode is only a
      // fallback for entries whose meta row is missing.
      score: parsed?.score ?? Math.round(row.score / LEADERBOARD_SCALE),
      mirrorsUsed: parsed?.mirrorsUsed ?? 0,
      perfect: parsed?.perfect ?? false,
      username: parsed?.username ?? 'unknown',
      finishedAt: parsed?.finishedAt ?? 0,
    });
  }
  return entries;
};

/** 1-based rank for a day (score desc, finish time asc), if the user finished. */
export const getLeaderboardRank = async (
  date: string,
  userId: string
): Promise<number | undefined> => {
  const [ascendingRank, total] = await Promise.all([
    redis.zRank(leaderboardKey(date), userId),
    redis.zCard(leaderboardKey(date)),
  ]);
  if (ascendingRank === undefined) {
    return undefined;
  }
  return total - ascendingRank;
};

export const getLeaderboardSize = async (date: string): Promise<number> =>
  redis.zCard(leaderboardKey(date));

export const getTopScore = async (
  date: string
): Promise<number | undefined> => {
  const top = await getTopEntries(date, 1);
  return top[0]?.score;
};

export const getLeaderboardMeta = async (
  date: string,
  userId: string
): Promise<LeaderboardMeta | undefined> =>
  parseLeaderboardMeta(
    await redis.hGet(leaderboardMetaKey(date), userId)
  );

// ---------------------------------------------------------------------------
// All-time streak leaderboard
// ---------------------------------------------------------------------------

export const updateStreakLeaderboard = async (
  userId: string,
  bestStreak: number,
  username: string
): Promise<void> => {
  await redis.zAdd(STREAK_LEADERBOARD_KEY, {
    member: userId,
    score: bestStreak,
  });
  await redis.hSet(STREAK_META_KEY, { [userId]: username });
};

export const getTopStreaks = async (
  limit: number
): Promise<StreakTopEntry[]> => {
  const rows = await redis.zRange(STREAK_LEADERBOARD_KEY, 0, limit - 1, {
    reverse: true,
    by: 'rank',
  });
  if (rows.length === 0) {
    return [];
  }
  const meta = await redis.hGetAll(STREAK_META_KEY);
  return rows.map((row) => ({
    userId: row.member,
    username: meta[row.member] ?? 'unknown',
    bestStreak: row.score,
  }));
};

// ---------------------------------------------------------------------------
// Scheduler marker
// ---------------------------------------------------------------------------

export const isPosted = async (date: string): Promise<boolean> =>
  (await redis.get(postedKey(date))) !== undefined;

export const markPosted = async (date: string): Promise<void> => {
  const key = postedKey(date);
  await redis.set(key, '1');
  await redis.expire(key, DAY_TTL_SECONDS);
};

/**
 * Release a claim made by markPosted. Used when the post creation that
 * followed the claim fails, so a later run (or a moderator) can still
 * post that day instead of the day staying blocked with no post.
 */
export const unmarkPosted = async (date: string): Promise<void> => {
  await redis.del(postedKey(date));
};

// ---------------------------------------------------------------------------
// Light log + board mood (real solve data only, never hardcoded)
// ---------------------------------------------------------------------------

const readCounter = async (key: string): Promise<number> => {
  const raw = await redis.get(key);
  if (raw === undefined) {
    return 0;
  }
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : 0;
};

/**
 * Record one solve in the light log and the board-mood counters. The
 * counters are atomic INCRBY (the mood truth); the log is a JSON string
 * read-modify-write (a display that can rarely drop a row under
 * concurrency — cosmetic only).
 */
export const recordSolve = async (args: {
  date: string;
  mirrorsUsed: number;
  par: number;
  perfect: boolean;
  at: number;
}): Promise<void> => {
  const { date, mirrorsUsed, par, perfect, at } = args;
  await Promise.all([
    redis.incrBy(boardStatsSolvesKey(date), 1),
    redis.incrBy(boardStatsAtParKey(date), perfect ? 1 : 0),
    redis.incrBy(boardStatsMirrorsKey(date), mirrorsUsed),
  ]);
  try {
    const current = parseLightLog(await redis.get(lightLogKey(date)));
    current.unshift({ mirrorsUsed, par, at });
    const trimmed = current.slice(0, 20);
    await redis.set(lightLogKey(date), JSON.stringify(trimmed));
    await redis.expire(lightLogKey(date), DAY_TTL_SECONDS);
  } catch (error) {
    console.error(`Failed to append light log entry for ${date}:`, error);
  }
};

/** The light log for a day, newest first (max 20 rows). */
export const getLightLog = async (date: string): Promise<LightLogEntry[]> =>
  parseLightLog(await redis.get(lightLogKey(date)));

/** The board-mood counters for a day. */
export const getBoardStats = async (date: string): Promise<BoardStats> => {
  const [solves, atPar, totalMirrors] = await Promise.all([
    readCounter(boardStatsSolvesKey(date)),
    readCounter(boardStatsAtParKey(date)),
    readCounter(boardStatsMirrorsKey(date)),
  ]);
  return { solves, atPar, totalMirrors };
};

/**
 * The board mood, computed from real solve data — never hardcoded.
 * No solves yet: Quiet. Most solvers at par: Bright. Otherwise: Glowing.
 */
export const moodFromStats = (stats: BoardStats): BoardMood => {
  if (stats.solves === 0) {
    return { solves: 0, atParShare: 0, avgMirrors: 0, label: 'Quiet' };
  }
  const atParShare = stats.atPar / stats.solves;
  const avgMirrors =
    Math.round((stats.totalMirrors / stats.solves) * 10) / 10;
  const label = atParShare >= 0.5 ? 'Bright' : 'Glowing';
  return { solves: stats.solves, atParShare, avgMirrors, label };
};
