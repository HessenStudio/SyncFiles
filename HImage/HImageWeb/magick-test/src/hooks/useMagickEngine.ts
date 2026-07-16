import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ImageCommand, PipelineProgress, StyleDefinition, StyleParamValues, TranslationWarning } from '../engine/translation-types';

type WorkerResult = {
  blob: Blob;
  warnings: TranslationWarning[];
};

export interface UseMagickEngineState {
  ready: boolean;
  busy: boolean;
  error: string | null;
  progress: PipelineProgress | null;
  run: (input: {
    image: Blob;
    preprocess?: ImageCommand[];
    style?: StyleDefinition;
    params?: StyleParamValues;
    postprocess?: ImageCommand[];
    outputFormat?: string;
  }) => Promise<WorkerResult>;
}

export function useMagickEngine(): UseMagickEngineState {
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef(new Map<string, { resolve: (value: WorkerResult) => void; reject: (reason?: unknown) => void }>());
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/magick-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<any>) => {
      const message = event.data;
      if (message.type === 'progress') {
        setProgress(message.progress);
        return;
      }
      const pending = callbacksRef.current.get(message.id);
      if (!pending) return;
      callbacksRef.current.delete(message.id);
      setBusy(false);
      if (message.type === 'result') {
        pending.resolve({ blob: message.blob, warnings: message.warnings });
      } else {
        pending.reject(new Error(message.error));
      }
    };
    worker.onerror = (event) => setError(event.message);
    workerRef.current = worker;
    setReady(true);
    return () => {
      worker.terminate();
      workerRef.current = null;
      callbacksRef.current.clear();
    };
  }, []);

  const run = useCallback(async (input: {
    image: Blob;
    preprocess?: ImageCommand[];
    style?: StyleDefinition;
    params?: StyleParamValues;
    postprocess?: ImageCommand[];
    outputFormat?: string;
  }) => {
    if (!workerRef.current) {
      throw new Error('Magick worker is not ready');
    }
    setBusy(true);
    setError(null);
    const id = crypto.randomUUID();
    return new Promise<WorkerResult>((resolve, reject) => {
      callbacksRef.current.set(id, { resolve, reject });
      workerRef.current?.postMessage({ id, type: 'run', ...input });
    });
  }, []);

  return useMemo(
    () => ({
      ready,
      busy,
      error,
      progress,
      run,
    }),
    [ready, busy, error, progress, run]
  );
}

