# clod/

Code written by Claude, the AI assistant, lives here.

This is a learning project, and I write the code outside this folder myself. Claude guides me. Outside this folder it writes suggestions in [`suggestions/`](../suggestions/) and edits the Markdown docs, and it changes anything else only when I allow it.

## The prototype

A playable prototype of the game in [`MINESAIC_SPEC.md`](../MINESAIC_SPEC.md), built to try the idea and the open rules. It is a self-contained Vite + React + TypeScript app.

```sh
cd clod
npm install
npm run dev     # play it at the printed localhost URL
npm run test    # engine tests, including the no-guess property test
npm run build   # type-check and production build
```

### Where things live

| File | What it does |
|---|---|
| `src/engine/board.ts` | Board helpers: cell ids, neighbors, row/column runs, picking each safe cell's colored number |
| `src/engine/lineSolver.ts` | Exact solver for one row or column of a color nonogram (dynamic programming from both ends) |
| `src/engine/solver.ts` | Constraint propagation over per-cell bitmask domains, plus "probing" (try a value, look for a contradiction) |
| `src/engine/simulate.ts` | A logical player that only acts on certainties; if it finishes, the board needs no guessing |
| `src/engine/generator.ts` | Turns a picture into a no-guess board by hiding clues, then adding help wherever the logical player gets stuck |
| `src/engine/game.ts` | The game rules as a reducer: `applyAction(state, action)` |
| `src/engine/pictures.ts`, `quantize.ts` | Sample pictures, random blobs, and image → board conversion (k-means) |
| `src/worker.ts`, `src/ui/useGenerator.ts` | Generation runs in a Web Worker |
| `src/ui/` | The interface: `Board.tsx` (chart, margins, mouse and keyboard), `App.tsx` (panel, settings), `styles.css` |

The sample pictures (Lighthouse, Tulips, Balloon) are synthetic, drawn as shapes in `pictures.ts`.

### Open decisions, as switches

The spec's open rules are settings in the New puzzle form, so each option can be played:

| Spec # | Question | Prototype |
|---|---|---|
| 1 | One colored number per cell, or one per color? | One per cell (the spec's leaning). A cell with no mines around is blank and flood-fills. |
| 2 | How many colors? | 1 to 4 flosses. |
| 3, 4 | Pictures or random? Where do pictures come from? | Samples, random blobs, or your own image. |
| 5 | Phones? | Desktop first. Phones get a scrollable board, a zoom control and a bottom tool dock. |
| 6 | Difficulty | Easy, Normal, Hard: how many row/column clues start hidden. |
| 7 | Revealing a mine | Counts a mistake, or ends the game. |
| 8 | Wrong paint | Checked as you go (wrong stitches bounce off), or free until the end. |

### What building it showed

- **Line clues do most of the work.** On Easy, with every clue shown, the row and column clues alone solve most boards. Colored numbers matter once clues are hidden (Normal and Hard). This matches the spec's "too easy" risk.
- **Chording doesn't carry over.** A satisfied "red 2" says nothing about blue or green mines, so its other neighbors aren't safe. Only blanks flood-fill.
- **Two free helpers fit the rules.** A row or column whose clue is empty (0) is revealed at the start, and in checked mode a line whose mines are all stitched reveals the rest of its cells. Both are deductions the player would make anyway.
- **Generation is fast.** A 50×50 board takes about 5–50 ms in the worker.
- **The solver is sound but not complete.** It uses propagation plus one-step probing next to revealed numbers. When it gets stuck, the generator adds help, so a weaker solver means easier boards, never unsolvable ones.
