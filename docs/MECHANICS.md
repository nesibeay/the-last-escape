# Mechanics (source of truth)

**Primary mechanics** (what the player is always doing): finding a way through the maze and avoiding the Warden (M1, M2, M7-M13, M16). **Secondary mechanics** (what feeds the primary loop): collecting keys and discovering hidden rewards (M3-M6, M14, M17-M20).

Every tunable number is in [`src/config.js`](../src/config.js). Press **M** in the game (or open with `?debug`) to see the mechanics view: vision cones, Warden state, suspicion, light zones and a scrolling event log.

Warden states: `PATROL → SUSPICIOUS → CHASE → SEARCH → PATROL`, plus `INVESTIGATE`.
Vision: half-angle 35°, range 5 tiles, blocked by walls (raycast). The Warden's lantern glows 2.5 tiles (1.2-tile bright core). Torches light radius 4 tiles. Patrol: waypoints, 1 s pause and look both ways at corners.

| # | Player action / event | Trigger | Outcome | Feedback | Test |
|---|---|---|---|---|---|
| M1 | Move (WASD/arrows/joystick) | input | Alex moves in 4 directions at 3.6 tiles/s, blocked by walls | footstep sound, walk bob, dust puff | `M1` |
| M2 | Walk into wall | collision | Alex stops, no sliding through | tiny bump sound | `M2` |
| M3 | Touch a key | overlap | keys +1 (n/3), key removed | rising chime (pitch per key), sparkle, HUD counter pops, flashback line (2.5 s, non-blocking, saved in Journal) | `M3` |
| M4 | Touch locked exit with n<3 keys | overlap | nothing opens | thud, text "Need 3 keys (n/3)" | `M4` |
| M5 | Collect 3rd key | keys == 3 | exit unlocks | door animation, sting, arrow pointing to exit | `M5` |
| M6 | Touch unlocked exit | overlap | level complete | end screen, stars, time | `M6` |
| M7 | Be inside Warden cone AND lit | each tick | suspicion meter above Warden rises 0 → 1 in 0.9 s | "?" icon fills, cone turns orange, heartbeat | `M7` |
| M8 | Leave cone / enter dark | each tick | suspicion falls to 0 in 1.5 s | cone returns to yellow | `M8` |
| M9 | Suspicion reaches 1 | threshold | Warden enters CHASE (speed 3.3, Alex 3.6) | "!" icon, alert sting, music intensifies, cone red | `M9` |
| M10 | Warden reaches Alex (< 0.6 tile) | contact | CAUGHT: freeze 0.4 s, level restarts in 1.2 s (tap or Enter to skip) | screen shake, red vignette, Warden line, attempt counter +1 | `M10` |
| M11 | Lose sight for 3 s during chase | timer | Warden goes to SEARCH: walks to last seen tile, looks around 3 s, returns to patrol | "?" icon, cone sweeps | `M11` |
| M12 | Press ACT next to crate/barrel/bunk | adjacent + Warden not within 6 tiles chasing | Alex hides (invisible, cannot move) | crate wiggles, Alex sprite hidden, hint "ACT to leave" | `M12` |
| M13 | Warden in SEARCH whose last-seen tile is within 2 tiles of Alex's hiding spot | arrival | Warden checks the spot: Alex caught (don't hide in front of him) | Warden stops, looks, then M10 | `M13` |
| M14 | Hold ACT 0.8 s next to a torch | adjacent + hold | torch snuffed, its zone becomes dark | smoke puff, light shrinks smoothly, "dark zone" ambience | `M14` |
| M15 | Warden within 1.5 tiles of unlit torch | proximity | after 2 s he relights it | flame returns with small sound | `M15` |
| M16 | Alex in dark tile | each tick | Alex visible only within 1.2 tiles of the Warden | Alex sprite dims to silhouette | `M16` |
| M17 | Press SQUEAK (L2+; cooldown 8 s) | button | Milo runs to the tile 4 ahead; Warden within 8 tiles goes INVESTIGATE: walks there, looks 3 s, returns | squeak sound, Milo animation, cooldown ring | `M17` |
| M18 | Press ACT at optional chest (hidden reward) | adjacent | chest opens once: star + an experiment file about Subject 27 | gold burst, note card, kept in the Journal | `M18` |
| M19 | Press ACT at secret passage stone (L1) | adjacent | hidden wall opens to the chest nook. After 6 s, if Alex is within 3.5 tiles and can see the spot, Milo goes to the stone and sniffs | stone grinding sound, dust; Milo squeaks, sparkle, hint line | `M19` |
| M20 | Level complete | M6 | stars: escape, + chest, + never reached CHASE ("ghost"); the three add up across runs. 3 / 6 / 9 total stars open sealed story files | star animation, best time, "close calls", "Sealed file unlocked" card; saved in localStorage | `M20` |

Test names are `tests/mechanics.test.js` cases whose title starts with the row id. Run `npm test`.
