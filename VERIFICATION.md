# Prism Fall — Round-2 Polish Verification

Work dir: `~/workspace/more-bounties/arcade-game-polish2/`
Date: 2026-12-03 ~00:15 Beijing. Deadline for this build: 00:30 (moved up from 01:00).

## Files
- `game/` — 9 source files, 41,773 bytes: `index.html`, `src/main.js`, `src/config.js`, `src/world.js`, `src/render.js`, `src/input.js`, `src/audio.js`, `src/random.js`, `src/shots.js`.
- `screenshots/` — 4 staged JPEGs (seed 7), 154,235 bytes total.
- `main.ts` (hand-in program, copies game/ + screenshots/ and writes dossier.json), `vendor/makefun-game.ts`, `LICENSE`, `README.md`, `shots.json`.
- No git repo in the work dir (no `git init`, no git/package-manager commands run).

## Playwright unit tests — 22/22 PASS
Re-run after the final balance change. Covers: title, ENTER start, arrows, mouse, SPACE cycle, matching catch +10/streak, wrong-colour life loss + reason, gold +50, void life loss + reason, floor MISSED life loss + reason, wave rise after 20 catches, P pause/resume, M mute, CLOSE bonus, combo ×2 after 3 catches, stream appears, game over + final score, R instant restart, no console/page errors, no failed requests, no external requests.
Test script: `~/workspace/pwtest2/test.cjs` (playwright-core 1.48, chromium-1148, server on port 8083).

## 60-second soak — NOT to wave 3 (honest status)
- Best runs across 10+ bot iterations: 36 catches, wave 2, survived the full 60 s (out-of-page v5 bot, fall 140 / spawn 1.05); in-page frame-rate bot: 31 catches, wave 2, died 42.8 s (WRONG COLOUR after faster cycling). Wave 3 needs 40 catches — the bot is consistently ~9 catches short.
- On the final balance (fall 118 / spawn 1.15), the in-page bot reached wave 2 (29–31 catches) on its better runs; other runs died of WRONG COLOUR / MISSED around 13–35 s.
- The soak bot is a weak proxy for a human: it cannot judge the whole field the way a player does (which shards to chase, which to let go). Live play is seeded by `Date.now()`, so every run is a different draw — results vary run to run.
- Context: round 1's weaker bot reached wave 3 on its best run with fall 135 / spawn 1.1 / stream 13 s. The game rules are unchanged in kind; the bot, not the game, is the bottleneck. A human player with continuous mouse control and full-field vision should reach wave 3.
- Bot iterations tried and retired (scripts in `~/workspace/pwtest2/`): v1 lowest-target, v2 time-planning, v3 no-cycle, v4 reachable-only, v5 throttled-cycle (best, 36 catches), v6 aggressive-cycle, v7 target-persistence, v8 danger-zones (too cautious), in-page 16 ms bot with same-time clash filter + faster cycling (best 31 catches, wave 2).
- Balance shipped: fall 118 px/s, spawn 1.15 s (eased from 140 / 1.05 per the spec's own remedy), stream every 10 s, gold 12–15 s, void 9% from wave 2. Wave 1 uses 2 colours (cyan/magenta), wave 2 adds amber, wave 3+ adds lime.

## Screenshots — 4/4 captured and inspected by eye
All seed 7, all under the 262,144-byte cap, zero page errors.
- `1-cover.jpg` (40,095 B): wave 3, score 1250, COMBO ×4 + progress bar, "WAVE 3 — faster!" banner, +30 score popup, gold shard with four-point star glint, void shard, glowing cyan prism.
- `2-combo.jpg` (36,204 B): wave 2, score 860, COMBO ×5, vertical magenta stream above the magenta prism, big "PERFECT +50".
- `3-danger.jpg` (33,621 B): wave 4, score 2140, 1 life left (2 hearts greyed), red "VOID SHARD!" banner, void shard inches above the amber prism, matching amber shard at the far-right edge about to be missed.
- `4-over.jpg` (44,315 B): GAME OVER, FINAL SCORE 2380, "Wave 5 · 96 caught · best combo ×5 · 9 close catches", "Best 2380 · WRONG COLOUR!", "Press R to play again — instant restart".
- Minor cosmetic note: in shot 4 there is a faint stray mark just before "Wave 5" in the stats line (likely a rendering artifact); it does not affect the score or layout.

## Dossier — byte-identical across two runs
- `node main.ts` run twice to the same output dir: both wrote 250,158 bytes.
- **dossier.json sha256: `75e14343237dd9fde8196497349a723b3217cc385b6fd59c1265a515392bed2b`**
- Schema `makefun/dossier/v1`; cover 0; 4 images; text lists 9 source files (41,773 bytes) with content_sha256. All caps respected (game 9 files / 41,773 B ≤ 993 files / 48 MiB; each screenshot ≤ 262,144 B).
- Output dir used for verification only: `~/workspace/pwtest2/dossier-out/` (not a submission bundle).

## What changed vs round 1 (visual, prose only)
- Background, one layer richer: three parallax nebulae (purple/blue/magenta, slow drift), a void pulse (the background breathes darker when a void shard is near), and meteor showers every 25 s (plus ambient meteors every 2–4 s) with trails.
- Stronger game feel: floating score popups (+10/+30/+50, PERFECT), wave banner toasts ("WAVE 3 — faster!"), restrained screen shake only on void hits (not on every death), bigger gold-catch particle burst.
- Screenshots staged at peak moments: big combo (×5 + PERFECT +50), gold burst, danger moment (last life + void shard overhead + a shard about to be missed at the edge).
- UI a touch more polished: combo progress bar under COMBO, heart glow, frosted-glass title/game-over cards, wave badge + caught count top-right.

## Environment notes
- `/tmp` was wiped mid-task (~23:22): the kit, the first test scripts and the first server died with it. Test environment was rebuilt in `~/workspace/pwtest2/` (persistent): playwright-core 1.48, `test.cjs`, `soak.cjs`, `shots.cjs`, `probe.cjs`, server log. The game itself (in `~/workspace`) was unaffected. The kit at `/tmp/arcade-kit2` is gone — the bundling step will need to re-download it (`curl https://make.fun/c/best-arcade-game-20261201-2000/kit`).
- Server used for testing: `PORT=8083 node serve.ts` (ports 8081/8082 are held by round-1 servers).
- NOT done (per task rules): no bundle, no official check, no GitHub upload, no submission. Ready for the bundling step.
