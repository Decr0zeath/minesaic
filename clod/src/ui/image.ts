import type { Picture } from '../engine/board';
import { quantizeImage } from '../engine/quantize';
import { FLOSSES } from './palette';

/** Center-crops an image to a square, shrinks it to the board, and reduces it to the flosses. */
export async function imageToPicture(file: File, size: number, colors: number, seed: number): Promise<Picture> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot read images.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  const { data } = ctx.getImageData(0, 0, size, size);
  const palette = FLOSSES.slice(0, colors).map((f) => f.rgb);
  const cells = quantizeImage(data, size, size, palette, seed);
  return { name: file.name.replace(/\.[^.]+$/, ''), width: size, height: size, colors, cells };
}
