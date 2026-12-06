# Ragdoll Volley

Developer handoff • 6 December 2026

Ragdoll Volley is a browser volleyball game for one or two people sharing a desktop keyboard. Its core skill is reading a falling ball, diving to save it, setting it with ordinary contact and timing a power shot over the net. Keep the ball legible and the court clear. The three maps share one physics model.

## Run and verify

Use Node.js 22 and npm. Run these commands from the repository root.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies on a fresh checkout |
| `npm run dev` | Start Vite and open the printed local URL, usually http://localhost:5173/ |
| `npm test` | Run physics, tutorial and tournament tests with Node's built-in test runner |
| `npm run build` | Produce the static site in `dist/` |
| `npx vite preview` | Serve the production build locally |

The project uses JavaScript ES modules, Vite 6, Matter.js 0.20.0, Canvas 2D, HTML dialogs and Web Audio. Art and audio are generated locally. There is no backend or account system. Generated builds and dependencies are ignored by Git.

## Player paths

- **First visit** opens an interactive tutorial. Completing or skipping it records a local flag. Tutorial on the home screen replays it. Only the learner appears on court. Teach D, A, W, right and left diving saves, a paused power shot, then a moving shot in slow motion. The ring changes from yellow to green and shows TAP SPACE. Success requires actual movement or ball contact. Misses get feedback and a retry.
- **Home** runs a muted, dimmed bot match behind the menu. Demo rallies omit pickups, charge glows, trails, scoring and defeat animations.
- **2 Player** opens two independent name, kit, skin-tone and hair selectors. Choose map, then select a court to trigger a 2.7-second versus intro. The names and outfits carry into the match and victory screen. The scoreboard uses only orange and blue numbers.
- **1 Player → Classic Match** opens the map cards with Easy, Normal and Hard difficulty choices. The human controls the left athlete. The computer controls the right.
- **1 Player → Training** uses a solo court. The reflective right floor lifts the ball over the net and returns it. A left-side miss resets the serve without scoring.
- **1 Player → Tournament** shows four unlocked illustrated cups. City, State, Country and International use Easy, Normal, Hard and Elite respectively. Each cup has a fixed quarterfinal, semifinal and final opponent. Three wins take the cup. A loss eliminates the player. Each round draws a random map and bypasses the picker. After the victory screen, the result returns to the bracket. Tournament progress is in memory.
- **Kit Shop** offers 18 sets. Select a player and equip one of three starter kits or claim and equip any of 15 free designs. Player 1 wears the selected kit in Classic, Training and Tutorial. Tournament allows a separate choice from all owned kits before the first round. Skin tone and hair color are independent of kit selection.
- **Settings** adjusts sound volume. Back navigates within menus. Escape exits a match to the home screen, backs out of a dialog, skips the tutorial or cancels the versus intro according to context.

## Controls

| Action | Left / solo | Right |
| --- | --- | --- |
| Move | A / D | Left / Right arrows |
| Jump | W | Up arrow |
| Dive | S | Down arrow |
| Power | Space | Period |

Movement uses held keys. Jump, dive and power use one event per press. Both players can act together. Input uses physical KeyboardEvent codes and clears on blur. Keep text fields editable while menus are open. A stationary dive defaults toward the net. Hold a direction and press dive for a directed lunge.

## Simulation contract

[physics.js](physics.js) exports Game and tuning object T. [main.js](main.js) accumulates animation-frame time and steps physics at 120 Hz with a 50 ms frame-delta cap. The 1200 × 480 court uses positive Y downward. Sand is at Y 422. The net is centered at X 600 with its top at Y 284. Side boundaries continue above the visible court. There is no ceiling. The camera expands to follow high balls without rescaling physics.

Each athlete has a head, torso, two arms, two legs and five joints. A shared negative collision group disables self-collision. Torso steering, angular balance and floor support let the limbs flop and recover. A point detaches the losing athlete's joints and scatters all six pieces. The next round rebuilds bodies, joints, cooldowns and pickup state.

A match starts in `serve`, transitions to `live`, then enters `point` or `won` on sand contact. The opposing side scores exactly once and serves next. Multiple consecutive touches are allowed. First to 10 wins. Regular matches automatically restart. Tournament matches transition to `finished`, which main.js consumes once. Demo, tutorial and training have separate landing behavior.

| Tuning area | Current values in T |
| --- | --- |
| Movement | move 5.8, jump 15.5, dive 11, diveMs 460, groundGraceMs 90 |
| Stability | steering 0.19, standHeight 57, balanceStrength 0.095 |
| Ball | gravity 1.2, ballGravity 0.55, ballBounce 0.87, ballDrag 0.0015, speedCap 21 |
| Returns | normalLift 10.8, scoopLift 12, powerSpeed 17 |
| Power | powerMs 200, cooldown 740 |
| Match | serveDelayMs 850, pointDelayMs 1650, winScreenMs 6500, winningScore 10 |
| Pickups | growthScale 1.2, speedMultiplier 1.45, effectMs 4000, pickupLifetimeMs 8000, pickupFadeMs 1200, pickupDelayMs 2200 |

Movement and shot values use Matter velocity units. Timers use milliseconds. A power press arms contact briefly. Existing overlaps and new collisions both qualify. Consume the charge once even across simultaneous limb contacts. A distant press must leave the ball trajectory unchanged. Contact angle and player velocity steer the shot. Ordinary body hits work automatically.

The ball collects one floating pickup at a time for its last hitter. Growth scales both body geometry and joint anchors. Double jump spends one extra airborne jump. Speed increases horizontal movement by 45%. Effects clear between rallies. Pickups cycle through growth, jump and speed with randomized positions biased toward the upper court.

## Where to edit

| File | Responsibility |
| --- | --- |
| [index.html](index.html), [style.css](style.css) | Canvas, score, lesson panel, menu, dialogs, responsive cards and versus animation |
| [main.js](main.js) | Mode transitions, input, storage, map selection, tutorial copy and frame loop |
| [physics.js](physics.js) | World setup, contact handling, match state, skills and pickups |
| [art.js](art.js) | Cached Beach, Moon and City backgrounds, shared athlete and kit drawing, lesson cues, trails, portraits, card art and victory scenes |
| [audio.js](audio.js) | Gesture-unlocked sound synthesis for taps, net ring, wind, collecting and cheering |
| [bot.js](bot.js) | Bot input generator, reaction intervals, positioning and interception. Hard and Elite track missed low drives within a match |
| [tutorial.js](tutorial.js) | Lesson order, constrained controls, timing cues, progression and retries |
| [locker.js](locker.js) | Player profiles, ownership, outfit composition, setup and versus presentation |
| [tournament.js](tournament.js), [cup-art.js](cup-art.js) | Cup definitions, kits, advancement and illustrated backgrounds |

### Saved browser data

All values use localStorage on the current origin. Storage access can fail, so retain sensible in-memory defaults. Preserve existing key names and kit identifiers when changing profiles.

| Key | Value |
| --- | --- |
| `volley-tutorial` | `seen` after completion or skip |
| `volley-court` | `beach`, `moon` or `city` from manual selection |
| `volley-volume` | Numeric string from 0 to 100 |
| `volley-wardrobe` | JSON array of claimed kit names |
| `volley-duo` | JSON array of two profiles with name, kit name, skin and hair colors |

## Regression checks for future changes

1. Run the build and all tests. [Physics tests](test/physics.test.js) cover contacts, boundaries, serves, scores, pickups, demo and training. [Tournament tests](test/tournament.test.js) cover advancement, opponents and defensive behavior. [Tutorial tests](test/tutorial.test.js) exercise directional saves, retries and power timing.
2. In a fresh browser profile, complete or skip onboarding, reload, and replay it from Home. Keep lesson indices aligned across tutorial.js, main.js and art.js. Recheck cue timing after changing ball gravity or hit windows.
3. Exercise simultaneous keyboard input, lost focus, custom names, saved outfits, the map picker, both winners and tournament elimination. Check the smallest desktop layouts at 821 × 462 and 907 × 510 as well as fullscreen.
4. Inspect visual alignment and listen to the sound mix in a browser. Node tests do not exercise DOM layout, audio playback or human input feel.

## Release status

Desktop keyboard play is the current target. Touch controls, online multiplayer and a pause menu are absent. Losing focus clears input but does not explicitly pause simulation. The default Vite build uses root-relative asset URLs. Before a CrazyGames upload, build with `npm run build -- --base=./`, inspect the generated paths and test in the portal preview. GitHub source publication and game hosting are separate steps.

Keep this document current when changing features, controls, save data or defaults.
