import type { Shape } from './palette';

/**
 * The chart symbol for a floss, drawn on a 10×10 grid in the current text color.
 * The same four shapes print on stitched cells (from styles.css), so color is never the only signal.
 */
export function FlossSymbol({ shape, size }: { shape: Shape; size: number | string }) {
  return (
    <svg className="symbol" viewBox="0 0 10 10" width={size} height={size} aria-hidden="true" focusable="false">
      {shape === 'circle' && <circle cx="5" cy="5" r="3.6" />}
      {shape === 'triangle' && <path d="M5 1.2 9.2 8.6H.8Z" />}
      {shape === 'square' && <rect x="1.6" y="1.6" width="6.8" height="6.8" />}
      {shape === 'diamond' && <path d="M5 .6 9.4 5 5 9.4.6 5Z" />}
    </svg>
  );
}
