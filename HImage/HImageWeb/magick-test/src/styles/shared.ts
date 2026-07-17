import { CompositeOperator, type FilterType } from '@imagemagick/magick-wasm';
import type { ImageCommand, StageName, StyleDefinition, StyleParamDefinitions } from '../engine/translation-types';

export interface StyleSpec {
  id: string;
  label: string;
  stage?: StageName;
  params?: StyleParamDefinitions;
  pipeline: ImageCommand[];
  keywords?: string[];
}

export function defineStyle(spec: StyleSpec): StyleDefinition {
  return {
    id: spec.id,
    label: spec.label,
    stage: spec.stage ?? 'style',
    params: spec.params,
    pipeline: spec.pipeline,
  };
}

export function grayscaleClonePipeline(commands: ImageCommand[] = []): ImageCommand[] {
  return [{ op: 'clone', commands: [{ op: 'grayscale' }, ...commands] }];
}

export function reliefOverlay(): ImageCommand {
  return {
    op: 'composite',
    compose: CompositeOperator.Overlay,
    source: [
      {
        op: 'clone',
        commands: [{ op: 'grayscale' }, { op: 'negate' }, { op: 'blur', radius: 0, sigma: 2 }, { op: 'shade', azimuth: 135, elevation: 45 }],
      },
    ],
  };
}

export function softenPipeline(intensity = 7, blurSigma = 1.5): ImageCommand[] {
  return [
    { op: 'statistic', kind: 'Median', width: intensity, height: intensity },
    { op: 'gaussianBlur', radius: 0, sigma: blurSigma },
  ];
}

export function resizePipeline(width: number, height: number, filterType?: FilterType): ImageCommand[] {
  return [{ op: 'resize', width, height, filterType }];
}

