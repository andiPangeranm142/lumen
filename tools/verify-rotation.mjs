// verify-rotation.mjs — generates and validates the Lumen 50-day board
// rotation (src/shared/rotation.ts). Plain node, no dependencies.
// Exits 0 on pass, 1 on any failure, printing a per-day report.
//
// Checks:
//   1. All 50 cycle days generate a board (construction + solver).
//   2. Every board is solvable with its optimal layout (tracer re-run).
//   3. Every par is inside its difficulty's range (Calm 2-3, Brisk 3-4,
//      Wild 4-6) and the solver's answer matches the stored par.
//   4. All 50 boards are distinct (signature check); day 51 repeats day 1.
//   5. Difficulty split is 17 Calm / 17 Brisk / 16 Wild.
//   6. Board shape is valid: 3 crystals, 1 source (2 on Wild), blockers
//      per difficulty (Calm 0-1, Brisk 2, Wild 4), splitter/filter per
//      difficulty (Calm none, Brisk 1 splitter OR 1 filter, Wild 1
//      splitter + 1-2 filters), no two pieces share a cell, inventory is
//      par + 2 capped at 8 with minimum 5.
//   7. The checked-in rotation.ts, once written, re-imports cleanly and
//      every stored board passes checks 2-6 again (the file on disk is
//      verified, not just the in-memory boards).
//
// The generator is seeded by cycle, so regeneration is deterministic:
// re-running this tool rewrites an identical rotation.ts.

import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('../src/shared/test-loader.ts', import.meta.url);

const {
  BOARD_SIZE,
  CONSTRUCTED_CAP,
  PAR_RANGE,
  ROTATION_DAYS,
  addDays,
  boardSignature,
  dayInCycleForDate,
  difficultyForDayInCycle,
  generateBoard,
  inventoryForPar,
  isGameDay,
  solveBoard,
  traceLit,
} = await import('../src/shared/game.ts');

const HERE = resolve(fileURLToPath(import.meta.url), '..');
const APP_DIR = resolve(HERE, '..');
const ROTATION_PATH = join(APP_DIR, 'src', 'shared', 'rotation.ts');
const EPOCH = '2026-12-06';

const errors = [];
const fail = (msg) => errors.push(msg);

const boards = [];
const signatures = new Set();
const difficultyCounts = { calm: 0, brisk: 0, wild: 0 };
const parByDifficulty = { calm: [], brisk: [], wild: [] };

const validateBoard = (board, label) => {
  const { difficulty } = board;
  difficultyCounts[difficulty] += 1;
  parByDifficulty[difficulty].push(board.par);

  if (board.crystals.length !== 3) {
    fail(`${label}: ${board.crystals.length} crystals, expected 3`);
  }
  const expectedSources = difficulty === 'wild' ? 2 : 1;
  if (board.sources.length !== expectedSources) {
    fail(`${label}: ${board.sources.length} sources, expected ${expectedSources}`);
  }
  const expectedBlockers =
    difficulty === 'calm' ? null : difficulty === 'brisk' ? 2 : 4;
  if (expectedBlockers !== null && board.blockers.length !== expectedBlockers) {
    fail(`${label}: ${board.blockers.length} blockers, expected ${expectedBlockers}`);
  }
  if (difficulty === 'calm' && board.blockers.length > 1) {
    fail(`${label}: Calm board has ${board.blockers.length} blockers, max 1`);
  }
  const hasSplitter = board.splitter !== undefined;
  if (difficulty === 'calm' && (hasSplitter || board.filters.length > 0)) {
    fail(`${label}: Calm board has a splitter/filter`);
  }
  if (difficulty === 'brisk' && !(hasSplitter !== (board.filters.length > 0))) {
    fail(`${label}: Brisk board needs exactly 1 splitter OR 1 filter`);
  }
  if (difficulty === 'wild') {
    if (!hasSplitter) {
      fail(`${label}: Wild board has no splitter`);
    }
    if (board.filters.length < 1 || board.filters.length > 2) {
      fail(`${label}: Wild board has ${board.filters.length} filters, expected 1-2`);
    }
  }
  // No two pieces share a cell.
  const occupied = new Map();
  const claim = (x, y, what) => {
    const key = `${x},${y}`;
    if (occupied.has(key)) {
      fail(`${label}: ${what} at ${key} overlaps ${occupied.get(key)}`);
    }
    occupied.set(key, what);
    if (x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) {
      fail(`${label}: ${what} at ${key} is off the board`);
    }
  };
  for (const source of board.sources) claim(source.x, source.y, 'source');
  for (const crystal of board.crystals) claim(crystal.x, crystal.y, 'crystal');
  for (const blocker of board.blockers) claim(blocker.x, blocker.y, 'blocker');
  if (board.splitter !== undefined) {
    claim(board.splitter.x, board.splitter.y, 'splitter');
  }
  for (const filter of board.filters) claim(filter.x, filter.y, 'filter');

  const range = PAR_RANGE[difficulty];
  if (board.par === undefined) {
    fail(`${label}: no par stored`);
    return;
  }
  if (board.par < range.min || board.par > range.max) {
    fail(`${label}: par ${board.par} outside ${range.min}-${range.max}`);
  }
  if (board.inventory !== inventoryForPar(board.par)) {
    fail(`${label}: inventory ${board.inventory}, expected ${inventoryForPar(board.par)}`);
  }
  if (board.optimal === undefined || board.optimal.length !== board.par) {
    fail(`${label}: optimal layout has ${board.optimal?.length ?? 0} mirrors, par is ${board.par}`);
    return;
  }
  if (!traceLit(board, board.optimal)) {
    fail(`${label}: optimal layout does not light all 3 crystals`);
  }
  // The stored par must be the solver's answer (or, on Wild, the
  // constructed 5 — see game.ts: no solution at 4 or below plus a
  // working 5-mirror layout proves par 5 exactly).
  const solved = solveBoard(board, 4);
  if (solved !== undefined && solved.par !== board.par) {
    fail(`${label}: stored par ${board.par} but solver says ${solved.par}`);
  }
  if (
    solved === undefined &&
    !(difficulty === 'wild' && board.par === 5)
  ) {
    fail(`${label}: no solver solution at 4 or below, but par is ${board.par}`);
  }
  if (board.optimal.length > CONSTRUCTED_CAP[difficulty] && solved === undefined) {
    fail(`${label}: optimal layout exceeds the constructed cap`);
  }
};

console.log('Generating the 50-day rotation...');
for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
  const date = addDays(EPOCH, cycle);
  const board = generateBoard({ cycle, date, gameNumber: cycle + 1 });
  if (board === undefined) {
    fail(`cycle ${cycle}: no board generated`);
    continue;
  }
  const signature = boardSignature(board);
  if (signatures.has(signature)) {
    fail(`cycle ${cycle}: board repeats an earlier day`);
  }
  signatures.add(signature);
  validateBoard(board, `cycle ${cycle} (${date})`);
  boards.push(board);
}

if (boards.length !== ROTATION_DAYS) {
  fail(`Rotation has ${boards.length} boards, expected ${ROTATION_DAYS}`);
}
if (signatures.size !== ROTATION_DAYS) {
  fail(`Rotation has ${signatures.size} unique boards, expected ${ROTATION_DAYS}`);
}
if (
  difficultyCounts.calm !== 17 ||
  difficultyCounts.brisk !== 17 ||
  difficultyCounts.wild !== 16
) {
  fail(
    `Difficulty split is ${difficultyCounts.calm} calm / ${difficultyCounts.brisk} brisk / ${difficultyCounts.wild} wild, expected 17 / 17 / 16`
  );
}
// Day 51 repeats day 1.
const day51 = addDays(EPOCH, ROTATION_DAYS);
if (!isGameDay(day51) || dayInCycleForDate(day51) !== 0) {
  fail('Day 51 does not wrap to cycle 0');
}

// Write the checked-in rotation file (deterministic: same input, same bytes).
const header = `/**
 * Precomputed 50-day board rotation for Lumen.
 *
 * GENERATED — do not edit by hand. Run \`npm run verify:rotation\` to
 * regenerate and verify. The generator is seeded by cycle, so the file
 * is deterministic: regenerating it produces identical bytes.
 *
 * Runtime never solves: GET /api/today looks the board up by day number
 * (see getRotationBoard below). Each board carries its solver-computed
 * par and one optimal mirror layout; the optimal layout is revealed in
 * the Yesterday panel the day after the board runs.
 */
import type { Board } from './game';
import { dayInCycleForDate, gameNumberForDate } from './game';

export const ROTATION: Board[] = `;
const footer = `;

/**
 * The board for a UTC date: the cycle board, stamped with the date's own
 * game number. Day 51 repeats day 1 exactly (the rotation wraps).
 */
export const getRotationBoard = (date: string): Board => {
  const board = ROTATION[dayInCycleForDate(date)] as Board;
  return { ...board, date, gameNumber: gameNumberForDate(date) };
};
`;
// JSON.stringify drops `splitter: undefined`, but the Board type requires
// the property to be present. Emit a sentinel for it and swap the
// sentinel for the literal `undefined` in the file text.
const body = JSON.stringify(
  boards,
  (key, value) => (key === 'splitter' && value === undefined ? '@@UNDEFINED@@' : value),
  2
).replaceAll('"@@UNDEFINED@@"', 'undefined');
writeFileSync(ROTATION_PATH, `${header}${body}${footer}`);
console.log(`Wrote ${ROTATION_PATH} (${boards.length} boards)`);

// Verify the file on disk: re-import it and re-check every board.
// (Reset the counters first — the report below counts each day once.)
difficultyCounts.calm = 0;
difficultyCounts.brisk = 0;
difficultyCounts.wild = 0;
parByDifficulty.calm = [];
parByDifficulty.brisk = [];
parByDifficulty.wild = [];
const reloaded = await import(
  `${pathToFileURL(ROTATION_PATH).href}?v=${Date.now()}`
);
if (!Array.isArray(reloaded.ROTATION) || reloaded.ROTATION.length !== ROTATION_DAYS) {
  fail('rotation.ts does not export 50 boards');
} else {
  const reloadedSignatures = new Set();
  for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
    const board = reloaded.ROTATION[cycle];
    validateBoard(board, `rotation.ts cycle ${cycle}`);
    const signature = boardSignature(board);
    if (reloadedSignatures.has(signature)) {
      fail(`rotation.ts cycle ${cycle}: board repeats an earlier day`);
    }
    reloadedSignatures.add(signature);
  }
  // The reloaded boards must match the generated ones exactly.
  for (let cycle = 0; cycle < ROTATION_DAYS; cycle++) {
    if (boardSignature(reloaded.ROTATION[cycle]) !== boardSignature(boards[cycle])) {
      fail(`rotation.ts cycle ${cycle}: stored board differs from generated board`);
    }
  }
}

// Report.
console.log('');
console.log('Cycle  Difficulty  Par  Inventory  Optimal mirrors');
for (let cycle = 0; cycle < boards.length; cycle++) {
  const board = boards[cycle];
  console.log(
    `${String(cycle).padStart(5)}  ${board.difficulty.padEnd(10)}  ${String(board.par).padStart(3)}  ${String(board.inventory).padStart(9)}  ${board.optimal?.length ?? 0}`
  );
}
console.log('');
for (const difficulty of ['calm', 'brisk', 'wild']) {
  const pars = parByDifficulty[difficulty];
  const counts = {};
  for (const par of pars) {
    counts[par] = (counts[par] ?? 0) + 1;
  }
  console.log(
    `${difficulty}: ${pars.length} days, par spread ${JSON.stringify(counts)}`
  );
}
console.log(`Distinct boards: ${signatures.size}/${ROTATION_DAYS}`);
if (errors.length > 0) {
  console.error(`\nFAIL: ${errors.length} error(s)`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log('\nPASS: rotation verified — all 50 days solvable, par in range, boards distinct.');
