# The Last Escape — Design

## One-line pitch
Alex wakes in a medieval prison with no memory. The Warden patrols with a lantern. Collect 3 keys, unlock the exit, escape — and remember who you were. **Light is the guard's eyes.**

## Core mechanic
- **DO:** explore the maze and collect keys.
- **WHILE NOT:** being seen by the Warden.
- **IF** keys 3/3 → the exit unlocks. **IF** seen too long → caught, the level restarts instantly.
- **The twist:** the Warden only sees Alex if Alex is inside his vision cone **and** standing in light. Darkness is safe. Alex can snuff torches to make dark zones; the Warden relights torches he walks past, so darkness is temporary and has to be planned.

No combat, no health bar, no lives.

## Cast
| Who | Role |
|---|---|
| **Alex** | Blue hoodie, clever, no memory, wants out. Prisoner "Twenty-Seven". |
| **The Warden** | Dark uniform, helmet, ring of keys, swinging lantern. Says "Back in your cell, Twenty-Seven." |
| **Milo** | Small grey mouse. From Level 2 he squeaks to lure the Warden away. |

## Story
Every key triggers a one-line flashback (collected in the Journal). The clues say Alex once **worked here** — Twenty-Seven is not a prisoner number, it is a page number in the fortress ledger. The final reveal (Act 4) is presented only as a concept; the three playable levels plant the clues.

## World: 20 levels, 4 acts
| Act | Levels | Theme | New ideas |
|---|---|---|---|
| 1 · Cells | 1–5 | patrol and hiding | keys, patrol, hide, snuff |
| 2 · Archive | 6–10 | light and Milo | lit shelves, squeak puzzles |
| 3 · Laboratory | 11–15 | switches and gates | pressure plates, timed gates |
| 4 · Fortress | 16–20 | two guards, smarter AI | second Warden, search patterns |

Playable build: **Levels 1–3** (data-driven; add a file in `src/levels/` and register it in `index.js`).

| # | Title | Act | Status |
|---|---|---|---|
| 1 | Cell Block | Cells | playable |
| 2 | Whisper | Cells | playable (Milo) |
| 3 | The Dark Wing | Cells | playable (two lit zones, relighting) |
| 4 | Roll Call | Cells | coming soon |
| 5 | The Long Corridor | Cells | coming soon |
| 6 | Dust & Ledgers | Archive | coming soon |
| 7 | The Reading Room | Archive | coming soon |
| 8 | Candle Stacks | Archive | coming soon |
| 9 | Index of Names | Archive | coming soon |
| 10 | The Missing Page | Archive | coming soon |
| 11 | Cold Iron | Laboratory | coming soon |
| 12 | The Gate Switch | Laboratory | coming soon |
| 13 | Glass & Brass | Laboratory | coming soon |
| 14 | Pressure | Laboratory | coming soon |
| 15 | Subject Twenty-Seven | Laboratory | coming soon |
| 16 | Two Lanterns | Fortress | coming soon |
| 17 | The Watchtower | Fortress | coming soon |
| 18 | The Warden's Study | Fortress | coming soon |
| 19 | The Gate House | Fortress | coming soon |
| 20 | Daybreak | Fortress | coming soon |

## Engagement design
- **0–10 s:** Alex starts in the cell, door open, first key visible ~6 tiles away, no enemy. Prompts are contextual.
- **~15 s hook:** the Warden crosses the barred window; the player sees his cone and learns his rhythm safely.
- **Escalation in L1:** key 1 is free · key 2 needs a timing gap · key 3 needs hiding or snuffing a torch · the optional chest sits behind a secret stone.
- **One more try:** restart in under 1 s, attempt counter, best time, close calls, stars. The end card says what was missed.
- **Cliffhanger:** the end card of each level teases the next one.
- **Juice:** screen shake on catch, rising key chime, torch flicker, drifting dust, vignette, heartbeat near the Warden, music tension layer in chase.

## Art direction: "Lantern Noir"
Flat vector, drawn entirely in code from a 15-colour palette. The dungeon is mostly darkness; shapes are flat and bold, silhouettes read first, warm light is the hero. Flat fills on objects, consistent dark outline, seeded hand-wobble on edges, max 3 tones per material, gradients only on light (3–4 bands, film grain, vignette). See `docs/DECISIONS.md` for details and `tools/gallery.html` for every asset at 1×–4×.

## Technical shape
Vanilla ES modules + Canvas 2D. Pure deterministic logic in `src/sim/` (fixed 60 Hz), rendering in `src/render/`, input in `src/input/`, levels as ASCII maps in `src/levels/`. Offline PWA, deployed to GitHub Pages.
