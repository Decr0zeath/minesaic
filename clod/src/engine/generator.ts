import { colCells, computeNumbers, lineRuns, neighborTable, rowCells, type CellId, type Picture } from './board';
import type { Difficulty, Puzzle } from './puzzle';
import { mulberry32, randInt, shuffle, type Rng } from './rng';
import { PlayerSim } from './simulate';
import { isSingle } from './solver';

interface Preset {
  /** Share of row and column clues hidden before any help is added. */
  hiddenLines: number;
  /** When stuck, how often the help is a line clue rather than a revealed cell. */
  lineHelp: number;
}

export const PRESETS: Record<Difficulty, Preset> = {
  easy: { hiddenLines: 0, lineHelp: 0.8 },
  normal: { hiddenLines: 0.35, lineHelp: 0.5 },
  hard: { hiddenLines: 0.7, lineHelp: 0.25 },
};

const MAX_PASSES = 8;

export interface GenerateOptions {
  seed: number;
  difficulty: Difficulty;
}

/**
 * Turns a picture into a board that needs no guessing.
 *
 * A picture can't be rearranged to make it solvable, so instead the generator decides
 * what the player is told: it hides some line clues, then runs a logical player. Each
 * time the player gets stuck, it gives one piece of help (a line clue or a revealed safe
 * cell) and lets the player continue. Help only adds information, so the board stays
 * solvable. A final pass from the start, with all the help in place, proves it.
 */
export function generatePuzzle(
  picture: Picture,
  options: GenerateOptions,
  onProgress?: (solvedShare: number) => void,
): Puzzle {
  const started = performance.now();
  const { width, height, colors, cells } = picture;
  const rng = mulberry32(options.seed);
  const preset = PRESETS[options.difficulty];
  const { numberColor, numberValue } = computeNumbers(picture, rng);

  const rowClues = Array.from({ length: height }, (_, y) => lineRuns(rowCells(width, y).map((i) => cells[i])));
  const colClues = Array.from({ length: width }, (_, x) => lineRuns(colCells(width, height, x).map((i) => cells[i])));

  const rowVisible = new Array<boolean>(height).fill(true);
  const colVisible = new Array<boolean>(width).fill(true);
  const lines = shuffle(rng, [
    ...Array.from({ length: height }, (_, y) => ({ row: true, index: y })),
    ...Array.from({ length: width }, (_, x) => ({ row: false, index: x })),
  ]);
  const hideCount = Math.round(preset.hiddenLines * lines.length);
  for (const line of lines.slice(0, hideCount)) (line.row ? rowVisible : colVisible)[line.index] = false;

  const puzzle: Puzzle = {
    name: picture.name,
    seed: options.seed,
    difficulty: options.difficulty,
    width,
    height,
    colors,
    solution: cells,
    numberColor,
    numberValue,
    rowClues,
    colClues,
    rowVisible,
    colVisible,
    revealed: [],
    givens: [],
    stats: { ms: 0, cellHints: 0, lineHints: 0, passes: 0 },
  };

  const neighbors = neighborTable(width, height);
  for (let pass = 1; pass <= MAX_PASSES; pass++) {
    puzzle.stats.passes = pass;
    const sim = new PlayerSim(puzzle);
    let helped = false;
    while (sim.run() === 'stuck') {
      giveHelp(puzzle, sim, rng, preset, neighbors);
      helped = true;
      onProgress?.(1 - sim.solver.unknown / cells.length);
    }
    if (!helped) break;
    if (pass === MAX_PASSES) throw new Error('generatePuzzle: board did not settle');
  }

  puzzle.stats.ms = Math.round(performance.now() - started);
  return puzzle;
}

function giveHelp(puzzle: Puzzle, sim: PlayerSim, rng: Rng, preset: Preset, neighbors: CellId[][]): void {
  const dom = sim.solver.dom;
  const { width, height } = puzzle;
  const unknownIn = (lineCells: CellId[]) => lineCells.reduce((n, c) => n + (isSingle(dom[c]) ? 0 : 1), 0);

  const hiddenLines: { row: boolean; index: number; unknown: number }[] = [];
  for (let y = 0; y < height; y++) {
    if (!puzzle.rowVisible[y]) {
      const unknown = unknownIn(rowCells(width, y));
      if (unknown > 0) hiddenLines.push({ row: true, index: y, unknown });
    }
  }
  for (let x = 0; x < width; x++) {
    if (!puzzle.colVisible[x]) {
      const unknown = unknownIn(colCells(width, height, x));
      if (unknown > 0) hiddenLines.push({ row: false, index: x, unknown });
    }
  }

  const unknownSafe: CellId[] = [];
  for (let i = 0; i < dom.length; i++) if (!isSingle(dom[i]) && puzzle.solution[i] === 0) unknownSafe.push(i);

  const useLine = hiddenLines.length > 0 && (unknownSafe.length === 0 || rng() < preset.lineHelp);
  if (useLine) {
    // Show one of the three hidden lines with the most unknown cells.
    hiddenLines.sort((a, b) => b.unknown - a.unknown);
    const line = hiddenLines[randInt(rng, Math.min(3, hiddenLines.length))];
    if (line.row) {
      puzzle.rowVisible[line.index] = true;
      sim.showRow(line.index);
    } else {
      puzzle.colVisible[line.index] = true;
      sim.showCol(line.index);
    }
    puzzle.stats.lineHints++;
    return;
  }

  if (unknownSafe.length > 0) {
    // Reveal a safe cell, preferring one that touches many unknown cells.
    let best = -1;
    let bestScore = -1;
    for (let k = 0; k < 24; k++) {
      const cell = unknownSafe[randInt(rng, unknownSafe.length)];
      const score = neighbors[cell].reduce((n, c) => n + (isSingle(dom[c]) ? 0 : 1), 0);
      if (score > bestScore) {
        best = cell;
        bestScore = score;
      }
    }
    puzzle.revealed.push(best);
    sim.reveal(best);
    puzzle.stats.cellHints++;
    return;
  }

  // Every line is visible and every safe cell known, so this can't happen; kept as a safety net.
  const unknown: CellId[] = [];
  for (let i = 0; i < dom.length; i++) if (!isSingle(dom[i])) unknown.push(i);
  const cell = unknown[randInt(rng, unknown.length)];
  puzzle.givens.push(cell);
  sim.give(cell);
}
