# Verification record — Prism Fall

Built fresh in a session that started after the competition opened
(best-arcade-game-20261201-2000, opens 2026-12-02 04:00 Beijing), from
the prose-only spec, in `arcade-game-rebuild/`. No file was copied from
the earlier pre-opening build; the earlier build's screenshots were only
viewed as images, to match the look.

## Play-test (Playwright, real browser, 22/22)

- Title shows on load; ENTER starts; arrow keys move the prism; the
  mouse moves the prism; SPACE cycles the colour; M toggles mute.
- A matching catch scores 10 and raises the streak; a dead-centre catch
  pays the PERFECT bonus (+5); a wrong-colour catch costs one life with
  the reason shown; a gold catch pays 50; a void catch costs one life
  with the reason shown; a matching shard reaching the floor costs one
  life with the reason shown.
- The wave rises after 20 catches; P pauses and resumes; game over at
  zero lives shows the final score; R restarts instantly with a clean
  state.
- No console errors, page errors, failed or external requests.

## Soak (60-second live auto-play, no errors)

- A decent autopilot reaches wave 3 (41 catches) at about 51 seconds,
  then dies; gold shards appear about every 12–13 seconds. Balance
  tuning that got it there: wave 1 spawns every 1.3 s (×0.85 per wave),
  base fall speed 140 px/s (+30 per wave), streams every ~8 s.

## Dossier

- The hand-in program run twice writes byte-identical dossier output:
  sha256 99cec9195a4387ca33c9b812e054a0a8a2f02cf698a5be458852df21af81159f,
  298,202 bytes.

## Official check (diagnostic run)

- Ran on a throwaway git copy of the worktree plus a diagnostic
  transcript bundle (the real bundle needs the GitHub repo and the usage
  rows, which are written only once this run completes): 13 passed,
  1 failed, 6 skipped, 5 checked at submission.
- The one failure is thinking_priced: 0 usage rows attached. The
  top-level agent re-bundles with --muse-usage after this run completes;
  that is the only remaining check item before submission.
- thinking_reproduces: 99.6% authored (1081 of 1085 counted lines).
  thinking_in_window, thinking_revised, thinking_turns,
  transcripts_run_record and thinking_own_work all pass.
- competition_open, snapshot, license_osi and entrypoint all pass.
- Note: this kit copy is level 80 while the site is at level 91;
  re-download the kit before bundling and submitting.
