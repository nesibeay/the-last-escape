# CLAUDE.md — The Last Escape

Project rules for anyone (human or AI) changing this repo.

## What this is
A top-down 2D stealth-maze game for the ART100 course. Alex escapes a fortress prison. The twist:
**light is the guard's eyes** — the Warden only sees Alex if Alex is inside his vision cone AND in light.

## Hard rules
1. **No combat, no health bar, no lives.** Being caught restarts the level instantly. Never add these.
2. **Keep the light twist.** Visibility = cone AND light. Darkness is safe. Do not remove it or make it cosmetic.
3. **`docs/MECHANICS.md` is the source of truth.** Rows M1–M20 define behaviour. If code and table disagree, fix one of them in the same commit. Every row has at least one automated test.
4. **Every tunable number lives in `src/config.js`.** No magic numbers in `src/sim/`.
5. **Only the palette.** Colours are defined once in `src/render/palette.js`. `npm run lint:palette` must pass. No image files are needed; all art is drawn in code.
6. **Pure logic stays pure.** `src/sim/` has no DOM, no `Math.random`, no `Date.now`. It must be deterministic (fixed 60 Hz step, seeded RNG).
7. **Change one thing at a time.** Small, reviewable changes; one concern per commit (Conventional Commits).
8. **Run `npm test` before every commit.** Every commit leaves the game runnable.
9. No framework, no build step for the game itself (vanilla ES modules + Canvas 2D). Node is only for tests/tools.
10. All asset paths are relative (the site is served from a sub-path on GitHub Pages).

## Layout
- `src/sim/` pure game logic (grid, collision, light, Warden AI, interactions)
- `src/levels/` ASCII level maps + story data
- `src/render/` Canvas drawing (palette, sprites, lighting, particles)
- `src/input/` keyboard + touch
- `src/audio/` synthesized WebAudio
- `src/ui/` screens (title, level select, journal, end card)
- `tests/` `node --test` suite · `tools/` dev servers, gallery, screenshots, QR, deploy checks
- `docs/` DESIGN, MECHANICS, DECISIONS, DEMO_SCRIPT, FOR_THE_DECK

## Commands
`npm test` · `npm run dev` · `npm run lint:palette` · `npm run shots` · `npm run qr` · `npm run check:deployed`
