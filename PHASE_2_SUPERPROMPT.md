# Ragdoll Volley Phase 2 implementation prompt

Work in the existing Ragdoll Volley repository. Finish the remaining Phase 1 presentation work first, then implement Phase 2 in the order below. The goal is to make another match feel worthwhile while keeping Quick Match immediate, the ball readable, and the volleyball fair. Deliver working changes, tests, and visual evidence.

## Start from the current build

Read `SPECIFICATION.md`, `SPECIFICATION_ITERATION.md`, `PHASE_1_REPORT.md`, and the relevant source and tests. Review the working tree and preserve existing changes. Run the game, complete a Quick Match, start a Rematch, and inspect floating pickups, collection feedback, and the indicators at the bottom of the court on Beach, Moon, and City. Use the current POWER and SAVE effects, painted scoreboard, equipped-athlete results, and illustrated menus as the visual reference. Capture representative before frames at 821 × 462.

Quick Match, persistent match results, rematches, cup checkpoints, and resolved-contact feedback already exist. Build on them. Preserve Quick Match at first to five against Easy on Beach from Home, the existing court override on Change Court, and the first-to-ten rules in Classic, local play, and cups. Preserve physics, controls, power timing and strength, tutorial retries, practice, pause, and the existing settings and save behavior. Keep the build static and playable offline. Keep the direct Home → Quick Match → Rematch route available without new menus or reward prompts.

## Finish Phase 1 presentation

### Redraw the floating pickups for all courts

Redraw Grow, Double Jump, and Speed in one hand-drawn volleyball equipment style that fits Beach, Moon, and City. Use the same recognizable silhouette on every court. An example direction is a jersey or athlete with outward expansion marks for Grow, two stacked rise marks for Double Jump, and a court shoe with short speed lines for Speed. Choose symbols after seeing them at gameplay scale. Keep the lightning silhouette associated with the power shot so Speed and power readiness are easy to distinguish.

Use strong navy outlines, cream accents, and restrained colors that read against sand, lunar terrain, and the city court. Keep the pickup outline and silhouette clearly distinct from the ball. Small court-specific contrast or material accents are welcome if they help visibility. Reuse the pickup glyph in collection feedback and the active-effect indicator so players can follow what they collected and which side got it. Use bounded, short effects that leave the outgoing ball visible. In reduced motion, retain a clear static mark.

Treat this as an art and readability pass. Preserve the existing pickup spawn behavior, collision radii, last-hitter ownership, gameplay effects, and lifetimes. Grow and Speed remain timed effects. Double Jump remains a single extra airborne jump and its indicator should reflect availability and consumption.

### Redesign the bottom power and pickup indicators

Redraw the bottom-of-court cluster using the same illustrated outlines and confident shapes as the POWER and SAVE callouts. Carry the orange and blue side identities through the existing power meter and active pickup icons. Build a compact, predictable position for each side, with enough room for both players to show more than one effect at once. Keep it clear of feet, the ball, the net, and landing marks at 821 × 462 and during camera zoom.

Give the **power shot meter** distinct ready, charged, and recharging states using shape and fill as well as color. Use real game state for the meter. Keep the existing POWER callout reserved for a successful contact.

Give **active pickups** the same symbols used by their floating versions. Show remaining time for Grow and Speed with a compact fill or countdown. Use an availability mark for Double Jump and a brief spent mark only if it improves readability. Keep durations and ownership readable when both players wear the same kit, with sound muted, and in reduced motion. Verify indicators during simultaneous effects, pause and resume, pickup expiry, point transitions, restart, rematch, and exit.

### Verify the remaining Phase 1 items

- Capture a normal-speed reach, save, set, power hit, and point on the final build. Review pickup spawn, collection, expiry, Double Jump use, and recovery on all three courts. Confirm the new art stays out of the ball path during play and a camera zoom.
- Review the first visit, rematch, focus loss and return, sound and crowd balance, and the board at a high lob. Reproduce any visible camera or layout issue before changing it and keep fixes local to presentation.
- Check 821 × 462 and 1366 × 768 with keyboard input, longer player names, matching kits, mute, and reduced motion. Record what was verified in software and what still needs human playtesting, physical audio, other browsers, low-spec hardware, or CrazyGames preview access.
- Leave automatic post-point replays out of the regular match flow for this pass. The Phase 1 experiment remains a separate candidate until it has a demonstrated pacing benefit.

## Implement Phase 2 in order

### Save competitive results and career records

Use completed game results and resolved competitive events as the sources for persistent progress. Record wins, losses, best rally, successful saves, powered winners, and cup victories. Separate Quick Match, solo Classic by difficulty, local play, and cup records where relevant. Present local results without conflating human and CPU credit. Define which side qualifies for each statistic, using the actual game event. Use a documented, tested rule for powered winners based on the scorer's last qualifying POWER or PERFECT contact and the absence of a valid opponent return before the point.

Use one stable result ID for each completed match and a stable completion ID for each championship. Keep accumulation, processed IDs, and any rewards together in a versioned save update. A result can be processed only once, even if the results screen rerenders, a button is pressed twice, a rematch starts, or the browser reloads. A rival saving the ball should not advance the solo player's save total. Exclude demo, tutorial, training, and abandoned games from competitive records. Preserve between-round cup continuation and award a championship once when the final resolves.

Add a small Career view reachable from Home or 1 Player, with a useful empty state and the same Phase 1 menu styling. Keep Results focused on the winner, score, and Rematch. Use a compact summary of new progress only where it helps the player understand what they earned.

### Add a small achievement set

Start with First Save, Ten Returns, and Cup Champion. State the exact condition for each and show visible progress. Use a committed competitive result to recognize the first successful human save and the first ten-return rally. Use the confirmed championship event for Cup Champion. Keep awards idempotent across repeated navigation, reload, and rematch. Deliver notices after a rally or on results and keep the next action reachable.

### Add optional daily challenges

Start with a small deterministic rotation such as complete one Quick Match or record five successful saves across eligible matches. Each challenge has a date-based ID, a clear goal, and visible reset information. Define the day boundary and assign a match to one day consistently if midnight passes during play. Preserve eligible progress on offline reload. Handle repeated claims, conflicts between dates, and unavailable storage without duplicate rewards or blocked navigation. Skip days without penalties or streak loss. Keep the challenges outside the path to start or replay a match.

### Protect existing profiles and the locker

Preserve the existing tutorial and settings keys, court and difficulty settings, both player profiles, every owned kit, equipped selections, and the cup checkpoint. Keep all 18 existing kits available on their current terms. Add useful Owned, Available, and Equipped filtering where it helps navigation. Handle old, partial, corrupt, and unavailable saves without preventing play. Migration should be repeatable and should preserve usable data. Never surface a durable unlock or purchase confirmation when the save failed.

### Prototype earned cosmetic coins only after validating the match loop

Use the roadmap's initial prototype values of 10 coins for an eligible completed match, 5 extra for a win, and 30 for the first new cosmetic jersey. Apply prices only to new designs. Keep previews and purchase results clear. Keep real-money sales, random rewards, gameplay boosts, and mandatory progression outside Phase 2. Keep the economy disabled in the visible build while the rematch experience, duplicate prevention, or save migration is unverified. Career records, locker filtering, and other independent work can proceed while human playtesting is pending.

Keep new pickups, courts, mobile controls, network features, and new game modes for later phases. Avoid unrelated refactors or dependency additions.

## Delivery and acceptance

- Implement in small, reviewable stages. Run `npm test` and `npm run build -- --base=./` on the final candidate. Add focused tests for event attribution, duplicate awards, both sides winning, abandoned matches, cup continuation, migration, midnight, and storage failure. Test fast repeated Rematch actions and the boundary scores 4–4 in Quick Match and 9–9 in Classic.
- In the real browser, verify Home → Quick Match → Results → Rematch, a second consecutive match, all pickup states, Career, the achievement view, and the daily challenge view. Include keyboard focus, Back behavior, mute, reduced motion, and 821 × 462 layout. Check a nested relative-path production build.
- Capture before and after frames of floating and active pickups on Beach, Moon, and City. Include a short frame sequence covering pickup collection, a successful save, a powered hit, and a point. Capture the new progression UI and Results without clutter.
- Aim to observe five first-time human players before enabling the economy. Record time to first return, understanding of the pickup indicators, willingness to choose a rematch, and any confusion about rewards. When people or hardware are unavailable, identify those checks as pending and keep the affected feature disabled if it depends on that evidence.
- Update the current specification and roadmap with completed work and explicit deferrals. Include changed files, verification commands and outcomes, browser and screen sizes, capture links, save compatibility, known issues, and features still disabled. Report actual results from the checks performed.
