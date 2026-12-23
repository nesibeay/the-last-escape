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

## Instructor feedback (23 Dec)
- **Primary / secondary mechanics** are named in MECHANICS.md, README and the deck: primary = maze navigation and avoiding the Warden; secondary = keys and hidden rewards.
- **Chests hold experiment files** (clues about the trials and Subject 27), so exploring feeds the story.
- **Stars buy story:** total stars open three sealed files at 3 / 6 / 9 (`CONFIG.stars.secretAt`). Stars are now cumulative per goal across runs, so a chest run and a ghost run together count.
- **Milo's hint** (M19) waits 6 s and needs line of sight to the stone, so the first seconds stay about moving and he never walks through walls.
- **Twenty levels** stay as concepts; the three playable levels are the examples.

## Release (art, audio, deploy)
- **Audio:** WebAudio only. An `AudioContext` is created on the first pointer, key or touch event (browser autoplay rules). A drone and slow pad run always; a tension layer (tritone saws behind a low-pass) and a heartbeat follow the highest of suspicion, chase, proximity (within 7 tiles) and search. Sounds from events further than 12 tiles away are quiet and panned. The mute flag is saved and applied instantly. A test requires every sim event to be either a sound or listed as silent on purpose.
- **Service worker** registers only on https, never on localhost, so local edits are never cached. Pages are network-first (fresh after a deploy), everything else cache-first. The cache name is a hash of all files, so each deploy replaces the old cache.
- **Module preload:** `index.html` carries a generated `modulepreload` list so the browser fetches the whole import tree in parallel (about 1-1.5 s cold load on the live site). `npm run sw` regenerates it; a test fails if it is stale.
- **Pages deploy** is a GitHub Actions workflow (test, then deploy). deploy-pages occasionally raced the artifact upload ("Found 0 artifacts") on the first runs, so the workflow waits 20 s before deploying.
- **Replays:** the solver bot can record its winning inputs; `window.__tle.startReplay(inputs)` feeds them to the real game loop. The sim is deterministic, so the replay is exact. Tools (shots, demo video, deployed check) use this for "a full Level 1 run" instead of fragile real-time key timing; real keyboard and touch input are checked separately in the deployed check.
- **Art overrides** are opt-in (`CONFIG.render.overrides`), so the default build never requests a file that does not exist.
- **Deployed load time** is measured as the median of three cold-cache loads, because a single run on a shared machine varied between 1 s and 7 s.
- **Demo video** is a WebM (Playwright's native format) rather than MP4, to avoid an encoding dependency.

## Moodboard page (23 Dec)
The course card asks for an online moodboard. `moodboard/` is a static page of free-licence reference images from Wikimedia Commons, credited on the page. It is the one place with image files: it is not part of the game, is not loaded by it and is not precached for offline play.
