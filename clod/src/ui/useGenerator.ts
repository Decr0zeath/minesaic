import { useCallback, useEffect, useRef, useState } from 'react';
import type { Picture } from '../engine/board';
import type { GenerateOptions } from '../engine/generator';
import type { Puzzle } from '../engine/puzzle';
import type { WorkerRequest, WorkerResponse } from '../worker';

export class Cancelled extends Error {}

interface Pending {
  resolve(puzzle: Puzzle): void;
  reject(error: Error): void;
}

/** Runs puzzle generation in a Web Worker and exposes it as a promise. */
export function useGenerator() {
  const workerRef = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, Pending>());
  const nextId = useRef(1);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      const request = pending.current.get(data.id);
      if (!request) return;
      if (data.type === 'progress') {
        setProgress(data.share);
        return;
      }
      pending.current.delete(data.id);
      setBusy(pending.current.size > 0);
      if (data.type === 'done') request.resolve(data.puzzle);
      else request.reject(new Error(data.message));
    };
    workerRef.current = worker;
    return worker;
  }, []);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      for (const request of pending.current.values()) request.reject(new Cancelled());
      pending.current.clear();
    },
    [],
  );

  const generate = useCallback(
    (picture: Picture, options: GenerateOptions) =>
      new Promise<Puzzle>((resolve, reject) => {
        const id = nextId.current++;
        pending.current.set(id, { resolve, reject });
        setBusy(true);
        setProgress(0);
        const request: WorkerRequest = { id, picture, options };
        getWorker().postMessage(request);
      }),
    [getWorker],
  );

  return { generate, busy, progress };
}
