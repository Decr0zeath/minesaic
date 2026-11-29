import type { Picture } from './board';
import { mulberry32, randInt } from './rng';

/**
 * Sample pictures, drawn as functions of the cell center (u, v) in [0, 1),
 * so they work at any board size. Labels: 0 = background, 1..4 = color slots.
 * These are synthetic demo pictures, made for the prototype.
 */
type Shape = (u: number, v: number) => number;

const lighthouse: Shape = (u, v) => {
  if (v > 0.84 + 0.025 * Math.sin(u * 28)) return 2;
  if (v > 0.74 + 2.2 * (u - 0.45) ** 2 && u > 0.1 && u < 0.8) return 3;
  const dx = Math.abs(u - 0.47);
  if (v >= 0.3 && v <= 0.76) {
    const half = 0.045 + 0.03 * ((v - 0.3) / 0.46);
    if (dx < half) return Math.floor(v * 10) % 2 === 0 ? 1 : 0;
  }
  if (v >= 0.27 && v < 0.3 && dx < 0.08) return 4;
  if (v >= 0.2 && v < 0.27 && dx < 0.045) return dx < 0.02 ? 0 : 4;
  if (v >= 0.12 && v < 0.2 && dx < (v - 0.12) * 0.9 + 0.01) return 1;
  if ((u - 0.18) ** 2 + (v - 0.16) ** 2 < 0.07 ** 2) return 4;
  return 0;
};

const tulips: Shape = (u, v) => {
  if (v > 0.87) return 2;
  const flowers: [number, number, number][] = [
    [0.22, 0.36, 1],
    [0.5, 0.25, 4],
    [0.78, 0.38, 1],
  ];
  for (const [cx, cy, color] of flowers) {
    const dx = u - cx;
    const dy = v - cy;
    if (dy >= 0 && dx * dx + dy * dy < 0.1 ** 2) return color;
    if (dy < 0 && Math.abs(dx) < 0.1) {
      const peak = 1 - Math.abs((((dx + 0.1) / 0.0667) % 1) * 2 - 1);
      if (dy > -0.04 - 0.05 * peak) return color;
    }
    if (Math.abs(dx) < 0.016 && v > cy && v <= 0.87) return 3;
    const side = cx < 0.5 ? 1 : -1;
    const lx = u - (cx + side * 0.06);
    const ly = v - 0.72;
    if (lx * side > -0.03 && (lx / 0.045) ** 2 + (ly / 0.12) ** 2 < 1) return 3;
  }
  return 0;
};

const balloon: Shape = (u, v) => {
  const dx = u - 0.5;
  const ex = dx / 0.28;
  const ey = (v - 0.36) / 0.3;
  let envelope = ex * ex + ey * ey < 1;
  if (!envelope && v >= 0.5 && v < 0.72) envelope = Math.abs(dx) < 0.06 + ((0.72 - v) / 0.22) * 0.2;
  if (envelope) return [1, 4, 2][Math.floor(dx / 0.08 + 10) % 3];
  if (v >= 0.72 && v < 0.8 && (Math.abs(dx + 0.05 - (v - 0.72) * 0.1) < 0.012 || Math.abs(dx - 0.05 + (v - 0.72) * 0.1) < 0.012)) return 2;
  if (v >= 0.8 && v < 0.89 && Math.abs(dx) < 0.065) return 3;
  if (v > 0.95 - 0.04 * Math.sin(u * 7)) return 3;
  return 0;
};

export const SAMPLES = [
  { id: 'lighthouse', name: 'Lighthouse', shape: lighthouse },
  { id: 'tulips', name: 'Tulips', shape: tulips },
  { id: 'balloon', name: 'Balloon', shape: balloon },
] as const;

export type SampleId = (typeof SAMPLES)[number]['id'];

/** With fewer colors than labels, extra labels fold onto the available colors. */
const fold = (label: number, colors: number) => (label === 0 ? 0 : ((label - 1) % colors) + 1);

export function samplePicture(id: SampleId, width: number, height: number, colors: number): Picture {
  const sample = SAMPLES.find((s) => s.id === id) ?? SAMPLES[0];
  const cells = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      cells[y * width + x] = fold(sample.shape((x + 0.5) / width, (y + 0.5) / height), colors);
    }
  }
  return { name: `${sample.name} (sample)`, width, height, colors, cells };
}

/**
 * Random colored blobs. The mine areas and their colors are smoothed separately;
 * smoothing them together lets the background outvote every color and the mines vanish.
 */
export function randomPicture(width: number, height: number, colors: number, seed: number): Picture {
  const rng = mulberry32(seed ^ 0x5bd1e995);
  const size = width * height;
  let mines: Uint8Array = new Uint8Array(size);
  let hues: Uint8Array = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    mines[i] = rng() < 0.47 ? 1 : 0;
    hues[i] = 1 + randInt(rng, colors);
  }
  for (let round = 0; round < 4; round++) mines = majority(mines, width, height, 1);
  for (let round = 0; round < 6; round++) hues = majority(hues, width, height, colors);
  const cells = new Uint8Array(size);
  for (let i = 0; i < size; i++) cells[i] = mines[i] ? hues[i] : 0;
  return { name: 'Random blobs', width, height, colors, cells };
}

/** Each cell takes the most common value in its 3×3 neighborhood; ties keep its own. */
function majority(values: Uint8Array, width: number, height: number, maxValue: number): Uint8Array {
  const next = new Uint8Array(values.length);
  const counts = new Array<number>(maxValue + 1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      counts.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) counts[values[ny * width + nx]]++;
        }
      }
      let best = values[y * width + x];
      for (let v = 0; v <= maxValue; v++) if (counts[v] > counts[best]) best = v;
      next[y * width + x] = best;
    }
  }
  return next;
}
