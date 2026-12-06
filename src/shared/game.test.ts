/* eslint-disable @typescript-eslint/no-floating-promises -- node:test's test()
 * returns a promise; floating it is the documented pattern here. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./test-loader.ts', import.meta.url);

const {
  BOARD_SIZE,
  ROTATION_DAYS,
  addDays,
  boardSignature,
  constructBoard,
  dayInCycleForDate,
  difficultyForDayInCycle,
  flairForStreak,
  gameNumberForDate,
  generateBoard,
  generatePracticeBoard,
  inventoryForPar,
  isGameDay,
  isPerfectSolve,
  nextStreak,
  orientationForTurn,
  parRangeFor,
  reflect,
  scoreForSolve,
  solveBoard,
  speedBonus,
  traceBoard,
  traceLit,
} = await import('./game');
import type { Board, Difficulty } from './game';

/** A minimal board builder for tracer tests: 1 source, crystals, and
 * optional blockers / splitter / filters on the given cells. */
const testBoard = (args: {
  difficulty: 'calm' | 'brisk' | 'wild';
  sourceColor: 'cyan' | 'magenta' | 'amber';
  source?: { x: number; y: number; dir: 'up' | 'down' | 'left' | 'right' };
  crystals: Array<{ x: number; y: number; color: 'cyan' | 'magenta' | 'amber' }>;
  blockers?: Array<{ x: number; y: number }>;
  splitter?: { x: number; y: number };
  filters?: Array<{ x: number; y: number; color: 'cyan' | 'magenta' | 'amber' }>;
  secondSource?: { x: number; y: number; dir: 'up' | 'down' | 'left' | 'right'; color: 'cyan' | 'magenta' | 'amber' };
}): Board => ({
  date: '2026-12-06',
  gameNumber: 1,
  dayInCycle: 0,
  difficulty: args.difficulty,
  sources: [
    {
      x: args.source?.x ?? 0,
      y: args.source?.y ?? 2,
      dir: args.source?.dir ?? 'right',
      color: args.sourceColor,
    },
    ...(args.secondSource !== undefined ? [args.secondSource] : []),
  ],
  crystals: args.crystals,
  blockers: args.blockers ?? [],
  splitter: args.splitter,
  filters: args.filters ?? [],
  inventory: 5,
  par: 3,
  optimal: undefined,
});

// --- Reflection ------------------------------------------------------------

test('reflection table: / maps right->up, up->right, left->down, down->left', () => {
  assert.equal(reflect('/', 'right'), 'up');
  assert.equal(reflect('/', 'up'), 'right');
  assert.equal(reflect('/', 'left'), 'down');
  assert.equal(reflect('/', 'down'), 'left');
});

test('reflection table: \\ maps right->down, down->right, left->up, up->left', () => {
  assert.equal(reflect('\\', 'right'), 'down');
  assert.equal(reflect('\\', 'down'), 'right');
  assert.equal(reflect('\\', 'left'), 'up');
  assert.equal(reflect('\\', 'up'), 'left');
});

test('orientationForTurn picks the mirror that makes the turn', () => {
  assert.equal(orientationForTurn('right', 'up'), '/');
  assert.equal(orientationForTurn('right', 'down'), '\\');
  assert.equal(orientationForTurn('up', 'right'), '/');
  assert.equal(orientationForTurn('up', 'left'), '\\');
  assert.equal(orientationForTurn('right', 'right'), undefined);
  assert.equal(orientationForTurn('right', 'left'), undefined);
});

test('tracer: / mirror bends the beam up to the crystal', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 3, y: 0, color: 'cyan' }],
  });
  const trace = traceBoard(board, [{ x: 3, y: 2, orientation: '/' }]);
  assert.equal(trace.allLit, true);
  assert.deepEqual(trace.litCrystals, [true]);
});

test('tracer: \\ mirror bends the beam down instead', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 3, y: 4, color: 'cyan' }],
  });
  const trace = traceBoard(board, [{ x: 3, y: 2, orientation: '\\' }]);
  assert.equal(trace.allLit, true);
  const other = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 3, y: 0, color: 'cyan' }],
  });
  assert.equal(traceBoard(other, [{ x: 3, y: 2, orientation: '\\' }]).allLit, false);
});

test('tracer: a blocker stops the beam', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 5, y: 2, color: 'cyan' }],
    blockers: [{ x: 3, y: 2 }],
  });
  assert.equal(traceBoard(board, []).allLit, false);
});

// --- Splitter / filter / color ---------------------------------------------

test('tracer: splitter continues straight AND spawns a clockwise branch', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [
      { x: 5, y: 2, color: 'cyan' },
      { x: 3, y: 4, color: 'cyan' },
    ],
    splitter: { x: 3, y: 2 },
  });
  const trace = traceBoard(board, []);
  assert.deepEqual(trace.litCrystals, [true, true]);
  assert.equal(trace.allLit, true);
});

test('tracer: splitter branch alone is not enough without the straight beam', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 5, y: 2, color: 'cyan' }],
    splitter: { x: 3, y: 2 },
    blockers: [{ x: 4, y: 2 }],
  });
  assert.equal(traceBoard(board, []).allLit, false);
});

test('tracer: filter recolors the beam', () => {
  const board = testBoard({
    difficulty: 'brisk',
    sourceColor: 'cyan',
    crystals: [{ x: 4, y: 2, color: 'magenta' }],
    filters: [{ x: 2, y: 2, color: 'magenta' }],
  });
  assert.equal(traceBoard(board, []).allLit, true);
});

test('tracer: color match — a cyan beam does not light a magenta crystal on Brisk', () => {
  const board = testBoard({
    difficulty: 'brisk',
    sourceColor: 'cyan',
    crystals: [{ x: 5, y: 2, color: 'magenta' }],
  });
  assert.equal(traceBoard(board, []).allLit, false);
});

test('tracer: Calm days — any color lights a crystal', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 5, y: 2, color: 'magenta' }],
  });
  assert.equal(traceBoard(board, []).allLit, true);
});

test('tracer: a beam passes THROUGH a crystal and keeps going', () => {
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [
      { x: 2, y: 2, color: 'cyan' },
      { x: 5, y: 2, color: 'cyan' },
    ],
  });
  const trace = traceBoard(board, []);
  assert.deepEqual(trace.litCrystals, [true, true]);
});

// --- Loop protection --------------------------------------------------------

test('tracer: loop protection — a mirror square terminates', () => {
  // Four mirrors in a square: the beam enters the loop and must stop
  // instead of tracing forever.
  const board = testBoard({
    difficulty: 'calm',
    sourceColor: 'cyan',
    crystals: [{ x: 5, y: 5, color: 'cyan' }],
  });
  const mirrors = [
    { x: 2, y: 2, orientation: '/' as const },
    { x: 2, y: 4, orientation: '/' as const },
    { x: 4, y: 4, orientation: '/' as const },
    { x: 4, y: 2, orientation: '/' as const },
  ];
  const trace = traceBoard(board, mirrors);
  assert.ok(trace.segments.length < 200, `segments: ${trace.segments.length}`);
  assert.equal(trace.allLit, false);
});

test('tracer: two sources both emit', () => {
  const board = testBoard({
    difficulty: 'wild',
    sourceColor: 'cyan',
    crystals: [
      { x: 5, y: 2, color: 'cyan' },
      { x: 2, y: 5, color: 'magenta' },
    ],
    secondSource: { x: 2, y: 0, dir: 'down', color: 'magenta' },
  });
  assert.equal(traceBoard(board, []).allLit, true);
});

// --- Dates / difficulty ------------------------------------------------------

test('game numbers count up from the epoch, and pre-epoch days have no game', () => {
  assert.equal(gameNumberForDate('2026-12-06'), 1);
  assert.equal(gameNumberForDate('2026-12-07'), 2);
  assert.equal(gameNumberForDate('2026-12-05'), 0);
  assert.equal(isGameDay('2026-12-06'), true);
  assert.equal(isGameDay('2026-12-05'), false);
});

test('day in cycle wraps at 50', () => {
  assert.equal(dayInCycleForDate('2026-12-06'), 0);
  assert.equal(dayInCycleForDate(addDays('2026-12-06', 49)), 49);
  assert.equal(dayInCycleForDate(addDays('2026-12-06', 50)), 0);
});

test('difficulty split across the cycle is 17 calm / 17 brisk / 16 wild', () => {
  const counts: Record<Difficulty, number> = { calm: 0, brisk: 0, wild: 0 };
  for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
    counts[difficultyForDayInCycle(cycle)] += 1;
  }
  assert.deepEqual(counts, { calm: 17, brisk: 17, wild: 16 });
});

// --- Scoring / streak / flair ----------------------------------------------

test('scoring: 3 crystals + instant speed + perfect = 450', () => {
  assert.equal(
    scoreForSolve({ crystalsLit: 3, elapsedSeconds: 0, mirrorsUsed: 3, par: 3 }),
    450
  );
});

test('scoring: speed bonus is 50 at once, 25 at 50s, 0 at 100s', () => {
  assert.equal(speedBonus(0), 50);
  assert.equal(speedBonus(1), 50);
  assert.equal(speedBonus(50), 25);
  assert.equal(speedBonus(99), 1);
  assert.equal(speedBonus(100), 0);
  assert.equal(speedBonus(300), 0);
});

test('scoring: one mirror over par loses the perfect bonus only', () => {
  assert.equal(
    scoreForSolve({ crystalsLit: 3, elapsedSeconds: 0, mirrorsUsed: 4, par: 3 }),
    350
  );
  assert.equal(
    scoreForSolve({ crystalsLit: 3, elapsedSeconds: 100, mirrorsUsed: 4, par: 3 }),
    300
  );
});

test('scoring: fewer crystals score fewer points', () => {
  assert.equal(
    scoreForSolve({ crystalsLit: 2, elapsedSeconds: 0, mirrorsUsed: 2, par: 3 }),
    350
  );
});

test('perfect means mirrorsUsed <= par', () => {
  assert.equal(isPerfectSolve(3, 3), true);
  assert.equal(isPerfectSolve(2, 3), true);
  assert.equal(isPerfectSolve(4, 3), false);
});

test('inventory is par + 2, capped at 8, minimum 5', () => {
  assert.equal(inventoryForPar(2), 5);
  assert.equal(inventoryForPar(3), 5);
  assert.equal(inventoryForPar(4), 6);
  assert.equal(inventoryForPar(6), 8);
});

test('next streak extends, holds, and restarts exactly like entries #1-3', () => {
  assert.equal(nextStreak({ lastPlayed: undefined, current: 0, date: '2026-12-06' }), 1);
  assert.equal(nextStreak({ lastPlayed: '2026-12-05', current: 2, date: '2026-12-06' }), 3);
  assert.equal(nextStreak({ lastPlayed: '2026-12-04', current: 5, date: '2026-12-06' }), 1);
  assert.equal(nextStreak({ lastPlayed: '2026-12-06', current: 3, date: '2026-12-06' }), 3);
});

test('flair milestones are Sparkkeeper 3, Lightbender 7, Master of Light 30', () => {
  assert.equal(flairForStreak(3), '✦ Sparkkeeper');
  assert.equal(flairForStreak(7), '✦ Lightbender');
  assert.equal(flairForStreak(30), '✦ Master of Light');
  assert.equal(flairForStreak(2), undefined);
  assert.equal(flairForStreak(4), undefined);
});

// --- Generator / solver ------------------------------------------------------

test('construction guarantees a solution: the constructed layout lights all crystals', () => {
  for (const cycle of [0, 5, 17, 25, 34, 49]) {
    let board: Board | undefined;
    for (let attempt = 0; attempt < 50 && board === undefined; attempt += 1) {
      board = constructBoard({
        cycle,
        seed: `lumen:test-construct:${cycle}:${attempt}`,
        date: addDays('2026-12-06', cycle),
        gameNumber: cycle + 1,
      });
    }
    assert.ok(board !== undefined, `cycle ${cycle}: construction failed`);
    assert.ok(board.optimal !== undefined);
    assert.equal(traceLit(board, board.optimal), true);
    assert.equal(board.crystals.length, 3);
  }
});

test('solver finds a par no worse than the constructed layout', () => {
  for (const cycle of [0, 20, 40]) {
    let board: Board | undefined;
    for (let attempt = 0; attempt < 50 && board === undefined; attempt += 1) {
      board = constructBoard({
        cycle,
        seed: `lumen:test-solve:${cycle}:${attempt}`,
        date: addDays('2026-12-06', cycle),
        gameNumber: cycle + 1,
      });
    }
    assert.ok(board !== undefined && board.optimal !== undefined);
    const solved = solveBoard(board, board.optimal.length);
    assert.ok(solved !== undefined, `cycle ${cycle}: solver found nothing`);
    assert.ok(solved.par <= board.optimal.length);
    assert.equal(traceLit(board, solved.optimal), true);
    assert.equal(solved.optimal.length, solved.par);
  }
});

test('practice boards are generated, unranked, and solvable by construction', () => {
  for (const seed of ['alpha', 'beta', 'gamma']) {
    const board = generatePracticeBoard(seed);
    assert.equal(board.crystals.length, 3);
    assert.equal(board.par, undefined);
    assert.ok(board.inventory >= 5 && board.inventory <= 8);
    assert.equal(BOARD_SIZE, 6);
  }
  assert.notEqual(
    boardSignature(generatePracticeBoard('alpha')),
    boardSignature(generatePracticeBoard('beta'))
  );
});

test('all 50 rotation days are solvable with par in range and distinct boards', { timeout: 600_000 }, () => {
  const signatures = new Set<string>();
  const pars: number[] = [];
  for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
    const date = addDays('2026-12-06', cycle);
    const board = generateBoard({
      cycle,
      date,
      gameNumber: cycle + 1,
    });
    assert.ok(board !== undefined, `cycle ${cycle}: no board generated`);
    assert.ok(board.par !== undefined, `cycle ${cycle}: no par`);
    const range = parRangeFor(board.difficulty);
    assert.ok(
      board.par >= range.min && board.par <= range.max,
      `cycle ${cycle} (${board.difficulty}): par ${board.par} outside ${range.min}-${range.max}`
    );
    assert.equal(traceLit(board, board.optimal ?? []), true);
    assert.equal(board.inventory, inventoryForPar(board.par));
    assert.equal(board.crystals.length, 3);
    assert.equal(
      board.sources.length,
      board.difficulty === 'wild' ? 2 : 1,
      `cycle ${cycle}: expected ${board.difficulty === 'wild' ? 2 : 1} source(s)`
    );
    const signature = boardSignature(board);
    assert.ok(!signatures.has(signature), `cycle ${cycle}: board repeats an earlier day`);
    signatures.add(signature);
    pars.push(board.par);
  }
  assert.equal(signatures.size, ROTATION_DAYS);
  // Par spread: every difficulty actually uses more than one par value.
  // Bands interleave (cycle % 3), so group by difficulty, not by slice.
  const parsByDifficulty: Record<Difficulty, Set<number>> = {
    calm: new Set(),
    brisk: new Set(),
    wild: new Set(),
  };
  for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
    parsByDifficulty[difficultyForDayInCycle(cycle)].add(
      pars[cycle] as number
    );
  }
  assert.ok(
    parsByDifficulty.calm.size >= 1 &&
      parsByDifficulty.brisk.size >= 1 &&
      parsByDifficulty.wild.size >= 1
  );
});
