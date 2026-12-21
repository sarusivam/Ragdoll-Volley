# Ragdoll Volley

Mobile and tablet gameplay · 13 December 2026

Ragdoll Volley is a browser volleyball game for one player or two people sharing a device. It supports touch and keyboard controls. Automatic contact makes the first return approachable. Reading a low ball, diving to save it, setting it and timing a power shot are the core skills. Beach, Moon, City and Rooftop share one physics model. Tropical Rain also uses that model.

## Run and verify

Use Node.js 22. The static build uses JavaScript ES modules, Vite 6, Matter.js 0.20.0, Canvas 2D, HTML dialogs and Web Audio. The game generates artwork and synthesized audio locally and bundles MP3s for scoring and reward claims.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies on a fresh checkout |
| `npm run dev` | Start the development server |
| `npm test` | Run the Node regression suite |
| `npm run build` | Build the site into `dist/` |
| `npm run build -- --base=./` | Build with relative assets for nested hosting |
| `npx vite preview` | Serve the production build locally |

### Development QA gallery

Run `npm run dev -- --host 127.0.0.1 --port 5190 --strictPort` and open [the QA gallery](http://127.0.0.1:5190/qa/). The gallery links directly to the live screen components with deterministic match, kit and reward fixtures. Each preview and its follow-on actions use a temporary in-memory store. Reloading restores the fixture and normal game saves remain untouched. The gallery and fixtures are excluded from production builds.

## Player paths

- **First visit** starts a single interactive Beach feed. A desktop embed that opens without keyboard focus shows Click to play and holds the ball until the player activates the court or presses a movement key in the focused frame. Move with A/D or the floating direction pad and stand under the ball for an automatic return. A miss retries with one contextual hint. A real return opens the jump, dive and power lessons. Finishing saves the tutorial flag and starts one Quick Match. Skip returns Home, and Tutorial remains replayable.
- **Home** gives Quick Match top billing and shows the first player's actual outfit and places the current coin balance beside the sound control. The dimmed and muted background demo uses bots, stays at a fixed zoom for the current viewport, and skips pickups, scoring, trails and celebrations.
- **Quick Match** starts in one action with the saved Player 1 outfit and plays first to five. It draws an eligible court at random for each new match and rematch, skipping the last Quick court when alternatives exist. Change Court overrides the draw for one match without affecting the shared manual court preference. The adaptive bot starts each match at the saved estimate.
- **Opponent jerseys** are drawn from the existing designs for each new bot matchup and fresh Rematch. The draw skips the human athlete’s jersey and the previous opponent jersey when alternatives are available. Restart and saved Cup or Season resumes reuse the matchup’s jersey. Jersey selection preserves each rival’s name, appearance and difficulty.
- **2 Player** shows a one-time guide with both current keyboard bindings on desktop before court selection. Confirm the court to see a short illustrated matchup with both saved profiles, then play first to 10. Enter or Skip starts the serve sequence immediately. Reduced motion presents a static matchup.
- **1 Player → Classic Match** lets the player select Easy, Normal or Hard and confirm a court. First to 10 wins. The last manually selected court and Classic difficulty persist.
- **1 Player → Endless Rally → Free Play** drops straight into movement and automatic contact. When the ball touches either side of the floor it disappears. One new ball drops near the athlete after 360 ms while the player retains control. The session ends when the player leaves and earns no records or progression.
- **1 Player → Endless Rally → Start Run** starts on the selected court. The mode menu and run results show the five highest positive completed streaks on this browser. Existing personal bests carry over. Keep returning the ball until you miss. A fresh resolved contact scores once when the ball crosses the net toward the reflective side. Opening feeds, passive reflections, net rebounds without a new touch and overlapping limb contacts add nothing. The first home-side miss ends the run. Results shows the final streak and personal best, and Retry starts a fresh run immediately. Endless Rally uses a 340 ms feed delay and a 260 ms miss transition.
- **1 Player → Tournament** provides City, State, Country and International cups at Easy, Normal, Hard and Elite. Each has three fixed opponents and uses Player 1’s equipped jersey, skin tone, and hair. Completing a Classic match unlocks City. Winning the earlier Cups in order unlocks State, Country, and International. The trophies are Bronze, Silver, Gold, and Diamond and pay 30, 60, 100, and 150 bonus coins respectively. The bracket moves the athlete to the next round and marks defeated rivals. Each match selects a random court and ends at 10. Wins advance the bracket. Losses eliminate the player. Continue Cup appears on Home and above the cup selection when a checkpoint exists. Reopening the active Cup card resumes that same round. Later opponents stay locked until the current round is won. Its bracket shows the current round, next opponent and saved kit. Restart plays the current round again. Leaving an unfinished round requires confirmation and preserves the last boundary. Starting a new cup requires confirmation when it would replace that checkpoint.
- **Kit Shop** starts fresh lockers with Sunset and Lagoon. Existing lockers keep their original starter entitlements, owned designs and player outfits. Illustrated player tabs open each side’s equipped profile. Appearance edits the player name, skin tone, and hair color with a live preview. Names and appearance save independently for each player. Owned and Available groups organize the collection, and Available jerseys sort by price. Cards identify designs by their artwork, with accessible jersey numbers. Equipped status appears on the selected player’s kit card and preview. Buying unlocks a kit for both players. Equipping is a separate action.
- **Tutorial** starts with a short live feed, then presents jumping, directional saves and power timing. After the last power-shot exercise, a paused guide explains that hitting the ball into a floating power-up collects it. It shows Growth, Double Jump, Speed and Power Boost together. The guide stays open until Next starts one Quick Match with fresh input and a regular serve. The lesson timing ring and the wrong-direction, too-early and too-late retries remain.
- **Progression** opens on Achievements from Home. Daily Challenge follows Achievements in the navigation. Solo and 1v1 show mode, difficulty and player-side records. Achievements shows illustrated cards with a dedicated status row, goal and progress where applicable. Earned rewards have a green claim button with the coin amount inside the card footer. Claimed rewards show a persistent Claimed state. Cards open by mouse or keyboard. The detail view has the full goal and progress. Back and Escape return focus to the selected card.
- **Settings** groups volume and mute under Sound, places reduced motion and screen shake under Display, and lets players rebind both sets of keyboard controls and Pause. On touch devices, Touch Controls shows a sample pad activation and saves the selected solo Power corner. Bindings are stored locally and can be reset to defaults. Duplicate assignments are rejected. Escape remains available for pausing and canceling a key change. Reduced motion defaults to the browser preference until explicitly set.

## Phase 3 modes

- **Survival** is a four-opponent run of first-to-three matches against Piper, Jules, Ari and Tavi at Easy through Elite. A loss ends the run. Beating Tavi completes it. The highest number beaten is saved on this browser. The player chooses one court before the first opponent. Every round in the run uses that court with fresh input, pickups and match state.
- **Chaos Mode** starts with court selection and plays first to ten, with a seeded cycle announced before each point. The rules, pre-serve announcement and live HUD reuse the same illustrated modifier icons and labels. Magnet gently pulls the ball toward the nearby athlete on its current half for the first 2.4 seconds, within 190 court units. Spring Jump increases each athlete’s first jump launch speed by 24%. A Double Jump pickup still adds a separate airborne jump. Heavy Ball increases effective ball gravity by 24% for that point. Growth, Speed and Power Boost keep their usual behavior. Effects start at the live serve and clear at the point. Results offers Chaos Rematch and Normal Rules. Wins and losses are stored separately.
- **Championship Season** uses four first-to-ten league matches and fixed rival fixtures. The standings award three points for a win and zero for a loss. Point difference breaks ties, followed by fixed seed order. The top two qualify for a first-to-ten final. The save records the chosen kit, resolved scores, run ID and title count. Starting a matchup assigns a random eligible court and saves it before the intro. Resuming restarts the matchup on that court. Earlier checkpoints without a court receive one on first entry. Leaving during a match returns to the previous boundary. The final awards one title for that season. The next-opponent preview and standings portraits use the same stable rival profiles as VS and the match. Individual Cup checkpoints use their own save.
- Survival, Chaos and Championship Season do not contribute to career records, achievements, Daily Challenge progress or coins. Championship Season titles are its only award.
- Rooftop uses cached skyline and floodlight artwork. Tropical Rain uses cached foliage, a limited rain layer outside the ball’s lane, and soft ambient audio. Reduced motion suppresses decorative movement. Both courts use normal physics.
- Moon stars are fixed in court coordinates and fill the sky revealed at any camera zoom, including above and beyond the painted panorama.

## Controls

| Action | Left or solo | Right |
| --- | --- | --- |
| Move | A / D | Left / Right arrows |
| Jump | W | Up arrow |
| Dive | S | Down arrow |
| Power | Space | Right Shift |
| Pause | P or Pause button | P or Pause button |
| Skip versus | Enter or Skip button | Enter or Skip button |

Input uses physical `KeyboardEvent.code`. Movement uses held keys. Jump, dive and power use one action per press. Both players act simultaneously. Stationary dives head toward the net. A held direction changes dive direction. Dialogs retain standard keyboard behavior and names accept normal text editing. Escape opens Pause during a match or tutorial, including when leaving DOM fullscreen. Open dialogs keep their normal Back or Close behavior. Resume or leave play through an explicit menu action.

### Touch

| Gesture | Action |
| --- | --- |
| Touch a free spot on the court | Show a neutral floating pad at the touch |
| Drag left or right | Move at keyboard speed while held |
| Drag up, up-left or up-right | Jump and keep jumping on landing while held. Diagonals also steer |
| Lift the direction thumb while steering | Dive in the held screen direction and dismiss the pad |
| Lift the direction thumb from neutral | Dismiss the pad |
| Touch down on Power | Queue one Power press. The existing contact window and cooldown apply |

The pad is a transparent ring. The unlabeled thumbstick follows the drag and uses the equipped jersey's shirt color. Each pad measures movement from the original touch, even when the ring shifts to fit at the edge. Center the stick before lifting to stop without diving. A swipe up queues a Jump, and holding up jumps again as soon as the athlete lands. A fresh upward entry can spend a Double Jump pickup while airborne. Press Power at the same time as a dive release or later in the slide. A held Power press fires once.

Solo and Tutorial share the saved lower-left or lower-right Power corner. In local 2 Player, start a pad on your own half. Each Power target sits near the lower inner edge of its half, with a center gap and P1 or P2 labels. Each player can hold one direction pointer and one Power pointer simultaneously. Ownership stays with the original control after a pointer crosses the net or another target. Pause, blur, hidden pages, rotation, viewport changes, mode changes and restarts clear all inputs. Cancellation clears the affected touch control. Resume requires a fresh press. The touch Tutorial teaches a high jump, both directional dives and Power timing before the Power-ups guide.

Home and menus support portrait and landscape. The touch court requires a landscape safe area of at least 500 × 300 CSS pixels in solo and 640 × 330 in local play. A frame below the minimum pauses with a rotate or enlarge prompt. The translucent controls overlay the court, and all gameplay inputs feed the same 120 Hz simulation. Power targets appear dimmed during count-in, and controls are inactive during versus, Pause and results.

### Mobile verification

Verified in Chrome 153.0.8010.36 with emulated touch and a desktop keyboard. Browser checks used native pointer events and stepped the simulation deterministically for the tutorial and staged contacts.

| Browser frame | Checks |
| --- | --- |
| 667 × 375 and 800 × 450 landscape solo | Neutral starts across the court and near a simulated safe-area edge, movement and release, both Power corners and reload, cancellation, Pause, rotation and zoom while holding, blur and page hiding. Checked a high lob and pad readability on Beach, Moon, Rooftop and Tropical Rain |
| 800 × 450 landscape Tutorial | Completed the first return, jump, both directional dives and both Power lessons. Opened the Power-ups guide, finished a Quick Match from a staged match point and used Rematch |
| 800 × 450 and 1080 × 607 landscape 2 Player | Count-in, four-pointer capture, cross-center ownership, cancellation and Perfect power dives from both sides in one staged rally |
| 390 × 844 portrait | Settings, Kit Shop, player name editing and the local rotate prompt |
| 821 × 462 desktop embed | Keyboard movement and dive, mouse isolation, Pause and the nested relative-base production build |

The Node suite covers jump thresholds and reset, repeated grounded jumps, Double Jump re-entry, directional and neutral releases, both Dive and Power event orders, cancellation, and the solver’s Power timing. The suite and relative-base build pass. The development QA gallery’s Quick Match result also opens a playable Rematch. The production bundle excludes QA fixtures and verification media.

Real iPhone Safari and Android Chrome solo verification is pending. Shared-phone ergonomics and two-person tablet play are separate pending release checks. They require two people on the same physical device to verify reach, grip, visibility, intentional dives and Power timing.

The initial controller verification captures show the earlier pad artwork. [Solo](docs/mobile/floating-pad-solo.png) · [Local 2 Player](docs/mobile/floating-pad-2-player.png) · [Perfect power dive capture](docs/mobile/power-dive.webm)

## Simulation and feedback

`flow.js` owns the fixed-step clock and held and queued inputs. It uses 120 Hz physics and a 50 ms frame-delta cap. Starting, pausing and resuming reset the timing reference and accumulator. The intro consumes the same clock. Blur and page hiding pause active play and intros. While paused, physics, bots, serve and point timers, charge, cooldown, pickups, gameplay effects and audio are frozen. Resume requires an explicit action. The local matchup lasts about 2.7 seconds and other match intros last about 2.1 seconds. Quick Match, Free Play, Endless Rally and rematches bypass versus. Match starts show a beach-themed 3–2–1 countdown with soft ticks, after versus when applicable. A short chime marks the first live serve. Tutorial and Free Play start directly with the first feed. Hidden or paused time does not advance the countdown. Ordinary points and practice feeds bypass it.

`physics.js` owns the game world and match state. The 1200 × 480 court uses positive Y downward, ground at Y 422 and the net centered at X 600 with its top at Y 284. Side boundaries continue above the viewport. There is no ceiling. The camera expands to preserve high-ball visibility and reserve room for the scoreboard. An athlete has six bodies and five joints with self-collision disabled. Losing athletes tumble with their joints attached.

| Tuning area | Values |
| --- | --- |
| Movement | Speed 5.8, jump 15.5, dive 11, dive duration 460 ms, ground grace 90 ms |
| Ball | Gravity 1.2, ball gravity factor 0.55, bounce 0.87, drag 0.0015, speed cap 21 |
| Returns | Normal lift 10.8, scoop lift 12, power speed 17 |
| Rally pace | Ordinary returns gain 2% horizontal speed after six credited returns, 4% after eight and 6% after ten. Each serve resets the ramp |
| Power | 200 ms activation window, 740 ms cooldown, 80 ms perfect feedback threshold |
| Match | 850 ms serve delay, 1650 ms point celebration |
| Pickups | 1.2× growth for 6000 ms, 1.45× speed for 4000 ms, one extra jump, +25% speed on the next connected power shot, 8000 ms sticker life, 2200 ms respawn delay |

Automatic contacts and power overlap detection remain in the solver. A power press consumes its charge once on contact. A distant press has no effect on ball flight. Feedback and match statistics derive from resolved contact events with overlapping body contacts grouped. New qualifying player contact can credit one crossing toward the opponent. Serves and rebounds with no new touch add nothing. The next serve resets the streak. Match statistics include resolved hits, credited diving saves, longest rally, the lowest recorded save and powered winners. A power shot point requires the scoring athlete to have the last resolved contact of the point and for that contact to be a successful power or perfect hit. Demo, Free Play, Endless Rally and instruction are excluded from competitive statistics.

During live play, a small lightning meter shows power state near each athlete. During play and serve, the illustrated scoreboard shows only the two scores. At a point, the scoring panel briefly brightens as the board descends and expands to show the names with the score, then retracts within the point break. A scoring-side accent and a landing impact mark the point. Reduced motion keeps the display anchored with a brief, steady name reveal and static scuff. Normal contact, a credited save, power, perfect timing, net touch and scoring have separate cues. The last hitter receives the pickup. Growth uses a jersey with an up arrow, Double Jump uses stacked chevrons, and Speed uses a volleyball with motion lines, and the one-shot Power Boost uses a beige flexed-arm sticker. A missed power attempt leaves the boost available until the next connected power shot or rally reset. The matching icons and short duration bars sit beside the manual power meter on each athlete’s side. Double Jump shows one use and clears when spent. Pickup indicators follow the simulation clock and clear on expiry or rally reset. Visual effects use simulation time, and power shake and moving effects honor accessibility preferences. Resolved touches record the ball surface nearest the contacting limb and the outgoing velocity for presentation. Normal sets draw a short tapered fan, powered shots add a trailing streak and POWER lettering, and credited diving saves add a curved SAVE mark with a small court-colored burst near the floor. Reduced motion uses static marks and lettering.

Matches transition from serve to live, then to point or won. After final-point feedback the match reaches a frozen results screen. Casual results show the winner in the equipped kit, side-by-side named scores, and match stats. Rematch is primary, with Change Court and Home available. Cup results offer Next Round and Bracket after a nonfinal win, or a retry/replay and selection after elimination or championship. Rematch retains the finished match’s mode, difficulty and athlete profiles. Quick Match redraws the court. Other modes retain it. It creates fresh physics, bot and statistics state. Keyboard activation and repeated presses during the transition are consumed before gameplay.

### Bot difficulty

Easy and the lowest adaptive levels mostly benefit from passive pickups. Higher levels account for Growth reach, brake sooner with Speed, use Double Jump for reachable balls, and prioritize a timed hit when holding Power Boost. International opponents keep their own timing and positioning.

Quick Match uses seven internal levels (0–6), with new players starting at 2. Reaction delay runs from 250 to 82 ms. Higher levels read the ball earlier, cover it more closely and choose more jump and spike opportunities. Lower levels spend more time on ordinary lofted returns. The last four resolved points and a lead or deficit of at least two determine whether to adjust. Three wins and returns spread across multiple rallies support a step up. Three losses with sparse returns support a step down. Adjustments take effect on the next serve and are separated by at least three resolved points.

The starting estimate accumulates evidence from completed Quick Match score margins and human returns per point. Corroborating results can move the estimate one level. Close matches decay accumulated evidence. Match count and court changes do not drive the estimate. Abandoned matches and other modes do not enter it. Older estimates retain their level with zero accumulated evidence.

Classic, cups, Survival, Championship Season and solo Chaos reuse the trend coach within their selected preset. Each mode and difficulty stores its own starting offset. Most presets allow one step above or below baseline. Early Easy cup, Survival and Season opponents allow two steps down and one up. Elite keeps its original ceiling and allows one step down. New solo players outside Quick Match can adjust after three aligned points, while established profiles generally need four. Survival can adjust after two aligned points because each match is first to three. Local play, Free Play and tutorial feeds use their existing controls and timing.

International Cup keeps its opponent-specific tactics. Tavi starts deeper and favors coverage, Remy steps up for more powered attacks, and Indra reads airborne contacts earlier. Their decision delays are approximately 33, 25, and 17 ms, versus 50 ms in Country. After testing late arrivals on the same Beach flights, they use 6%, 8%, and 10% faster running, respectively. The existing Speed multiplier combines with that running speed and informs steering and dive decisions. Growth widens their interception window. They reserve Double Jump for a reachable high ball while already airborne, and still obey the shared power cooldown and pickup rules. Adaptation keeps the opponent’s tactics and can vary reaction delay, coverage precision and attack decisions within the Elite range.

## Career records and achievements

Records are scoped to the browser’s two player slots. Changing a slot’s name or kit keeps its records.

| Completed mode | Career credit |
| --- | --- |
| Quick Match | Solo Quick Match record in its own group (stored under the existing Quick Match key) |
| Classic | Solo record for the selected Easy, Normal or Hard difficulty |
| Cup round | Solo record for that cup and difficulty. A final win also adds one championship |
| 2 Player | One played match per side, a win for the winner and a loss for the other side |
| Home demo, Tutorial, Free Play, Endless Rally or abandoned match | No career credit |

Solo records count the human athlete’s saves and powered winners. Local records count those stats separately for P1 and P2. Total matches played equal wins plus losses. A diving save requires a resolved scoop immediately following an opponent’s last resolved player touch. Scoops after your own touch or an untouched ball still lift the ball. Net and wall contacts do not transfer possession. Tutorial scoop success checks the taught action independently. A powered hit that is returned and a missed power press earn no powered winner. Best rally uses the full match’s longest exchange across both sides. The rally counter adds one return per fresh resolved contact that sends the ball across the net toward the opponent.

- **First Save** unlocks on completing an eligible match with at least one human diving save.
- **Ten Returns** unlocks on completing an eligible match with a single rally of at least ten qualifying returns across both sides. Records shows progress from the best eligible rally.
- **Cup Champion** unlocks on winning an existing cup.
- **First Win** unlocks on the first eligible match win by a human, including either side in 1v1.
- **Power Finish** unlocks after a completed match with a human powered winner.
- **Save Specialist** unlocks after ten human diving saves across eligible completed matches, including both sides in 1v1.

The completion bar counts earned entries from the six defined achievements. Existing career totals backfill verifiable goals on load and persist their IDs in the existing career save. Backfilled awards appear in Progression without a match-results callout.

Quick Match keeps Rematch, Change Court, and Home as the three actions. Quick Match, Classic, 2 Player and Cup results share the same stat tiles and achievement recap. Eligible solo modes show coins earned and the human side’s save and powered-winner counts. Local results show both players’ counts in left/right order. Results shows a compact daily progress line when the match advances a challenge. Full challenge details and claims are available in Progression. Newly unlocked emblems pop into the match recap with a brief team-color accent on the first presentation of Results. Reduced motion uses a steady highlight. Rematch or Next Round remains the primary action.

## Daily Challenge and coin rewards

New wallets start at zero. Existing saves carry forward their saved balance, jersey unlocks, claims, and match records.

Progression offers one optional challenge per local calendar date. The rotation repeats Quick Match completion, five successful human diving saves, and ten qualifying returns in one rally, in that order, using the local date’s day number since January 1, 1970. Each date has a stable `daily:YYYY-MM-DD` ID.

- Quick Match completion counts a win or loss in Quick Match. Saves accumulate across completed Quick Match, Classic, and solo cup rounds. The returns goal uses the longest qualifying rally across both sides in one eligible match. Separate rallies never combine.
- Free Play, Endless Rally, Tutorial, the home demo, local 1v1, and abandoned matches earn no daily progress or match coins.
- A result credits the daily ID captured when the match starts. At local midnight the current goal changes. Earned rewards remain claimable after rollover. An unfinished older goal drops out with no penalty.
- Completed eligible solo matches pay 10 coins automatically, plus 5 for a win. Manual claims pay 15 coins per completed daily and 10 coins per earned achievement. Earlier achievement unlocks are eligible once. The achievement completion bar reflects earned goals.
- The challenge cover shows its coin reward. Claims show the updated balance and a coin burst after saving. The coin sound plays at wallet arrival and follows mute and volume. Reduced motion pairs the sound with the wallet highlight and a readable confirmation. Purchasable jerseys cost 100–225 coins. Coins and jerseys provide cosmetic progression only.

## Storage

All values use localStorage on the current origin. Reads and writes handle blocked storage. Existing keys retain their original formats, and profile initialization performs no writes.

| Key | Format |
| --- | --- |
| `volley-survival-best`, `volley-chaos-wins`, `volley-chaos-losses` | Independent numeric mode records |
| `volley-season` | Run ID, selected kit, resolved score pairs, title count, and the current matchup’s court once assigned |
| `volley-tutorial` | `seen` on completion or skip |
| `volley-endless-scores` | JSON array of the five highest positive completed Endless Rally streaks |
| `volley-endless-best` | Legacy personal best used when no high-score table has been saved |
| `volley-court` | Last confirmed manual court ID |
| `volley-bot-ratings` | Per-mode and per-preset adaptation offsets, evidence and completed-match counts |
| `volley-quick-court` | Last Quick Match court, used to exclude an immediate repeat |
| `volley-local-keyboard-guide` | `seen` once players continue from the first local keyboard guide |
| `volley-touch-power-side` | `left` or `right` for the solo Power button. Defaults to right |
| `volley-touch-stick` | Legacy joystick position. If there is no saved Power position, Power appears on the opposite side |
| `volley-key-bindings` | JSON array of physical key codes for both player slots and Pause |
| `volley-volume` | Numeric string from 0 to 100 |
| `volley-wardrobe` | Legacy JSON array of claimed kit names |
| `volley-locker-edition` | `legacy` or `current` to retain the existing Orchid entitlement |
| `volley-duo` | JSON array of two profiles with name, kit, skin and hair |
| `volley-difficulty` | `easy`, `normal` or `hard` for Classic |
| `volley-mute`, `volley-motion`, `volley-shake` | Boolean strings |
| `volley-cup` | Version 1 compatibility checkpoint with tier, completed wins, owned kit name and a run ID on new saves |
| `volley-last-opponent-jersey` | Last bot jersey design, used to avoid an immediate repeat |
| `volley-career` | Version 2 JSON record with career totals, unlocks, processed match IDs, cup checkpoint, optional `quickRating`, and wallet balance, daily progress, claim IDs, and coin-purchased kit IDs |

Cup version 1 derives its fixed opponent order from the tier. Starting a cup saves the quarterfinal boundary. A resolved nonfinal win moves the saved boundary to the next round. A final win or loss clears it. Checkpoints accept a known tier, zero to two wins and an owned kit. Old checkpoints remain playable and receive a stable run ID when used.

A fresh casual match gets a new result ID. A cup round uses its run ID and round index. The final point commits records, unlocks, processed IDs, match earnings, daily progress, and the next cup boundary together in one localStorage write. The career copy then takes precedence over the separate compatibility checkpoint, even when the career copy says the cup ended and the old checkpoint could not be removed. Loading a valid career skips already processed results. Reloading starts a fresh match from the saved boundary.

The optional Quick Match estimate stores its level, accumulated evidence, and completed-match count in the same deduplicated career write. A missing or invalid estimate defaults to level 2 and zero matches. Invalid or unsupported career data opens empty records. If the career save is missing or invalid, the game can still read a valid compatibility checkpoint. A failed write keeps the latest records and cup state in memory and leaves the last durable snapshot available on reload. The game retries a pending write when Results opens and when the page is left. If storage stays unavailable, progress lasts for the current page session.

Version 1 career saves load with an empty wallet. Reward claims check the latest save and commit the balance and stable claim ID together. Purchases check current affordability and save the debit and jersey ownership in that same career record. Free kit ownership and both player profiles retain their original storage keys. A failed claim or purchase keeps the reward available to retry. Match progression can continue in memory when saving is unavailable.

## Source map and regressions

| File | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Canvas, HUD, home, dialogs and responsive design |
| `main.js`, `flow.js` | Application transitions, settings, focus, inputs and time |
| `touch-controls.js` | Pointer capture, direction-pad sectors, Power presses and layout previews |
| `career.js`, `records.js` | Result processing, atomic career and cup saves, and Records & Achievements |
| `physics.js` | Matter world, contacts, statistics, skills, scores and pickups |
| `art.js`, `cup-art.js` | Cached backdrops, athlete and jersey drawings, posters and simulation-timed effects |
| `audio.js` | Gesture-unlocked procedural audio, volume and voice lifetime |
| `locker.js` | Profiles, ownership, kit browsing, appearance editing and versus panels |
| `bot.js`, `quick-difficulty.js` | Bot input, International interception, and bounded solo bot adaptation |
| `tutorial.js`, `tournament.js` | Independent first feed and lesson controllers, cup definitions and checkpoint validation |

Run the Node suite and both builds after changing gameplay. Exercise both winners, rematch, simultaneous keys, focus loss, checkpoints, old wardrobe data and the full tutorial. Review the production build at 821 × 462 and desktop fullscreen, including a high lob and matching jerseys. See [Phase 1 report](PHASE_1_REPORT.md) for browser evidence, limitations and remaining release checks.
