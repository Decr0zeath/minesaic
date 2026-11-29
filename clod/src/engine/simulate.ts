import { colCells, neighborTable, rowCells, type CellId } from './board';
import type { Puzzle } from './puzzle';
import { CONTRADICTION, isSingle, OK, Solver } from './solver';

/** Work budget for one probe. A line costs half its length, a number costs 1. */
const PROBE_BUDGET = 200;

type SimInput = Pick<
  Puzzle,
  | 'width'
  | 'height'
  | 'colors'
  | 'solution'
  | 'numberColor'
  | 'numberValue'
  | 'rowClues'
  | 'colClues'
  | 'rowVisible'
  | 'colVisible'
  | 'revealed'
  | 'givens'
>;

/**
 * A logical player. It only ever acts on certainties: it reveals cells it has proven
 * safe (learning their numbers) and knows the colors of cells it has proven to be mines.
 * If it can finish the board, the board needs no guessing.
 */
export class PlayerSim {
  readonly solver: Solver;
  readonly revealed: Uint8Array;
  private readonly p: SimInput;
  private readonly neighbors: CellId[][];
  /** Cells worth probing again because something near them changed. */
  private readonly dirty: Uint8Array;

  constructor(puzzle: SimInput) {
    this.p = puzzle;
    const size = puzzle.width * puzzle.height;
    this.solver = new Solver(size, puzzle.colors);
    this.revealed = new Uint8Array(size);
    this.dirty = new Uint8Array(size).fill(1);
    this.neighbors = neighborTable(puzzle.width, puzzle.height);
    puzzle.rowVisible.forEach((visible, y) => visible && this.showRow(y));
    puzzle.colVisible.forEach((visible, x) => visible && this.showCol(x));
    for (const cell of puzzle.revealed) this.reveal(cell);
    for (const cell of puzzle.givens) this.give(cell);
  }

  showRow(y: number): void {
    const cells = rowCells(this.p.width, y);
    this.solver.add({ kind: 'runs', cells, runs: this.p.rowClues[y] });
    for (const cell of cells) this.dirty[cell] = 1;
  }

  showCol(x: number): void {
    const cells = colCells(this.p.width, this.p.height, x);
    this.solver.add({ kind: 'runs', cells, runs: this.p.colClues[x] });
    for (const cell of cells) this.dirty[cell] = 1;
  }

  reveal(cell: CellId): void {
    if (this.revealed[cell]) return;
    if (this.p.solution[cell] !== 0) throw new Error(`PlayerSim: revealed a mine at ${cell}`);
    this.revealed[cell] = 1;
    this.solver.narrow(cell, 1);
    const cells = this.neighbors[cell];
    const color = this.p.numberColor[cell];
    if (color === 0) this.solver.add({ kind: 'none', cells });
    else this.solver.add({ kind: 'eq', cells, color, value: this.p.numberValue[cell] });
    this.markDirty(cell);
  }

  give(cell: CellId): void {
    this.solver.narrow(cell, 1 << this.p.solution[cell]);
    this.markDirty(cell);
  }

  /** Deduces as far as logic goes. */
  run(): 'solved' | 'stuck' {
    const solver = this.solver;
    for (;;) {
      if (solver.propagate() !== OK) throw new Error('PlayerSim: clues contradict each other');
      const changed = solver.changed;
      solver.changed = [];
      let revealedAny = false;
      for (const cell of changed) {
        this.markDirty(cell);
        if (solver.dom[cell] === 1 && !this.revealed[cell]) {
          this.reveal(cell);
          revealedAny = true;
        }
      }
      if (revealedAny) continue;
      if (solver.unknown === 0) return 'solved';
      if (!this.probeOnce()) return 'stuck';
    }
  }

  /** Finds one value that leads to a contradiction and rules it out. */
  private probeOnce(): boolean {
    const { solver, dirty } = this;
    const dom = solver.dom;
    for (let cell = 0; cell < dom.length; cell++) {
      if (!dirty[cell]) continue;
      dirty[cell] = 0;
      const d = dom[cell];
      if (isSingle(d) || !this.onFrontier(cell)) continue;
      for (let v = 0; v <= solver.colors; v++) {
        if (!(d & (1 << v))) continue;
        if (solver.probe(cell, v, PROBE_BUDGET) === CONTRADICTION) {
          solver.narrow(cell, ~(1 << v));
          return true;
        }
      }
    }
    return false;
  }

  /** Probing pays off next to revealed numbers, where local logic lives. */
  private onFrontier(cell: CellId): boolean {
    for (const n of this.neighbors[cell]) if (this.revealed[n]) return true;
    return false;
  }

  private markDirty(cell: CellId): void {
    const { width, height } = this.p;
    const x = cell % width;
    const y = (cell - x) / width;
    for (let dy = -2; dy <= 2; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= height) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        if (nx >= 0 && nx < width) this.dirty[ny * width + nx] = 1;
      }
    }
  }
}

/** True if a logical player can finish the board from its starting state with no help. */
export function isSolvable(puzzle: SimInput): boolean {
  return new PlayerSim(puzzle).run() === 'solved';
}
