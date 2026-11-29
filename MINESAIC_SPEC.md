# Minesaic — Design Spec (draft)

Minesweeper on a 50×50 board, paired with color nonograms. The mines come in colors and together form a hidden picture. Solving the board paints it.

**Name:** Minesaic = mine + mosaic. Each cell is one tile of the picture.

> **Status:** the direction is agreed, but several rules are still open (see [Open decisions](#open-decisions)). Once those are settled, this becomes the phased build spec.

---

## The idea

Minesweeper and nonograms are close relatives. Both hide a grid, and both are solved by deduction from number clues alone.

| | Minesweeper | Nonogram |
|---|---|---|
| Hidden grid | mine / safe | filled / empty |
| Clues | count of neighboring mines, shown inside the grid | run lengths along each row and column, shown on the edges |

Minesaic puts both on one board: **the mines are the nonogram's filled cells.**

Each half covers the other's weak spots:

- **Minesweeper's weak spots** are the blind first click and the 50/50 guesses near the end. Edge clues give information about the whole board from the start, so there is always somewhere to begin, and guaranteeing a board that needs no guessing gets much easier.
- **A 50×50 nonogram** is a long slog with clues only on the edges. Minesweeper numbers give local help in the middle of the board.
- **Risk:** full edge clues plus numbers may make the puzzle too easy. Difficulty can come from hiding some of the edge clues.

---

## Core rules

### Board
- 50×50 grid (2,500 cells).
- Each cell is either background (safe) or a mine of one color. Together, the mines form the picture.
- A small palette of mine colors (see open decisions).

### Colored numbers
- A revealed safe cell shows a colored number that counts **only the neighboring mines of that color** (8 neighbors).
- Example: a red 2 means exactly two red mines around that cell. It says nothing about blue or green mines.
- Classic value-based number colors (blue 1, green 2, red 3) are dropped. Color always means mine color.
- Because each number counts only one color, numbers stay small even when half the board is mines.

### Colored row and column clues
- Each row and column has a clue listing its runs of mines in order, each with its color, as in color nonograms.
- Runs of the **same** color need at least one gap between them. Runs of **different** colors may touch.
- Example: the row `R R B · · R R R` has the clue `2R 1B 3R`. The red 2 and blue 1 touch; the blue 1 and red 3 are separated by a gap.

### Painting replaces flagging
- Instead of flagging a cell as "a mine", you paint it with the color you think it is.
- Finishing the board finishes the picture.

### No guessing
- Every board must be solvable by logic alone, as in Deepsweep.
- A picture can't be rearranged to make it solvable, so the generator works the other way: it chooses which cells start revealed, which color each number shows, and which edge clues are visible, until logic alone solves the board.

### Puzzles from pictures
- Any image can become a puzzle: shrink it to 50×50 and reduce it to the mine colors plus the background.
- The generator then makes it solvable without guessing (above).

---

## Technical notes

### Constraint model and solver
The Deepsweep constraint model carries over, with two changes:

1. **Cells have more than two values.** Each unknown cell is background or one of N colors, not just mine or safe. Constraints carry a color.
2. **New `runs` constraint** for row and column clues, handled by a standard nonogram line solver (the color version).

Sketch:

```ts
type Constraint =
  // colored number: mines of `color` in `cells` === value
  | { kind: 'eq'; cells: CellId[]; color: ColorId; value: number }
  // row/column clue: `cells` in order, runs listed in order
  | { kind: 'runs'; cells: CellId[]; runs: { color: ColorId; length: number }[] };
```

The solver still doesn't need to know about clue types. The rest of the Deepsweep solver approach still applies: cheap propagation first, then splitting into independent parts, then capped enumeration. Exceeding the cap means "not provably solvable".

### Performance
- Deepsweep's 300ms generation target was for a 16×30 board. Minesaic's 50×50 generation runs in a Web Worker from the start.
- Generation stays deterministic for a given seed.

### Screen size
- 2,500 cells on a 390px-wide phone leaves less than 8px per cell, before the clue headers take their share. The board needs zoom and pan, or the game is desktop-first (see open decisions).

### Accessibility
- About 1 in 12 men can't reliably tell some colors apart. Every mine color also gets a symbol or pattern, at least as an option.

---

## Carried over from Deepsweep

These aren't roguelike-specific, so they stay unless changed:

- TypeScript + Vite + React, plain CSS, Vitest.
- Pure, UI-free engine. State changes only through `applyAction(state, action)`.
- A seeded PRNG for all randomness.
- Keyboard support, and a dev-only debug panel (show mines, the solver's deductions, the seed).
- Definition of done per phase: `npm run test` passes, `npm run build` has no TypeScript errors, the features are playable in `npm run dev`, the no-guess property test passes, and the README describes the phase.

## Dropped

These stay with Deepsweep, which is now a separate roguelike project (`DEEPSWEEP_SPEC.md`):

- **Roguelike runs:** 8 depths, upgrades, Daily Seed, depth-based scoring.
- **Twists replaced by color and nonogram clues:** parity, line, sonar and wide clues; committed flags; probes; shields; twin, dud and shifting mines.

---

## Open decisions

| # | Question | Leaning |
|---|---|---|
| 1 | One colored number per cell, or a count for every color? | One per cell. It stays readable at 50×50; a count per color crowds the cell. |
| 2 | How many mine colors? | 3–4 plus the background. More gets hard to tell apart in small cells. |
| 3 | Picture puzzles only, or also a random-mines mode (endless boards, no art)? | Pictures first. |
| 4 | Where do pictures come from: converted images, hand-made pixel art, or both? | Converted images. |
| 5 | Phones: zoom and pan, or desktop-first? | — |
| 6 | Difficulty: how many edge clues are hidden, and how many cells start revealed? | — |
| 7 | What happens when you reveal a mine? Up to half the board may be mines. | — |
| 8 | What happens when you paint a cell the wrong color, or paint a safe cell? | — |

---

## Suggested build order

A proposal, to confirm before this becomes the build spec:

1. **One color.** A 50×50 board with random single-color mines, numbers, and nonogram row and column clues. The `runs` constraint, the no-guess generator in a Web Worker, and painting with one color.
2. **Colors.** Multi-valued cells, colored numbers, colored runs, a palette for painting, and a symbol for each color.
3. **Pictures.** Image → 50×50 → palette. The generator picks the starting reveals and the visible clues until the board is solvable. The finished picture is shown when the board is cleared.
