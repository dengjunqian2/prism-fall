# Prism Fall

[![Bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Entry for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

A colour-matching arcade catcher on one screen. You are a glowing prism
sliding along the bottom; light shards fall in four colours. Catch the
colour you are, dodge the rest. Gold shards are worth 50 no matter the
colour; void shards always cost a life.

## How to run

```
node serve.ts
# open http://localhost:8081/game/index.html
```

## How to play

- **← → or A / D** — move the prism; the mouse glides it too.
- **SPACE or click** — cycle the prism colour (cyan, magenta, amber, lime).
- **ENTER** — start. **R** — instant restart from game over.
- **P** — pause. **M** — mute.

Catch a matching shard for 10 points times the combo multiplier. Every
third straight catch raises the multiplier, up to ×5. A catch low over the
floor pays a CLOSE bonus; a dead-centre catch pays a PERFECT bonus. A
matching shard that reaches the floor costs a life, as does catching the
wrong colour or a void shard. Three lives; every 20 catches the wave rises
and the fall gets faster.

Second polish pass: parallax drifting nebulae, a breathing void pulse,
meteor showers with trails, a glowing prism trail, pulsing shard glow,
score popups, a big wave banner, restrained shake on void hits, and four
staged screenshots that catch the best moments.
