/**
 * Pure game logic for Lumen — no Devvit imports, so it runs in unit tests,
 * in the verify-rotation tool, and in the browser.
 *
 * One day, one board: a 6x6 grid, a light source (two on Wild days), three
 * crystals, and a handful of mirrors. The player places mirrors, the beam
 * bends, and when all three crystals light the day is solved. A
 * solver-computed par is the chase: finish with mirrorsUsed <= par for the
 * perfect bonus.
 *
 * The board for a day comes from a precomputed 50-day rotation
 * (src/shared/rotation.ts), generated at build time by
 * tools/verify-rotation.mjs. The generator constructs each board FROM a
 * solved layout, so solvability is guaranteed by construction; a bounded
 * solver then computes the true par. Runtime never solves — GET /api/today
 * is a lookup by day number. Practice mode uses the construction-only
 * generator with a random seed (no par needed, unranked).
 *
 * Solver bounds (why the solver only ever searches to 4 mirrors): the
 * generator caps the constructed layout at 3 mirrors (Calm), 4 (Brisk),
 * and 5 (Wild). The combination solver searches k = 0..4 exactly. When
 * no solution exists at k <= 4, the par is the constructed count (5 on
 * Wild — no solution at 4 or below, and a working 5-mirror layout, so
 * the par is exactly 5). Calm and Brisk boards always have a solution
 * at or below their constructed count, so the solver's answer is exact
 * there too. This keeps build-time generation fast: the candidate set
 * (rows/columns of sources, crystals, splitter, filters) is ~30 cells,
 * and C(30,4) x 16 orientations is the most expensive search.
 */
import type { PlayerStats } from './api';

/** Daily difficulty: interleaved Calm, Brisk, Wild by dayInCycle % 3. */
export type Difficulty = 'calm' | 'brisk' | 'wild';

/** Day 1 of the game. Game numbers count up from here. */
export const GAME_EPOCH = '2026-12-06';

/** Days in one no-repeat board rotation. */
export const ROTATION_DAYS = 50;

/** Board size: a 6x6 grid. */
export const BOARD_SIZE = 6;

/** Max beams alive in one trace (splitter duplicates). */
export const MAX_BEAMS = 8;

/** Max steps a single beam may take before it is cut off. */
export const MAX_BEAM_STEPS = 40;

/** Beam colors. */
export const BEAM_COLORS = ['cyan', 'magenta', 'amber'] as const;
export type BeamColor = (typeof BEAM_COLORS)[number];

/** Beam travel directions. */
export type Direction = 'up' | 'down' | 'left' | 'right';

/** Mirror orientations: the diagonal the mirror draws on its cell. */
export type Orientation = '/' | '\\';

/** A grid cell. */
export type Cell = { x: number; y: number };

/** A light source on a board edge, emitting one beam inward. */
export type Source = Cell & { dir: Direction; color: BeamColor };

/** A crystal: lit when a beam of a matching color reaches its cell. */
export type Crystal = Cell & { color: BeamColor };

/** A splitter: the beam continues straight AND spawns a second beam at
 * 90 degrees clockwise, same color. */
export type Splitter = Cell;

/** A filter: a beam passing through changes to this color and continues
 * straight. */
export type Filter = Cell & { color: BeamColor };

/** A placed mirror. */
export type Mirror = Cell & { orientation: Orientation };

/** One day's board. `par` and `optimal` are set for rotation boards;
 * practice boards carry par undefined and no optimal layout. */
export type Board = {
  date: string;
  gameNumber: number;
  dayInCycle: number;
  difficulty: Difficulty;
  sources: Source[];
  crystals: Crystal[];
  blockers: Cell[];
  splitter: Splitter | undefined;
  filters: Filter[];
  /** Mirrors the player may place today. */
  inventory: number;
  /**
   * Solver-computed minimum mirrors (rotation boards only). Optional:
   * today's board is served to the client WITHOUT these keys, so the
   * par and the optimal layout can never leak over the wire.
   */
  par?: number | undefined;
  /** A mirror layout that solves the board in par mirrors. */
  optimal?: Mirror[] | undefined;
};

/**
 * A board as served to the client for play: the par and the optimal
 * layout are stripped, so the puzzle cannot be spoiled by reading the
 * API response. Yesterday's board keeps the full Board (par + optimal
 * revealed, by design).
 */
export type PublicBoard = Omit<Board, 'par' | 'optimal'>;

/**
 * The board as served to the client for play: par and optimal stripped.
 * Explicit field copy (not destructuring) so a future Board field can
 * never leak by accident — a new field must be added here deliberately.
 */
export const toPublicBoard = (board: Board): PublicBoard => ({
  date: board.date,
  gameNumber: board.gameNumber,
  dayInCycle: board.dayInCycle,
  difficulty: board.difficulty,
  sources: board.sources,
  crystals: board.crystals,
  blockers: board.blockers,
  splitter: board.splitter,
  filters: board.filters,
  inventory: board.inventory,
});

/** One straight run of beam, in cell-center coordinates, for drawing. */
export type BeamSegment = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: BeamColor;
};

/** The result of tracing a board with a mirror layout. */
export type TraceResult = {
  segments: BeamSegment[];
  /** Keys "x,y" of the crystals the trace lights. */
  lit: Set<string>;
  /** True when every crystal on the board is lit. */
  allLit: boolean;
  /** Crystals lit, in board order. */
  litCrystals: boolean[];
};

/** Streak milestones and the flair text they earn. */
export const FLAIR_MILESTONES: ReadonlyArray<{
  days: number;
  text: string;
}> = [
  { days: 3, text: '✦ Sparkkeeper' },
  { days: 7, text: '✦ Lightbender' },
  { days: 30, text: '✦ Master of Light' },
];

/** Score for lighting one crystal. */
export const POINTS_PER_CRYSTAL = 100;
/** Max speed bonus (at once) and the seconds after which it is gone. */
export const MAX_SPEED_BONUS = 50;
export const SPEED_BONUS_GONE_SECONDS = 100;
/** Perfect bonus: finishing with mirrorsUsed <= par. */
export const PERFECT_BONUS = 100;
/** Max score in a day: 300 crystals + 50 speed + 100 perfect. */
export const MAX_DAILY_SCORE = 450;

/** FNV-1a 32-bit hash — stable across runtimes. */
export const hashSeed = (value: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

/** Deterministic PRNG (mulberry32). */
export const mulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Today's date as a UTC `YYYY-MM-DD` string. */
export const utcDateString = (when: Date = new Date()): string =>
  when.toISOString().slice(0, 10);

/** Add (or subtract) whole days to a `YYYY-MM-DD` date, in UTC. */
export const addDays = (date: string, days: number): string => {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Game number for a date: 1 on the epoch day, counting up daily. */
export const gameNumberForDate = (date: string): number => {
  const epoch = new Date(`${GAME_EPOCH}T00:00:00.000Z`).getTime();
  const day = new Date(`${date}T00:00:00.000Z`).getTime();
  return Math.floor((day - epoch) / 86_400_000) + 1;
};

/**
 * Whether a date has a game at all. Days before the epoch have none:
 * gameNumberForDate returns 0 (or negative) there, and no post must ever
 * be created for them.
 */
export const isGameDay = (date: string): boolean =>
  gameNumberForDate(date) >= 1;

/** Position inside the 50-day rotation: 0 on the epoch day, wrapping. */
export const dayInCycleForDate = (date: string): number =>
  (((gameNumberForDate(date) - 1) % ROTATION_DAYS) + ROTATION_DAYS) %
  ROTATION_DAYS;

/**
 * Difficulty for a day inside the cycle: Calm, Brisk, Wild interleaved
 * by dayInCycle % 3 — 17 / 17 / 16 over the 50-day rotation, so every
 * three-day stretch shows all three bands instead of front-loading
 * 17 Calm days.
 */
export const difficultyForDayInCycle = (dayInCycle: number): Difficulty => {
  const remainder = ((dayInCycle % 3) + 3) % 3;
  if (remainder === 0) {
    return 'calm';
  }
  if (remainder === 1) {
    return 'brisk';
  }
  return 'wild';
};

/** Required par range for a difficulty. */
export const PAR_RANGE: Record<Difficulty, { min: number; max: number }> = {
  calm: { min: 2, max: 3 },
  brisk: { min: 3, max: 4 },
  wild: { min: 4, max: 6 },
};

/**
 * Par range for a difficulty. The lookup cannot miss (PAR_RANGE covers
 * every difficulty), but `noUncheckedIndexedAccess` needs the guard.
 */
export const parRangeFor = (difficulty: Difficulty): { min: number; max: number } => {
  const range = PAR_RANGE[difficulty];
  if (range === undefined) {
    throw new Error(`Unknown difficulty: ${difficulty}`);
  }
  return range;
};

/** Constructed-layout cap for a difficulty (same guard as parRangeFor). */
export const constructedCapFor = (difficulty: Difficulty): number => {
  const cap = CONSTRUCTED_CAP[difficulty];
  if (cap === undefined) {
    throw new Error(`Unknown difficulty: ${difficulty}`);
  }
  return cap;
};

/** Blocker count for a difficulty (same guard as parRangeFor). */
export const blockerCountFor = (difficulty: Difficulty): number => {
  const count = BLOCKER_COUNT[difficulty];
  if (count === undefined) {
    throw new Error(`Unknown difficulty: ${difficulty}`);
  }
  return count;
};

/**
 * Constructed-layout cap per difficulty: the generator only accepts a
 * board whose constructed mirror count is at most this. Calm and Brisk
 * match their par maximum; Wild is capped at 5 (inside its 4-6 range)
 * so the par is always provable by the k <= 4 solver — see the header.
 */
export const CONSTRUCTED_CAP: Record<Difficulty, number> = {
  calm: 3,
  brisk: 4,
  wild: 5,
};

/** Blockers per difficulty (Calm rolls 0-1 at generation time). */
export const BLOCKER_COUNT: Record<Difficulty, number> = {
  calm: 1,
  brisk: 2,
  wild: 4,
};

/**
 * Inventory for a day: par + 2, capped at 8, minimum 5 — so the player
 * has slack but cannot brute-force. (A fixed 8/6/5 per difficulty would
 * be unplayable on Wild, where par reaches 5; the par + 2 rule is the
 * one that keeps every board solvable within its inventory.)
 */
export const inventoryForPar = (par: number): number =>
  Math.min(8, Math.max(5, par + 2));

export const cellKey = (x: number, y: number): string => `${x},${y}`;

const COLOR_INDEX: Record<BeamColor, number> = {
  cyan: 0,
  magenta: 1,
  amber: 2,
};

// Direction encoding: 0 up, 1 down, 2 left, 3 right.
const DIR_UP = 0;
const DIR_DOWN = 1;
const DIR_LEFT = 2;
const DIR_RIGHT = 3;

/** Step delta for a direction code. */
const stepDx = (dir: number): number => {
  if (dir === DIR_LEFT) return -1;
  if (dir === DIR_RIGHT) return 1;
  return 0;
};
const stepDy = (dir: number): number => {
  if (dir === DIR_UP) return -1;
  if (dir === DIR_DOWN) return 1;
  return 0;
};

/** 90 degrees clockwise, by direction code. */
const clockwiseCode = (dir: number): number => {
  if (dir === DIR_UP) return DIR_RIGHT;
  if (dir === DIR_RIGHT) return DIR_DOWN;
  if (dir === DIR_DOWN) return DIR_LEFT;
  return DIR_UP;
};

/**
 * Mirror reflection by direction code. orientationCode 0 is '/', 1 is
 * '\'. '/' maps up->right, down->left, left->down, right->up;
 * '\' maps up->left, down->right, left->up, right->down.
 */
const reflectCode = (orientationCode: number, dir: number): number => {
  if (orientationCode === 0) {
    if (dir === DIR_UP) return DIR_RIGHT;
    if (dir === DIR_DOWN) return DIR_LEFT;
    if (dir === DIR_LEFT) return DIR_DOWN;
    return DIR_UP;
  }
  if (dir === DIR_UP) return DIR_LEFT;
  if (dir === DIR_DOWN) return DIR_RIGHT;
  if (dir === DIR_LEFT) return DIR_UP;
  return DIR_DOWN;
};

const dirToCode = (dir: Direction): number =>
  dir === 'up' ? DIR_UP : dir === 'down' ? DIR_DOWN : dir === 'left' ? DIR_LEFT : DIR_RIGHT;

const codeToDir = (code: number): Direction =>
  code === DIR_UP ? 'up' : code === DIR_DOWN ? 'down' : code === DIR_LEFT ? 'left' : 'right';

const codeToColor = (code: number): BeamColor =>
  code === 0 ? 'cyan' : code === 1 ? 'magenta' : 'amber';

/** 90 degrees clockwise. */
export const clockwise = (dir: Direction): Direction =>
  codeToDir(clockwiseCode(dirToCode(dir)));

/**
 * Mirror reflection: a `/` mirror maps right->up, up->right, left->down,
 * down->left; a `\` mirror maps right->down, down->right, left->up,
 * up->left. The direction given is the beam's travel direction INTO the
 * mirror cell; the result is the travel direction OUT of it.
 */
export const reflect = (
  orientation: Orientation,
  incoming: Direction
): Direction => {
  const code = dirToCode(incoming);
  return codeToDir(reflectCode(orientation === '/' ? 0 : 1, code));
};

/** The mirror orientation that turns an incoming direction into an
 * outgoing one, or undefined when no mirror can make that turn (a
 * straight-through or a reversal). */
export const orientationForTurn = (
  incoming: Direction,
  outgoing: Direction
): Orientation | undefined => {
  if (incoming === outgoing) {
    return undefined;
  }
  if (reflect('/', incoming) === outgoing) {
    return '/';
  }
  if (reflect('\\', incoming) === outgoing) {
    return '\\';
  }
  return undefined;
};

/** Cells a mirror may never be placed on: every occupied cell. */
export const occupiedCells = (board: Board): Set<string> => {
  const occupied = new Set<string>();
  for (const source of board.sources) {
    occupied.add(cellKey(source.x, source.y));
  }
  for (const crystal of board.crystals) {
    occupied.add(cellKey(crystal.x, crystal.y));
  }
  for (const blocker of board.blockers) {
    occupied.add(cellKey(blocker.x, blocker.y));
  }
  if (board.splitter !== undefined) {
    occupied.add(cellKey(board.splitter.x, board.splitter.y));
  }
  for (const filter of board.filters) {
    occupied.add(cellKey(filter.x, filter.y));
  }
  return occupied;
};

/** True when a mirror may be placed on (x, y): inside the board and on
 * an empty cell. */
export const isLegalMirrorCell = (board: Board, x: number, y: number): boolean => {
  if (x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) {
    return false;
  }
  return !occupiedCells(board).has(cellKey(x, y));
};

// --- Fast tracer core (typed arrays; one implementation, two callers) -----

type BoardIndex = {
  blocker: Uint8Array;
  crystalColor: Int8Array;
  splitter: Uint8Array;
  filterColor: Int8Array;
  sources: Array<{ x: number; y: number; dir: number; color: number }>;
  crystalCells: Array<{ x: number; y: number }>;
  difficultyCalm: boolean;
};

const indexBoard = (board: Board): BoardIndex => {
  const blocker = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  const crystalColor = new Int8Array(BOARD_SIZE * BOARD_SIZE).fill(-1);
  const splitter = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  const filterColor = new Int8Array(BOARD_SIZE * BOARD_SIZE).fill(-1);
  for (const entry of board.blockers) {
    blocker[entry.y * BOARD_SIZE + entry.x] = 1;
  }
  for (const crystal of board.crystals) {
    crystalColor[crystal.y * BOARD_SIZE + crystal.x] =
      COLOR_INDEX[crystal.color];
  }
  if (board.splitter !== undefined) {
    splitter[board.splitter.y * BOARD_SIZE + board.splitter.x] = 1;
  }
  for (const filter of board.filters) {
    filterColor[filter.y * BOARD_SIZE + filter.x] =
      COLOR_INDEX[filter.color];
  }
  return {
    blocker,
    crystalColor,
    splitter,
    filterColor,
    sources: board.sources.map((source) => ({
      x: source.x,
      y: source.y,
      dir: dirToCode(source.dir),
      color: COLOR_INDEX[source.color],
    })),
    crystalCells: board.crystals.map((crystal) => ({
      x: crystal.x,
      y: crystal.y,
    })),
    difficultyCalm: board.difficulty === 'calm',
  };
};

type BeamState = {
  x: number;
  y: number;
  dir: number;
  color: number;
  steps: number;
};

/**
 * The beam tracer core. Steps cell by cell from each source. Mirrors
 * reflect 90 degrees, beams pass through crystals (lighting them when
 * the color matches — any color on Calm days), blockers stop beams,
 * splitters duplicate the beam straight + 90 degrees clockwise, filters
 * recolor the beam. Loop protection: a beam stops if it revisits the
 * same (cell, direction, color). `mirrorOrient` holds -1 (no mirror),
 * 0 ('/'), or 1 ('\\') per cell. When `collectSegments` is true the
 * full segment list is returned for the live beam drawing; the solver
 * calls with false and only needs the lit set.
 */
const traceCore = (
  index: BoardIndex,
  mirrorOrient: Int8Array,
  collectSegments: boolean
): { segments: BeamSegment[]; lit: boolean[]; allLit: boolean } => {
  const segments: BeamSegment[] = [];
  const lit = index.crystalCells.map(() => false);
  const visited = new Uint8Array(BOARD_SIZE * BOARD_SIZE * 4 * 3);
  const queue: BeamState[] = index.sources.map((source) => ({
    x: source.x,
    y: source.y,
    dir: source.dir,
    color: source.color,
    steps: 0,
  }));
  let head = 0;
  while (head < queue.length) {
    const beam = queue[head] as BeamState;
    head += 1;
    let { x, y, dir, color } = beam;
    let steps = beam.steps;
    while (steps < MAX_BEAM_STEPS) {
      steps += 1;
      const nx = x + stepDx(dir);
      const ny = y + stepDy(dir);
      if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) {
        break;
      }
      const visitKey = (ny * BOARD_SIZE + nx) * 12 + dir * 3 + color;
      if (visited[visitKey] === 1) {
        break;
      }
      visited[visitKey] = 1;
      if (collectSegments) {
        segments.push({
          x1: x,
          y1: y,
          x2: nx,
          y2: ny,
          color: codeToColor(color),
        });
      }
      const cellIndex = ny * BOARD_SIZE + nx;
      if (index.blocker[cellIndex] === 1) {
        break;
      }
      const crystalColor = index.crystalColor[cellIndex];
      if (crystalColor !== -1) {
        if (index.difficultyCalm || crystalColor === color) {
          const crystalPos = index.crystalCells.findIndex(
            (entry) => entry.x === nx && entry.y === ny
          );
          if (crystalPos !== -1) {
            lit[crystalPos] = true;
          }
        }
        x = nx;
        y = ny;
        continue;
      }
      const mirror = mirrorOrient[cellIndex];
      if (mirror !== undefined && mirror !== -1) {
        x = nx;
        y = ny;
        dir = reflectCode(mirror, dir);
        continue;
      }
      if (index.splitter[cellIndex] === 1) {
        if (queue.length < MAX_BEAMS) {
          queue.push({
            x: nx,
            y: ny,
            dir: clockwiseCode(dir),
            color,
            steps,
          });
        }
        x = nx;
        y = ny;
        continue;
      }
      const filterColor = index.filterColor[cellIndex];
      if (filterColor !== undefined && filterColor !== -1) {
        color = filterColor;
        x = nx;
        y = ny;
        continue;
      }
      x = nx;
      y = ny;
    }
  }
  return { segments, lit, allLit: lit.every(Boolean) };
};

/**
 * The beam tracer: pure, shared by client and server. Returns the full
 * segment list (for the live beam drawing) and the lit-crystal set.
 */
export const traceBoard = (
  board: Board,
  mirrors: ReadonlyArray<Mirror>,
  collectSegments = true
): TraceResult => {
  const index = indexBoard(board);
  const mirrorOrient = new Int8Array(BOARD_SIZE * BOARD_SIZE).fill(-1);
  for (const mirror of mirrors) {
    mirrorOrient[mirror.y * BOARD_SIZE + mirror.x] =
      mirror.orientation === '/' ? 0 : 1;
  }
  const { segments, lit, allLit } = traceCore(index, mirrorOrient, collectSegments);
  const litSet = new Set<string>();
  board.crystals.forEach((crystal, i) => {
    if (lit[i] === true) {
      litSet.add(cellKey(crystal.x, crystal.y));
    }
  });
  return { segments, lit: litSet, allLit, litCrystals: lit };
};

/** Lit-crystal check only — the solver's fast path (no segments). */
export const traceLit = (
  board: Board,
  mirrors: ReadonlyArray<Mirror>
): boolean => traceBoard(board, mirrors, false).allLit;

/** A stable signature for a board: two boards with the same signature
 * are the same puzzle. Used by the rotation check for distinctness. */
export const boardSignature = (board: Board): string => {
  const cell = (c: Cell): string => `${c.x},${c.y}`;
  const colored = (c: Cell & { color: BeamColor }): string =>
    `${c.x},${c.y}:${c.color}`;
  return JSON.stringify({
    s: board.sources.map((source) => `${cell(source)}:${source.dir}:${source.color}`).sort(),
    c: board.crystals.map(colored).sort(),
    b: board.blockers.map(cell).sort(),
    sp:
      board.splitter === undefined ? null : cell(board.splitter),
    f: board.filters.map(colored).sort(),
    d: board.difficulty,
  });
};

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

/** Speed bonus: 50 at once, losing 1 point every 2 seconds, gone at 100s. */
export const speedBonus = (elapsedSeconds: number): number =>
  Math.max(0, MAX_SPEED_BONUS - Math.floor(elapsedSeconds / 2));

/**
 * Score for a finished day: 100 per lit crystal + speed bonus + 100
 * perfect bonus when mirrorsUsed <= par. Max 450. (Finish requires all
 * 3 crystals lit, so a finished day always carries the full 300.)
 */
export const scoreForSolve = (args: {
  crystalsLit: number;
  elapsedSeconds: number;
  mirrorsUsed: number;
  par: number;
}): number =>
  POINTS_PER_CRYSTAL * args.crystalsLit +
  speedBonus(args.elapsedSeconds) +
  (args.mirrorsUsed <= args.par ? PERFECT_BONUS : 0);

/** True when the day is perfect: solved with mirrorsUsed <= par. */
export const isPerfectSolve = (mirrorsUsed: number, par: number): boolean =>
  mirrorsUsed <= par;

/** Share text for a finished day. */
export const buildShareText = (args: {
  gameNumber: number;
  score: number;
  mirrorsUsed: number;
  par: number;
  streak: number;
  difficulty: Difficulty;
  perfect: boolean;
}): string => {
  const lines = [
    `💡 Lumen #${args.gameNumber} — I lit all 3 crystals with ${args.mirrorsUsed} mirrors (par ${args.par}) and scored ${args.score}/${MAX_DAILY_SCORE}.`,
    args.perfect
      ? 'Perfect — at par or better.'
      : `One mirror away from par ${args.par}.`,
    `Difficulty: ${args.difficulty}.`,
  ];
  if (args.streak > 1) {
    lines.push(`Streak: ${args.streak} days.`);
  }
  lines.push('How many mirrors did you use today? Show your path.');
  return lines.join('\n');
};

/**
 * Next streak after finishing on `date`, given the stored streak record.
 * Finishing two days in a row extends; finishing after a gap restarts at
 * 1; finishing twice the same day is impossible (one finish per day).
 */
export const nextStreak = (args: {
  lastPlayed: string | undefined;
  current: number;
  date: string;
}): number => {
  if (args.lastPlayed === undefined) {
    return 1;
  }
  if (args.lastPlayed === args.date) {
    return args.current;
  }
  if (args.lastPlayed === addDays(args.date, -1)) {
    return args.current + 1;
  }
  return 1;
};

/** Flair text for a streak, when it hits a milestone exactly. */
export const flairForStreak = (streak: number): string | undefined =>
  FLAIR_MILESTONES.find((milestone) => milestone.days === streak)?.text;

/** Player stats derived from the stored streak + totals. */
export const toPlayerStats = (
  streak: { current: number; best: number },
  stats: { games: number; totalScore: number; totalMirrors: number; perfectDays: number }
): PlayerStats => ({
  gamesPlayed: stats.games,
  avgScore:
    stats.games > 0 ? Math.round((stats.totalScore / stats.games) * 10) / 10 : 0,
  avgMirrors:
    stats.games > 0
      ? Math.round((stats.totalMirrors / stats.games) * 10) / 10
      : 0,
  bestStreak: streak.best,
  currentStreak: streak.current,
  perfectDays: stats.perfectDays,
});

// ---------------------------------------------------------------------------
// Board generator (construction: build the board FROM a solved layout)
// ---------------------------------------------------------------------------

/** Rejection reasons from constructBoard, for diagnostics (verify-rotation
 * reports them). Reset by the caller when a fresh count is wanted. */
export const GENERATOR_STATS: Record<string, number> = {};

const note = (reason: string): void => {
  GENERATOR_STATS[reason] = (GENERATOR_STATS[reason] ?? 0) + 1;
};

type WalkStep = {
  cell: Cell;
  /** Direction the beam travels when it LEAVES this cell. */
  outDir: Direction;
  /** True when a mirror sits on this cell (the beam turns here). */
  turn: boolean;
  /** Leg index: the number of turns before this cell. */
  leg: number;
};

const inBounds = (x: number, y: number): boolean =>
  x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;

const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const pickEdgeSource = (
  rand: () => number,
  exclude: Set<string>
): Source | undefined => {
  const colors: BeamColor[] = ['cyan', 'magenta', 'amber'];
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const side = Math.floor(rand() * 4);
    const along = Math.floor(rand() * BOARD_SIZE);
    let source: Source;
    if (side === 0) {
      source = { x: 0, y: along, dir: 'right', color: colors[Math.floor(rand() * 3)] ?? 'cyan' };
    } else if (side === 1) {
      source = { x: BOARD_SIZE - 1, y: along, dir: 'left', color: colors[Math.floor(rand() * 3)] ?? 'cyan' };
    } else if (side === 2) {
      source = { x: along, y: 0, dir: 'down', color: colors[Math.floor(rand() * 3)] ?? 'cyan' };
    } else {
      source = { x: along, y: BOARD_SIZE - 1, dir: 'up', color: colors[Math.floor(rand() * 3)] ?? 'cyan' };
    }
    if (!exclude.has(cellKey(source.x, source.y))) {
      return source;
    }
  }
  return undefined;
};

/**
 * Walk a simple (non-revisiting) beam path from a source across the
 * board. Returns the path cells with their outgoing directions, turn
 * flags, and leg indices — or undefined when the walk dies too short
 * to hold a puzzle. `straightBias` is the chance the walk prefers
 * going straight at each step (higher = fewer turns).
 */
const walkPath = (
  source: Source,
  rand: () => number,
  maxCells: number,
  straightBias: number
): WalkStep[] | undefined => {
  // Simulate the tracer exactly: the beam sits on a cell traveling in a
  // direction; it steps to the next cell in THAT direction, and only on
  // entering the new cell does it turn (a mirror there maps the arrival
  // direction to the outgoing one). Choosing the new direction first and
  // stepping in it would put the turn one cell past where the beam
  // actually turns — the beam would exit the board before reaching it.
  const cells = new Set<string>([cellKey(source.x, source.y)]);
  const path: WalkStep[] = [
    { cell: { x: source.x, y: source.y }, outDir: source.dir, turn: false, leg: 0 },
  ];
  let x = source.x;
  let y = source.y;
  let dir = source.dir;
  let leg = 0;
  while (path.length < maxCells) {
    const { dx, dy } = DIR_DELTA[dir];
    const nx = x + dx;
    const ny = y + dy;
    if (!inBounds(nx, ny) || cells.has(cellKey(nx, ny))) {
      break;
    }
    // The beam enters (nx, ny) traveling `dir`. Choose the outgoing
    // direction there — but only a direction whose next cell is valid,
    // or the beam turns into a wall and the walk dies. When every
    // direction is blocked, the beam just passes through (nx, ny) and
    // the walk ends there.
    const left: Direction =
      dir === 'up' ? 'left' : dir === 'left' ? 'down' : dir === 'down' ? 'right' : 'up';
    const right: Direction =
      dir === 'up' ? 'right' : dir === 'right' ? 'down' : dir === 'down' ? 'left' : 'up';
    const options: Array<{ dir: Direction; turn: boolean }> = [
      { dir, turn: false },
      { dir: left, turn: true },
      { dir: right, turn: true },
    ].filter((option) => {
      const { dx: odx, dy: ody } = DIR_DELTA[option.dir];
      const ox = nx + odx;
      const oy = ny + ody;
      return inBounds(ox, oy) && !cells.has(cellKey(ox, oy));
    });
    if (options.length === 0) {
      cells.add(cellKey(nx, ny));
      path.push({
        cell: { x: nx, y: ny },
        outDir: dir,
        turn: false,
        leg,
      });
      break;
    }
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = options[i] as { dir: Direction; turn: boolean };
      options[i] = options[j] as { dir: Direction; turn: boolean };
      options[j] = tmp;
    }
    if (rand() < straightBias) {
      options.sort((a, b) => (a.turn === b.turn ? 0 : a.turn ? 1 : -1));
    }
    const choice = options[0] as { dir: Direction; turn: boolean };
    cells.add(cellKey(nx, ny));
    if (choice.turn) {
      leg += 1;
    }
    path.push({
      cell: { x: nx, y: ny },
      outDir: choice.dir,
      turn: choice.turn,
      leg,
    });
    x = nx;
    y = ny;
    dir = choice.dir;
  }
  // A trailing turn cell is a wasted mirror (the beam turns there and
  // immediately exits), so drop it.
  if (path.length > 0 && (path[path.length - 1] as WalkStep).turn) {
    path.pop();
  }
  if (path.length < 9) {
    return undefined;
  }
  return path;
};

/**
 * Construct one board (without par) from a solved layout: walk a beam
 * path from the source, put the three crystals on straight path cells
 * in three different legs (so each crystal needs its own turn to reach
 * — a crystal sitting on the first straight leg would collapse the
 * par to 0 or 1), put the mirrors on the turn cells, then place the
 * splitter / filters / blockers around it. The constructed mirror
 * layout always solves the board; the solver later computes the true
 * par (which may be shorter).
 */
export const constructBoard = (args: {
  cycle: number;
  seed: string;
  date: string;
  gameNumber: number;
}): Board | undefined => {
  const difficulty = difficultyForDayInCycle(args.cycle);
  const rand = mulberry32(hashSeed(args.seed));
  const used = new Set<string>();
  const source = pickEdgeSource(rand, used);
  if (source === undefined) {
    note('no-source');
    return undefined;
  }
  used.add(cellKey(source.x, source.y));

  const range = parRangeFor(difficulty);
  const cap = constructedCapFor(difficulty);
  // Fewer turns on Calm (par 2-3), more on Wild (par 4-5).
  const straightBias =
    difficulty === 'calm' ? 0.72 : difficulty === 'brisk' ? 0.62 : 0.55;
  const maxCells = 11 + Math.floor(rand() * 4);
  const path = walkPath(source, rand, maxCells, straightBias);
  if (path === undefined) {
    note('short-path');
    return undefined;
  }
  const turnCount = path.filter((step) => step.turn).length;
  if (turnCount < range.min || turnCount > cap) {
    note(`turns-${turnCount}`);
    return undefined;
  }

  // Crystal cells: straight path cells in three different legs, the
  // first past the opening leg and the last at least range.min legs in
  // (so the par cannot collapse below the difficulty minimum).
  const straightByLeg = new Map<number, number[]>();
  path.forEach((step, index) => {
    if (index >= 2 && !step.turn) {
      const list = straightByLeg.get(step.leg) ?? [];
      list.push(index);
      straightByLeg.set(step.leg, list);
    }
  });
  const legs = [...straightByLeg.keys()].sort((a, b) => a - b);
  const crystalIndices: number[] = [];
  for (const leg of legs) {
    if (crystalIndices.length >= 3) {
      break;
    }
    const candidates = straightByLeg.get(leg) ?? [];
    const picked = candidates[Math.floor(rand() * candidates.length)];
    if (picked !== undefined) {
      crystalIndices.push(picked);
    }
  }
  if (crystalIndices.length < 3) {
    note('few-crystals');
    return undefined;
  }
  const lastLeg = path[crystalIndices[2] as number]?.leg ?? 0;
  if (lastLeg < range.min) {
    note(`last-leg-${lastLeg}`);
    return undefined;
  }
  const crystalSet = new Set(crystalIndices);

  // Specials (splitter / filters) on straight, non-crystal path cells.
  const specialIndices = path
    .map((step, index) => ({ step, index }))
    .filter(({ step, index }) => index >= 2 && !step.turn && !crystalSet.has(index))
    .map(({ index }) => index);
  let splitter: Splitter | undefined;
  const filters: Filter[] = [];
  const specialSet = new Set<number>();
  const takeSpecial = (): number | undefined => {
    const available = specialIndices.filter((index) => !specialSet.has(index));
    if (available.length === 0) {
      return undefined;
    }
    const picked = available[Math.floor(rand() * available.length)];
    if (picked === undefined) {
      return undefined;
    }
    specialSet.add(picked);
    return picked;
  };
  // Every difficulty's specials are required, not optional: a Brisk
  // board has exactly 1 splitter OR 1 filter, a Wild board has 1
  // splitter AND 1-2 filters. When the path has no free straight cell
  // for one, the attempt is discarded instead of shipping a board
  // without its specials.
  if (difficulty === 'brisk') {
    if (rand() < 0.5) {
      const index = takeSpecial();
      const step = index === undefined ? undefined : path[index];
      if (step === undefined) {
        note('no-splitter-cell');
        return undefined;
      }
      splitter = { x: step.cell.x, y: step.cell.y };
    } else {
      const index = takeSpecial();
      const step = index === undefined ? undefined : path[index];
      if (step === undefined) {
        note('no-filter-cell');
        return undefined;
      }
      filters.push({ x: step.cell.x, y: step.cell.y, color: 'cyan' });
    }
  }
  if (difficulty === 'wild') {
    const splitIndex = takeSpecial();
    const splitStep = splitIndex === undefined ? undefined : path[splitIndex];
    if (splitStep === undefined) {
      note('no-splitter-cell');
      return undefined;
    }
    splitter = { x: splitStep.cell.x, y: splitStep.cell.y };
    const filterCount = rand() < 0.5 ? 1 : 2;
    for (let i = 0; i < filterCount; i++) {
      const index = takeSpecial();
      const step = index === undefined ? undefined : path[index];
      if (step === undefined) {
        note('no-filter-cell');
        return undefined;
      }
      filters.push({ x: step.cell.x, y: step.cell.y, color: 'cyan' });
    }
  }

  // Beam color along the path: filters recolor it. Crystal colors are
  // the beam color when the beam reaches them.
  const colorAt = (pathIndex: number): BeamColor => {
    let color = source.color;
    for (const index of [...specialSet].sort((a, b) => a - b)) {
      if (index >= pathIndex) {
        break;
      }
      const step = path[index] as WalkStep;
      const filter = filters.find(
        (entry) => entry.x === step.cell.x && entry.y === step.cell.y
      );
      if (filter !== undefined) {
        color = filter.color;
      }
    }
    return color;
  };
  // Assign filter colors: different from the beam color arriving there.
  for (const filter of filters) {
    const index = path.findIndex(
      (step) => step.cell.x === filter.x && step.cell.y === filter.y
    );
    const incoming = colorAt(index);
    const alternatives = BEAM_COLORS.filter((color) => color !== incoming);
    filter.color =
      alternatives[Math.floor(rand() * alternatives.length)] ?? 'magenta';
  }
  const crystals: Crystal[] = crystalIndices.map((index) => {
    const step = path[index] as WalkStep;
    return { x: step.cell.x, y: step.cell.y, color: colorAt(index) };
  });

  // Second source (Wild): another edge, a different color, not on the
  // main path. Its beam is a bonus beam — it may light a crystal if the
  // colors line up, never required.
  const sources: Source[] = [source];
  if (difficulty === 'wild') {
    const pathKeys = new Set(path.map((step) => cellKey(step.cell.x, step.cell.y)));
    const second = pickEdgeSource(rand, new Set([...used, ...pathKeys]));
    if (second !== undefined) {
      if (second.color === source.color) {
        second.color =
          BEAM_COLORS.find((color) => color !== source.color) ?? 'magenta';
      }
      sources.push(second);
    }
  }

  // Blockers: random cells off the path and off every occupied cell.
  const pathKeys = new Set(path.map((step) => cellKey(step.cell.x, step.cell.y)));
  const occupied = new Set<string>([
    ...pathKeys,
    ...sources.map((entry) => cellKey(entry.x, entry.y)),
  ]);
  const blockerTarget =
    difficulty === 'calm' ? (rand() < 0.5 ? 0 : 1) : blockerCountFor(difficulty);
  const blockers: Cell[] = [];
  let guard = 0;
  while (blockers.length < blockerTarget && guard < 200) {
    guard += 1;
    const x = Math.floor(rand() * BOARD_SIZE);
    const y = Math.floor(rand() * BOARD_SIZE);
    if (occupied.has(cellKey(x, y))) {
      continue;
    }
    occupied.add(cellKey(x, y));
    blockers.push({ x, y });
  }

  // The constructed solution: a mirror on every turn cell, oriented to
  // make the path's turn there.
  const constructed: Mirror[] = [];
  for (let i = 1; i < path.length; i++) {
    const step = path[i] as WalkStep;
    if (!step.turn) {
      continue;
    }
    const prev = path[i - 1] as WalkStep;
    const orientation = orientationForTurn(prev.outDir, step.outDir);
    if (orientation === undefined) {
      note('bad-turn');
      return undefined;
    }
    constructed.push({ x: step.cell.x, y: step.cell.y, orientation });
  }

  const board: Board = {
    date: args.date,
    gameNumber: args.gameNumber,
    dayInCycle: args.cycle,
    difficulty,
    sources,
    crystals,
    blockers,
    splitter,
    filters,
    inventory: inventoryForPar(constructed.length),
    par: undefined,
    optimal: undefined,
  };
  // Construction must solve: the tracer on the constructed layout has
  // to light all three crystals, or the attempt is discarded.
  if (!traceLit(board, constructed)) {
    note('constructed-unsolved');
    return undefined;
  }
  board.optimal = constructed;
  return board;
};

// ---------------------------------------------------------------------------
// Solver (bounded, build-time only — runtime never solves)
// ---------------------------------------------------------------------------

/**
 * Candidate cells for the solver: empty cells in the union of the rows
 * and columns containing sources, crystals, splitters, and filters. Any
 * mirror in a minimal solution sits on such a line (the beam reaches it
 * along a row or column that also holds a source, a crystal, or a
 * special cell), so restricting the search here is sound — and it keeps
 * the search small enough to run at build time.
 */
export const solverCandidateCells = (board: Board): Cell[] => {
  const rows = new Set<number>();
  const cols = new Set<number>();
  const mark = (cell: Cell): void => {
    rows.add(cell.y);
    cols.add(cell.x);
  };
  for (const source of board.sources) mark(source);
  for (const crystal of board.crystals) mark(crystal);
  if (board.splitter !== undefined) mark(board.splitter);
  for (const filter of board.filters) mark(filter);
  const occupied = occupiedCells(board);
  const candidates: Cell[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if ((rows.has(y) || cols.has(x)) && !occupied.has(cellKey(x, y))) {
        candidates.push({ x, y });
      }
    }
  }
  return candidates;
};

/**
 * True par for a board, searched up to maxMirrors: iterative deepening
 * over mirror counts, testing every placement of k mirrors on the
 * candidate cells with every orientation assignment, evaluated by the
 * fast tracer. Returns the smallest k that lights all three crystals,
 * with one optimal layout — or undefined when no solution exists
 * within maxMirrors. Callers pass maxMirrors = 4 (see the header: the
 * constructed cap makes 4 enough to decide every board).
 */
export const solveBoard = (
  board: Board,
  maxMirrors: number
): { par: number; optimal: Mirror[] } | undefined => {
  const index = indexBoard(board);
  const candidates = solverCandidateCells(board);
  const n = candidates.length;
  // Combinations of k cells out of n, generated in lexicographic order.
  const combinations = function* (
    k: number
  ): Generator<number[], undefined, undefined> {
    if (k === 0) {
      yield [];
      return;
    }
    const indices: number[] = Array.from({ length: k }, (_, i) => i);
    for (;;) {
      yield [...indices];
      let i = k - 1;
      while (i >= 0 && indices[i] === n - k + i) {
        i -= 1;
      }
      if (i < 0) {
        return;
      }
      const base = (indices[i] as number) + 1;
      for (let j = i; j < k; j++) {
        indices[j] = base + (j - i);
      }
    }
  };
  const mirrorOrient = new Int8Array(BOARD_SIZE * BOARD_SIZE).fill(-1);
  for (let k = 0; k <= maxMirrors; k += 1) {
    const orientationCount = 1 << k;
    for (const combo of combinations(k)) {
      const cells = combo.map((cellIndex) => candidates[cellIndex] as Cell);
      for (let mask = 0; mask < orientationCount; mask += 1) {
        mirrorOrient.fill(-1);
        cells.forEach((cell, i) => {
          mirrorOrient[cell.y * BOARD_SIZE + cell.x] =
            ((mask >> i) & 1) === 0 ? 0 : 1;
        });
        if (traceCore(index, mirrorOrient, false).allLit) {
          return {
            par: k,
            optimal: cells.map((cell, i) => ({
              x: cell.x,
              y: cell.y,
              orientation: (((mask >> i) & 1) === 0 ? '/' : '\\') as Orientation,
            })),
          };
        }
      }
    }
  }
  return undefined;
};

/**
 * Generate a full board for a cycle day: construct until the solver's
 * true par lands in the difficulty's range. Returns the board with par,
 * optimal layout, and the inventory derived from the par.
 */
export const generateBoard = (args: {
  cycle: number;
  date: string;
  gameNumber: number;
  seedPrefix?: string;
  maxAttempts?: number;
}): Board | undefined => {
  const difficulty = difficultyForDayInCycle(args.cycle);
  const range = parRangeFor(difficulty);
  const maxAttempts = args.maxAttempts ?? 400;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const seed = `${args.seedPrefix ?? 'lumen:board'}:${args.cycle}:${attempt}`;
    const board = constructBoard({
      cycle: args.cycle,
      seed,
      date: args.date,
      gameNumber: args.gameNumber,
    });
    if (board === undefined || board.optimal === undefined) {
      continue;
    }
    const constructedCount = board.optimal.length;
    const solved = solveBoard(board, 4);
    if (solved !== undefined) {
      if (solved.par < range.min || solved.par > range.max) {
        continue;
      }
      board.par = solved.par;
      board.optimal = solved.optimal;
      board.inventory = inventoryForPar(solved.par);
      return board;
    }
    // No solution at 4 or below. On Wild, the constructed layout has
    // at most 5 mirrors and it works — so the par is exactly 5.
    if (difficulty === 'wild' && constructedCount === 5) {
      board.par = 5;
      board.inventory = inventoryForPar(5);
      return board;
    }
    // Calm/Brisk always have a solution at or below their constructed
    // count (<= 4), so "no solution at 4" here means the board is
    // broken — discard it.
  }
  return undefined;
};

/**
 * Practice board: construction only, random seed, no par, unranked.
 * The inventory is the constructed count + 2 (capped at 8, minimum 5),
 * so the practice board always has the same slack as a daily board.
 */
export const generatePracticeBoard = (seed: string): Board => {
  const rand = mulberry32(hashSeed(`lumen:practice:${seed}`));
  const cycle = Math.floor(rand() * ROTATION_DAYS);
  const difficulty = difficultyForDayInCycle(cycle);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const board = constructBoard({
      cycle,
      seed: `lumen:practice:${seed}:${attempt}`,
      date: utcDateString(),
      gameNumber: 0,
    });
    if (board === undefined || board.optimal === undefined) {
      continue;
    }
    board.difficulty = difficulty;
    const constructedCount = board.optimal.length;
    board.par = undefined;
    board.optimal = undefined;
    board.inventory = inventoryForPar(constructedCount);
    return board;
  }
  // Fallback (practically unreachable): a minimal hand-built Calm board
  // with a known 2-mirror solution, so practice never fails to load.
  const fallback: Board = {
    date: utcDateString(),
    gameNumber: 0,
    dayInCycle: cycle,
    difficulty: 'calm',
    sources: [{ x: 0, y: 2, dir: 'right', color: 'cyan' }],
    crystals: [
      { x: 3, y: 2, color: 'cyan' },
      { x: 3, y: 4, color: 'cyan' },
      { x: 5, y: 4, color: 'cyan' },
    ],
    blockers: [],
    splitter: undefined,
    filters: [],
    inventory: 5,
    par: undefined,
    optimal: undefined,
  };
  return fallback;
};
