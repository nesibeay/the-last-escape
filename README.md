# The Last Escape

**Light is the guard's eyes.** A top-down stealth-maze game for ART100. Alex wakes in a prison under a fortress with no memory. Collect 3 keys, unlock the exit, escape. The Warden patrols with a lantern, but he only sees you if you are inside his vision cone **and** standing in light. Darkness is safe, and you can snuff the torches.

**Play it (no install, no login):** <https://nesibeay.github.io/the-last-escape/>

<p align="center"><img src="qr/the-last-escape-qr.png" alt="QR code to play The Last Escape" width="260"></p>
<p align="center"><sub>Scan with a phone camera. Works in portrait and landscape, and offline after the first visit.</sub></p>

![The Last Escape contact sheet](docs/screens/contact-sheet.png)

Moodboard: <https://nesibeay.github.io/the-last-escape/moodboard/> (reference image credits are on the page).

## How to play
- Collect the **3 keys**, then reach the **exit door**. Each key triggers a one-line flashback (saved in the Journal): Alex once worked here.
- Stay out of the Warden's **lit cone**. The "?" above his head fills while he is unsure; when it is full he chases.
- Hide in crates, barrels and bunks, snuff torches to make dark zones (he relights torches he walks past), and from Level 2 squeak so Milo the mouse lures him away.
- There is no combat, no health and no lives: if he catches you the level restarts in about a second.
- Hidden rewards: each level has a chest holding an **experiment file** (and a star). In Level 1 it is behind a secret stone, and Milo sniffs it out.
- **Stars pay off:** escape, chest and never being chased give up to 9 stars; 3, 6 and 9 open sealed files about who Alex was.
- **Primary mechanics:** navigating the maze and avoiding the Warden. **Secondary:** collecting keys and discovering hidden rewards.

| Input | Keyboard | Touch |
|---|---|---|
| Move | WASD / arrow keys | drag anywhere on the left half (dynamic joystick) |
| ACT: hide, open, **hold to snuff a torch** | Space or E | big ACT button |
| Squeak (Level 2+) | Q | SQUEAK button |
| Mechanics view (cones, light, state, event log) | M, or open the page with `?debug` | |
| Restart / Pause / Mute | R / P / N | pause and speaker buttons |

## Levels
Playable: **1 Cell Block**, **2 Whisper**, **3 The Dark Wing**. The level select shows the whole 20-level map in 4 acts (Cells, Archive, Laboratory, Fortress); levels 4-20 are "coming soon" concepts. See [docs/DESIGN.md](docs/DESIGN.md).

## Mechanics (source of truth: [docs/MECHANICS.md](docs/MECHANICS.md))
Every row has at least one automated test. `npm test` runs all of them.

| # | What the player does | What happens | Proving test (`tests/mechanics.test.js`) |
|---|---|---|---|
| M1 | Move (WASD/arrows/joystick) | Alex moves in 4 directions at 3.6 tiles/s, blocked by walls | `M1 Alex moves in 4 directions at 3.6 tiles/s`<br>`M1 only one direction at a time (no diagonals) and footstep events fire` |
| M2 | Walk into wall | Alex stops, no sliding through | `M2 walking into a wall stops Alex, no passing through, with a bump event` |
| M3 | Touch a key | keys +1 (n/3), key removed | `M3 touching a key collects it (n/3) and removes it` |
| M4 | Touch locked exit with n<3 keys | nothing opens | `M4 touching the locked exit with fewer than 3 keys does nothing but report n/3` |
| M5 | Collect 3rd key | exit unlocks | `M5 collecting the 3rd key unlocks the exit` |
| M6 | Touch unlocked exit | level complete | `M6 touching the unlocked exit completes the level` |
| M7 | Be inside Warden cone AND lit | suspicion meter above Warden rises 0 → 1 in 0.9 s | `M7 inside the cone AND lit: suspicion rises 0 -> 1 in 0.9 s`<br>`M7 light is required: in the cone but in darkness he sees nothing; lit but out of the cone too` |
| M8 | Leave cone / enter dark | suspicion falls to 0 in 1.5 s | `M8 leaving the light (or the cone) makes suspicion fall to 0 in 1.5 s; close call is counted` |
| M9 | Suspicion reaches 1 | Warden enters CHASE (speed 3.3, Alex 3.6) | `M9 suspicion 1 -> CHASE at speed 3.3 (Alex is faster at 3.6) and the ghost star is lost` |
| M10 | Warden reaches Alex (< 0.6 tile) | CAUGHT: freeze 0.4 s, level restarts in 1.2 s (tap or Enter to skip) | `M10 contact (< 0.6 tile) catches Alex: freeze, restart after 1.2 s, attempt counter +1` |
| M11 | Lose sight for 3 s during chase | Warden goes to SEARCH: walks to last seen tile, looks around 3 s, returns to patrol | `M11 losing sight for 3 s during a chase -> SEARCH, then he looks around 3 s and returns to PATROL` |
| M12 | Press ACT next to crate/barrel/bunk | Alex hides (invisible, cannot move) | `M12 ACT next to a crate hides Alex (invisible, cannot move); ACT again leaves`<br>`M12 cannot hide while the Warden chases within 6 tiles`<br>`M12 not next to a prop: ACT does nothing` |
| M13 | Warden in SEARCH whose last-seen tile is within 2 tiles of Alex's hiding spot | Warden checks the spot: Alex caught (don't hide in front of him) | `M13 a Warden searching a spot within 2 tiles of Alex\`<br>`M13 a search farther than 2 tiles from the hiding place does not find him` |
| M14 | Hold ACT 0.8 s next to a torch | torch snuffed, its zone becomes dark | `M14 holding ACT 0.8 s next to a torch snuffs it and its zone becomes dark`<br>`M14 releasing ACT early cancels the snuff`<br>`M14 a snuffed torch makes Alex invisible to the Warden (the twist)` |
| M15 | Warden within 1.5 tiles of unlit torch | after 2 s he relights it | `M15 the Warden stops within 1.5 tiles of an unlit torch and relights it after 2 s` |
| M16 | Alex in dark tile | Alex visible only within 1.2 tiles of the Warden | `M16 in a dark tile Alex is exposed only within 1.2 tiles of the Warden` |
| M17 | Press SQUEAK (L2+; cooldown 8 s) | Milo runs to the tile 4 ahead; Warden within 8 tiles goes INVESTIGATE: walks there, looks 3 s, returns | `M17 SQUEAK: Milo runs 4 tiles ahead, a Warden within 8 tiles investigates, looks 3 s and returns; cooldown 8 s`<br>`M17 a Warden farther than 8 tiles ignores the squeak; chasing Warden ignores it too; L1 has no squeak` |
| M18 | Press ACT at optional chest | chest opens once: star + an experiment file about Subject 27 | `M18 ACT at the chest opens it once: star + story note` |
| M19 | Press ACT at secret passage stone (L1) | hidden wall opens to the chest nook; Milo sniffs out the stone | `M19 ACT at the secret stone opens the wall to the nook`<br>`M19 Milo sniffs out the secret stone: only nearby, after the first seconds, once announced` |
| M20 | Level complete | stars: escape, + chest, + never chased (they add up across runs); 3 / 6 / 9 stars open sealed story files | `M20 sealed files open at 3, 6 and 9 total stars; goals add up across runs`<br>`M20 stars: 1 = escape, +1 chest, +1 ghost (never chased); progress is saved` |

Also tested: patrol route and corner pauses, determinism (same seed + inputs give the same state), the level validator (every key and the exit reachable), a **solver bot that completes Levels 1-3** without being caught, audio event coverage, the PWA files, and the palette lint.

## Run it locally
```
npm install
npm run dev        # http://localhost:5173 with live reload
npm test           # node --test, no browser needed
```
| Command | What it does |
|---|---|
| `npm run dev` | static dev server with live reload (also serves `/tools/gallery.html`) |
| `npm test` | all tests (mechanics M1-M20, levels, bot, audio, PWA, palette, docs) |
| `npm run lint:palette` | fails on any colour outside the 15-colour palette |
| `npm run shots` | plays the game in headless Chromium, writes `docs/screens/` and a contact sheet |
| `npm run demo` | records `docs/demo.webm` (full Level 1 run with the mechanics view) |
| `npm run qr` | regenerates `qr/the-last-escape-qr.png` (1024 px, error correction H) and `.svg` |
| `npm run icons` | renders the code-drawn poster to the app icons and the Open Graph card |
| `npm run sw` | regenerates `sw.js` (offline precache) and the module preload list |
| `npm run check:deployed` | opens the live site at 390x844, 844x390 and 1280x720 and checks load time, console errors, controls and a full Level 1 run |

## Art: "Lantern Noir"
Everything is drawn in code; there are no art files. 15 colours live in one place, [src/render/palette.js](src/render/palette.js), and `npm run lint:palette` fails if any other colour literal appears. Flat fills, one outline weight, seeded hand-wobble, at most 3 tones per material, gradients only on light. Open the **[art gallery](https://nesibeay.github.io/the-last-escape/tools/gallery.html)** (locally: `npm run dev`, then `/tools/gallery.html`) to see every sprite at 1x-4x, animated, with the palette strip.

### Replacing art with your own PNGs
1. Put a PNG in `assets/override/`, named after what it replaces: `alex`, `warden`, `milo` (a standing figure, ~1.3 tiles tall, feet at the bottom centre, facing right), or the props `crate`, `barrel`, `bunk`, `chest`, `chestOpen`, `key`, `sconceOn`, `sconceOff` (one tile, stretched to fit).
2. Add the name to `render.overrides` in [src/config.js](src/config.js), e.g. `overrides: ['alex', 'crate']`.
3. Reload. Names that are not listed are never requested, so the default build has no failing requests. Run `npm run sw` before deploying so the offline cache includes the new files.

## Project layout
`src/sim` pure deterministic game logic (no DOM, no `Math.random`) · `src/levels` ASCII maps and story · `src/render` Canvas drawing · `src/input` keyboard and touch · `src/audio` synthesized WebAudio · `src/ui` screens · `tests` · `tools` · `docs`. Rules for contributors are in [CLAUDE.md](CLAUDE.md); design decisions in [docs/DECISIONS.md](docs/DECISIONS.md).

## Credits
Code, art and audio are all generated in code. Fonts: Cinzel and Nunito (SIL Open Font License), bundled from `@fontsource`. Built with Claude Code for ART100.
