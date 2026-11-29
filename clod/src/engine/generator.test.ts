import { describe, expect, it } from 'vitest';
import { generatePuzzle } from './generator';
import { randomPicture, samplePicture, SAMPLES } from './pictures';
import type { Difficulty } from './puzzle';
import { isSolvable, PlayerSim } from './simulate';
import { maskValue } from './solver';

describe('generatePuzzle', () => {
  it('only makes boards that need no guessing (property test)', () => {
    const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];
    let boards = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const size = 8 + (seed % 4) * 4; // 8, 12, 16, 20
      const colors = 1 + (seed % 4);
      const picture =
        seed % 2 === 0
          ? randomPicture(size, size, colors, seed)
          : samplePicture(SAMPLES[seed % SAMPLES.length].id, size, size, colors);
      const puzzle = generatePuzzle(picture, { seed, difficulty: difficulties[seed % 3] });
      expect(isSolvable(puzzle)).toBe(true);
      boards++;
    }
    expect(boards).toBe(40);
  });

  it('never deduces anything false', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const picture = randomPicture(14, 14, 3, seed);
      const puzzle = generatePuzzle(picture, { seed, difficulty: 'hard' });
      const sim = new PlayerSim(puzzle);
      expect(sim.run()).toBe('solved');
      sim.solver.dom.forEach((mask, cell) => expect(maskValue(mask)).toBe(picture.cells[cell]));
    }
  });

  it('is deterministic for a seed', () => {
    const picture = samplePicture('tulips', 20, 20, 3);
    const a = generatePuzzle(picture, { seed: 99, difficulty: 'normal' });
    const b = generatePuzzle(picture, { seed: 99, difficulty: 'normal' });
    expect(b.revealed).toEqual(a.revealed);
    expect(b.rowVisible).toEqual(a.rowVisible);
    expect(b.colVisible).toEqual(a.colVisible);
    expect(Array.from(b.numberColor)).toEqual(Array.from(a.numberColor));
  });

  it('handles a full 50×50 board', () => {
    const picture = samplePicture('lighthouse', 50, 50, 4);
    const puzzle = generatePuzzle(picture, { seed: 48213, difficulty: 'normal' });
    expect(isSolvable(puzzle)).toBe(true);
    console.log(`50×50 lighthouse: ${puzzle.stats.ms}ms, ${puzzle.stats.cellHints} cell hints, ${puzzle.stats.lineHints} line hints, ${puzzle.stats.passes} passes`);
  });
});
