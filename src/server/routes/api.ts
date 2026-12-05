/**
 * Game API (plain Hono REST + shared types from ../../shared/api).
 *
 * The server owns the daily board (a precomputed rotation lookup — it
 * never solves at runtime) and all scoring. Every finish is validated
 * server-side: mirrors placed <= inventory, all placed mirrors on legal
 * cells, and the SAME beam tracer re-run on the submitted layout must
 * light all 3 crystals. A client bug can never score.
 *
 * Logged-in users (context.userId set) get full persistence: a finished
 * game lands on the leaderboard and updates streaks and stats. Anonymous
 * players with a browser id (header `x-lumen-anon` or body `anonId`) get
 * a play record and a leaderboard row as "Anonymous", but no streak, no
 * stats, no flair. Anonymous players without any id play stateless: the
 * server still validates and scores their solve, but nothing persists.
 */
import { Hono } from 'hono';
import type { Context } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  ErrorResponse,
  FinishRequest,
  FinishResponse,
  GameResult,
  LeaderboardEntry,
  LeaderboardResponse,
  PracticeResponse,
  ShareCommentResponse,
  SplashResponse,
  StatsResponse,
  StreakLeaderboardResponse,
  TodayResponse,
  YesterdayResponse,
} from '../../shared/api';
import {
  addDays,
  buildShareText,
  gameNumberForDate,
  generatePracticeBoard,
  isGameDay,
  isLegalMirrorCell,
  isPerfectSolve,
  nextStreak,
  scoreForSolve,
  toPublicBoard,
  traceBoard,
  utcDateString,
} from '../../shared/game';
import { getRotationBoard as lookupBoard } from '../../shared/rotation';
import { awardStreakFlair } from '../core/flair';
import { ensurePinnedComment, PINNED_COMMENT_TEXT } from '../core/pin';
import {
  addLeaderboardEntry,
  emptyPlayerStats,
  getBoardStats,
  getLeaderboardMeta,
  getLeaderboardRank,
  getLeaderboardSize,
  getLightLog,
  getPlay,
  getStats,
  getStreak,
  getTopEntries,
  getTopScore,
  getTopStreaks,
  moodFromStats,
  newPlayRecord,
  recordSolve,
  savePlay,
  saveStats,
  saveStreak,
  toPlayerStats,
  updateStreakLeaderboard,
  type PlayRecord,
  type StatsRecord,
  type StreakRecord,
} from '../core/store';

export const api = new Hono();

api.onError((error, c) => {
  console.error('API error:', error);
  return c.json<ErrorResponse>(
    { status: 'error', message: 'Internal server error' },
    500
  );
});

type CurrentUser = {
  userId: string;
  username: string | undefined;
  /** True for anonymous players (browser id or stateless). */
  anonymous: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A browser-generated anonymous id: a UUID-shaped token, 1–64 chars. */
const isAnonId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value);

/**
 * Logged-in user, anonymous player with a browser id, or undefined for a
 * fully stateless guest. `bodyAnonId` is the `anonId` field of a POST
 * body; GET requests carry the same id in the `x-lumen-anon` header
 * instead.
 */
const getCurrentUser = async (
  c: Context,
  bodyAnonId?: unknown
): Promise<CurrentUser | undefined> => {
  const userId = context.userId;
  if (userId) {
    let username = context.username;
    if (!username) {
      try {
        username = await reddit.getCurrentUsername();
      } catch (error) {
        console.error('Failed to resolve current username:', error);
        username = undefined;
      }
    }
    return { userId, username, anonymous: false };
  }
  const headerAnonId = c.req.header('x-lumen-anon');
  const anonId = isAnonId(bodyAnonId)
    ? bodyAnonId
    : isAnonId(headerAnonId)
      ? headerAnonId
      : undefined;
  if (anonId === undefined) {
    return undefined;
  }
  return { userId: `anon:${anonId}`, username: 'Anonymous', anonymous: true };
};

/** Snoovatar URL, best-effort — falls back to undefined on any failure. */
const getSnoovatar = async (
  username: string
): Promise<string | undefined> => {
  if (username === 'Anonymous') {
    return undefined;
  }
  try {
    return await reddit.getSnoovatarUrl(username);
  } catch (error) {
    console.error(`Failed to fetch snoovatar for u/${username}:`, error);
    return undefined;
  }
};

/** Rebuild a full GameResult from a finished play record + live standings. */
const buildResult = (args: {
  record: PlayRecord;
  date: string;
  rank: number | undefined;
  totalPlayers: number;
  bestStreak: number;
}): GameResult => ({
  score: args.record.score,
  crystalsLit: args.record.crystalsLit,
  mirrorsUsed: args.record.mirrorsUsed,
  par: args.record.par,
  moves: args.record.moves,
  timeMs: args.record.timeMs,
  perfect: isPerfectSolve(args.record.mirrorsUsed, args.record.par),
  rank: args.rank,
  totalPlayers: args.totalPlayers,
  streak: args.record.streak,
  bestStreak: args.bestStreak,
  flairEarned: args.record.flairEarned,
  flairAwarded: args.record.flairAwarded,
  shareText: buildShareText({
    gameNumber: gameNumberForDate(args.date),
    score: args.record.score,
    mirrorsUsed: args.record.mirrorsUsed,
    par: args.record.par,
    streak: args.record.streak,
    difficulty: lookupBoard(args.date).difficulty,
    perfect: isPerfectSolve(args.record.mirrorsUsed, args.record.par),
  }),
});

const badRequest = (message: string): ErrorResponse => ({
  status: 'error',
  message,
});

const parseFinishRequest = (body: unknown): FinishRequest | undefined => {
  if (!isRecord(body)) {
    return undefined;
  }
  if (!Array.isArray(body.mirrors)) {
    return undefined;
  }
  const mirrors: FinishRequest['mirrors'] = [];
  const seen = new Set<string>();
  for (const entry of body.mirrors) {
    if (!isRecord(entry)) {
      return undefined;
    }
    const { x, y, orientation } = entry;
    if (
      typeof x !== 'number' ||
      !Number.isInteger(x) ||
      typeof y !== 'number' ||
      !Number.isInteger(y) ||
      (orientation !== '/' && orientation !== '\\')
    ) {
      return undefined;
    }
    const key = `${x},${y}`;
    if (seen.has(key)) {
      return undefined;
    }
    seen.add(key);
    mirrors.push({ x, y, orientation });
  }
  const timeMs =
    typeof body.timeMs === 'number' &&
    Number.isFinite(body.timeMs) &&
    body.timeMs >= 0
      ? body.timeMs
      : undefined;
  const moves =
    typeof body.moves === 'number' &&
    Number.isInteger(body.moves) &&
    body.moves >= 0
      ? body.moves
      : undefined;
  if (timeMs === undefined || moves === undefined) {
    return undefined;
  }
  return {
    mirrors,
    moves,
    timeMs,
    anonId: isAnonId(body.anonId) ? body.anonId : undefined,
  };
};

const readJsonBody = async (c: Context): Promise<unknown> => {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
};

// ---------------------------------------------------------------------------
// GET /api/today — today's board, streak, stats, light log, board mood
// ---------------------------------------------------------------------------

api.get('/today', async (c) => {
  const date = utcDateString();
  if (!isGameDay(date)) {
    return c.json<ErrorResponse>(
      badRequest('No game yet — the first board opens 6 Dec 2026'),
      400
    );
  }
  const user = await getCurrentUser(c);
  const board = lookupBoard(date);
  const [lightLog, boardStats] = await Promise.all([
    getLightLog(date),
    getBoardStats(date),
  ]);
  const mood = moodFromStats(boardStats);
  const base = {
    type: 'today' as const,
    date,
    gameNumber: board.gameNumber,
    dayInCycle: board.dayInCycle,
    difficulty: board.difficulty,
    // Never send the par or the optimal layout: the client must solve
    // the puzzle, not read the answer from the API response.
    board: toPublicBoard(board),
    lightLog,
    mood,
  };
  if (!user) {
    // Stateless guest: the board, nothing persisted.
    return c.json<TodayResponse>({
      ...base,
      alreadyPlayed: false,
      previousResult: undefined,
      username: undefined,
      anonymous: true,
      streak: 0,
      stats: emptyPlayerStats,
    });
  }
  const record = await getPlay(user.userId, date);
  const loggedIn = !user.anonymous;
  const [streak, stats] = loggedIn
    ? await Promise.all([getStreak(user.userId), getStats(user.userId)])
    : [undefined, undefined];
  const playerStats =
    streak !== undefined && stats !== undefined
      ? toPlayerStats(streak, stats)
      : emptyPlayerStats;
  const currentStreak = streak?.current ?? 0;
  if (!record || !record.finished) {
    return c.json<TodayResponse>({
      ...base,
      alreadyPlayed: false,
      previousResult: undefined,
      username: user.username,
      anonymous: user.anonymous,
      streak: currentStreak,
      stats: playerStats,
    });
  }
  const [rank, totalPlayers] = await Promise.all([
    getLeaderboardRank(date, user.userId),
    getLeaderboardSize(date),
  ]);
  return c.json<TodayResponse>({
    ...base,
    alreadyPlayed: true,
    previousResult: buildResult({
      record,
      date,
      rank,
      totalPlayers,
      bestStreak: streak?.best ?? record.streak,
    }),
    username: user.username,
    anonymous: user.anonymous,
    streak: currentStreak,
    stats: playerStats,
  });
});

// ---------------------------------------------------------------------------
// POST /api/finish — server-validated solve: score, rank, streak, flair
// ---------------------------------------------------------------------------

api.post('/finish', async (c) => {
  const body = await readJsonBody(c);
  const parsed = parseFinishRequest(body);
  if (!parsed) {
    return c.json<ErrorResponse>(
      badRequest('Invalid finish request: expected {mirrors, moves, timeMs}'),
      400
    );
  }
  const date = utcDateString();
  if (!isGameDay(date)) {
    return c.json<ErrorResponse>(
      badRequest('No game yet — the first board opens 6 Dec 2026'),
      400
    );
  }
  const board = lookupBoard(date);
  const user = await getCurrentUser(c, parsed.anonId);

  // Server-side validation — a client bug must never be able to score.
  if (parsed.mirrors.length > board.inventory) {
    return c.json<ErrorResponse>(
      badRequest(
        `Too many mirrors: ${parsed.mirrors.length} placed, ${board.inventory} in the tray`
      ),
      400
    );
  }
  for (const mirror of parsed.mirrors) {
    if (!isLegalMirrorCell(board, mirror.x, mirror.y)) {
      return c.json<ErrorResponse>(
        badRequest(
          `A mirror sits on a cell that cannot hold one (${mirror.x}, ${mirror.y})`
        ),
        400
      );
    }
  }
  const trace = traceBoard(board, parsed.mirrors);
  if (!trace.allLit) {
    return c.json<ErrorResponse>(
      badRequest('Not all 3 crystals are lit — bend the beam first'),
      400
    );
  }
  const par = board.par ?? parsed.mirrors.length;
  const crystalsLit = trace.litCrystals.filter(Boolean).length;
  const elapsedSeconds = Math.floor(parsed.timeMs / 1000);
  const score = scoreForSolve({
    crystalsLit,
    elapsedSeconds,
    mirrorsUsed: parsed.mirrors.length,
    par,
  });
  const perfect = isPerfectSolve(parsed.mirrors.length, par);
  const moves = parsed.moves;
  const finishedAt = Date.now();

  if (!user) {
    // Stateless guest: validated and scored, nothing persisted.
    return c.json<FinishResponse>({
      type: 'finish',
      score,
      crystalsLit,
      mirrorsUsed: parsed.mirrors.length,
      par,
      perfect,
      finished: true,
      result: {
        score,
        crystalsLit,
        mirrorsUsed: parsed.mirrors.length,
        par,
        moves,
        timeMs: parsed.timeMs,
        perfect,
        rank: undefined,
        totalPlayers: await getLeaderboardSize(date),
        streak: 0,
        bestStreak: 0,
        flairEarned: undefined,
        flairAwarded: false,
        shareText: buildShareText({
          gameNumber: board.gameNumber,
          score,
          mirrorsUsed: parsed.mirrors.length,
          par,
          streak: 0,
          difficulty: board.difficulty,
          perfect,
        }),
      },
      stats: undefined,
    });
  }

  const record = (await getPlay(user.userId, date)) ?? newPlayRecord();
  if (record.finished) {
    return c.json<ErrorResponse>(
      badRequest('You already lit the board today'),
      400
    );
  }
  const username = user.username ?? 'unknown';
  const loggedIn = !user.anonymous;

  let newStreak: StreakRecord | undefined;
  let newStats: StatsRecord | undefined;
  let newBest = record.streak;
  if (loggedIn) {
    const [streak, stats] = await Promise.all([
      getStreak(user.userId),
      getStats(user.userId),
    ]);
    const current = nextStreak({
      lastPlayed: streak.lastPlayed,
      current: streak.current,
      date,
    });
    newBest = Math.max(streak.best, current);
    newStreak = { current, best: newBest, lastPlayed: date };
    newStats = {
      games: stats.games + 1,
      totalScore: stats.totalScore + score,
      totalMirrors: stats.totalMirrors + parsed.mirrors.length,
      perfectDays: stats.perfectDays + (perfect ? 1 : 0),
    };
  }

  const flair = loggedIn
    ? await awardStreakFlair({
        subredditName: context.subredditName,
        username: user.username,
        streak: newStreak?.current ?? 0,
      })
    : { flairEarned: undefined, flairAwarded: false };

  record.finished = true;
  record.score = score;
  record.crystalsLit = crystalsLit;
  record.mirrorsUsed = parsed.mirrors.length;
  record.par = par;
  record.moves = moves;
  record.timeMs = parsed.timeMs;
  record.finishedAt = finishedAt;
  record.streak = newStreak?.current ?? 0;
  record.flairEarned = flair.flairEarned;
  record.flairAwarded = flair.flairAwarded;
  await Promise.all([
    savePlay(user.userId, date, record),
    addLeaderboardEntry(
      date,
      user.userId,
      score,
      parsed.mirrors.length,
      perfect,
      finishedAt,
      username
    ),
    recordSolve({
      date,
      mirrorsUsed: parsed.mirrors.length,
      par,
      perfect,
      at: finishedAt,
    }),
    ...(loggedIn && newStreak && newStats
      ? [
          saveStreak(user.userId, newStreak),
          saveStats(user.userId, newStats),
          updateStreakLeaderboard(user.userId, newBest, username),
        ]
      : []),
  ]);
  const [rank, totalPlayers] = await Promise.all([
    getLeaderboardRank(date, user.userId),
    getLeaderboardSize(date),
  ]);
  return c.json<FinishResponse>({
    type: 'finish',
    score,
    crystalsLit,
    mirrorsUsed: parsed.mirrors.length,
    par,
    perfect,
    finished: true,
    result: buildResult({
      record,
      date,
      rank,
      totalPlayers,
      bestStreak: newBest,
    }),
    // The client shows stats from its mount-time /today snapshot, so the
    // finish response must carry the post-game stats — otherwise the result
    // screen keeps showing the pre-game (all-zero, for a first game) values.
    stats:
      loggedIn && newStreak && newStats
        ? toPlayerStats(newStreak, newStats)
        : undefined,
  });
});

// ---------------------------------------------------------------------------
// GET /api/practice?seed= — a random board, unranked, nothing recorded
// ---------------------------------------------------------------------------

api.get('/practice', async (c) => {
  const seed = c.req.query('seed') ?? `${Date.now()}`;
  const board = generatePracticeBoard(seed);
  return c.json<PracticeResponse>({ type: 'practice', board: toPublicBoard(board) });
});

// ---------------------------------------------------------------------------
// GET /api/leaderboard — today's top 10 + the caller's own entry
// ---------------------------------------------------------------------------

api.get('/leaderboard', async (c) => {
  const date = utcDateString();
  const [top, totalPlayers, user] = await Promise.all([
    getTopEntries(date, 10),
    getLeaderboardSize(date),
    getCurrentUser(c),
  ]);
  const entries: LeaderboardEntry[] = await Promise.all(
    top.map(async (entry, index) => ({
      rank: index + 1,
      username: entry.username,
      score: entry.score,
      mirrorsUsed: entry.mirrorsUsed,
      perfect: entry.perfect,
      snoovatar: await getSnoovatar(entry.username),
    }))
  );
  let me: LeaderboardEntry | undefined;
  if (user && !top.some((entry) => entry.userId === user.userId)) {
    const [meta, rank] = await Promise.all([
      getLeaderboardMeta(date, user.userId),
      getLeaderboardRank(date, user.userId),
    ]);
    if (meta && rank !== undefined) {
      me = {
        rank,
        username: meta.username,
        score: meta.score,
        mirrorsUsed: meta.mirrorsUsed,
        perfect: meta.perfect,
        snoovatar: await getSnoovatar(meta.username),
      };
    }
  }
  return c.json<LeaderboardResponse>({
    type: 'leaderboard',
    date,
    entries,
    me,
    totalPlayers,
  });
});

// ---------------------------------------------------------------------------
// GET /api/leaderboard/streaks — all-time top 10 by best streak
// ---------------------------------------------------------------------------

api.get('/leaderboard/streaks', async (c) => {
  const top = await getTopStreaks(10);
  const entries = await Promise.all(
    top.map(async (entry, index) => ({
      rank: index + 1,
      username: entry.username,
      bestStreak: entry.bestStreak,
      snoovatar: await getSnoovatar(entry.username),
    }))
  );
  return c.json<StreakLeaderboardResponse>({
    type: 'streak-leaderboard',
    entries,
  });
});

// ---------------------------------------------------------------------------
// GET /api/stats — the caller's stats (zeros for anonymous users)
// ---------------------------------------------------------------------------

api.get('/stats', async (c) => {
  const user = await getCurrentUser(c);
  if (!user || user.anonymous) {
    return c.json<StatsResponse>({ type: 'stats', stats: emptyPlayerStats });
  }
  const [streak, stats] = await Promise.all([
    getStreak(user.userId),
    getStats(user.userId),
  ]);
  return c.json<StatsResponse>({
    type: 'stats',
    stats: toPlayerStats(streak, stats),
  });
});

// ---------------------------------------------------------------------------
// GET /api/yesterday — yesterday's board + optimal solution + my result
// ---------------------------------------------------------------------------

api.get('/yesterday', async (c) => {
  const today = utcDateString();
  const date = addDays(today, -1);
  const user = await getCurrentUser(c);
  let myMirrorsUsed: number | undefined;
  let myScore: number | undefined;
  let played = false;
  if (user) {
    const record = await getPlay(user.userId, date);
    if (record?.finished) {
      myMirrorsUsed = record.mirrorsUsed;
      myScore = record.score;
      played = true;
    }
  }
  if (!isGameDay(date)) {
    // Day 1 has no yesterday: the panel shows its empty state.
    return c.json<YesterdayResponse>({
      type: 'yesterday',
      date,
      gameNumber: 0,
      difficulty: 'calm',
      board: undefined,
      myMirrorsUsed,
      myScore,
      played,
    });
  }
  const board = lookupBoard(date);
  return c.json<YesterdayResponse>({
    type: 'yesterday',
    date,
    gameNumber: board.gameNumber,
    difficulty: board.difficulty,
    board,
    myMirrorsUsed,
    myScore,
    played,
  });
});

// ---------------------------------------------------------------------------
// POST /api/share-comment — post the result as a comment on the current post
// ---------------------------------------------------------------------------

api.post('/share-comment', async (c) => {
  const postId = context.postId;
  if (!postId) {
    return c.json<ErrorResponse>(
      badRequest('This action requires opening the game from a post'),
      400
    );
  }
  const body = await readJsonBody(c);
  if (
    !isRecord(body) ||
    typeof body.text !== 'string' ||
    body.text.trim().length === 0
  ) {
    return c.json<ErrorResponse>(
      badRequest('Share text must be a non-empty string'),
      400
    );
  }
  const text = body.text.trim();
  if (!context.userId) {
    return c.json<ShareCommentResponse>({
      type: 'share-comment',
      ok: false,
      reason: 'Log in to Reddit to share your result as a comment.',
      commentId: undefined,
      pinned: false,
    });
  }
  try {
    // Best-effort: the share lands as a reply to the pinned discussion
    // comment when one exists, and falls back to a top-level comment on
    // the post when pinning failed — the share must never break.
    const pinnedId = await ensurePinnedComment(postId, PINNED_COMMENT_TEXT);
    const comment = await reddit.submitComment({
      id: pinnedId ?? postId,
      text,
      runAs: 'USER',
    });
    return c.json<ShareCommentResponse>({
      type: 'share-comment',
      ok: true,
      reason: undefined,
      commentId: comment.id,
      pinned: pinnedId !== undefined,
    });
  } catch (error) {
    // Never a 500: the client falls back to clipboard copy on ok:false.
    console.error('Failed to post share comment:', error);
    const reason =
      error instanceof Error
        ? error.message
        : 'Could not post the comment.';
    return c.json<ShareCommentResponse>({
      type: 'share-comment',
      ok: false,
      reason,
      commentId: undefined,
      pinned: false,
    });
  }
});

// ---------------------------------------------------------------------------
// GET /api/splash — light payload for the inline (feed) view
// ---------------------------------------------------------------------------

api.get('/splash', async (c) => {
  const date = utcDateString();
  const user = await getCurrentUser(c);
  const [boardStats, topScore, totalPlayers] = await Promise.all([
    getBoardStats(date),
    getTopScore(date),
    getLeaderboardSize(date),
  ]);
  const mood = moodFromStats(boardStats);
  if (!user) {
    return c.json<SplashResponse>({
      type: 'splash',
      date,
      gameNumber: isGameDay(date) ? gameNumberForDate(date) : 0,
      difficulty: isGameDay(date)
        ? lookupBoard(date).difficulty
        : 'calm',
      played: false,
      score: undefined,
      topScore,
      totalPlayers,
      streak: 0,
      moodLabel: mood.label,
    });
  }
  const record = await getPlay(user.userId, date);
  const played = record?.finished ?? false;
  const streak = user.anonymous
    ? 0
    : (await getStreak(user.userId)).current;
  return c.json<SplashResponse>({
    type: 'splash',
    date,
    gameNumber: isGameDay(date) ? gameNumberForDate(date) : 0,
    difficulty: isGameDay(date) ? lookupBoard(date).difficulty : 'calm',
    played,
    score: played ? record?.score : undefined,
    topScore,
    totalPlayers,
    streak,
    moodLabel: mood.label,
  });
});
