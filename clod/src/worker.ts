/// Generates puzzles off the main thread, so a 50×50 board never freezes the page.
import type { Picture } from './engine/board';
import { generatePuzzle, type GenerateOptions } from './engine/generator';
import type { Puzzle } from './engine/puzzle';

export interface WorkerRequest {
  id: number;
  picture: Picture;
  options: GenerateOptions;
}

export type WorkerResponse =
  | { id: number; type: 'progress'; share: number }
  | { id: number; type: 'done'; puzzle: Puzzle }
  | { id: number; type: 'error'; message: string };

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
};

ctx.onmessage = ({ data }) => {
  let lastShare = 0;
  try {
    const puzzle = generatePuzzle(data.picture, data.options, (share) => {
      if (share - lastShare < 0.02) return;
      lastShare = share;
      ctx.postMessage({ id: data.id, type: 'progress', share });
    });
    ctx.postMessage({ id: data.id, type: 'done', puzzle });
  } catch (error) {
    ctx.postMessage({ id: data.id, type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
