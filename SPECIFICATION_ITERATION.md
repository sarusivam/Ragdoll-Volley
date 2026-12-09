# Ragdoll Volley • CrazyGames release plan

Research snapshot — 6 December 2026 · Companion to [the current game specification](SPECIFICATION.md)

**Decision — prepare a desktop, keyboard-first Basic Launch.** The small build is promising. The current repository lacks submission media and a recorded portal QA pass. Keep the first release local, free and ad-free. The strongest reason to play is a save that looks impossible but rewards timing. Show a low dive, a recovery and a spike in the first playable sequence and in the cover video.

The checkboxes below describe future work. P0 covers submission preparation and verification. P1 contains recommended product improvements, not platform requirements. P2 depends on launch results. GitHub hosts the source. Publication requires a separate Developer Portal submission and review.

## Phase 1 implementation update · 7 December 2026

- [x] Illustrated Home, first return, Quick Match, player setup, court selection, kit browsing and skippable versus.
- [x] Pause on loss of focus, settings, contextual HUD and contact feedback, including timed power and crowd reactions from the fourth return.
- [x] Persistent casual results, rematch choices, revised cup bracket and versioned continuation between rounds.
- [x] Relative builds and nested-path smoke test. See the [Phase 1 report](PHASE_1_REPORT.md) for browser scope and measurements.
- [ ] Run the first-session human playtest, cross-browser and hardware checks, and portal verification.
- [ ] Evaluate post-point replay pacing. A bounded pose buffer was explored locally. The release build has no replay UI.

The original roadmap remains below for context. Current behavior and save keys are in the [game specification](SPECIFICATION.md).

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
- [ ] In [main.js](main.js), separate leaving fullscreen from leaving a match. Phase 1 separates fullscreen exit from match navigation. Keep a visible menu control and offer P to pause. Verify Space and arrows do not scroll the host page while playing. Permit normal text editing in both name fields and keyboard navigation in dialogs.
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

## 4. Four-phase development roadmap

The following items are proposed designs and internal quality targets. CrazyGames evaluates the submitted game. Completing this list cannot guarantee acceptance. Use the [quality guidelines](https://docs.crazygames.com/requirements/quality/) to review clarity, originality and polish alongside the [mandatory gameplay checks](https://docs.crazygames.com/requirements/gameplay/).

**Recommended first candidate** — finish Phase 1, the fast start and results flow in Phase 2, then the desktop checks in Phase 4. Use Section 3 for implementation details and playtesting. Ship optional systems only when they improve the tested experience. Keep unfinished modes and unavailable buttons out of the release menu.

### Phase 1 — Make the court and menus feel finished

**Visual direction.** Keep the hand-drawn beach-sport look. Use dark teal outlines, cream panels, orange for primary actions and cool blue for the opposing side. Use the existing illustrated players and actual jersey art throughout. Reserve the display typeface for titles. Use clear numerals and short labels for live information.

| Screen | Work to implement | Acceptance check |
| --- | --- | --- |
| Home | Put Quick Match first, followed by 2 Player and the solo modes. Show the selected athlete beside the logo. Keep Kit Shop, Tutorial and Settings one action away. Dim the demo and reduce movement behind text. | The main action is visible at 821×462. Keyboard focus follows visual order. No intro blocks play. |
| Setup and court selection | Show both players’ outfits, names and controls. Use one preview per court, a clear selected state and a persistent Start button. Remember the last difficulty and court. | A player can change a kit, go back and return without losing edits. Long names fit and identical shirts still have distinct side markers. |
| Match intro | Show the two athletes, court and control hints. Make the existing versus animation skippable. Bypass it for Quick Match and rematches. | Skipping starts one serve. The skip key cannot trigger a jump or shot. |
| Scoreboard | Keep bold scores central on a cream, orange and blue venue board. Reveal both names when the same display expands after a point. | A high lob stays visible. Side identity survives grayscale, identical kits and maximum zoom. |
| Pause and settings | Add Resume, Restart, Controls, Sound and Home. Provide mute, volume, reduced motion and a way to disable screen shake. Restore focus on close. | Keyboard-only users can reach and leave every control. Resuming never advances a frozen rally. |
| Tournament | Highlight the next opponent, completed rounds and current kit. Animate advancement once. Offer Continue Cup, then a trophy presentation or a clear retry after defeat. | Reloading cannot duplicate a win, reward or celebration. The entire route remains readable at the smallest frame. |
| Results | Show the winning athlete, score, longest rally and best save. Make Rematch the primary action for casual games and Next Round the primary action for a surviving cup player. | The result remains until a choice is made. One action starts the next match with the correct rules. |

**Gameplay feedback** — implement in [physics.js](physics.js), [art.js](art.js) and [audio.js](audio.js). Derive feedback from resolved gameplay events so sound, visuals and statistics agree.

- [x] Give regular contact, a diving save and a powered spike distinct sounds and silhouettes. Use short sand bursts, a small impact flash and a brief trail. Keep effects behind the ball and cap simultaneous particles.
- [x] Show power readiness with a filling arc and an icon. Award a perfect-hit flourish for a successful power contact within 80 ms of pressing power. Tune this proposed window in playtests. Keep existing shot strength and the wider power window intact.
- [x] Count a rally when a return crosses the net after a new contact. Ignore repeated limb collisions, net rebounds without a new touch and serves. Build a crowd reaction starting on return four. Reset on the next serve.
- [ ] Prototype a slow-motion highlight for a diving scoop within one ball diameter of the floor. Prefer a short post-point replay using buffered poses, with a Skip action. Never change live timing, replay input or count a second point. Disable it with reduced motion.
- [x] Add recovery poses, a team-color point burst, a match-winning celebration and a stronger cup finale. Avoid repeated flashing. Keep the next serve and score readable throughout.
- [ ] Tune Easy bots to give beginners returnable balls, with visible movement before a shot. Keep higher difficulties challenging under the same movement and cooldown rules. Test corner serves, net stalls and long exchanges on every court.

**Exit check.** Record a clean sequence of a low save, set, spike and celebration at the smallest desktop frame. A new viewer should be able to identify the ball, winner and reason for the point without sound. Repeat with reduced motion and both players in matching kits.

### Phase 2 — Make a second match worth starting

- [x] **Quick Match.** First to five, Easy bot, Beach, saved outfit and immediate control. Let both sides use the same rules. Preserve first to ten in Classic, local play and existing cups. Move the score target into match configuration. Test 4–4, 9–9, rematch and switching modes.
- [ ] **Career statistics.** Save wins, losses, best rally, successful dives, powered winners and cups by difficulty. Separate solo and shared-keyboard records. Exclude the demo, tutorial, training and abandoned games from competitive totals.
- [ ] **Achievements.** Start with First Save, Ten Returns and Cup Champion. Show the exact goal, current progress and one-time award. Queue notices until a point ends. Replay and reload must never award twice.
- [ ] **Daily challenges.** Rotate optional goals such as five successful dives or one completed Quick Match. Use a date-based challenge ID and show the reset time. Count progress across eligible matches. Missing a day costs nothing. Test midnight during a match, offline reload and repeated claims.
- [ ] **Coins and jerseys.** Prototype earned-only cosmetic coins after the replay loop tests well. For a first balance test, award 10 for completing a match and 5 extra for winning. Price the first new shirt at 30. Give clear receipts and previews. Common, Rare and Legendary labels indicate design complexity only. Avoid random purchases, paid currency and gameplay advantages. The [Daily Challenge and coin rewards](SPECIFICATION.md#daily-challenge-and-coin-rewards) covers existing unlocks, one-time claims and confirmation motion.
- [ ] **Protect existing players.** Keep all 18 current kits available on existing terms. Apply prices only to future designs. Add locker filters for Owned, Available and Equipped. Preserve both selections, names, skin tones and hair. New saves should include a schema version and a unique result ID for each completed match. Save rewards and the processed ID together. Test an old profile, corrupt data, disabled storage and two rapid rematch clicks.

**Exit check.** Complete the Section 3 playtest before adding an economy. A player must be able to start, finish and replay without opening the shop or claiming anything. Keep any reward system that fails duplicate-award or save-migration tests out of the candidate.

### Phase 3 — Expand variety after the core loop works

Build one prototype at a time. Start with Endless Rally because it can reuse Training. Each mode needs a visible objective, an end condition, a restart action and separate records.

| Mode | Proposed rules | Test before enabling |
| --- | --- | --- |
| Endless Rally | Reuse the solo return court. Count successful returns over the net until the first miss. Display a personal best and instant retry. | The reflective floor cannot score on its own. Reset streaks exactly once. |
| Survival | Face increasingly skilled bots in first-to-three rounds. A loss ends the run. Show the next opponent and best streak. | Difficulty stops at Elite. Reset effects between rounds and prevent skipped opponents. |
| Chaos Mode | Announce one random modifier before each serve. Allow a normal-rules rematch. Keep results separate from Classic. | Seed the modifier sequence in tests. Both sides receive equal warning and effects expire on point, retry and exit. |
| Championship | Extend the existing four cups into a season with standings, a final and resumable progress. Keep individual cups playable. | Reload at every round boundary. Resolve ties deterministically and award the season once. |

- [ ] **New pickups.** Try a brief magnetic pull toward the eligible athlete, a single enhanced jump and a heavy ball with a steeper descent. Start in Chaos only. Show an icon, duration and affected side. Cap forces, respect court boundaries and prevent incompatible stacking. Remove any effect that makes a legal return impossible.
- [ ] **Courts and weather.** Prototype a floodlit rooftop and a tropical rain court. Use distant silhouettes, small animated details and distinct ambient audio. Keep cosmetic rain out of the ball path. Restrict wind that changes trajectories to Chaos, with a direction arrow before the serve.
- [ ] **Performance budget.** Cache static court layers, reuse effect buffers and limit replay history. Compare frame times and memory against the same baseline rally on a 4 GB Chromebook. Cut effects before reducing input responsiveness. Remove or hide prototypes that fail QA.

### Phase 4 — Package, test and release

1. Freeze a desktop candidate and run every Section 2 check on that exact archive. Track each finding with browser, frame size, reproduction steps, expected result, actual result and retest outcome.
2. Fix crashes, blocked controls, lost saves, scoring errors, unreadable UI and missing assets before visual extras. Repeat the first-session playtest after any change to controls or onboarding.
3. Capture final covers and videos from the shipping version. Show only features that players can actually use. Check the title, controls, media crops and first playable frame inside the portal.
4. Submit the desktop candidate for Basic Launch after sign-off. Track feedback using Section 5. Prepare Full Launch integration when applicable.
5. Treat touch as a separate release track. Prototype a left thumb movement pad and right thumb jump, dive and power buttons. Support simultaneous touches, handedness, safe areas and touch cancellation. Verify on real phones and tablets. Advertise only supported devices and modes.

**Definition of ready.** Keep a release record with the tested commit, archive size, QA evidence, media links and outstanding issues. A release is ready for review when every required check passes, the core loop works without intervention and the listing accurately represents gameplay. Platform approval remains CrazyGames’ decision.

## 5. P2 — measure Basic Launch and prepare Full Launch

- [ ] Use the [launch guide](https://docs.crazygames.com/resources/basic-launch-metrics/) and [current process](https://docs.crazygames.com/). For launches starting now, review click-through rate, gameplay conversion, average playtime and retention. The test runs at least seven days and 500 plays, ending at day 21 if traffic remains below 500. Compare with portal benchmarks. There is no guaranteed acceptance score.
- [ ] If clicks lag, test a clearer cover. If starts lag, examine loading and the first feed. If sessions are short, review early bot difficulty and rematches. If return visits lag, test cup continuation. Change one major variable per iteration and record build, dates, sample and outcome.
- [ ] The SDK is optional for Basic Launch. If added early, emit gameplayStart when control begins. Do not count the background demo or show ads. For Full Launch, initialize the [SDK Game module](https://docs.crazygames.com/sdk/game/), pair gameplayStart and gameplayStop across play, menus, pause and results, and honor platform mute while preserving the player's slider. Prevent duplicate events on focus changes. Land new players in gameplay immediately or within one click where necessary.
- [ ] Before Full Launch, review [Data](https://docs.crazygames.com/sdk/data/) for saved progression and [account rules](https://docs.crazygames.com/requirements/account-integration/) where applicable. Test guest saves, account changes and conflict recovery. Keep local player names out of analytics. If monetizing, follow the [ad requirements](https://docs.crazygames.com/requirements/ads/), use only the platform SDK and resume correctly on ad failure or blocking. Never interrupt a rally.
- [ ] Defer mobile until touch movement, jump, dive and power work together with no accidental scrolling or gesture interference. Test landscape 800×450 and 1080×607 on real devices before enabling support. Online matchmaking is outside this release.

**Release decision.** Submit when P0 has evidence and the first-session playtest has no blocking issues. Recheck official requirements on submission day. Record the portal review separately from the GitHub commit.
