// 60-second live auto-play soak for Prism Fall: a decent autopilot steers
// with the mouse and cycles colours with SPACE. Reports the wave reached,
// shards caught, gold spawn times and any errors.
// Run: node devtools/soak.mjs   (serve.ts must be running on :8081)
import { chromium } from 'playwright';

const BASE = 'http://localhost:8081';
const DURATION_MS = 60000;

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
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('requestfailed', (req) => failedRequests.push(req.url()));

await page.goto(`${BASE}/?debug=1&seed=11`);
await page.waitForFunction(() => window.__prism !== undefined);
await page.keyboard.press('Enter');
await sleep(200);

const readState = () => page.evaluate(`(() => {
  const s = window.__prism.state;
  const shards = s.shards.filter((sh) => sh.active).map((sh) => ({
    kind: sh.kind, colour: sh.colourIndex, x: sh.x, y: sh.y,
  }));
  return { score: s.score, lives: s.lives, wave: s.wave, caught: s.caught,
    colour: s.player.colourIndex, cx: s.player.x + 58, gold: s.goldCaught,
    deathReason: s.deathReason,
    screen: window.__prism.screen(), shards };
})()`);

let goldSpawnTimes = [];
let seenGoldKeys = new Set();
let deaths = 0;
let restarts = 0;
let lastLives = 3;
let lifeLosses = [];
// Sticky target: commit to one shard until it is caught or lands, so the
// prism does not ping-pong between two falling shards and catch neither.
let committed = null;
const started = Date.now();
let mouseX = 640;
await page.mouse.move(mouseX, 400);

while (Date.now() - started < DURATION_MS) {
  const s = await readState();
  const nowSec = (Date.now() - started) / 1000;
  if (s.screen === 'over') {
    deaths += 1;
    restarts += 1;
    console.log(`game over at ${nowSec.toFixed(1)}s, score ${s.score}, wave ${s.wave}, caught ${s.caught}`);
    await page.keyboard.press('KeyR');
    await sleep(200);
    lastLives = 3;
    mouseX = 640;
    await page.mouse.move(mouseX, 400);
    continue;
  }
  if (s.lives < lastLives) {
    lifeLosses.push({ t: Number(nowSec.toFixed(1)), reason: s.deathReason, lives: s.lives, caught: s.caught, wave: s.wave });
    console.log(`life lost at ${nowSec.toFixed(1)}s: ${s.deathReason}, lives ${lastLives} -> ${s.lives}, caught ${s.caught}, wave ${s.wave}`);
  }
  lastLives = s.lives;
  // Track gold spawns: a gold shard newly seen near the top, keyed by its
  // x bucket while it is on screen.
  const goldKeys = new Set();
  for (const sh of s.shards) {
    if (sh.kind === 1) {
      const key = `${Math.round(sh.x / 40)}`;
      goldKeys.add(key);
      if (!seenGoldKeys.has(key) && sh.y < 80) goldSpawnTimes.push(Number(nowSec.toFixed(1)));
    }
  }
  seenGoldKeys = goldKeys;

  // Danger first: a void or wrong-colour shard about to land on the prism.
  let danger = null;
  for (const sh of s.shards) {
    const bad = sh.kind === 2 || (sh.kind === 0 && sh.colour !== s.colour);
    if (bad && sh.y > 700 && sh.y < 780 && Math.abs(sh.x - s.cx) < 50) {
      if (!danger || sh.y > danger.y) danger = sh;
    }
  }
  if (danger) {
    committed = null;
    mouseX = danger.x < s.cx ? Math.min(1220, s.cx + 180) : Math.max(60, s.cx - 180);
    await page.mouse.move(mouseX, 400);
    await sleep(50);
    continue;
  }
  // The committed shard, if it is still falling.
  let target = null;
  if (committed) {
    target = s.shards.find((sh) => sh.kind === committed.kind && sh.colour === committed.colour && Math.abs(sh.x - committed.x) < 2) ?? null;
    if (!target) committed = null;
  }
  if (!target) {
    // Commit to the catchable shard (matching colour, or gold) that is
    // lowest, preferring near ones — a cross-field chase strands others.
    let targetScore = -Infinity;
    for (const sh of s.shards) {
      if (sh.kind === 1 || (sh.kind === 0 && sh.colour === s.colour)) {
        const score = sh.y - 0.35 * Math.abs(sh.x - s.cx);
        if (score > targetScore) {
          targetScore = score;
          target = sh;
        }
      }
    }
    if (target) committed = { kind: target.kind, colour: target.colour, x: target.x };
  }
  if (target) {
    mouseX = Math.max(60, Math.min(1220, target.x));
  } else {
    // Nothing catchable: only commit to another colour when its lowest
    // shard is already low — switching early strands matching shards.
    let lowest = null;
    for (const sh of s.shards) {
      if (sh.kind === 0 && (!lowest || sh.y > lowest.y)) lowest = sh;
    }
    if (lowest && lowest.y > 550) {
      mouseX = Math.max(60, Math.min(1220, lowest.x));
      const steps = (lowest.colour - s.colour + 4) % 4;
      for (let i = 0; i < steps; i += 1) {
        await page.keyboard.press('Space');
        await sleep(40);
      }
    }
  }
  await page.mouse.move(mouseX, 400);
  await sleep(50);
}

const final = await readState();
const gaps = [];
for (let i = 1; i < goldSpawnTimes.length; i += 1) gaps.push(goldSpawnTimes[i] - goldSpawnTimes[i - 1]);
const avgGap = gaps.length > 0 ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;
console.log(JSON.stringify({
  durationSec: 60,
  finalScore: final.score,
  finalWave: final.wave,
  finalCaught: final.caught,
  finalLives: final.lives,
  goldCaught: final.gold,
  goldSpawnTimesSec: goldSpawnTimes,
  avgGoldGapSec: avgGap === null ? null : Number(avgGap.toFixed(1)),
  deaths,
  restarts,
  consoleErrors,
  pageErrors,
  failedRequests,
}, null, 2));
await browser.close();
process.exit(consoleErrors.length + pageErrors.length + failedRequests.length === 0 ? 0 : 1);
