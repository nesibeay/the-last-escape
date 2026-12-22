# Decisions

Where the brief was unclear I chose the simplest option and recorded it here. Newest at the bottom of each section.

## Game rules
- **Alex moves in 4 directions only** (no diagonals): the most recently pressed key wins; the joystick uses its dominant axis. Matches M1 ("4 directions") and keeps stealth timing readable.
- **Corner assist:** if Alex is blocked by a corner by less than 0.34 tiles, he is nudged around it. This is not sliding through walls (M2 stays true: a fully blocked Alex stops).
- **Light vs. lantern (M16 / "Warden's lantern lights 2.5 tiles"):** the lantern *glows* 2.5 tiles (visuals, relighting) but only its **1.2-tile core** exposes Alex in darkness. Seen = in cone **and** line of sight **and** (in torch light **or** within 1.2 tiles of the Warden).
- **Torches are wall tiles (`T`)**: they light floor tiles within 4 tiles that have line of sight from the floor tile in front of them. A snuffed torch keeps its tile; its light mask is simply removed.
- **Crates, barrels, bunks and chests block movement but not sight** (they are low). Walls, torches, the closed door and the secret stone block sight. Prison bars (`=`) block movement but not sight — that is what makes the "Warden crosses the barred window" hook possible.
- **Hiding** moves Alex into the prop tile; leaving puts him back where he stood.
- **Relighting (M15):** while he is in PATROL and within 1.5 tiles of an unlit torch, the Warden *stops* and relights it after 2 s. If he walks away early the timer resets.
- **Suspicion & states:** SUSPICIOUS freezes the Warden and turns him toward Alex. In CHASE he runs to the last position he *saw* Alex (he does not cheat), so breaking line of sight or entering darkness can lose him (M11).
- **Close call** = suspicion rose to ≥ 0.5 and fell back to 0 without a chase.
- **Stars (M20):** ★1 escape, ★2 + optional chest, ★3 + "ghost" (never reached CHASE). They are three independent goals, so the total is 1 + chest + ghost.
- **Attempts** are counted per level for the current session and saved as a lifetime total per level.
- **Squeak** is only available on levels with `milo: true` (L2+). On L1 the button is hidden.
- **Squeak target:** the tile up to 4 tiles ahead in Alex's facing direction (shortened to the last walkable tile). Warden within 8 tiles (straight distance, no line of sight needed) investigates unless he is chasing.

## Tech
- **Fixed step 60 Hz**, render interpolated by drawing the latest state (no interpolation needed at 60 fps).
- **Determinism:** `src/sim` never touches `Math.random` or time. A seeded `mulberry32` is used where randomness is needed.
- **Solver bot** (`tests/bot.js`) uses look-ahead simulation (clone state, simulate, pick the first safe policy). It proves levels are winnable; it does not hide or use Milo.
- **No build step.** Plain ES modules; tooling lives in `tools/`.
- **PNG icons and the Open Graph card are generated** by `npm run icons` (Playwright renders the same code-drawn poster). They are the only raster files and are build output, not hand-made art.
- **Fonts** (Cinzel, Nunito, latin subset, woff2) are copied from `@fontsource` into `assets/fonts` by `npm run fonts`; there are no runtime CDN requests.
- **Lighting** uses a low-resolution lightmap (8 px per tile) built from per-tile light levels and smoothed when scaled up; band quantisation gives the 3–4 visible bands. Walls are lit from their neighbouring floor tiles.
- **Palette lint** scans JS for any colour literal outside `palette.js` and HTML/CSS for hex values outside the palette.
- **CSS colours** come from custom properties that `palette.js` writes at start-up, so stylesheets carry no hex values of their own (except the few static `<meta>`/boot-background values, which are palette hexes and checked by the lint).

## Scope
- Levels 4–20 are concept silhouettes on the level-select map ("coming soon").
- Act 4 (two guards, smarter AI) and the story reveal exist only as concepts.
- Music is a procedural two-layer loop, not a composed track.
