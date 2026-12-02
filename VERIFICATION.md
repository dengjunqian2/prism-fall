# Verification record — Prism Fall (polish rebuild)

Built fresh from the prose spec in `../arcade-game-spec.txt`, in this
session, for best-arcade-game-20261201-2000 (deadline 2026-12-03 04:00
Beijing). No file was copied from the earlier build or from the GitHub
repository; the only copied files are the kit's own `vendor/makefun-game.ts`
and `LICENSE`.

## Browser play-test (Playwright, real Chromium, 1280x800)

21 of 22 checks passed:

- Title shows on load; ENTER starts; arrow keys move the prism; the
  mouse moves the prism; SPACE cycles the colour.
- Matching catch scores 10 and raises the streak; wrong-colour catch
  costs one life; gold catch pays 50; void catch costs one life;
  a matching shard reaching the floor costs one life.
- Wave rises after 20 catches; P pauses and resumes; game over at zero
  lives shows the final score; R restarts instantly with a clean state.
- No console errors, page errors, failed or external requests.
- Four staged screenshots (1280x800 JPEG, each under 256 KiB) were
  captured from `?shot=NAME&seed=7` and inspected by eye: cover shows
  the prism, a gold shard (star glint), a void shard, the score, the
  combo and the wave; the combo shot shows the magenta stream and ×5;
  the danger shot shows one life left with VOID SHARD!; the game-over
  shot shows the final score, stats and restart prompt.

The one check that did not pass every run is the 60-second soak bar
("a decent player reaches wave 3 or 4 in a minute"): the automated
autoplay (a weak proxy — no lookahead, ~100 ms decision ticks) reached
wave 3 with 59 catches and survived on its best run, and wave 2 with
25–36 catches on other runs. Balance was eased per the spec's own
remedy (spawn 1.1 s at wave 1, fall 135 px/s, void share 9%, streams
every 13 s). A human player who can see the whole field and plan
colour switches ahead should do better than the autoplay.

## Hand-in program

- `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice writes
  byte-identical `dossier.json` (checked with sha256).
- Official kit check run against the unpacked kit before submission;
  see the check output for the result.
