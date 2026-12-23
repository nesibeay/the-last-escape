# The Last Escape: one page for the deck

**Name:** The Last Escape  **Play:** <https://nesibeay.github.io/the-last-escape/>  **QR slide:** `qr/the-last-escape-qr-slide.png` (also `qr/the-last-escape-qr.png`, 1024 px, error correction H, and `.svg`)

## Pitch (one line)
A top-down stealth-maze game where **light is the guard's eyes**: you can only be seen if you are in the Warden's vision cone *and* standing in light, so darkness is your weapon and you can snuff the torches.

## The story in three lines
Alex wakes in a fortress prison with no memory. Every key you find unlocks a flashback, and the clues say Alex once *worked* here: "Twenty-Seven" is a page number in the ledger, not a prisoner number. The Warden's line: "Back to your cell, number 27."

## The twist, in one picture
Visible = **in the cone** AND **in light**. (Slide idea: left, Alex in the cone but in shadow, safe. Right, Alex in the cone and in torchlight, the "?" fills.) Screenshot: `docs/screens/05-l1-mechanics-view.png`.

## The 8 mechanics, in plain words
1. **Move and bump:** walk in four directions; walls stop you.
2. **Collect 3 keys:** each one plays a chime and a flashback; the exit unlocks at 3.
3. **See and be seen:** the Warden has a cone of vision; a "?" meter fills when you are lit inside it.
4. **Darkness is safe:** step out of the light and the meter drains; he can only spot you up close in the dark.
5. **Chase and caught:** a full meter starts a chase; he is slower than you. Caught means an instant restart, with no health bar and no lives.
6. **Hide:** crates, barrels and bunks hide you, but do not hide where he is about to search.
7. **Snuff the torch:** hold the button to put out a torch and make a dark zone; he relights torches he walks past, so darkness is temporary.
8. **Squeak (from Level 2):** Milo the mouse runs ahead and lures the Warden away.
Primary mechanics: maze navigation and avoiding the Warden. Secondary: collecting keys and discovering hidden rewards.

## Why collect stars
Each level gives up to 3 stars (escape, chest, never chased). Chests hold **experiment files** about Subject 27. Totals of 3, 6 and 9 stars open **sealed files** that reveal who Alex was.

## The 20-level map (4 acts; Levels 1-3 are playable now)
| Act | Levels | Theme | New ideas |
|---|---|---|---|
| 1 · Cells | 1-5 | patrol and hiding | keys, patrol, hide, snuff (**1 Cell Block, 2 Whisper, 3 The Dark Wing playable**) |
| 2 · Archive | 6-10 | light and Milo | lit shelves, squeak puzzles |
| 3 · Laboratory | 11-15 | switches and gates | pressure plates, timed gates |
| 4 · Fortress | 16-20 | two guards, smarter AI | second Warden, search patterns, the reveal (20 "Daybreak") |

## Key screenshots (all in `docs/screens/`)
| File | Caption |
|---|---|
| `01-title.png` | Title: the code-drawn fortress poster, with the QR on desktop. |
| `03-l1-start.png` | Level 1: Alex in the cell, first key in sight, no enemy yet. |
| `05-l1-mechanics-view.png` | The mechanics view: cone, lit zones, suspicion, event log. |
| `04-l1-key-and-flashback.png` | Key 1: chime, sparkle and a flashback line. |
| `09-caught.png` | Caught: red vignette, "Back in your cell, Twenty-Seven." Restart in about a second. |
| `07-l1-complete.png` | Escaped: stars, time, close calls, teaser for Level 2. |
| `10-l2-whisper.png` | Level 2: Milo the mouse and the squeak. |
| `11-l3-dark-wing.png` | Level 3: two lit zones and relighting torches. |
| `21-phone-portrait-l1.png`, `21-phone-landscape-l1.png` | On a phone: dynamic joystick and big ACT button. |
| `contact-sheet.png` | Everything on one sheet. |
Video: `docs/demo.webm` (a full Level 1 run, mechanics view on).

## Art direction: "Lantern Noir"
Flat vector, drawn entirely in code, 15 colours only. The dungeon is mostly darkness; warm light is the hero. Silhouettes first, one outline weight, seeded hand-wobble, gradients only on light. `tools/gallery.html` shows every asset at 1x-4x.

## Numbers worth quoting
20 mechanics rows, each with an automated test; the solver bot completes Levels 1-3 without being caught; the first key takes about 3 seconds; Level 1 takes about 16 seconds when played perfectly; the site loads in about 1-2 seconds and works offline; no install, no login, no backend.

## Still to add (needs people)
Peer feedback for the card: play-test with 3-5 classmates, note where they get caught and what they say about the light mechanic, and add two quotes to the closing slide.
