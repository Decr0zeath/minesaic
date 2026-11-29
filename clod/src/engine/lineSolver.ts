import type { Run } from './board';

/**
 * Exact solver for one row or column of a color nonogram.
 *
 * Each cell's domain is a bitmask: bit 0 = background, bit c = mine of color c.
 * Writes into `out` the part of each mask that appears in at least one arrangement
 * of `runs` consistent with every mask, and returns false when no arrangement exists.
 *
 * Rules: runs appear in order; two runs of the same color need at least one
 * background cell between them; runs of different colors may touch.
 *
 * Method: dynamic programming from both ends.
 *   Forward, for each prefix of length i and number of placed runs j:
 *     fb = prefix is valid and its last cell is background (or the prefix is empty)
 *     fe = prefix is valid and run j-1 ends exactly at its last cell
 *   Backward, for each suffix starting at i with runs j.. still to place:
 *     gb = suffix is valid and its first cell is background (or the suffix is empty)
 *     gs = suffix is valid and run j starts exactly at its first cell
 *   A value is possible for a cell when some placement joins a valid prefix to a
 *   valid suffix through that cell. O(runs × length) per call.
 */
export function solveLine(doms: ArrayLike<number>, runs: readonly Run[], colors: number, out: Uint8Array): boolean {
  const n = doms.length;
  const m = runs.length;
  const W = n + 1;

  // bad[c][i]: how many of the first i cells cannot be color c. Lets `fits` run in O(1).
  const bad: Int32Array[] = [];
  for (let c = 0; c <= colors; c++) {
    const counts = new Int32Array(W);
    const bit = 1 << c;
    for (let i = 0; i < n; i++) counts[i + 1] = counts[i] + (doms[i] & bit ? 0 : 1);
    bad.push(counts);
  }
  const fits = (color: number, start: number, length: number) =>
    start + length <= n && bad[color][start + length] - bad[color][start] === 0;

  const fb = new Uint8Array((m + 1) * W);
  const fe = new Uint8Array((m + 1) * W);
  fb[0] = 1;
  for (let i = 0; i < n; i++) {
    const canBeBackground = doms[i] & 1;
    for (let j = 0; j <= m; j++) {
      const k = j * W + i;
      const b = fb[k];
      const e = fe[k];
      if (!b && !e) continue;
      if (canBeBackground) fb[k + 1] = 1;
      if (j < m) {
        const run = runs[j];
        const leftOk = b || (e && runs[j - 1].color !== run.color);
        if (leftOk && fits(run.color, i, run.length)) fe[(j + 1) * W + i + run.length] = 1;
      }
    }
  }
  if (!fb[m * W + n] && !fe[m * W + n]) return false;

  const gb = new Uint8Array((m + 1) * W);
  const gs = new Uint8Array((m + 1) * W);
  gb[m * W + n] = 1;
  for (let i = n - 1; i >= 0; i--) {
    const canBeBackground = doms[i] & 1;
    for (let j = m; j >= 0; j--) {
      const k = j * W + i;
      if (canBeBackground && (gb[k + 1] || gs[k + 1])) gb[k] = 1;
      if (j < m) {
        const run = runs[j];
        if (fits(run.color, i, run.length)) {
          const next = (j + 1) * W + i + run.length;
          if (gb[next] || (j + 1 < m && gs[next] && runs[j + 1].color !== run.color)) gs[k] = 1;
        }
      }
    }
  }

  out.fill(0, 0, n);

  // Background: a valid prefix ending at i joins a valid suffix starting at i + 1.
  for (let i = 0; i < n; i++) {
    if (!(doms[i] & 1)) continue;
    for (let j = 0; j <= m; j++) {
      const k = j * W + i;
      if ((fb[k] || fe[k]) && (gb[k + 1] || gs[k + 1])) {
        out[i] |= 1;
        break;
      }
    }
  }

  // Runs: mark every placement of run j that both sides accept, using difference arrays.
  const diff: Int32Array[] = [];
  for (let c = 0; c <= colors; c++) diff.push(new Int32Array(W));
  for (let j = 0; j < m; j++) {
    const run = runs[j];
    for (let s = 0; s + run.length <= n; s++) {
      const k = j * W + s;
      const leftOk = fb[k] || (fe[k] && runs[j - 1].color !== run.color);
      if (!leftOk || !fits(run.color, s, run.length)) continue;
      const next = (j + 1) * W + s + run.length;
      const rightOk = gb[next] || (j + 1 < m && gs[next] && runs[j + 1].color !== run.color);
      if (!rightOk) continue;
      diff[run.color][s]++;
      diff[run.color][s + run.length]--;
    }
  }
  for (let c = 1; c <= colors; c++) {
    let active = 0;
    const d = diff[c];
    for (let i = 0; i < n; i++) {
      active += d[i];
      if (active > 0) out[i] |= 1 << c;
    }
  }

  for (let i = 0; i < n; i++) if (out[i] === 0) return false;
  return true;
}
