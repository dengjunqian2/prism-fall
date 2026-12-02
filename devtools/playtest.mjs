// Playwright play-test for Prism Fall: drives the real game in Chromium
// and checks every item in the spec's Testing section.
// Run: node devtools/playtest.mjs   (serve.ts must be running on :8081)
import { chromium } from 'playwright';

const BASE = 'http://localhost:8081';
const results = [];
let failures = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const externalRequests = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('requestfailed', (req) => failedRequests.push(req.url()));
page.on('request', (req) => {
  const url = req.url();
  if (!url.startsWith(BASE) && !url.startsWith('data:')) externalRequests.push(url);
});

await page.goto(`${BASE}/?debug=1&seed=7`);
await page.waitForFunction(() => window.__prism !== undefined);
const prism = (expr) => page.evaluate(expr);

const state = () => prism(`(() => {
  const s = window.__prism.state;
  return { score: s.score, lives: s.lives, streak: s.streak, multiplier: s.multiplier,
    wave: s.wave, caught: s.caught, colour: s.player.colourIndex, x: s.player.x,
    deathReason: s.deathReason, gold: s.goldCaught, over: s.over };
})()`);
const screen = () => prism(`window.__prism.screen()`);

// Title shows on load.
check('title shows on load', (await screen()) === 'title');

// ENTER starts.
await page.keyboard.press('Enter');
await sleep(200);
check('ENTER starts the game', (await screen()) === 'play');

// Freeze natural spawning so the scripted tests are deterministic.
await prism(`(() => { const s = window.__prism.state;
  s.spawnTimer = 9999; s.goldTimer = 9999; s.voidTimer = 9999; s.streamTimer = 9999; })()`);

// Arrow keys move the prism.
const x0 = (await state()).x;
await page.keyboard.down('ArrowLeft');
await sleep(300);
await page.keyboard.up('ArrowLeft');
const x1 = (await state()).x;
check('arrow keys move the prism left', x1 < x0 - 100, `x ${x0.toFixed(0)} -> ${x1.toFixed(0)}`);
await page.keyboard.down('ArrowRight');
await sleep(300);
await page.keyboard.up('ArrowRight');
const x2 = (await state()).x;
check('arrow keys move the prism right', x2 > x1 + 100, `x ${x1.toFixed(0)} -> ${x2.toFixed(0)}`);

// The mouse moves the prism: point at x=200, then park back at centre.
await page.mouse.move(200, 400);
await sleep(700);
const cxAfterMouse = (await state()).x + 58;
check('mouse moves the prism', Math.abs(cxAfterMouse - 200) < 40, `centre ${cxAfterMouse.toFixed(0)}`);
await page.mouse.move(640, 400);
await sleep(700);

// SPACE cycles the colour.
const c0 = (await state()).colour;
await page.keyboard.press('Space');
await sleep(100);
const c1 = (await state()).colour;
check('SPACE cycles the colour', c1 === (c0 + 1) % 4, `${c0} -> ${c1}`);

// M toggles mute.
const muted0 = await prism(`window.__prism.muted()`);
await page.keyboard.press('KeyM');
await sleep(100);
const muted1 = await prism(`window.__prism.muted()`);
check('M toggles mute', muted1 !== muted0, `${muted0} -> ${muted1}`);
await page.keyboard.press('KeyM');

async function prismCentre() {
  const s = await state();
  return s.x + 58;
}

/** Spawn a shard just above the prism so it resolves within ~0.2 s. `dx` offsets it from dead centre:
 * 15 px is inside the triangle high up (no PERFECT, no CLOSE), 0 px is dead centre (PERFECT). */
async function spawnAbove(kind, colour, speed = 600, dx = 15) {
  const cx = await prismCentre();
  await prism(`window.__prism.spawn(${kind}, ${colour}, ${cx + dx}, 690, ${speed})`);
}

async function waitFor(predicate, timeout = 5000, label = '') {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await predicate()) return true;
    await sleep(50);
  }
  return false;
}

// A matching catch scores 10 and raises the streak (spawned off-centre so no PERFECT bonus).
await prism(`window.__prism.setColour(0)`);
const before = await state();
await spawnAbove(0, 0);
const caughtOk = await waitFor(async () => (await state()).caught === before.caught + 1, 5000);
const after = await state();
check('matching catch scores 10 and raises streak',
  caughtOk && after.score === before.score + 10 && after.streak === before.streak + 1,
  `score ${before.score} -> ${after.score}, streak ${before.streak} -> ${after.streak}`);

// A dead-centre catch pays the PERFECT bonus of 5 on top.
{
  const b = await state();
  await spawnAbove(0, 0, 600, 0);
  const ok = await waitFor(async () => (await state()).caught === b.caught + 1, 5000);
  const a = await state();
  check('dead-centre catch pays PERFECT +5', ok && a.score === b.score + 15, `score ${b.score} -> ${a.score}`);
}

// A wrong-colour catch costs one life with the reason shown.
async function expectLifeLoss(reason, spawnFn, label) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await prism(`window.__prism.setLives(3)`);
    await sleep(1200); // let the 1 s grace period expire
    const b = await state();
    await spawnFn();
    const ok = await waitFor(async () => {
      const s = await state();
      return s.lives === b.lives - 1 && s.deathReason === reason;
    }, 3000);
    const a = await state();
    if (ok) {
      check(label, true, `lives ${b.lives} -> ${a.lives}, reason ${a.deathReason}`);
      return true;
    }
  }
  const a = await state();
  check(label, false, `lives ${a.lives}, reason ${a.deathReason}`);
  return false;
}
await expectLifeLoss('WRONG COLOUR', () => spawnAbove(0, 1), 'wrong-colour catch costs a life, reason shown');

// A gold catch pays 50.
{
  const b = await state();
  await spawnAbove(1, -1);
  const ok = await waitFor(async () => (await state()).caught === b.caught + 1, 5000);
  const a = await state();
  check('gold catch pays 50', ok && a.score === b.score + 50, `score ${b.score} -> ${a.score}`);
}

// A void catch costs one life with the reason shown.
await expectLifeLoss('VOID SHARD', () => spawnAbove(2, -1), 'void catch costs a life, reason shown');

// A matching shard reaching the floor costs one life with the reason shown.
{
  let ok = false;
  for (let attempt = 1; attempt <= 3 && !ok; attempt += 1) {
    await prism(`window.__prism.setLives(3)`);
    await sleep(1200);
    await prism(`window.__prism.setColour(0)`);
    const b = await state();
    // Far from the prism, near the floor: it can only be missed.
    await prism(`window.__prism.spawn(0, 0, 40, 700, 300)`);
    ok = await waitFor(async () => {
      const s = await state();
      return s.lives === b.lives - 1 && s.deathReason === 'MISSED';
    }, 5000);
  }
  const a = await state();
  check('matching shard on the floor costs a life, reason shown', ok, `lives ${a.lives}, reason ${a.deathReason}`);
}

// The wave rises after 20 catches.
{
  await prism(`window.__prism.setLives(99)`);
  await prism(`window.__prism.setColour(0)`);
  const b = await state();
  const target = b.caught + 20;
  let done = false;
  for (let i = 0; i < 30 && !done; i += 1) {
    await spawnAbove(0, 0, 800);
    done = await waitFor(async () => (await state()).caught >= target, 2000);
  }
  const a = await state();
  check('wave rises after 20 catches', a.wave >= 2 && a.caught >= target, `caught ${a.caught}, wave ${a.wave}`);
}

// P pauses and resumes.
await page.keyboard.press('KeyP');
await sleep(150);
check('P pauses', (await screen()) === 'paused');
await page.keyboard.press('KeyP');
await sleep(150);
check('P resumes', (await screen()) === 'play');

// Game over at zero lives shows the final score; R restarts instantly with a clean state.
{
  await prism(`window.__prism.setLives(1)`);
  await sleep(1200);
  const b = await state();
  await spawnAbove(0, 1);
  const over = await waitFor(async () => (await screen()) === 'over', 5000);
  const a = await state();
  check('game over at zero lives', over && a.over && a.score === b.score,
    `screen ${await screen()}, score ${a.score}`);
  await page.keyboard.press('KeyR');
  await sleep(200);
  const r = await state();
  check('R restarts instantly with a clean state',
    (await screen()) === 'play' && r.score === 0 && r.lives === 3 && r.wave === 1,
    `screen ${await screen()}, score ${r.score}, lives ${r.lives}, wave ${r.wave}`);
}

check('no console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
check('no page errors', pageErrors.length === 0, pageErrors.join(' | '));
check('no failed requests', failedRequests.length === 0, failedRequests.join(' | '));
check('no external requests', externalRequests.length === 0, externalRequests.join(' | '));

await browser.close();
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed`);
process.exit(failures === 0 ? 0 : 1);
