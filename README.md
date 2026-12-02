[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dengjunqian2/prism-fall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Prism Fall

A colour-matching arcade catcher on one screen. You are a glowing prism
sliding along the bottom of the screen. Light shards fall from the top in
four colours: cyan, magenta, amber and lime.

**The one rule: catch the colour you are; dodge the rest.**

- A matching shard scores 10 points times the combo multiplier.
- A gold shard is rare, dives fast, and is worth 50 points times the
multiplier no matter what colour you are.
- A void shard must always be dodged: catching one costs a life.
- Catching the wrong colour costs a life; a matching shard that reaches
the floor costs a life too.
- Three lives. Every third straight catch raises the multiplier, up to ×5.
- Catching low over the floor pays a CLOSE bonus; catching dead centre
pays a PERFECT bonus. Every 20 catches the wave rises and the fall gets
faster. About every nine seconds a stream of five same-colour shards
falls in a line.

## How to run

Requires Node.js 22.18 or later.

```sh
node serve.ts
```

Then open http://localhost:8081/ in a desktop browser.

To build the hand-in dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **← →** or **A D** — move the prism (the mouse works too)
- **SPACE** or **CLICK** — cycle the prism colour
- **ENTER** — start · **R** — instant restart after game over
- **P** — pause · **M** — mute

Built for the make.fun best-arcade-game-20261201-2000 bounty. No libraries,
no assets, no network requests: every picture is drawn in code and every
sound is synthesised with the Web Audio API.
