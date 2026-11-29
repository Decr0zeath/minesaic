import { mulberry32 } from './rng';

export type Rgb = [number, number, number];

const dist2 = (a: Rgb, b: Rgb) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/**
 * Reduces an already-downscaled image to background plus `palette.length` mine colors.
 *
 * 1. k-means groups the pixels into `colors + 1` clusters.
 * 2. The cluster most common along the border becomes the background; transparent
 *    pixels are always background.
 * 3. The other clusters map onto the palette by the closest overall match, so a
 *    red-ish region lands on the red floss.
 */
export function quantizeImage(rgba: ArrayLike<number>, width: number, height: number, palette: Rgb[], seed = 1): Uint8Array {
  const colors = palette.length;
  const k = colors + 1;
  const count = width * height;
  const pixels: Rgb[] = [];
  const opaque = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    if (rgba[i * 4 + 3] >= 128) opaque[i] = 1;
    pixels.push([rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]);
  }
  const indices = Array.from({ length: count }, (_, i) => i).filter((i) => opaque[i]);
  const cells = new Uint8Array(count);
  if (indices.length === 0) return cells;

  // k-means++ seeding: spread the starting centers out.
  const rng = mulberry32(seed);
  const centers: Rgb[] = [pixels[indices[Math.floor(rng() * indices.length)]]];
  while (centers.length < k) {
    const weights = indices.map((i) => Math.min(...centers.map((c) => dist2(pixels[i], c))));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total === 0) break;
    let r = rng() * total;
    let pick = indices[indices.length - 1];
    for (let j = 0; j < indices.length; j++) {
      r -= weights[j];
      if (r <= 0) {
        pick = indices[j];
        break;
      }
    }
    centers.push([...pixels[pick]] as Rgb);
  }

  const assign = new Int32Array(count).fill(-1);
  for (let round = 0; round < 12; round++) {
    for (const i of indices) {
      let best = 0;
      for (let c = 1; c < centers.length; c++) if (dist2(pixels[i], centers[c]) < dist2(pixels[i], centers[best])) best = c;
      assign[i] = best;
    }
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const i of indices) {
      const s = sums[assign[i]];
      s[0] += pixels[i][0];
      s[1] += pixels[i][1];
      s[2] += pixels[i][2];
      s[3]++;
    }
    sums.forEach((s, c) => {
      if (s[3] > 0) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
  }

  // Background: the cluster seen most along the border.
  const borderVotes = new Array<number>(centers.length).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) continue;
      const i = y * width + x;
      if (opaque[i]) borderVotes[assign[i]]++;
    }
  }
  const background = borderVotes.indexOf(Math.max(...borderVotes));

  // Map the remaining clusters onto palette slots, trying every order (at most 4! = 24).
  const mineClusters = centers.map((_, c) => c).filter((c) => c !== background);
  let bestOrder: number[] = [];
  let bestCost = Infinity;
  const permute = (order: number[], used: boolean[], cost: number) => {
    if (cost >= bestCost) return;
    if (order.length === mineClusters.length) {
      bestCost = cost;
      bestOrder = [...order];
      return;
    }
    const cluster = mineClusters[order.length];
    for (let slot = 0; slot < colors; slot++) {
      if (used[slot]) continue;
      used[slot] = true;
      order.push(slot);
      permute(order, used, cost + dist2(centers[cluster], palette[slot]));
      order.pop();
      used[slot] = false;
    }
  };
  permute([], new Array<boolean>(colors).fill(false), 0);

  const slotOf = new Map<number, number>();
  mineClusters.forEach((cluster, j) => slotOf.set(cluster, (bestOrder[j] ?? j) + 1));
  for (const i of indices) cells[i] = assign[i] === background ? 0 : (slotOf.get(assign[i]) ?? 0);
  return cells;
}
