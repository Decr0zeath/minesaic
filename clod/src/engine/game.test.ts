import { describe, expect, it } from 'vitest';
import { lineRuns, type Picture } from './board';
import { applyAction, newGame, remainingByColor, type Rules } from './game';
import type { Puzzle } from './puzzle';

/**
 * A hand-made 4×3 board:
 *   R R · ·
 *   · · · ·
 *   · · · B
 */
const W = 4;
const H = 3;
const cells = new Uint8Array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]);
const picture: Picture = { name: 'test', width: W, height: H, colors: 2, cells };

function makePuzzle(): Puzzle {
  const numberColor = new Uint8Array(cells.length);
  const numberValue = new Uint8Array(cells.length);
  // Safe cells next to the red pair count red; next to blue count blue; (3,0) and (0,2) are blank.
  const set = (x: number, y: number, color: number, value: number) => {
    numberColor[y * W + x] = color;
    numberValue[y * W + x] = value;
  };
  set(2, 0, 1, 1);
  set(0, 1, 1, 2);
  set(1, 1, 1, 2);
  set(2, 1, 1, 1);
  set(3, 1, 2, 1);
  set(2, 2, 2, 1);
  const rows = Array.from({ length: H }, (_, y) => lineRuns(cells.slice(y * W, y * W + W)));
  const cols = Array.from({ length: W }, (_, x) => lineRuns([0, 1, 2].map((y) => cells[y * W + x])));
  return {
    ...picture,
    seed: 1,
    difficulty: 'easy',
    solution: cells,
    numberColor,
    numberValue,
    rowClues: rows,
    colClues: cols,
    rowVisible: [true, true, true],
    colVisible: [true, true, true, true],
    revealed: [],
    givens: [],
    stats: { ms: 0, cellHints: 0, lineHints: 0, passes: 1 },
  };
}

const checked: Rules = { mineReveal: 'mistake', paint: 'checked' };
const at = (x: number, y: number) => y * W + x;

describe('game', () => {
  it('flood-fills from a blank cell', () => {
    const s = applyAction(newGame(makePuzzle(), checked), { type: 'reveal', cell: at(0, 2) });
    // (0,2) is blank, so its safe neighbors open; (1,2) is also blank and keeps going.
    expect(s.revealed[at(0, 2)]).toBe(1);
    expect(s.revealed[at(1, 1)]).toBe(1);
    expect(s.revealed[at(2, 2)]).toBe(1);
    expect(s.revealed[at(0, 0)]).toBe(0);
  });

  it('counts a mistake for a revealed mine, or ends the game', () => {
    const s = applyAction(newGame(makePuzzle(), checked), { type: 'reveal', cell: at(0, 0) });
    expect(s.mistakes).toBe(1);
    expect(s.paint[at(0, 0)]).toBe(1);
    expect(s.status).toBe('playing');
    const lost = applyAction(newGame(makePuzzle(), { ...checked, mineReveal: 'lose' }), { type: 'reveal', cell: at(0, 0) });
    expect(lost.status).toBe('lost');
  });

  it('bounces wrong paint in checked mode', () => {
    const s = applyAction(newGame(makePuzzle(), checked), { type: 'paint', cell: at(0, 0), color: 2 });
    expect(s.paint[at(0, 0)]).toBe(0);
    expect(s.mistakes).toBe(1);
  });

  it('reveals the rest of a line once its mines are all painted', () => {
    let s = newGame(makePuzzle(), checked);
    s = applyAction(s, { type: 'paint', cell: at(0, 0), color: 1 });
    s = applyAction(s, { type: 'paint', cell: at(1, 0), color: 1 });
    expect(s.revealed[at(2, 0)]).toBe(1);
    expect(s.revealed[at(3, 0)]).toBe(1);
  });

  it('wins when every mine is painted its color', () => {
    let s = newGame(makePuzzle(), checked);
    s = applyAction(s, { type: 'paint', cell: at(0, 0), color: 1 });
    s = applyAction(s, { type: 'paint', cell: at(1, 0), color: 1 });
    expect(remainingByColor(s)).toEqual([0, 0, 1]);
    s = applyAction(s, { type: 'paint', cell: at(3, 2), color: 2 });
    expect(s.status).toBe('won');
    expect(s.revealed[at(1, 1)]).toBe(1);
  });

  it('lets free paint be wrong and erased', () => {
    const free: Rules = { mineReveal: 'mistake', paint: 'free' };
    let s = applyAction(newGame(makePuzzle(), free), { type: 'paint', cell: at(1, 1), color: 2 });
    expect(s.paint[at(1, 1)]).toBe(2);
    expect(s.mistakes).toBe(0);
    s = applyAction(s, { type: 'erase', cell: at(1, 1) });
    expect(s.paint[at(1, 1)]).toBe(0);
  });
});
