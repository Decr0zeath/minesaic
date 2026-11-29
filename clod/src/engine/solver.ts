import type { CellId, Run } from './board';
import { solveLine } from './lineSolver';

/**
 * Everything the player can know, as constraints over cells.
 * The solver never needs to know which clue produced a constraint.
 */
export type Constraint =
  /** Exactly `value` of `cells` are mines of `color` (a colored number). */
  | { kind: 'eq'; cells: CellId[]; color: number; value: number }
  /** None of `cells` is a mine (a blank cell's neighbors). */
  | { kind: 'none'; cells: CellId[] }
  /** `cells`, in order, hold exactly these runs (a row or column clue). */
  | { kind: 'runs'; cells: CellId[]; runs: Run[] };

export const OK = 0;
export const CONTRADICTION = 1;
/** A probe gave up after its work budget; it proves nothing either way. */
export const CAPPED = 2;
export type PropagateResult = typeof OK | typeof CONTRADICTION | typeof CAPPED;

export const isSingle = (mask: number) => (mask & (mask - 1)) === 0;

/** The value of a single-bit mask: 0 = background, c = color c. */
export const maskValue = (mask: number) => 31 - Math.clz32(mask);

/**
 * Constraint propagation over per-cell domains.
 *
 * A domain is a bitmask of the values a cell can still take (bit 0 = background,
 * bit c = mine of color c). Constraints narrow domains; a narrowed cell re-queues
 * every constraint it belongs to, until nothing changes (a fixpoint).
 *
 * `probe` tries one value for one cell on a throwaway copy of the state: if that
 * value leads to a contradiction, the cell can't have it. This is the solver's
 * version of a player thinking "if this were red, that 2 would break".
 */
export class Solver {
  readonly size: number;
  readonly colors: number;
  readonly dom: Uint8Array;
  readonly constraints: Constraint[] = [];
  /** Cells that are not yet a single value. */
  unknown: number;
  /** Cells narrowed outside probes since the owner last drained this list. */
  changed: CellId[] = [];

  private readonly cellConstraints: number[][];
  private queue: number[] = [];
  private queued = new Uint8Array(256);
  private running = -1;
  private trail: number[] | null = null;
  private work = 0;
  private workCap = Infinity;
  private lineIn: Uint8Array;
  private lineOut: Uint8Array;

  constructor(size: number, colors: number) {
    this.size = size;
    this.colors = colors;
    this.dom = new Uint8Array(size).fill((1 << (colors + 1)) - 1);
    this.unknown = size;
    this.cellConstraints = Array.from({ length: size }, () => []);
    this.lineIn = new Uint8Array(size);
    this.lineOut = new Uint8Array(size);
  }

  add(constraint: Constraint): void {
    const id = this.constraints.length;
    this.constraints.push(constraint);
    for (const cell of constraint.cells) this.cellConstraints[cell].push(id);
    this.enqueue(id);
  }

  /** Keeps only the values in `mask`. Returns false if nothing would be left. */
  narrow(cell: CellId, mask: number): boolean {
    const old = this.dom[cell];
    const next = old & mask;
    if (next === old) return true;
    if (next === 0) return false;
    if (this.trail) this.trail.push(cell, old);
    else this.changed.push(cell);
    this.dom[cell] = next;
    if (isSingle(next)) this.unknown--;
    for (const id of this.cellConstraints[cell]) this.enqueue(id);
    return true;
  }

  /** Runs queued constraints until nothing changes. */
  propagate(): PropagateResult {
    const queue = this.queue;
    let head = 0;
    let result: PropagateResult = OK;
    while (head < queue.length) {
      const id = queue[head++];
      this.queued[id] = 0;
      const constraint = this.constraints[id];
      this.work += constraint.kind === 'runs' ? constraint.cells.length >> 1 : 1;
      if (this.work > this.workCap) {
        result = CAPPED;
        break;
      }
      this.running = id;
      const ok = this.filter(constraint);
      this.running = -1;
      if (!ok) {
        result = CONTRADICTION;
        break;
      }
    }
    for (let k = head; k < queue.length; k++) this.queued[queue[k]] = 0;
    queue.length = 0;
    return result;
  }

  /**
   * Assumes `cell` has `value`, propagates within a work budget, then undoes everything.
   * Call only when the queue is empty (after `propagate`).
   */
  probe(cell: CellId, value: number, budget: number): PropagateResult {
    const unknownBefore = this.unknown;
    this.trail = [];
    this.work = 0;
    this.workCap = budget;
    const result = this.narrow(cell, 1 << value) ? this.propagate() : CONTRADICTION;
    const trail = this.trail;
    for (let k = trail.length - 2; k >= 0; k -= 2) this.dom[trail[k]] = trail[k + 1];
    this.trail = null;
    this.unknown = unknownBefore;
    this.workCap = Infinity;
    this.work = 0;
    for (const id of this.queue) this.queued[id] = 0;
    this.queue.length = 0;
    return result;
  }

  private enqueue(id: number): void {
    if (id === this.running) return;
    if (id >= this.queued.length) {
      const grown = new Uint8Array(Math.max(id + 1, this.queued.length * 2));
      grown.set(this.queued);
      this.queued = grown;
    }
    if (!this.queued[id]) {
      this.queued[id] = 1;
      this.queue.push(id);
    }
  }

  private filter(c: Constraint): boolean {
    const dom = this.dom;
    switch (c.kind) {
      case 'none':
        for (const cell of c.cells) if (!this.narrow(cell, 1)) return false;
        return true;

      case 'eq': {
        const bit = 1 << c.color;
        let sure = 0;
        let possible = 0;
        for (const cell of c.cells) {
          const d = dom[cell];
          if (d & bit) {
            possible++;
            if (d === bit) sure++;
          }
        }
        if (sure > c.value || possible < c.value) return false;
        if (possible === sure) return true;
        if (sure === c.value) {
          // All mines of this color are found: nobody else can be this color.
          for (const cell of c.cells) {
            const d = dom[cell];
            if (d & bit && d !== bit && !this.narrow(cell, ~bit)) return false;
          }
        } else if (possible === c.value) {
          // Every candidate is needed: all of them are this color.
          for (const cell of c.cells) {
            if (dom[cell] & bit && !this.narrow(cell, bit)) return false;
          }
        }
        return true;
      }

      case 'runs': {
        const n = c.cells.length;
        const input = this.lineIn.subarray(0, n);
        for (let i = 0; i < n; i++) input[i] = dom[c.cells[i]];
        if (!solveLine(input, c.runs, this.colors, this.lineOut)) return false;
        for (let i = 0; i < n; i++) {
          if (this.lineOut[i] !== input[i] && !this.narrow(c.cells[i], this.lineOut[i])) return false;
        }
        return true;
      }
    }
  }
}
