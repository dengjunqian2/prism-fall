[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Prism Fall

A colour-matching arcade catcher. You are a glowing prism sliding along
the bottom of the screen. Light shards fall in four colours — cyan,
magenta, amber and lime. Catch the colour you are; dodge the rest.

- Matching catch: 10 points × combo multiplier. Catch three in a row to
  raise the multiplier, up to ×5.
- Gold shards are worth 50 × multiplier, any colour — but they fall fast.
- Void shards must always be dodged: catching one costs a life.
- A matching shard that reaches the floor costs a life.
- A catch made low over the floor pays a CLOSE bonus of 5; a dead-centre
  catch pays a PERFECT bonus of 5.
- Every 20 catches the wave rises: shards fall faster and spawn more
  often. Wave 1 is cyan and magenta only; wave 2 adds amber and void
  shards; wave 3 and up use all four colours. About every nine seconds a
  stream of five same-colour shards falls in a column.

## Run it

```
node serve.ts
```

Then open http://localhost:8081. No build step, no network requests:
every picture is drawn in code and every sound is synthesised with the
Web Audio API.

## Play

- ← → or A / D — move the prism (the mouse steers it too)
- SPACE or CLICK — cycle the prism's colour
- ENTER — start · R — restart from the game-over screen
- P — pause · M — mute

## Files

- `game/index.html` — the page, a 1280×800 canvas, one module script tag
- `game/src/config.js` — all tuning numbers in one place
- `game/src/random.js` — a small seeded random generator
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — the synthesised sound bank
- `game/src/world.js` — spawning, the stream pattern, the triangle catch test
- `game/src/main.js` — title, play, pause and game-over states, the loop
- `game/src/render.js` — all drawing
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json`
- `serve.ts` — a tiny static file server for play-testing on port 8081
