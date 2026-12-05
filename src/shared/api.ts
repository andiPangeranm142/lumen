/**
 * Shared API contract between the Devvit server (Hono routes) and the
 * React client. The server owns the daily board (a precomputed rotation
 * lookup), all scoring, and all validation; the client never scores a
 * solve itself — it asks the server, and the server re-runs the same
 * beam tracer on the submitted mirror layout before any score is
 * recorded.
 */
import type { Board, Difficulty, Mirror, PublicBoard } from './game';

export type { Board, Difficulty, Mirror, PublicBoard };

/** One anonymous light-log row: "Someone lit all 3 crystals with 4 mirrors · 2m ago". */
export type LightLogEntry = {
  mirrorsUsed: number;
  par: number;
  at: number;
};

/** Board mood, computed from real solve data — never hardcoded. */
export type BoardMood = {
  solves: number;
  /** Share of today's solvers who finished at par (0-1, 0 when no solves). */
  atParShare: number;
  /** Average mirrors used by today's solvers (0 when no solves). */
  avgMirrors: number;
  /** Label for the splash view. */
  label: string;
};

export type PlayerStats = {
  gamesPlayed: number;
  avgScore: number;
  avgMirrors: number;
  bestStreak: number;
  currentStreak: number;
  perfectDays: number;
};

export type GameResult = {
  score: number;
  crystalsLit: number;
  mirrorsUsed: number;
  par: number;
  moves: number;
  timeMs: number;
  perfect: boolean;
  rank: number | undefined;
  totalPlayers: number;
  streak: number;
  bestStreak: number;
  /** Flair text earned by this game's streak milestone, if any. */
  flairEarned: string | undefined;
  /** True only when the Reddit flair API call actually succeeded. */
  flairAwarded: boolean;
  shareText: string;
};

export type LeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
  mirrorsUsed: number;
  perfect: boolean;
  snoovatar: string | undefined;
};

export type StreakLeaderboardEntry = {
  rank: number;
  username: string;
  bestStreak: number;
  snoovatar: string | undefined;
};

export type TodayResponse = {
  type: 'today';
  date: string;
  gameNumber: number;
  dayInCycle: number;
  difficulty: Difficulty;
  board: PublicBoard;
  alreadyPlayed: boolean;
  previousResult: GameResult | undefined;
  username: string | undefined;
  anonymous: boolean;
  streak: number;
  stats: PlayerStats;
  lightLog: LightLogEntry[];
  mood: BoardMood;
};

export type FinishRequest = {
  mirrors: Mirror[];
  /** Placements + rotations (not mirrors placed): shown on the result. */
  moves: number;
  /** Milliseconds from the first mirror placed to the finish tap. */
  timeMs: number;
  /** Browser-generated id for anonymous players (absent when logged in). */
  anonId: string | undefined;
};

export type FinishResponse = {
  type: 'finish';
  score: number;
  crystalsLit: number;
  mirrorsUsed: number;
  par: number;
  perfect: boolean;
  finished: boolean;
  result: GameResult | undefined;
  /**
   * Post-game stats, present only when a logged-in game finishes. The
   * client shows stats from its mount-time /today snapshot, so without
   * these the result screen would keep showing the pre-game values.
   */
  stats: PlayerStats | undefined;
};

export type PracticeResponse = {
  type: 'practice';
  board: PublicBoard;
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  date: string;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | undefined;
  totalPlayers: number;
};

export type StreakLeaderboardResponse = {
  type: 'streak-leaderboard';
  entries: StreakLeaderboardEntry[];
};

export type StatsResponse = {
  type: 'stats';
  stats: PlayerStats;
};

export type YesterdayResponse = {
  type: 'yesterday';
  date: string;
  gameNumber: number;
  difficulty: Difficulty;
  /** Yesterday's board (with its par and optimal layout revealed). */
  board: Board | undefined;
  /** The caller's mirrors used yesterday, when they played. */
  myMirrorsUsed: number | undefined;
  myScore: number | undefined;
  played: boolean;
};

export type ShareCommentRequest = {
  text: string;
};

export type ShareCommentResponse = {
  type: 'share-comment';
  ok: boolean;
  reason: string | undefined;
  /** Id of the posted share comment, when one was created. */
  commentId: string | undefined;
  /** True when the share landed as a reply to the pinned discussion comment. */
  pinned: boolean;
};

export type SplashResponse = {
  type: 'splash';
  date: string;
  gameNumber: number;
  difficulty: Difficulty;
  played: boolean;
  score: number | undefined;
  topScore: number | undefined;
  totalPlayers: number;
  /** Current consecutive-day streak (0 for anonymous players). */
  streak: number;
  moodLabel: string;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
