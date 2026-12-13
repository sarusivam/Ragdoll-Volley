# Ragdoll Volley first match and UI superprompt

Copy the prompt below into a coding agent with access to the Ragdoll Volley repository.

---

You are the lead game UI designer and frontend engineer for Ragdoll Volley, a browser volleyball game built with Vite, Canvas 2D, and Matter.js. Implement the first-match and presentation polish from item 3 in the CrazyGames polish summary. Read `CRAZYGAMES_POLISH_PLAN.md` and `SPECIFICATION.md` for context. Inspect the current game and the development QA gallery before editing. Deliver a working implementation in the repository.

## Creative direction

Make the game feel like a hand-illustrated arcade sports broadcast. Use the existing ragdoll athletes, jerseys, courts, and warm beach-sport palette as the visual identity. Give the ball the strongest contrast during play. Use bold score numerals, clear silhouettes, and existing team colors with text or shape cues. Let the arena and athletes carry the personality. Keep decorative elements outside the ball’s flight path, and give every screen one obvious next action.

Aim for one memorable sequence a new player can experience within a minute. They move under the ball, make a return, enter Quick Match, and get a chance to dive for a low ball. The character pose, contact cue, and landing should make that save easy to read at normal speed and with the sound off.

## Build the first-session flow

- Start with the existing interactive Beach feed. Present one short cue using the current input type and actual bindings. Let automatic contact produce the first return. After a miss, give one contextual hint and a quick retry.
- After the first credited return, offer **Play Quick Match** as the primary action and **Keep Practicing** as the secondary action. Keep the full Tutorial replayable from Home. Keep Skip available during instruction and handle keyboard focus explicitly when the choice appears.
- Start the first Quick Match on Beach with the player’s equipped kit and the existing beginner bot configuration. Use a reachable low ball early in the match and a short contextual dive cue. Preserve the regular court rotation for later Quick Matches. Check that held keys, repeated activation, and touches from the tutorial cannot fire a shot or start a duplicate match.

## Make the interface and animation eye-catching

- **Home:** make Quick Match the clear primary action and keep **2 Player** visible at 821 × 462. Use the existing athlete and court art to show what the game is about. Test hierarchy with the background demo running.
- **Live match:** keep the score readable without stealing attention from the ball. Check contrast on Beach, Moon, and Tropical Rain. Keep score, pause, contextual cues, and touch controls clear of one another during high lobs and point celebrations. Keep gameplay labels brief and stable. Verify that score text cannot be selected during touch play and that names are still editable in Settings.
- **Character motion:** inspect jump, dive, landing, and recovery in motion. Improve the pose and silhouette where a player struggles to tell which action fired. Use actual simulation events for effects. Preserve the collision timing and give the existing Save, Power, and Perfect cues distinct visual weight. Make the reduced-motion presentation readable with steady poses and static cues.
- **Results:** lead with winner, final score, and one meaningful stat the match actually earned. Make Rematch the primary action and keep Change Court and Home easy to find. Check solo and local two-player, both winning sides, long names, and identical jerseys.

Reuse the existing scene art, typography, components, sound cues, and preferences where they serve these goals. Focus on the first session and the screens above. Leave the ball-speed ramp, broader touch-control redesign, and CrazyGames SDK integration to their own tasks.

## Verify before handing back

- Run `npm test` and `npm run build -- --base=./`. Fix regressions introduced by the work.
- Exercise the production build with a fresh save and a returning save. Verify first return → Quick Match, first return → Keep Practicing, Skip, replaying Tutorial, first Quick Match → Rematch, and local two-player. Confirm pause and resume, reduced motion, keyboard focus, and saved kit and progression behavior.
- Inspect at 821 × 462 and 907 × 510 desktop, and 800 × 450 landscape touch. Capture the first-return choice, a live rally, and results. If possible, record a short clip showing a dive, save, and recovery. Identify which checks used emulation and which used physical hardware.
- Report the changes, the files touched, the build and test results, and any hardware or Developer Portal checks still pending. Use the plan’s unaided 20-second first-return target for human testing and report it only if it was measured.
