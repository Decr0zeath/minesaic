import type { CellId, Run } from './board';

export type Difficulty = 'easy' | 'normal' | 'hard';

/** A generated, playable board. Plain data, so it can cross the worker boundary. */
export interface Puzzle {
  name: string;
  seed: number;
  difficulty: Difficulty;
  width: number;
  height: number;
  colors: number;
  /** 0 = background (safe), 1..colors = mine color. */
  solution: Uint8Array;
  /** For safe cells: 0 = blank (no mines around), c = this cell counts color c. */
  numberColor: Uint8Array;
  /** For safe cells: how many neighbors are mines of `numberColor`. */
  numberValue: Uint8Array;
  rowClues: Run[][];
  colClues: Run[][];
  rowVisible: boolean[];
  colVisible: boolean[];
  /** Safe cells revealed at the start. */
  revealed: CellId[];
  /** Mines shown already painted at the start (a last-resort hint; rarely used). */
  givens: CellId[];
  stats: {
    ms: number;
    cellHints: number;
    lineHints: number;
    passes: number;
  };
}
