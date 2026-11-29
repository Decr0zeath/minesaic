import { randInt, type Rng } from './rng';

/** A cell index: `y * width + x`. */
export type CellId = number;

/** One run in a row or column clue: `length` mines of one `color` in a row. */
export interface Run {
  color: number;
  length: number;
}

/**
 * The hidden picture. Each cell is 0 (background, safe) or 1..colors (a mine of that color).
 */
export interface Picture {
  name: string;
  width: number;
  height: number;
  colors: number;
  cells: Uint8Array;
}

/**
 * The runs of a line, in order. Adjacent cells of the same color merge into one run;
 * a color change starts a new run even with no gap.
 * `R R B · · R R R` → `2R 1B 3R`.
 */
export function lineRuns(values: ArrayLike<number>): Run[] {
  const runs: Run[] = [];
  let i = 0;
  while (i < values.length) {
    const color = values[i];
    if (color === 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < values.length && values[j] === color) j++;
    runs.push({ color, length: j - i });
    i = j;
  }
  return runs;
}

export function rowCells(width: number, y: number): CellId[] {
  return Array.from({ length: width }, (_, x) => y * width + x);
}

export function colCells(width: number, height: number, x: number): CellId[] {
  return Array.from({ length: height }, (_, y) => y * width + x);
}

/** The up-to-8 neighbors of every cell, precomputed once per board size. */
export function neighborTable(width: number, height: number): CellId[][] {
  const table: CellId[][] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const list: CellId[] = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) list.push(ny * width + nx);
        }
      }
      table.push(list);
    }
  }
  return table;
}

/**
 * Picks the one colored number each safe cell shows.
 * `numberColor` is 0 when no mine of any color touches the cell (a blank, which flood-fills),
 * otherwise one of the colors present around it, chosen at random.
 * `numberValue` is how many neighbors have that color.
 */
export function computeNumbers(picture: Picture, rng: Rng): { numberColor: Uint8Array; numberValue: Uint8Array } {
  const { width, height, colors, cells } = picture;
  const neighbors = neighborTable(width, height);
  const numberColor = new Uint8Array(cells.length);
  const numberValue = new Uint8Array(cells.length);
  const counts = new Array<number>(colors + 1);
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== 0) continue;
    counts.fill(0);
    for (const j of neighbors[i]) counts[cells[j]]++;
    const present: number[] = [];
    for (let c = 1; c <= colors; c++) if (counts[c] > 0) present.push(c);
    if (present.length === 0) continue;
    const c = present[randInt(rng, present.length)];
    numberColor[i] = c;
    numberValue[i] = counts[c];
  }
  return { numberColor, numberValue };
}

export function countMines(picture: Picture): number[] {
  const totals = new Array<number>(picture.colors + 1).fill(0);
  for (const v of picture.cells) totals[v]++;
  return totals;
}
