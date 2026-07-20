/// <reference lib="webworker" />

import { initMagickEngine, withImageFromBlob, writeImageToBlob } from '../engine/magick-bridge';
import { runPipeline } from '../engine/pipeline-runner';
import type { PipelineProgress, StyleDefinition, StyleParamValues, TranslationWarning } from '../engine/translation-types';
import type { ImageCommand } from '../engine/translation-types';

export type MagickWorkerRequest =
  | {
      id: string;
      type: 'run';
      image: Blob;
      preprocess?: ImageCommand[];
      style?: StyleDefinition;
      params?: StyleParamValues;
      postprocess?: ImageCommand[];
      outputFormat?: string;
    };

export type MagickWorkerResponse =
  | { id: string; type: 'progress'; progress: PipelineProgress }
  | { id: string; type: 'result'; blob: Blob; warnings: TranslationWarning[] }
  | { id: string; type: 'error'; error: string };

const scope = self as DedicatedWorkerGlobalScope;

scope.onmessage = async (event: MessageEvent<MagickWorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type === 'run') {
      await initMagickEngine();
      const { blob, warnings } = await withImageFromBlob(message.image, async (image) => {
        const result = await runPipeline({
          image,
          preprocess: message.preprocess,
          style: message.style,
          params: message.params,
          postprocess: message.postprocess,
          onProgress: (progress) => {
            scope.postMessage({ id: message.id, type: 'progress', progress } satisfies MagickWorkerResponse);
          },
        });
        const out = await writeImageToBlob(result.image, message.outputFormat as any);
        return { blob: out, warnings: result.warnings };
      });
      scope.postMessage({ id: message.id, type: 'result', blob, warnings } satisfies MagickWorkerResponse);
    }
  } catch (error) {
    scope.postMessage({
      id: message.id,
      type: 'error',
      error: error instanceof Error ? error.message : String(error),
    } satisfies MagickWorkerResponse);
  }
};
