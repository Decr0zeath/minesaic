# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TypeScript, Vite, React, plain CSS and Vitest, as set in `MINESAIC_SPEC.md`. Claude's prototype lives in `clod/` as its own Vite app; the real game is written by the developer outside that folder (see `CLAUDE.md`).

## Users

The developer comes first. This is their learning project, and for now they are the main player. A public audience of puzzle players comes later.

## Product Purpose

A browser puzzle game: Minesweeper on a 50×50 board paired with color nonograms. The mines come in colors and together form a hidden picture. Solving the board paints it.

Success means a board that is satisfying to solve by logic alone and ends in a finished picture.

## Positioning

The mines are the nonogram's filled cells. One board carries both kinds of clue: Minesweeper numbers inside the grid and nonogram runs on the edges. Each half covers the other's weak spots. Edge clues remove the blind first click and the late 50/50 guesses. Numbers give local help in the middle of a large nonogram. Every board is guaranteed solvable without guessing.

## Operating Context

Played in a web browser, in long sessions on a board of 2,500 cells. The player alternates between reading clues (numbers, row and column runs) and acting on many cells: revealing safe cells and painting mines with a color.

## Capabilities and Constraints

- Each cell is background (safe) or a mine of one color.
- A revealed safe cell shows one colored number: the count of neighboring mines of that color only.
- Row and column clues list colored runs in order. Runs of the same color need a gap; runs of different colors may touch.
- Painting a cell with a color replaces flagging.
- No guessing. The generator chooses the starting reveals, which color each number shows, and which edge clues are visible, until logic alone solves the board.
- Any image can become a puzzle: shrink it to 50×50 and reduce it to the mine colors plus background.
- Generation runs in a Web Worker and is deterministic for a given seed.
- "Minesaic" is a working title and will change.
- Still open (see `MINESAIC_SPEC.md`): number of mine colors, phones versus desktop-first, difficulty, what happens on revealing a mine, and what happens on a wrong paint.

## Brand Commitments

None yet. The name is a placeholder.

## Evidence on Hand

No artwork, puzzle library or players yet. Demo pictures are synthetic and must be labeled as such; no player counts, reviews or puzzle stats may be invented.

## Product Principles

1. **Logic, never luck.** Nothing in the game asks the player to guess.
2. **Readable at 50×50.** Numbers, colors and clues must stay distinct at small cell sizes.
3. **Few actions per decision.** Acting on 2,500 cells must not turn into click labor.
4. **The board is the game.** Decoration that competes with the board is a cost, not a feature.
5. **The picture is the reward.** Finishing the board should land as seeing the picture.

## Accessibility & Inclusion

About 1 in 12 men can't reliably tell some colors apart, so every mine color also gets a symbol or pattern, at least as an option. Color is never the only signal.
