import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ImageCommand, PipelineProgress, StyleDefinition, StyleParamValues, TranslationWarning } from '../engine/translation-types';

type WorkerResult = {
  blob: Blob;
  warnings: TranslationWarning[];
};

type QueuedJob = {
  id: string;
  input: {
    image: Blob;
    preprocess?: ImageCommand[];
    style?: StyleDefinition;
    params?: StyleParamValues;
    postprocess?: ImageCommand[];
    outputFormat?: string;
  };
  resolve: (value: WorkerResult) => void;
  reject: (reason?: unknown) => void;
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
  const queueRef = useRef<QueuedJob[]>([]);
  const activeIdRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);

  const pump = useCallback(() => {
    if (activeIdRef.current || !workerRef.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      setBusy(false);
      return;
    }
    activeIdRef.current = next.id;
    setBusy(true);
    setError(null);
    setProgress(null);
    callbacksRef.current.set(next.id, {
      resolve: next.resolve,
      reject: next.reject,
    });
    workerRef.current.postMessage({ id: next.id, type: 'run', ...next.input });
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/magick-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<{ id: string; type: string; blob?: Blob; warnings?: TranslationWarning[]; error?: string; progress?: PipelineProgress }>) => {
      const message = event.data;
      if (message.type === 'progress') {
        setProgress(message.progress ?? null);
        return;
      }
      const pending = callbacksRef.current.get(message.id);
      if (!pending) return;
      callbacksRef.current.delete(message.id);
      activeIdRef.current = null;
      if (message.type === 'result' && message.blob) {
        pending.resolve({ blob: message.blob, warnings: message.warnings ?? [] });
      } else {
        pending.reject(new Error(message.error ?? 'Magick worker failed'));
      }
      pump();
    };
    worker.onerror = (event) => setError(event.message);
    workerRef.current = worker;
    setReady(true);
    return () => {
      worker.terminate();
      workerRef.current = null;
      callbacksRef.current.clear();
      queueRef.current = [];
      activeIdRef.current = null;
    };
  }, [pump]);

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
    const id = crypto.randomUUID();
    return new Promise<WorkerResult>((resolve, reject) => {
      queueRef.current.push({ id, input, resolve, reject });
      setBusy(true);
      pump();
    });
  }, [pump]);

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
