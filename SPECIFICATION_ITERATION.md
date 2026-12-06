# Ragdoll Volley • CrazyGames release plan

Research snapshot — 6 December 2026 · Companion to [the current game specification](SPECIFICATION.md)

**Decision — prepare a desktop, keyboard-first Basic Launch.** The small build is promising. The current repository lacks submission media and a recorded portal QA pass. Keep the first release local, free and ad-free. The strongest reason to play is a save that looks impossible but rewards timing. Show a low dive, a recovery and a spike in the first playable sequence and in the cover video.

The checkboxes below describe future work. P0 covers submission preparation and verification. P1 contains recommended product improvements, not platform requirements. P2 depends on launch results. GitHub hosts the source. Publication requires a separate Developer Portal submission and review.

## 1. What the catalog suggests

I inspected the [New Games grid](https://www.crazygames.com/new) and the linked game descriptions and controls. The first three titles below appeared on page one. The last two are established comparisons. These are listing observations, not hands-on playtests or evidence of retention. The grid changes over time.

| Game | What its listing emphasizes | Decision for Ragdoll Volley |
| --- | --- | --- |
| [Ragdoll Overdrive](https://www.crazygames.com/game/ragdoll-overdrive-jpt) | Physics comedy, visibly different abilities and shared-device play | Show the pickup on the athlete and teach its effect on first contact. Keep jersey choices cosmetic. |
| [Soccer World Cup 2026](https://www.crazygames.com/game/soccer-world-cup-2026) | Kits, a live bracket and short matches | Put the chosen shirt, current round and next opponent on the result screen. Give players a way back into a cup. |
| [Road To Glory: European Cup](https://www.crazygames.com/game/road-to-glory-champions-league-aip) | Automatic lineup selection, difficulty choices and end-of-cup awards | Supply a playable default and celebrate a specific achievement such as the longest rally. |
| [Volley Random](https://www.crazygames.com/game/volley-random) | One-button volleyball, solo or local play and changing conditions | Make the first successful return possible with movement alone. Introduce manual dive and power as advantages players discover. |
| [Basket Random](https://www.crazygames.com/game/basket-random) | New court conditions after scoring | Use short point celebrations and optional court rotation on rematch. Preserve predictable ball physics within a match. |

**Positioning.** “Dive under a falling ball, pop it up and time your spike. Beat the computer or share a keyboard with a friend.” Avoid promising online play. Keep three courts, four cups, 18 kits and existing pickup rules. More inventory is lower priority than helping players finish a rally and choose another match.

## 2. P0 — produce a submission candidate

### 2.1 Package and verify the actual upload

- [ ] From a clean checkout under Node 22, run the commands below. Add a repeatable release script in [package.json](package.json) so deployment cannot accidentally use the default root-relative Vite build. Package only the contents of the output directory. The archive must open directly to index.html and assets/.
- [ ] Check all bundle references under a nested URL, then in the portal preview. Require no missing files, blocked requests, console errors or dependency on the development server. Keep the original source, tests, Git metadata and node_modules out of the archive.
- [ ] Record the commit, browser versions, file count, size and QA evidence beside each candidate. Verify rights for art, sounds, fonts and dependencies. Preserve applicable license notices.

```sh
npm ci
npm test
npm run build -- --base=./
find dist -type f -printf '%s %p\n'
grep 'assets/' dist/index.html
(cd dist && zip -r ../ragdoll-volley.zip index.html assets)
```

**Measured baseline.** On 6 December the working tree passed all three test files. A relative-base production build in a temporary directory produced three files totaling 157,243 bytes before compression. The entry page used ./assets/ for both JS and CSS. No portal test was performed. Recheck after every change.

[Technical limits](https://docs.crazygames.com/requirements/technical/) — at most 1,500 files and 250 MB total. Initial download must be at most 50 MB. Without the SDK, the entire build counts toward 50 MB. Relative asset paths are required. The 20 MB mobile homepage limit does not make this keyboard-only game mobile compatible.

### 2.2 Verify browser behavior and content

- [ ] Follow the [Basic requirements](https://docs.crazygames.com/requirements/intro/) and [gameplay checks](https://docs.crazygames.com/requirements/gameplay/). Keep English UI, original assets, PEGI 12 suitability, no outside ads, no external login and no cross-promotion. Review the existing six-piece defeat animation at normal speed. Use a floppy tumble if it reads as injury. Let CrazyGames provide fullscreen.
- [ ] In [main.js](main.js), separate leaving fullscreen from leaving a match. Escape currently exits play and can conflict with the browser. Keep a visible menu control and offer P to pause. Verify Space and arrows do not scroll the host page while playing. Permit normal text editing in both name fields and keyboard navigation in dialogs.
- [ ] Inspect [style.css](style.css) and [art.js](art.js) at DPR 1 in embedded 821×462, 907×510, 1077×606 and 1216×684 frames, then fullscreen at 1280×720, 1366×768, 1536×864 and 1920×1080. Check the ball at maximum camera zoom, ring cues, score, long names, all 18 shop cards, both player selectors, cup route and results. Every action must remain reachable without host-page scrolling.
- [ ] Test Chrome and Edge, then Safari and a 4 GB Chromebook for coverage. Compare identical input sequences at 60, 120, 144 and 165 Hz. Preserve the fixed 120 Hz simulation. Verify matching score, contact order and effect durations. Profile a long rally and repeated menu changes before adding more caching. Check that memory settles after warming all courts.
- [ ] Run a fresh visit, skip, replay and complete the tutorial. Deliberately dive the wrong way, retry left, then repeat both power lessons. Test two simultaneous players, each pickup, training returns, both winners, cup loss and championship, reload with saved kits, unavailable storage, focus loss and fullscreen exit. A stuck cue, unreachable control, duplicated point or lost input blocks release.

### 2.3 Prepare the store page

- [ ] Create the three [mandatory covers and two preview videos](https://docs.crazygames.com/requirements/game-covers/). Export landscape 1920×1080, portrait 800×1200 and square 800×800 stills. Recompose the same airborne ball and diving rivals for each crop. Check recognition at thumbnail size. No borders or text beyond the game title.
- [ ] Deliver 1080p landscape 16:9 and portrait 2:3 videos, each 15–20 seconds and at most 50 MB. Open on the cover pose, show a dive at 0–4 s, set and spike at 4–9 s, a pickup reversal at 9–13 s and a cup-winning point by 18 s. Reframe portrait footage around the ball and contact. Avoid black bars, intros, cursor, promotional text and social icons.
- [ ] Enter the title, positioning copy above, desktop support and controls. List A/D, W, S, Space for the left player and arrows plus period for the right. Explain first to 10, automatic contact and local multiplayer. Verify the final media and archive together in the [Developer Portal](https://developer.crazygames.com/). Resolve QA findings, rerun the failed cases and submit for Basic Launch only after sign-off.

## 3. P1 — improve the first session before sending

Implement in order. The acceptance checks are internal targets. The [quality guide](https://docs.crazygames.com/requirements/quality/) informs these choices.

1. **Get to a real return quickly.** [tutorial.js](tutorial.js) currently presents seven exercises before regular play unless skipped. Start with an easy, repeatable feed aimed near the player. Show A/D, then one contextual hint after a miss. Offer the complete lesson sequence from Home. Add a Quick Match option with Easy, Beach and the saved kit. Pass when a fresh visitor can return the ball within 10 seconds without navigating setup. Retain a clear route to local play.
2. **Protect a live rally.** In [main.js](main.js) and [audio.js](audio.js), freeze simulation, intro countdown and audio on blur or a hidden tab. Clear held and queued inputs, reset accumulated frame time and require Resume. Add Resume, Restart, Sound and Home. Confirm abandoning a cup. Pass when switching tabs for 30 seconds cannot award a point, expire a pickup or replay a key.
3. **Make skill visible.** Use actual contact events in [physics.js](physics.js) for a short scoop or power cue. Show a compact cooldown indicator and pickup expiry near the athlete. Pair color with shape or text. Respect reduced motion. Pass when a missed power press never displays a successful hit and effects never hide the ball.
4. **Give the result a choice.** Replace the regular 6.5-second automatic restart with Rematch, Change court and Home. Show final score, longest rally and successful dives. Count one contact per resolved hit, excluding overlapping limbs. Preserve choices on rematch, reset statistics and advance a tournament exactly once. Test wins from each side.
5. **Give players a reason to return.** In [tournament.js](tournament.js) and [locker.js](locker.js), save a versioned checkpoint between rounds with cup, wins, selected kit and opponent order. Add Continue Cup and a personal best per difficulty. Recover safely from malformed data, clear finished runs and preserve existing wardrobe keys. Keep all claimed kits. Test reload after a semifinal and after elimination.
6. **Run a small playtest.** With five new players, record time to first return, where they miss a cue, whether they understand power timing and whether they start a second match unprompted. Aim for four of five returning a serve without help and three choosing another match. Treat these as usability signals only. Fix the most common obstacle and repeat.

## 4. P2 — measure Basic Launch and prepare Full Launch

- [ ] Use the [launch guide](https://docs.crazygames.com/resources/basic-launch-metrics/) and [current process](https://docs.crazygames.com/). For launches starting now, review click-through rate, gameplay conversion, average playtime and retention. The test runs at least seven days and 500 plays, ending at day 21 if traffic remains below 500. Compare with portal benchmarks. There is no guaranteed acceptance score.
- [ ] If clicks lag, test a clearer cover. If starts lag, examine loading and the first feed. If sessions are short, review early bot difficulty and rematches. If return visits lag, test cup continuation. Change one major variable per iteration and record build, dates, sample and outcome.
- [ ] The SDK is optional for Basic Launch. If added early, emit gameplayStart when control begins. Do not count the background demo or show ads. For Full Launch, initialize the [SDK Game module](https://docs.crazygames.com/sdk/game/), pair gameplayStart and gameplayStop across play, menus, pause and results, and honor platform mute while preserving the player's slider. Prevent duplicate events on focus changes. Land new players in gameplay immediately or within one click where necessary.
- [ ] Before Full Launch, review [Data](https://docs.crazygames.com/sdk/data/) for saved progression and [account rules](https://docs.crazygames.com/requirements/account-integration/) where applicable. Test guest saves, account changes and conflict recovery. Keep local player names out of analytics. If monetizing, follow the [ad requirements](https://docs.crazygames.com/requirements/ads/), use only the platform SDK and resume correctly on ad failure or blocking. Never interrupt a rally.
- [ ] Defer mobile until touch movement, jump, dive and power work together with no accidental scrolling or gesture interference. Test landscape 800×450 and 1080×607 on real devices before enabling support. Online matchmaking is outside this release.

**Release decision.** Submit when P0 has evidence and the first-session playtest has no blocking issues. Recheck official requirements on submission day. Record the portal review separately from the GitHub commit.
