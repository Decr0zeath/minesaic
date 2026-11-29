# Deepsweep — Build Spec

A reimagined Minesweeper: pure deduction, no forced guesses, with meaningful decisions (committed flags, probes, shields), mixed clue types, special mines, and a roguelike run structure.

Build it in phases. Finish each phase completely (tests passing, playable in the browser) and commit before starting the next.

---

## Tech stack & structure

- **TypeScript + Vite + React**, CSS for styling. No game engine.
- **Vitest** for unit tests.
- Keep **game logic pure and UI-free** so it can be tested and later reused for multiplayer:

```
src/
  engine/
    rng.ts          # seeded PRNG (e.g. mulberry32); all randomness goes through it
    board.ts        # Board, Cell, MineKind, ClueKind types + helpers
    clues.ts        # clue computation + clue -> constraint conversion
    generator.ts    # board generation with no-guess guarantee
    solver.ts       # constraint solver (used by generator AND hint/debug tools)
    game.ts         # game state machine: actions -> new state (immutable/reducer style)
    run.ts          # roguelike run: depths, upgrades, scoring
    upgrades.ts     # upgrade definitions as data + hooks
  ui/
    App.tsx, BoardView.tsx, CellView.tsx, Hud.tsx, UpgradePicker.tsx, ...
  tests/
```

- Game state changes only via a reducer: `applyAction(state, action) => state`. Actions: `reveal`, `flag`, `probe`, `chord`, `pickUpgrade`, `nextBoard`.
- A **turn** = one `reveal`, `chord`, `flag`, or `probe` action.

---

## Phase 1 — Core engine, classic clues, no-guess generation

### Board
- Rectangular grid, each cell: `{ mine: null | 'live' | 'dud' | 'twin' | 'shifting', clue: ClueKind, state: 'hidden' | 'revealed' | 'flagged' | 'exploded' }`.
- Phase 1 uses only `live` mines and `classic` clues.

### Rules
- First click is always safe and is always a 0 (opens an area).
- Revealing a 0 flood-fills like classic Minesweeper.
- Chording: clicking a revealed classic number with the right number of adjacent flags reveals the rest of its neighbours.

### Constraint model (important — design this generally from day one)
Every revealed clue becomes one or more constraints of the form:

```ts
type Constraint = { cells: CellId[]; kind: 'eq' | 'parity' | 'gte'; value: number };
```

- `eq`: number of mines in `cells` === value
- `parity`: (number of mines in `cells`) % 2 === value
- `gte`: number of mines in `cells` >= value

All later clue types must map onto this, so the solver never needs to know about clue types.

### Solver
- Input: board dimensions, revealed cells + their constraints, known flags, total mine count.
- Output: sets of cells that are **definitely safe** and **definitely mines**.
- Approach:
  1. Cheap propagation (trivial constraints, subset/superset reduction).
  2. Split the unknown frontier into independent components; enumerate each with backtracking + pruning.
  3. Use the global remaining-mine count to combine components and to reason about non-frontier interior cells.
  4. Cap enumeration size; if exceeded, treat the position as "not provably solvable".
- The solver must NOT use probes, shields, or any game-only resource.

### No-guess generation
- Generate a candidate board given the first click, then simulate: repeatedly apply solver deductions from the first click until the board is fully solved or stuck.
- Accept only if fully solvable by logic. Retry with a new seed (up to ~500 attempts), then lower density slightly and retry.
- Generation must be deterministic for a given seed + first-click position.
- Target: generation under 300ms for a 16×30 board on a normal laptop. Run it in a Web Worker if needed.

### UI
- Click = reveal, right-click / long-press = flag, keyboard support (arrows + Space/F).
- Simple, clean visual design; numbers color-coded; clearly readable on mobile.
- Debug panel (dev only): show mines, show solver's safe/mine sets, show seed.

### Tests
- Clue computation, flood fill, chording.
- Solver correctness on hand-made positions (include classic 1-2-1 and 1-2-2-1 patterns).
- Property test: 200 generated boards across sizes are all fully solvable from the first click.

---

## Phase 2 — Mixed clues, committed flags, probes, shields

### Clue types
Each non-mine cell is assigned a clue type at generation. Display each type with a distinct visual style.

| Clue | Shows | Constraint(s) |
|---|---|---|
| **Classic** | mines in the 8 neighbours | `eq` over 3×3 neighbourhood |
| **Parity** | "odd" or "even" for the 8 neighbours | `parity` over 3×3 neighbourhood |
| **Line** | mines in this cell's whole row **or** column (arrow shows which) | `eq` over that row/column |
| **Sonar** | Chebyshev distance `d` to nearest mine (cap at 4; show "4+") | `eq 0` over all cells at distance < d; `gte 1` over the ring at distance d (if d < cap) |
| **Wide** | live mines in the 5×5 area around it | `eq` over 5×5 area (see duds in Phase 3) |

- Default distribution at depth 1: 100% classic. Introduce others gradually by depth (e.g. by depth 5: ~60% classic, 10% each other type). Make the distribution a config table.
- Only classic 0s flood-fill. Chording only works on classic clues.
- The generator/solver must account for all clue types (they're just constraints).

### Committed flags
- Flags are validated immediately when placed.
- **Correct flag:** flag locks (can't be removed), +1 to the flag streak.
- **Wrong flag:** the flag bounces off (cell stays hidden), streak resets to 0, and every revealed clue within Chebyshev distance 2 becomes **scrambled** (shows "?") for the next 5 turns.
- Every 3 correct flags in a row earns 1 Probe.

### Probes
- Start each run with 1 Probe. No cap by default.
- Using a Probe on a hidden cell: if safe, reveal it; if a mine, auto-flag it with no damage. Probing doesn't count toward the flag streak.

### Shields
- 1 shield per board (refilled each board).
- Revealing a live mine with a shield: the shield breaks, the mine is shown as exploded, and play continues (the exploded mine counts as known).
- Revealing a live mine with no shield: board lost → run over.

### Scoring (per board)
- Base: 100 × depth.
- ×2 if no mine was hit; ×1.5 if no wrong flags; +10 per unused Probe at board end.
- Show a short score breakdown when a board is cleared.

### Tests
- Every clue type → constraints is correct (unit tests per type, including edges and corners).
- Solver handles mixed constraint kinds.
- Flag/probe/shield state transitions, scramble timer, streak → probe.

---

## Phase 3 — Special mines

All special mines count as mines for every clue except where stated. The no-guess guarantee must still hold.

- **Twin mines:** placed in pairs within Chebyshev distance 2 of each other. When one twin is flagged correctly, probed, or exploded, highlight the 5×5 area where its twin must be. Add this as a solver constraint: `eq 1` (twin) over that area, minus already-known cells.
- **Duds:** harmless when revealed (shown as a defused mine, no shield loss). They count for classic, parity, line, and sonar clues but **not** for wide clues, which count live mines only. That difference is how players can deduce duds. Flagging a dud counts as a correct flag.
- **Shifting mines:** every 10 turns, each shifting mine may move to an adjacent hidden, unflagged cell, but **only** if every currently revealed clue stays true after the move. After choosing moves, re-run the solver from the player's current knowledge; if the board is no longer logically solvable, try other moves, and if none work, skip that shift. Animate the shift with a subtle pulse on affected clues.
- Introduce special mines by depth via the config table (e.g. twins from depth 3, duds from 4, shifting from 6).

### Tests
- Twin placement + constraint.
- Dud counting differs correctly between wide and other clues.
- Shifting never invalidates a revealed clue and never breaks solvability (property test).

---

## Phase 4 — Roguelike runs, upgrades, Daily Seed

### Run structure
- A run is 8 boards (depths 1–8). Suggested sizes/density (make it a config table):

| Depth | Size | Mines |
|---|---|---|
| 1 | 9×9 | 10 |
| 2 | 10×10 | 14 |
| 3 | 12×12 | 22 |
| 4 | 14×14 | 32 |
| 5 | 16×16 | 42 |
| 6 | 16×20 | 55 |
| 7 | 16×24 | 70 |
| 8 | 16×30 | 95 |

- After clearing a board, offer 3 random upgrades; the player picks 1. Upgrades persist for the run.

### Upgrades (implement as data + hooks into the reducer)
- **Cartographer:** every 15th tile you reveal also shows a Line clue.
- **Steady Hand:** your first wrong flag on each board has no penalty.
- **Echo:** whenever a 0-tile opens an area of 10+ cells, gain 1 Probe.
- **Deep Shield:** +1 shield per board.
- **Twin Sense:** twin highlight areas shrink to 3×3.
- **Quiet Mind:** scrambles last 2 turns instead of 5.
- **Surveyor:** start each board with one random row's mine count revealed.
- **Defuser:** your first mine hit each board is treated as a dud.
- **Hoarder:** unused Probes score +25 each instead of +10.
- **Streaker:** Probes earned every 2 correct flags instead of 3.

Upgrade hooks must not break the no-guess guarantee (upgrades only add information or forgiveness, never remove it).

### Daily Seed
- Seed derived from the UTC date. Same boards and upgrade offers for everyone.
- Local leaderboard in `localStorage` (score, date, time taken, hits). Keep the leaderboard behind an interface so a server backend can be added later.

### Persistence
- Save the current run to `localStorage` after every action; resume on reload.

---

## Phase 5 — Stretch (only after 1–4 are solid)

- **Shapes:** hex grids and irregular masks. Constraint model already supports arbitrary cell sets, so this is mostly geometry + rendering.
- **Versus (local first):** two mirrored boards side by side (same seed). Each correct flag sends 1 "static" to the opponent, scrambling one random revealed clue for 3 turns.
- **Territory (local hotseat):** shared board, players alternate turns, cleared cells are colored by owner, most cells at the end wins.
- Networked multiplayer is out of scope for now; keep the engine pure so it can run on a server later.

---

## Definition of done (each phase)
- `npm run test` passes; `npm run build` succeeds with no TypeScript errors.
- The phase's features are playable in `npm run dev`.
- The no-guess property test still passes.
- A short `README.md` section describes the phase's features and controls.
