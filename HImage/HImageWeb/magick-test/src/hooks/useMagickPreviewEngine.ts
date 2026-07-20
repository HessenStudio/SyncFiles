import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StyleDefinition } from '../engine/translation-types';

type WorkerResult = { blob: Blob };

const MICRO_MAX = 200;

/**
 * Dedicated worker for L3 hover micro-previews so L2 full renders are not blocked.
 */
export function useMagickPreviewEngine() {
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef(
    new Map<string, { resolve: (value: WorkerResult) => void; reject: (reason?: unknown) => void }>(),
  );
  const cacheRef = useRef(new Map<string, string>());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/magick-worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<{ id: string; type: string; blob?: Blob; error?: string }>) => {
      const message = event.data;
      if (message.type === 'progress') return;
      const pending = callbacksRef.current.get(message.id);
      if (!pending) return;
      callbacksRef.current.delete(message.id);
      if (message.type === 'result' && message.blob) {
        pending.resolve({ blob: message.blob });
      } else {
        pending.reject(new Error(message.error ?? 'Preview failed'));
      }
    };
    workerRef.current = worker;
    setReady(true);
    return () => {
      worker.terminate();
      workerRef.current = null;
      callbacksRef.current.clear();
      for (const url of cacheRef.current.values()) URL.revokeObjectURL(url);
      cacheRef.current.clear();
    };
  }, []);

  const runMicro = useCallback(
    async (style: StyleDefinition, image: Blob, cacheKey?: string): Promise<string> => {
      const key = cacheKey ?? `${style.id}`;
      const cached = cacheRef.current.get(key);
      if (cached) return cached;

      if (!workerRef.current) {
        throw new Error('Preview worker is not ready');
      }

      const id = crypto.randomUUID();
      const result = await new Promise<WorkerResult>((resolve, reject) => {
        callbacksRef.current.set(id, { resolve, reject });
        workerRef.current?.postMessage({
          id,
          type: 'run',
          image,
          style,
          preprocess: [
            { op: 'autoOrient' },
            { op: 'thumbnail', width: MICRO_MAX, height: MICRO_MAX },
          ],
          postprocess: [
            { op: 'set', key: 'quality', value: 72 },
            { op: 'strip' },
          ],
          outputFormat: 'webp',
        });
      });

      const url = URL.createObjectURL(result.blob);
      const previous = cacheRef.current.get(key);
      if (previous) URL.revokeObjectURL(previous);
      cacheRef.current.set(key, url);
      return url;
    },
    [],
  );

  const getCached = useCallback((key: string) => cacheRef.current.get(key) ?? null, []);

  return useMemo(
    () => ({
      ready,
      runMicro,
      getCached,
    }),
    [ready, runMicro, getCached],
  );
}
