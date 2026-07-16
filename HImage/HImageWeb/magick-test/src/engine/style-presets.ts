import { CompositeOperator } from '@imagemagick/magick-wasm';
import type { StyleDefinition } from './translation-types';

export const stylePresets: StyleDefinition[] = [
  {
    id: 'oil:classical',
    label: 'Classic Oil',
    stage: 'style',
    params: {
      brushStrength: { type: 'number', label: 'Brush Strength', default: 3, min: 1, max: 10, step: 0.5 },
      detailPreserve: { type: 'number', label: 'Detail Preserve', default: 0.8, min: 0, max: 1, step: 0.05 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 110, saturation: 115, hue: 100 },
      { op: 'gammaCorrect', gamma: 1.05 },
      { op: 'statistic', kind: 'Median', width: 7, height: 7 },
      { op: 'bilateralBlur', width: 0, height: 20 },
      { op: 'oilPaint', radius: 3 },
      {
        op: 'composite',
        compose: CompositeOperator.Multiply,
        source: [
          {
            op: 'clone',
            commands: [
              { op: 'grayscale' },
              { op: 'negate' },
              { op: 'blur', radius: 0, sigma: 2 },
              { op: 'shade', azimuth: 135, elevation: 45 },
            ],
          },
        ],
      },
      { op: 'sigmoidalContrast', contrast: 6, midpoint: 55 },
      { op: 'brightnessContrast', brightness: 5, contrast: 0 },
    ],
  },
  {
    id: 'cartoon:anime',
    label: 'Anime Cartoon',
    stage: 'style',
    params: {
      edgeStrength: { type: 'number', label: 'Edge Strength', default: 1, min: 0, max: 3, step: 0.25 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'statistic', kind: 'Median', width: 3, height: 3 },
      { op: 'modulate', brightness: 100, saturation: 150, hue: 100 },
      { op: 'contrastStretch', blackPoint: 0.3, whitePoint: 0.3 },
      { op: 'cannyEdge', radius: 0, sigma: 1, lower: 5, upper: 15 },
      { op: 'threshold', percentage: 95 },
    ],
  },
  {
    id: 'popart:warhol',
    label: 'Warhol Pop',
    stage: 'style',
    params: {
      paletteShift: { type: 'number', label: 'Palette Shift', default: 0.8, min: 0, max: 2, step: 0.1 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 100, saturation: 200, hue: 80 },
      { op: 'resize', width: 512, height: 512 },
      { op: 'set', key: 'quality', value: 92 },
      { op: 'composite', compose: CompositeOperator.Over, source: [{ op: 'createSolid', color: '#ff3366', width: 1, height: 1 }] },
    ],
  },
];

export const fallbackOperators = [
  {
    id: 'statistic:Median',
    substitute: 'Use morphology Smooth + bilateral blur to approximate local median smoothing.',
  },
  {
    id: 'statistic:Mode',
    substitute: 'Use color quantization + morphology Smooth as a mode-like flattening pass.',
  },
  {
    id: 'shade',
    substitute: 'Use a grayscale relief clone with edge enhancement and Overlay/SoftLight compositing.',
  },
] as const;

