import type { IMagickImage, MagickFormat } from '@imagemagick/magick-wasm';
import { executeCommands, translateCommands } from './command-translator';
import { injectParamsIntoPipeline, resolveStyleParams } from './params-resolver';
import type {
  ImageCommand,
  PipelineProgress,
  ResolvedStyleDefinition,
  StageName,
  StyleDefinition,
  StyleParamValues,
  TranslationWarning,
} from './translation-types';

export interface PipelineRunnerInput {
  image: IMagickImage;
  style?: StyleDefinition;
  params?: StyleParamValues;
  preprocess?: ImageCommand[];
  postprocess?: ImageCommand[];
  outputFormat?: MagickFormat;
  onProgress?: (progress: PipelineProgress) => void;
}

export interface PipelineRunnerResult {
  image: IMagickImage;
  warnings: TranslationWarning[];
}

const stageWeights: Record<StageName, number> = {
  preprocess: 10,
  style: 80,
  postprocess: 10,
};

export async function runPipeline(input: PipelineRunnerInput): Promise<PipelineRunnerResult> {
  const warnings: TranslationWarning[] = [];
  const style = input.style ? normalizeStyle(input.style) : undefined;
  const params = style ? resolveStyleParams(style, input.params) : input.params ?? {};

  const stages: Array<{ name: StageName; commands: ImageCommand[] }> = [
    { name: 'preprocess', commands: input.preprocess ?? [] },
    { name: 'style', commands: style ? injectParamsIntoPipeline(style.pipeline, params) : [] },
    { name: 'postprocess', commands: input.postprocess ?? [] },
  ];

  let completedWeight = 0;
  for (const stage of stages) {
    input.onProgress?.({ stage: stage.name, progress: completedWeight, message: `starting ${stage.name}` });
    if (stage.commands.length > 0) {
      const translated = translateCommands(stage.commands);
      warnings.push(...translated.warnings);
      await executeCommands(input.image, translated.commands);
    }
    completedWeight += stageWeights[stage.name];
    input.onProgress?.({ stage: stage.name, progress: completedWeight, message: `finished ${stage.name}` });
  }

  if (input.outputFormat) {
    input.image.format = input.outputFormat;
  }

  return { image: input.image, warnings };
}

function normalizeStyle(style: StyleDefinition): ResolvedStyleDefinition {
  return {
    ...style,
    params: style.params ?? {},
  };
}

