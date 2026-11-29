import { colCells, neighborTable, rowCells, type CellId } from './board';
import type { Puzzle } from './puzzle';

/** The open rules from the spec, as switches, so each option can be played. */
export interface Rules {
  /** What revealing a mine does: count a mistake and keep going, or end the game. */
  mineReveal: 'mistake' | 'lose';
  /**
   * 'checked': paint is validated at once; wrong paint bounces off and counts a mistake.
   * 'free': paint anything, erase freely; the board is checked when every mine is right.
   */
  paint: 'checked' | 'free';
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  puzzle: Puzzle;
  rules: Rules;
  revealed: Uint8Array;
  /** 0 = unpainted, c = painted with color c. */
  paint: Uint8Array;
  /** Cells that can't change any more: givens, revealed mines, checked paint. */
  locked: Uint8Array;
  /** Mines the player revealed. They show painted in their true color, marked. */
  exploded: Uint8Array;
  mistakes: number;
  status: Status;
  /** The latest mistake, for a short highlight. `n` changes so a repeat re-triggers it. */
  lastMistake: { cell: CellId; kind: 'mine' | 'paint'; n: number } | null;
}

export type Action =
  | { type: 'reveal'; cell: CellId }
  | { type: 'paint'; cell: CellId; color: number }
  | { type: 'erase'; cell: CellId };

const geometry = new Map<string, { neighbors: CellId[][]; lines: CellId[][] }>();

function geometryOf(p: Puzzle) {
  const key = `${p.width}x${p.height}`;
  let g = geometry.get(key);
  if (!g) {
    const rows = Array.from({ length: p.height }, (_, y) => rowCells(p.width, y));
    const cols = Array.from({ length: p.width }, (_, x) => colCells(p.width, p.height, x));
    g = { neighbors: neighborTable(p.width, p.height), lines: [...rows, ...cols] };
    geometry.set(key, g);
  }
  return g;
}

export function newGame(puzzle: Puzzle, rules: Rules): GameState {
  const size = puzzle.width * puzzle.height;
  const state: GameState = {
    puzzle,
    rules,
    revealed: new Uint8Array(size),
    paint: new Uint8Array(size),
    locked: new Uint8Array(size),
    exploded: new Uint8Array(size),
    mistakes: 0,
    status: 'playing',
    lastMistake: null,
  };
  for (const cell of puzzle.givens) {
    state.paint[cell] = puzzle.solution[cell];
    state.locked[cell] = 1;
  }
  for (const cell of puzzle.revealed) flood(state, cell);
  if (rules.paint === 'checked') autoClear(state);
  return state;
}

/** The only way game state changes. Returns the same object when nothing happened. */
export function applyAction(state: GameState, action: Action): GameState {
  if (state.status !== 'playing') return state;
  const next: GameState = {
    ...state,
    revealed: state.revealed.slice(),
    paint: state.paint.slice(),
    locked: state.locked.slice(),
    exploded: state.exploded.slice(),
  };
  let changed = false;
  switch (action.type) {
    case 'reveal':
      changed = reveal(next, action.cell);
      break;
    case 'paint':
      changed = paintCell(next, action.cell, action.color);
      break;
    case 'erase':
      changed = erase(next, action.cell);
      break;
  }
  if (!changed) return state;
  if (next.status === 'playing' && next.rules.paint === 'checked') autoClear(next);
  if (next.status === 'playing' && isComplete(next)) {
    const { solution } = next.puzzle;
    for (let i = 0; i < solution.length; i++) if (solution[i] === 0) next.revealed[i] = 1;
    next.status = 'won';
  }
  return next;
}

function reveal(s: GameState, cell: CellId): boolean {
  if (s.revealed[cell] || s.paint[cell]) return false;
  const value = s.puzzle.solution[cell];
  if (value !== 0) {
    s.exploded[cell] = 1;
    s.paint[cell] = value;
    s.locked[cell] = 1;
    s.mistakes++;
    s.lastMistake = { cell, kind: 'mine', n: s.mistakes };
    if (s.rules.mineReveal === 'lose') s.status = 'lost';
    return true;
  }
  flood(s, cell);
  return true;
}

function paintCell(s: GameState, cell: CellId, color: number): boolean {
  if (s.revealed[cell] || s.locked[cell]) return false;
  if (s.rules.paint === 'checked') {
    if (s.puzzle.solution[cell] === color) {
      s.paint[cell] = color;
      s.locked[cell] = 1;
    } else {
      s.mistakes++;
      s.lastMistake = { cell, kind: 'paint', n: s.mistakes };
    }
    return true;
  }
  if (s.paint[cell] === color) return false;
  s.paint[cell] = color;
  return true;
}

function erase(s: GameState, cell: CellId): boolean {
  if (s.locked[cell] || s.paint[cell] === 0) return false;
  s.paint[cell] = 0;
  return true;
}

/** Reveals a safe cell; a blank (no mines around) also reveals its neighbors, like Minesweeper. */
function flood(s: GameState, start: CellId): void {
  const { solution, numberColor } = s.puzzle;
  const { neighbors } = geometryOf(s.puzzle);
  const stack = [start];
  while (stack.length) {
    const cell = stack.pop()!;
    if (s.revealed[cell] || s.paint[cell] || solution[cell] !== 0) continue;
    s.revealed[cell] = 1;
    if (numberColor[cell] === 0) for (const n of neighbors[cell]) if (!s.revealed[n]) stack.push(n);
  }
}

/**
 * Checked mode only, where all paint is correct: once a visible line has all its mines
 * painted, the rest of the line must be safe, so reveal it. Repeats until nothing changes.
 */
function autoClear(s: GameState): void {
  const p = s.puzzle;
  const { lines } = geometryOf(p);
  const clues = [...p.rowClues, ...p.colClues];
  const visible = [...p.rowVisible, ...p.colVisible];
  for (let changed = true; changed; ) {
    changed = false;
    lines.forEach((cells, k) => {
      if (!visible[k]) return;
      const mines = clues[k].reduce((n, run) => n + run.length, 0);
      let painted = 0;
      let open = 0;
      for (const c of cells) {
        if (s.paint[c]) painted++;
        else if (!s.revealed[c]) open++;
      }
      if (painted !== mines || open === 0) return;
      for (const c of cells) if (!s.paint[c] && !s.revealed[c]) flood(s, c);
      changed = true;
    });
  }
}

function isComplete(s: GameState): boolean {
  const { solution } = s.puzzle;
  for (let i = 0; i < solution.length; i++) if (s.paint[i] !== solution[i]) return false;
  return true;
}

/** Stitches left per color (index 0 unused), for the floss key. */
export function remainingByColor(s: GameState): number[] {
  const left = new Array<number>(s.puzzle.colors + 1).fill(0);
  const { solution } = s.puzzle;
  for (let i = 0; i < solution.length; i++) if (solution[i]) left[solution[i]]++;
  for (let i = 0; i < s.paint.length; i++) if (s.paint[i]) left[s.paint[i]]--;
  return left;
}
