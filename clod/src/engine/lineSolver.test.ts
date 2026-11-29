import { describe, expect, it } from 'vitest';
import { lineRuns, type Run } from './board';
import { solveLine } from './lineSolver';
import { mulberry32, randInt } from './rng';

const R = 1;
const B = 2;
const run = (color: number, length: number): Run => ({ color, length });
const all = (n: number, colors: number) => new Array<number>(n).fill((1 << (colors + 1)) - 1);

function solve(doms: number[], runs: Run[], colors: number) {
  const out = new Uint8Array(doms.length);
  return solveLine(doms, runs, colors, out) ? Array.from(out) : null;
}

/** Tries every assignment. Only for short lines. */
function bruteForce(doms: number[], runs: Run[], colors: number) {
  const n = doms.length;
  const out = new Array<number>(n).fill(0);
  const values = new Array<number>(n).fill(0);
  let found = false;
  const same = (a: Run[], b: Run[]) => a.length === b.length && a.every((r, i) => r.color === b[i].color && r.length === b[i].length);
  const total = (colors + 1) ** n;
  for (let code = 0; code < total; code++) {
    let c = code;
    let ok = true;
    for (let i = 0; i < n; i++) {
      values[i] = c % (colors + 1);
      c = Math.floor(c / (colors + 1));
      if (!(doms[i] & (1 << values[i]))) ok = false;
    }
    if (!ok || !same(lineRuns(values), runs)) continue;
    found = true;
    for (let i = 0; i < n; i++) out[i] |= 1 << values[i];
  }
  return found ? out : null;
}

describe('lineRuns', () => {
  it('splits on color changes and gaps', () => {
    // R R B · · R R R → 2R 1B 3R (the spec example)
    expect(lineRuns([R, R, B, 0, 0, R, R, R])).toEqual([run(R, 2), run(B, 1), run(R, 3)]);
  });
});

describe('solveLine', () => {
  it('fills the overlap of a long run', () => {
    const result = solve(all(10, 1), [run(R, 8)], 1)!;
    // Cells 2..7 are red in every placement; the ends could be either.
    expect(result.slice(2, 8).every((m) => m === 1 << R)).toBe(true);
    expect(result[0]).toBe(0b11);
  });

  it('lets different colors touch', () => {
    expect(solve(all(3, 2), [run(R, 2), run(B, 1)], 2)).toEqual([1 << R, 1 << R, 1 << B]);
  });

  it('needs a gap between runs of the same color', () => {
    expect(solve(all(3, 1), [run(R, 1), run(R, 1)], 1)).toEqual([1 << R, 1, 1 << R]);
    expect(solve(all(2, 1), [run(R, 1), run(R, 1)], 1)).toBeNull();
  });

  it('matches brute force on random short lines', () => {
    const rng = mulberry32(7);
    for (let t = 0; t < 600; t++) {
      const n = 1 + randInt(rng, 7);
      const colors = 1 + randInt(rng, 2);
      const truth = Array.from({ length: n }, () => (rng() < 0.5 ? 0 : 1 + randInt(rng, colors)));
      const runs = lineRuns(truth);
      const full = (1 << (colors + 1)) - 1;
      // Random partial knowledge that still allows the truth.
      const doms = truth.map((v) => (rng() < 0.3 ? 1 << v : full & (randInt(rng, full + 1) | (1 << v))));
      expect(solve(doms, runs, colors)).toEqual(bruteForce(doms, runs, colors));
    }
  });
});
