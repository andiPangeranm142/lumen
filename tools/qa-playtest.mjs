/**
 * Independent QA browser playtest for LUMEN (entry #4).
 * Runs against tools/playtest-server.mjs on FAKE_DATE=2026-12-06 (Game #1,
 * Calm, par 2). If no playtest server is already listening on the web
 * port, this script starts one itself (with its own fake-date file) and
 * stops it at the end.
 *
 * Scenario A plays Game #1 (2026-12-06) as the stub's DemoPlayer:
 * place / rotate / remove a mirror, finish with the optimal layout
 * (perfect), share, and check the community panels.
 * Scenario B advances to Game #2 (2026-12-07) and finishes with the
 * optimal layout plus one harmless extra mirror (non-perfect).
 * Scenario C opens a practice board, places a mirror, and returns.
 * Scenario D checks the 1280px desktop layout.
 * Scenario E asserts the built dist contains no subscribe button and no
 * Reddit theming (checked on the files, not just the live DOM).
 * Shots + results go to ../playtest/shots-qa/
 * (override with $LUMEN_QA_SHOTS).
 *
 * Usage:
 *   npm run build
 *   node tools/qa-playtest.mjs
 *
 * Known local-only artifact (NOT an app bug): clicking "Bend the light"
 * on the splash calls requestExpandedMode, which needs the Reddit
 * runtime; outside Reddit it throws `ReferenceError: devvit is not
 * defined`. Check A6 tolerates exactly that one error and records it;
 * anything else still fails. The live Reddit playtest (parent, browser)
 * must confirm the button works there.
 */
import { spawn } from 'node:child_process';
import { register } from 'node:module';
import { createRequire } from 'node:module';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

register('../src/shared/test-loader.ts', import.meta.url);

const { traceBoard, isLegalMirrorCell } = await import('../src/shared/game.ts');
const { getRotationBoard } = await import('../src/shared/rotation.ts');

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = join(HERE, '..');
const FAKE_DATE_FILE =
  process.env.LUMEN_FAKE_DATE_FILE ?? '/tmp/lumen-qa-date.txt';
const setFakeDate = (date) => {
  writeFileSync(FAKE_DATE_FILE, `${date}\n`);
};

const KNOWN_LOCAL_ONLY_PAGE_ERROR = 'ReferenceError: devvit is not defined';
const isKnownLocalOnly = (message) =>
  message.includes(KNOWN_LOCAL_ONLY_PAGE_ERROR);

const require = createRequire(import.meta.url);
const PLAYWRIGHT_CANDIDATES = [
  process.env.PLAYWRIGHT_MODULE,
  'playwright',
  '/home/hatch/workspace/codegeist/video-recorder/node_modules/playwright',
].filter((candidate) => candidate !== undefined && candidate !== '');
let chromium = null;
let playwrightError = null;
for (const candidate of PLAYWRIGHT_CANDIDATES) {
  try {
    ({ chromium } = require(candidate));
    break;
  } catch (error) {
    playwrightError = error;
  }
}
if (chromium === null) {
  throw new Error(
    `Playwright not found (tried ${PLAYWRIGHT_CANDIDATES.join(', ')}). Install it or set PLAYWRIGHT_MODULE. Last error: ${String(playwrightError?.message ?? playwrightError)}`
  );
}

const WEB = process.env.LUMEN_QA_WEB ?? 'http://127.0.0.1:8947';
const API_ORIGIN = process.env.LUMEN_QA_API ?? 'http://127.0.0.1:8948';
const SHOTS =
  process.env.LUMEN_QA_SHOTS ??
  join(HERE, '..', '..', 'playtest', 'shots-qa');
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const newTrackedContext = async (browser, width, height) => {
  const context = await browser.newContext({ viewport: { width, height } });
  const errors = { console: [], page: [], failedReq: [], externalReq: [] };
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.console.push(m.text());
  });
  page.on('pageerror', (e) => errors.page.push(String(e)));
  page.on('requestfailed', (r) =>
    errors.failedReq.push(`${r.url()} :: ${r.failure()?.errorText}`)
  );
  page.on('request', (r) => {
    const u = r.url();
    if (
      !u.startsWith(WEB) &&
      !u.startsWith(API_ORIGIN) &&
      !u.startsWith('data:') &&
      !u.startsWith('blob:')
    ) {
      errors.externalReq.push(u);
    }
  });
  return { context, page, errors };
};

const overflow = async (page) =>
  page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    bodyScrollW: document.body ? document.body.scrollWidth : 0,
  }));

/** Board cell button at (x, y): buttons render in y-major order. */
const cell = (page, x, y) =>
  page.locator('div[role="group"] button').nth(y * 6 + x);

/** A mirror cell that no beam traverses (harmless extra mirror). */
const harmlessExtraCell = (board, optimal) => {
  const traced = traceBoard(board, optimal);
  const traversed = new Set();
  for (const segment of traced.segments) {
    traversed.add(`${segment.x1},${segment.y1}`);
    traversed.add(`${segment.x2},${segment.y2}`);
  }
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      if (
        isLegalMirrorCell(board, x, y) &&
        !optimal.some((m) => m.x === x && m.y === y) &&
        !traversed.has(`${x},${y}`)
      ) {
        return { x, y };
      }
    }
  }
  return undefined;
};

const webUp = async () => {
  try {
    const res = await fetch(`${WEB}/`);
    return res.ok;
  } catch {
    return false;
  }
};

let ownedServer = null;
if (!(await webUp())) {
  console.log('Starting the playtest server for QA...');
  setFakeDate('2026-12-06');
  ownedServer = spawn('node', [join(HERE, 'playtest-server.mjs')], {
    env: {
      ...process.env,
      LUMEN_FAKE_DATE_FILE: FAKE_DATE_FILE,
    },
    stdio: 'inherit',
  });
  const deadline = Date.now() + 30000;
  while (!(await webUp())) {
    if (Date.now() > deadline) {
      throw new Error('Playtest server did not become ready in 30s');
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });

try {
  // ============ Scenario A: 390px, Game #1, perfect finish ================
  {
    setFakeDate('2026-12-06');
    const board1 = getRotationBoard('2026-12-06');
    const optimal1 = board1.optimal ?? [];
    const { context, page, errors } = await newTrackedContext(
      browser,
      390,
      844
    );
    await page.goto(`${WEB}/`, { waitUntil: 'domcontentloaded' });
    await page
      .waitForFunction(() => document.body.innerText.includes('DAY #1'), {
        timeout: 15000,
      })
      .catch(() => console.log('  (splash day line did not appear in 15s)'));
    const splashText = await page.evaluate(() => document.body.innerText);
    check('A1 splash shows Lumen', /Lumen/i.test(splashText));
    check('A2 splash shows Day #1', /DAY #1/i.test(splashText));
    check('A3 splash shows Calm difficulty', /Calm/i.test(splashText));
    check(
      'A4 splash shows date Dec 6',
      /Dec 6|December 6|2026-12-06/.test(splashText),
      splashText.split('\n').slice(0, 8).join(' | ')
    );
    const ov1 = await overflow(page);
    check(
      'A5 splash no horizontal overflow @390',
      ov1.scrollW <= ov1.clientW,
      JSON.stringify(ov1)
    );
    await page.screenshot({ path: `${SHOTS}/qa-01-splash-390.png` });

    const playBtn = page.locator('button', { hasText: /Bend the light/i });
    check('A6a splash play button present', (await playBtn.count()) === 1);
    await playBtn
      .click()
      .catch((e) =>
        console.log('  (splash button click threw: ' + e.message.split('\n')[0] + ')')
      );
    await page.waitForTimeout(1200);
    const unexpectedPageErrors = errors.page.filter(
      (message) => !isKnownLocalOnly(message)
    );
    if (errors.page.some(isKnownLocalOnly)) {
      console.log(
        `  (KNOWN LOCAL-ONLY artifact: "${KNOWN_LOCAL_ONLY_PAGE_ERROR}" — requestExpandedMode needs the Reddit runtime; must be confirmed on Reddit)`
      );
    }
    check(
      'A6 splash play button: no unexpected page error',
      unexpectedPageErrors.length === 0,
      JSON.stringify(unexpectedPageErrors)
    );

    await page.goto(`${WEB}/game.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div[role="group"]', { timeout: 15000 });
    await page.waitForTimeout(800);
    let t = await page.evaluate(() => document.body.innerText);
    const initialLit = traceBoard(board1, []).litCrystals.filter(Boolean).length;
    const boardLabel = await page
      .locator('div[role="group"]')
      .getAttribute('aria-label');
    check(
      `A7 board shows ${initialLit} of 3 crystals lit at load`,
      boardLabel === `Light board, ${initialLit} of 3 crystals lit`,
      boardLabel ?? ''
    );
    check(
      'A8 header shows Day #1 · Calm',
      /Day #1/i.test(t) && /Calm/i.test(t)
    );
    check(
      'A9 tray shows 5 mirrors left (par 2 + 2)',
      /5 mirrors left/i.test(t),
      t.split('\n').filter((l) => /mirror/i.test(l)).slice(0, 3).join(' | ')
    );
    const howto = page.locator('div[role="dialog"][aria-label="How to play"]');
    check('A10 how-to overlay on first visit', (await howto.count()) === 1);
    await page
      .locator('div[role="dialog"] button', { hasText: 'Start bending' })
      .click();
    await page.waitForTimeout(400);
    check(
      'A11 how-to dismisses',
      (await page.locator('div[role="dialog"][aria-label="How to play"]').count()) === 0
    );

    // Place / rotate / remove on the first optimal mirror cell.
    const first = optimal1[0];
    const finishBtn = page.locator('button', { hasText: 'Light it up' });
    check(
      'A12 finish disabled before all crystals lit',
      await finishBtn.isDisabled()
    );
    await cell(page, first.x, first.y).click();
    await page.waitForTimeout(500);
    const beamLines = await page
      .locator('div[role="group"] svg[viewBox="0 0 600 600"] line')
      .count();
    check(
      'A13 placing a mirror draws the beam',
      beamLines > 0,
      `lines=${beamLines}`
    );
    const mirrorLabel = await cell(page, first.x, first.y).getAttribute(
      'aria-label'
    );
    check(
      'A14 placed mirror reads "Mirror /"',
      mirrorLabel !== null && mirrorLabel.startsWith('Mirror /'),
      mirrorLabel ?? ''
    );
    await cell(page, first.x, first.y).click();
    await page.waitForTimeout(400);
    const rotatedLabel = await cell(page, first.x, first.y).getAttribute(
      'aria-label'
    );
    check(
      'A15 tapping a mirror rotates it to "\\"',
      rotatedLabel !== null && rotatedLabel.startsWith('Mirror \\'),
      rotatedLabel ?? ''
    );
    await cell(page, first.x, first.y).click();
    await page.waitForTimeout(400);
    const backLabel = await cell(page, first.x, first.y).getAttribute(
      'aria-label'
    );
    check(
      'A16 tapping again rotates back to "/"',
      backLabel !== null && backLabel.startsWith('Mirror /'),
      backLabel ?? ''
    );

    // Illegal cell: a crystal refuses a mirror and nothing is placed.
    // (The refusal message goes to the Devvit toast, which has no surface
    // outside Reddit — the shake + unchanged cell are the visible proof.)
    const crystal = board1.crystals[0];
    await cell(page, crystal.x, crystal.y).click();
    await page.waitForTimeout(400);
    const crystalLabel = await cell(page, crystal.x, crystal.y).getAttribute(
      'aria-label'
    );
    check(
      'A17 crystal cell refuses a mirror (still a crystal, no mirror)',
      crystalLabel !== null && crystalLabel.startsWith('Crystal'),
      crystalLabel ?? ''
    );
    t = await page.evaluate(() => document.body.innerText);
    check(
      'A18 mirror count unchanged after illegal tap',
      /4 mirrors left/i.test(t),
      t.split('\n').filter((l) => /mirror/i.test(l)).slice(0, 3).join(' | ')
    );

    // Remove mode takes the mirror back off.
    await page.locator('button', { hasText: /^Remove$/ }).click();
    await page.waitForTimeout(300);
    await cell(page, first.x, first.y).click();
    await page.waitForTimeout(400);
    const removedLabel = await cell(page, first.x, first.y).getAttribute(
      'aria-label'
    );
    check(
      'A19 remove mode clears the mirror',
      removedLabel !== null && removedLabel.startsWith('Empty cell'),
      removedLabel ?? ''
    );
    t = await page.evaluate(() => document.body.innerText);
    check('A20 mirror returns to the tray', /5 mirrors left/i.test(t));

    // Solve with the optimal layout: all 3 crystals light, finish enables.
    for (const mirror of optimal1) {
      await cell(page, mirror.x, mirror.y).click();
      await page.waitForTimeout(250);
      if (mirror.orientation === '\\') {
        await cell(page, mirror.x, mirror.y).click();
        await page.waitForTimeout(250);
      }
    }
    await page.waitForTimeout(600);
    const solvedLabel = await page
      .locator('div[role="group"]')
      .getAttribute('aria-label');
    check(
      'A21 all 3 crystals lit',
      solvedLabel === 'Light board, 3 of 3 crystals lit',
      solvedLabel ?? ''
    );
    t = await page.evaluate(() => document.body.innerText);
    check('A22 finish enabled once all lit', await finishBtn.isEnabled());
    await page.screenshot({ path: `${SHOTS}/qa-02-board-solved-390.png` });

    await finishBtn.click();
    await page
      .waitForFunction(
        () =>
          document.body.innerText.includes('ALL 3 CRYSTALS LIT') ||
          document.body.innerText.includes('PERFECT'),
        { timeout: 10000 }
      );
    await page.waitForTimeout(800);
    t = await page.evaluate(() => document.body.innerText);
    check('A23 result screen shows PERFECT', /PERFECT/i.test(t));
    const scoreMatch = t.match(/(\d{3})\s*\/\s*450/);
    check(
      'A24 result score is 440+ of 450 (perfect, fast finish)',
      scoreMatch !== null && Number(scoreMatch[1]) >= 440,
      scoreMatch?.[0] ?? t.split('\n').filter((l) => /score/i.test(l)).slice(0, 3).join(' | ')
    );
    check('A25 result shows 2 mirrors used', /2 mirrors/i.test(t));
    check('A26 result shows streak 1', /Streak[^0-9]*1\b/i.test(t));
    check('A27 countdown to next board present', /Next board in/i.test(t));
    const ov3 = await overflow(page);
    check(
      'A28 result no horizontal overflow @390',
      ov3.scrollW <= ov3.clientW,
      JSON.stringify(ov3)
    );
    await page.screenshot({ path: `${SHOTS}/qa-03-result-390.png` });

    // Share to the pinned discussion comment.
    const shareBtn = page.locator('button', { hasText: /Share your result/i });
    await shareBtn.click();
    await page.waitForTimeout(1500);
    t = await page.evaluate(() => document.body.innerText);
    check(
      'A29 share succeeds (shared state)',
      /Shared to the discussion/i.test(t),
      'see screenshot'
    );
    const subBtn = page.locator('button', { hasText: /Subscribe/i });
    check(
      'A30 no Subscribe button anywhere in the game',
      (await subBtn.count()) === 0,
      'Subscribe button still present'
    );
    const subText = await page.evaluate(() => document.body.innerText);
    check(
      'A31 no "subscribe" text anywhere on the page',
      !/subscribe/i.test(subText)
    );
    await page.screenshot({ path: `${SHOTS}/qa-04-result-shared-390.png` });

    // Community panels.
    const community = page.locator('section[aria-label="Community"]');
    await community.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    t = await page.evaluate(() => document.body.innerText);
    check('A32 leaderboard shows the DemoPlayer row', /DemoPlayer/.test(t));
    const streaksTab = page.locator('button[role="tab"]', { hasText: 'Streaks' });
    await streaksTab.click();
    await page.waitForTimeout(1200);
    t = await page.evaluate(() => document.body.innerText);
    check('A33 streaks tab loads', /Streak/i.test(t));
    const dailyTab = page.locator('button[role="tab"]', { hasText: 'Leaderboard' });
    await dailyTab.click();
    await page.waitForTimeout(1200);
    await dailyTab.click(); // re-click active tab — must NOT freeze
    await page.waitForTimeout(1500);
    t = await page.evaluate(() => document.body.innerText);
    check(
      'A34 re-click active Leaderboard tab does not freeze panel',
      /DemoPlayer/.test(t) && !/Loading/i.test(t)
    );
    await page.screenshot({ path: `${SHOTS}/qa-05-leaderboard-390.png` });

    const yesterday = page.locator('button[role="tab"]', { hasText: 'Yesterday' });
    await yesterday.click();
    await page.waitForTimeout(1200);
    t = await page.evaluate(() => document.body.innerText);
    check(
      'A35 yesterday day-1 empty state honest',
      /No yesterday yet|first board/i.test(t),
      t.split('\n').filter((l) => /yesterday/i.test(l)).slice(0, 3).join(' | ')
    );
    const statsTab = page.locator('button[role="tab"]', { hasText: 'Stats' });
    await statsTab.click();
    await page.waitForTimeout(1200);
    t = await page.evaluate(() => document.body.innerText);
    check('A36 stats panel shows 1 game played', /1/.test(t) && /Games played|played/i.test(t));
    const lightLog = page.locator('section[aria-label="Light log"]');
    check('A37 light log present', (await lightLog.count()) === 1);
    const logText = await lightLog.innerText().catch(() => '');
    check(
      'A38 light log shows today\'s solve',
      /2 mirrors|DemoPlayer|Someone/i.test(logText),
      logText.split('\n').slice(0, 3).join(' | ')
    );
    const mood = await page.locator('text=/Quiet|Bright|Glowing/i').count();
    check('A39 board mood label present', mood > 0);

    check(
      'A40 zero console errors (scenario A)',
      errors.console.length === 0,
      JSON.stringify(errors.console.slice(0, 3))
    );
    check(
      'A41 zero unexpected page errors (scenario A)',
      errors.page.filter((message) => !isKnownLocalOnly(message)).length === 0,
      JSON.stringify(errors.page.slice(0, 3))
    );
    check(
      'A42 zero failed requests (scenario A)',
      errors.failedReq.length === 0,
      JSON.stringify(errors.failedReq.slice(0, 3))
    );
    check(
      'A43 zero external requests (scenario A)',
      errors.externalReq.length === 0,
      JSON.stringify(errors.externalReq.slice(0, 3))
    );
    await context.close();
  }

  // ============ Scenario B: Game #2, non-perfect finish ==================
  {
    setFakeDate('2026-12-07');
    const board2 = getRotationBoard('2026-12-07');
    const optimal2 = board2.optimal ?? [];
    const extra = harmlessExtraCell(board2, optimal2);
    check('B0 harmless extra cell exists for Game #2', extra !== undefined);
    const { context, page, errors } = await newTrackedContext(
      browser,
      390,
      844
    );
    await page.goto(`${WEB}/game.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div[role="group"]', { timeout: 15000 });
    await page.waitForTimeout(800);
    let t = await page.evaluate(() => document.body.innerText);
    check('B1 Game #2 board loads', /Day #2/i.test(t));
    // Fresh browser context = fresh localStorage, so the first-visit
    // how-to legitimately appears again — dismiss it and continue.
    const howtoB = page.locator('div[role="dialog"] button', {
      hasText: 'Start bending',
    });
    if ((await howtoB.count()) === 1) {
      await howtoB.click();
      await page.waitForTimeout(400);
    }
    check(
      'B2 how-to dismissed on day 2',
      (await page.locator('div[role="dialog"][aria-label="How to play"]').count()) === 0
    );
    for (const mirror of optimal2) {
      await cell(page, mirror.x, mirror.y).click();
      await page.waitForTimeout(250);
      if (mirror.orientation === '\\') {
        await cell(page, mirror.x, mirror.y).click();
        await page.waitForTimeout(250);
      }
    }
    if (extra !== undefined) {
      await cell(page, extra.x, extra.y).click();
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(600);
    const solvedLabelB = await page
      .locator('div[role="group"]')
      .getAttribute('aria-label');
    check(
      'B3 all 3 crystals lit with the extra mirror',
      solvedLabelB === 'Light board, 3 of 3 crystals lit',
      solvedLabelB ?? ''
    );
    t = await page.evaluate(() => document.body.innerText);
    const finishBtn = page.locator('button', { hasText: 'Light it up' });
    await finishBtn.click();
    await page.waitForFunction(
      () => document.body.innerText.includes('ALL 3 CRYSTALS LIT'),
      { timeout: 10000 }
    );
    await page.waitForTimeout(800);
    t = await page.evaluate(() => document.body.innerText);
    check(
      'B4 non-perfect finish shows ALL 3 CRYSTALS LIT, not PERFECT',
      /ALL 3 CRYSTALS LIT/i.test(t) && !/PERFECT/i.test(t)
    );
    const scoreMatch = t.match(/(\d{3})\s*\/\s*450/);
    check(
      'B5 non-perfect score is below 450',
      scoreMatch !== null && Number(scoreMatch[1]) < 450,
      scoreMatch?.[0] ?? ''
    );
    check(
      'B6 result shows par + 1 mirrors used',
      new RegExp(`${(board2.par ?? 0) + 1} mirrors`).test(t),
      t.split('\n').filter((l) => /mirror/i.test(l)).slice(0, 4).join(' | ')
    );
    check(
      'B7 zero console errors (scenario B)',
      errors.console.length === 0,
      JSON.stringify(errors.console.slice(0, 3))
    );
    check(
      'B8 zero page errors (scenario B)',
      errors.page.length === 0,
      JSON.stringify(errors.page.slice(0, 3))
    );
    await page.screenshot({ path: `${SHOTS}/qa-06-nonperfect-390.png` });
    await context.close();
  }

  // ============ Scenario C: practice mode =================================
  {
    // Day 2 is already played for DemoPlayer, so the game opens on the
    // already-played result screen — its "Practice board" button is the
    // practice entry point on a played day (the bottom warm-up link only
    // shows on an unplayed day).
    const { context, page, errors } = await newTrackedContext(
      browser,
      390,
      844
    );
    await page.goto(`${WEB}/game.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div[role="group"]', { timeout: 15000 });
    await page.waitForTimeout(800);
    // Fresh context again: dismiss the first-visit how-to before touching
    // anything behind it.
    const howtoC = page.locator('div[role="dialog"] button', {
      hasText: 'Start bending',
    });
    if ((await howtoC.count()) === 1) {
      await howtoC.click();
      await page.waitForTimeout(400);
    }
    const warmUp = page.locator('button', { hasText: 'Practice board' });
    check('C1 practice button present on the played day', (await warmUp.count()) === 1);
    await warmUp.click();
    await page.waitForTimeout(1200);
    let t = await page.evaluate(() => document.body.innerText);
    check('C2 practice board loads', /Practice/i.test(t));
    check(
      'C3 practice board has no finish button',
      (await page.locator('button', { hasText: 'Light it up' }).count()) === 0
    );
    // Place one mirror on the practice board: the beam must appear.
    const emptyCell = page.locator('button[aria-label^="Empty cell"]').first();
    check('C4 practice board has empty cells', (await emptyCell.count()) === 1);
    await emptyCell.click();
    await page.waitForTimeout(500);
    const beamLines = await page.locator('div[role="group"] svg[viewBox="0 0 600 600"] line').count();
    check('C5 placing a mirror draws the beam in practice', beamLines > 0, `lines=${beamLines}`);
    const backBtn = page.locator('button', { hasText: /Back to today/i });
    check('C6 back-to-today button present', (await backBtn.count()) === 1);
    await backBtn.click();
    await page.waitForTimeout(800);
    t = await page.evaluate(() => document.body.innerText);
    check('C7 back to today\'s board', /Day #2/i.test(t));
    check(
      'C8 zero console errors (scenario C)',
      errors.console.length === 0,
      JSON.stringify(errors.console.slice(0, 3))
    );
    check(
      'C9 zero page errors (scenario C)',
      errors.page.length === 0,
      JSON.stringify(errors.page.slice(0, 3))
    );
    await page.screenshot({ path: `${SHOTS}/qa-07-practice-390.png` });
    await context.close();
  }

  // ============ Scenario D: 1280px desktop ================================
  {
    setFakeDate('2026-12-06');
    const { context, page, errors } = await newTrackedContext(
      browser,
      1280,
      800
    );
    await page.goto(`${WEB}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1200);
    const ovS = await overflow(page);
    check('D1 splash no overflow @1280', ovS.scrollW <= ovS.clientW, JSON.stringify(ovS));
    await page.goto(`${WEB}/game.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div[role="group"]', { timeout: 15000 });
    await page.waitForTimeout(800);
    const ovG = await overflow(page);
    check('D2 game no overflow @1280', ovG.scrollW <= ovG.clientW, JSON.stringify(ovG));
    // The game column is the max-w-[560px] root div, not <main> (which
    // spans the viewport); measure that.
    const appWidth = await page.evaluate(() => {
      const column = document.querySelector('#root > div');
      return column ? Math.round(column.getBoundingClientRect().width) : -1;
    });
    check(
      'D3 game column constrained (<= ~700px) @1280',
      appWidth > 0 && appWidth <= 700,
      `column width=${appWidth}px`
    );
    check(
      'D4 zero console errors @1280',
      errors.console.length === 0,
      JSON.stringify(errors.console.slice(0, 3))
    );
    check(
      'D5 zero page errors @1280',
      errors.page.length === 0,
      JSON.stringify(errors.page.slice(0, 3))
    );
    await page.screenshot({ path: `${SHOTS}/qa-08-board-1280.png` });
    await context.close();
  }

  // ============ Scenario E: built dist has no subscribe / Reddit theme ====
  {
    const distFiles = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
          walk(full);
        } else {
          distFiles.push(full);
        }
      }
    };
    const distDir = join(APP_DIR, 'dist', 'client');
    check('E0 dist/client exists (run npm run build first)', existsSync(distDir));
    if (existsSync(distDir)) {
      walk(distDir);
      // Scope to OUR entry bundles only: jsx-runtime.js is the vendored
      // Devvit web-client runtime (it legitimately contains the SDK's
      // subscribeToCurrentSubreddit / subreddit API surface), and .map
      // files are debug artifacts. Word boundaries, so the avatar URL
      // field "snoovatar" does not trip the "Snoo" check.
      const appFiles = distFiles.filter(
        (file) =>
          !file.includes('jsx-runtime') && !file.endsWith('.map') && !file.endsWith('.woff') && !file.endsWith('.woff2')
      );
      const distText = appFiles
        .map((file) => readFileSync(file, 'utf8'))
        .join('\n');
      check(
        'E1 no "subscribe" in our built bundles',
        !/\bsubscribe\b/i.test(distText),
        `${appFiles.length} files scanned`
      );
      check('E2 no "Snoo" in our built bundles', !/\bSnoo\b/i.test(distText));
      check('E3 no "karma" in our built bundles', !/\bkarma\b/i.test(distText));
      check(
        'E4 no "subreddit" in our built bundles',
        !/\bsubreddit\b/i.test(distText)
      );
    }
  }
} finally {
  await browser.close();
  if (ownedServer !== null) {
    ownedServer.kill();
  }
}

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
console.log(`\n==== QA PLAYTEST SUMMARY: ${passed}/${results.length} pass ====`);
if (failed.length) {
  console.log('FAILED:');
  failed.forEach((f) => console.log(` - ${f.name} — ${f.detail}`));
}
writeFileSync(join(SHOTS, 'playtest-results.json'), JSON.stringify(results, null, 2));
process.exitCode = failed.length === 0 ? 0 : 1;
