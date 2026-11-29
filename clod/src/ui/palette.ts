import type { Rgb } from '../engine/quantize';

export type Shape = 'circle' | 'triangle' | 'square' | 'diamond';

export interface Floss {
  /** The color number used by the engine: 1..4. */
  id: number;
  name: string;
  shape: Shape;
  hex: string;
  rgb: Rgb;
}

const hexToRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

const floss = (id: number, name: string, shape: Shape, hex: string): Floss => ({ id, name, shape, hex, rgb: hexToRgb(hex) });

/** Keep in sync with --floss-1..4 in styles.css. */
export const FLOSSES: Floss[] = [
  floss(1, 'Red', 'circle', '#C8323F'),
  floss(2, 'Blue', 'triangle', '#1F5FB0'),
  floss(3, 'Green', 'square', '#1E7F45'),
  floss(4, 'Violet', 'diamond', '#7A3E9D'),
];

export const flossById = (id: number) => FLOSSES[id - 1];
