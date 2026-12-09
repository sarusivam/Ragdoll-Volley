# Ragdoll Volley Phase 1 report

7 December 2026 · Desktop keyboard build

## Executive summary

Phase 1 delivers the playable arcade loop from the first real ball feed through a deliberate rematch or tournament continuation. It preserves the existing volleyball controls, three courts, four cups, 18 kits, three pickups, training and the complete seven-exercise tutorial. Release sign-off still needs human playtesting, audio listening and broader device coverage.

## Implemented improvements

| Area | Delivered |
| --- | --- |
| UI and accessibility | Illustrated Home with the equipped athlete, primary Quick Match action, orange and blue local profiles, a scrollable kit grid with live equipped preview, court and difficulty selection, accessible dialogs and short skippable versus |
| Gameplay | Repeatable first feed, automatic return guidance, easier opening exchanges, score targets owned by each match, streaks from new returns over the net and match-only save statistics |
| Visual effects | Court and athlete refinements, indicators for charge and pickups, impact rings, court landing marker, team-colored bursts, intact ragdoll tumbles and trophy art |
| Audio | Procedural selection and navigation cues, distinct hit and save treatments, pickup and milestone cues, victory and championship sounds, gesture unlock and bounded active voices |
| Settings and focus | Master volume, mute, reduced motion, shake, controls, keyboard focus restoration, and explicit Resume after P, Pause, blur or document hiding |
| Match flow | Persistent results with the winning athlete, final score and statistics. Rematch resets score, bot state and statistics. Change Court retains match rules and changes the selected court. |
| Tournament | Illustrated cup selection, bracket and round results, one round advancement per win, retry and replay choices, trophy finale and Continue Cup |
| Performance | Cached court backgrounds and paths, bounded trails and particle loops, capped audio voices and no physics catch-up after pause |

## Changed files

| Files | Responsibilities |
| --- | --- |
| `index.html`, `style.css` | Home composition, responsive presentation, dialog and HUD layout |
| `main.js`, `flow.js` | Mode routing, results, settings, focus handling, input state and fixed-step clock |
| `physics.js` | Per-match score target, persistent terminal state, event feedback, return counts and statistics |
| `art.js`, `audio.js` | Shared athlete views, court and effect rendering, mixes and cue synthesis |
| `locker.js`, `tournament.js` | Preview and shop panels, profiles, bracket state and checkpoint validation |
| `tutorial.js`, `bot.js` | First-return controller and Easy balance |
| `test/phase.test.js`, `test/physics.test.js` | New behavior tests and adapted results and intact-tumble assertions |
| `SPECIFICATION.md`, `SPECIFICATION_ITERATION.md` | Current implementation and remaining roadmap |

## Architecture and tuning

- The fixed 120 Hz simulation and 50 ms frame cap drive gameplay and the versus countdown. Pause resets the clock and input queues and suspends audio. Intro skip also resets the clock before the serve.
- A live scoring event runs once and enters a point state. The final point enters a terminal state after 1.65 seconds. The UI presents results once. Cup checkpoints are updated when the round resolves.
- Feedback is keyed to simulation timestamps. The perfect threshold is 80 ms. Power strength, the 200 ms activation window, movement, pickup behavior, court dimensions and collision geometry retain their original tuning.
- Easy uses a 180 ms reaction interval, lower position error, and limits early jumping and power until the rally builds. Normal, Hard and Elite retain their established controller settings.
- Quick Match is first to 5 on Beach with Easy. An explicit Change Court preserves Easy and the five-point target on the new court. Home Quick Match starts on Beach again.
- A local experiment captured 24 visual poses in 3,744 bytes during a low save. Keeping the production flow free of post-point replay avoids adding an unvalidated interruption. The prototype is outside the shipping UI.

## Compatibility

Existing tutorial, court, volume, wardrobe and profile keys retain their formats. Ownership and selections are read without rewriting profiles. New keys store difficulty and accessibility preferences. Cup checkpoint version 1 records tier, wins and the owned tournament kit. Opponent order is fixed by tier. Corrupt data falls back safely. A loss or championship clears the checkpoint.

## Automated verification

Node.js 22.22.1 with the existing valid locked dependency installation. `npm test` passed 31 test cases in four test files. Tests include both winners at tied match point, resets, pause with held and queued inputs, charge and pickup freezing, overlapping contacts, the perfect window boundary, return deduplication, first-feed retry, legacy saves, cup restoration and cleanup, a controlled low-save sequence and matching fixed-step output at simulated 60, 120, 144 and 165 Hz. Tests of the old auto-restart and six-piece loss intentionally changed to assert a persistent result and intact joints. Pickup ownership fixtures use open court space to avoid random collision interference.

## Production and browser verification

Both production build commands passed. The relative build contains three files totaling 176,677 bytes. JS and CSS paths begin with `./assets/`. Headless Chrome 153 loaded the static build under `/dist/` on a localhost file server with no missing assets, page errors or external requests. Browser smoke checks included initial completion and skip, Quick Match, Classic on City, local play on Moon with simultaneous keys, Training, saved matching outfits and long names, blocked storage, mute and reduced motion. A separate run verified native Settings focus restoration and fullscreen exit without losing the match.

Chrome layout checks ran at DPR 1 across all eight requested viewport sizes. Those sizes were 821 × 462, 907 × 510, 1077 × 606, 1216 × 684, 1280 × 720, 1366 × 768, 1536 × 864 and 1920 × 1080. Reviewed screenshots at 821 × 462 and 1366 × 768 included Home, setup, court picker, shop, HUD, abilities, pause, results, cup bracket and championship. Larger layout sizes were tested with browser viewport emulation. The fullscreen exit test used the browser fullscreen API separately.

Controlled browser scenarios rendered both winners, rematch, tournament elimination, championship and a reload after the semifinal. A simulated blur held engine time, ball position and remaining pickup life unchanged for 30 seconds. Intro interruption held the 2.1-second intro beyond its normal duration until Resume. The full tutorial's wrong-way dive and power retries also ran through the existing Node tests. The automated save, recovery, set, perfect shot, point and celebration produced the same one-point result with normal motion and with matching kits and reduced motion. The sequence used scripted inputs and a controlled opening ball.

## Performance observations

One headless Chromium measurement collected 60 animation callbacks in about 1.23 seconds on the baseline Home. A later run collected 60 in 0.97 seconds on Phase 1 Home and 0.99 seconds during Quick Match. These are short, environment-specific samples. After four batches of ten navigation and restart cycles, forced-GC JS heap samples were 3.76, 3.98, 3.99 and 4.00 MB. These samples do not measure GPU or complete browser memory. A world-size regression found one court, 17 bodies and 10 constraints after each of 100 resets.

## Remaining verification and Phase 2 starting point

- Run blind first-session usability sessions for time to return, understanding of power, and willingness to rematch. A scripted pass cannot establish beginner success rates or Easy balance.
- Listen to the generated cues and mixing on real audio output. Headless runs checked that gameplay worked with gesture unlock and mute.
- Run portal, cross-browser and low-spec hardware checks, including a physical high-refresh display, a long rally on each court, real tab switching and keyboard rollover. Full tutorial retry depth and pickup effect consumption were verified in Node. Hands-on repetition across all courts and pickups remains open.
- Start Phase 2 from the match result and resolved contact data. Validate the replay and rematch loop with players before introducing persistent progression or rewards.
