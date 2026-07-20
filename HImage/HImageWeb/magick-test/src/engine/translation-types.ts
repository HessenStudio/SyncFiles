import type {
  Channels,
  CompositeOperator,
  FilterType,
  Gravity,
  Kernel,
  MagickFormat,
  MorphologyMethod,
  NoiseType,
  PixelInterpolateMethod,
} from '@imagemagick/magick-wasm';

export type StageName = 'preprocess' | 'style' | 'postprocess';

export type StatisticKind = 'Median' | 'Mode';
export type ShadeMode = 'relief' | 'emboss';

export type StyleParamType = 'number' | 'boolean' | 'string' | 'enum';

export interface StyleParamDefinition {
  type: StyleParamType;
  label: string;
  default: number | boolean | string;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
}

export type StyleParamValues = Record<string, number | boolean | string>;
export type StyleParamDefinitions = Record<string, StyleParamDefinition>;

export type ImageCommand =
  | { op: 'autoOrient' }
  | { op: 'grayscale' }
  | { op: 'resize'; width: number; height: number; filterType?: FilterType }
  | { op: 'thumbnail'; width: number; height: number }
  | { op: 'modulate'; brightness?: number; saturation?: number; hue?: number }
  | { op: 'gammaCorrect'; gamma: number }
  | { op: 'bilateralBlur'; width: number; height: number; intensitySigma?: number; spatialSigma?: number }
  | { op: 'blur'; radius: number; sigma: number }
  | { op: 'gaussianBlur'; radius: number; sigma: number }
  | { op: 'oilPaint'; radius: number }
  | { op: 'cannyEdge'; radius: number; sigma: number; lower: number; upper: number }
  | { op: 'negate' }
  | { op: 'threshold'; percentage: number }
  | { op: 'contrastStretch'; blackPoint: number; whitePoint?: number }
  | { op: 'sigmoidalContrast'; contrast: number; midpoint: number }
  | { op: 'brightnessContrast'; brightness: number; contrast: number }
  | { op: 'statistic'; kind: StatisticKind; width: number; height: number }
  | { op: 'morphology'; method: MorphologyMethod; kernel: Kernel; args?: string }
  | { op: 'composite'; compose: CompositeOperator; source: ImageCommand[]; gravity?: Gravity }
  | { op: 'clone'; commands: ImageCommand[] }
  | { op: 'evaluate'; channels: Channels; operator: string; value: number }
  | { op: 'createSolid'; color: string; width?: number; height?: number }
  | { op: 'set'; key: 'quality' | 'depth' | 'colorSpace'; value: number | string }
  | { op: 'strip' }
  | { op: 'shadow'; x: number; y: number; sigma: number; alpha: number; color?: string }
  | { op: 'shade'; azimuth: number; elevation: number }
  | { op: 'wave'; amplitude: number; length: number; method?: PixelInterpolateMethod }
  | { op: 'addNoise'; noiseType: NoiseType; attenuate?: number }
  | { op: 'separateChannels'; channels?: Channels }
  | { op: 'connectedComponents'; connectivity: number }
  | { op: 'flatten' }
  | { op: 'vignette'; radius: number; sigma: number; x: number; y: number }
  | { op: 'format'; format: MagickFormat }
  | { op: 'noop'; reason?: string };

export interface TranslationWarning {
  op: string;
  message: string;
  substitute?: string;
}

export interface TranslationResult {
  commands: ImageCommand[];
  warnings: TranslationWarning[];
}

export interface StyleDefinition {
  id: string;
  label: string;
  stage: StageName;
  pipeline: ImageCommand[];
  params?: StyleParamDefinitions;
  /** Optional UI preview image URL (from examples manifest). */
  previewUrl?: string;
}

export interface ResolvedStyleDefinition extends StyleDefinition {
  params: StyleParamDefinitions;
}

export interface PipelineStep {
  stage: StageName;
  commands: ImageCommand[];
}

export interface PipelineProgress {
  stage: StageName;
  progress: number;
  message?: string;
}
