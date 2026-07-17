import { CompositeOperator } from '@imagemagick/magick-wasm';
import { defineStyle, reliefOverlay, softenPipeline } from './shared';

export const oilStyles = [
  defineStyle({
    id: 'oil:classical',
    label: 'Classic Oil',
    params: {
      brushStrength: { type: 'number', label: 'Brush Strength', default: 3, min: 1, max: 10, step: 0.5 },
      detailPreserve: { type: 'number', label: 'Detail Preserve', default: 0.8, min: 0, max: 1, step: 0.05 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 110, saturation: 115, hue: 100 },
      { op: 'gammaCorrect', gamma: 1.05 },
      ...softenPipeline(7, 1.2),
      { op: 'oilPaint', radius: 3 },
      reliefOverlay(),
      { op: 'sigmoidalContrast', contrast: 6, midpoint: 55 },
      { op: 'brightnessContrast', brightness: 5, contrast: 0 },
    ],
  }),
  defineStyle({
    id: 'oil:impasto',
    label: 'Impasto Oil',
    params: {
      brushStrength: { type: 'number', label: 'Brush Strength', default: 5, min: 1, max: 12, step: 0.5 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 108, saturation: 120, hue: 100 },
      { op: 'oilPaint', radius: 5 },
      { op: 'blur', radius: 0, sigma: 0.8 },
      {
        op: 'composite',
        compose: CompositeOperator.Multiply,
        source: [{ op: 'clone', commands: [{ op: 'grayscale' }, { op: 'contrastStretch', blackPoint: 0.15, whitePoint: 0.1 }] }],
      },
    ],
  }),
  defineStyle({
    id: 'oil:plein-air',
    label: 'Plein Air Oil',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 112, saturation: 110, hue: 100 },
      { op: 'statistic', kind: 'Median', width: 5, height: 5 },
      { op: 'gaussianBlur', radius: 0, sigma: 0.9 },
      { op: 'oilPaint', radius: 2 },
    ],
  }),
  defineStyle({
    id: 'oil:renaissance',
    label: 'Renaissance Oil',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 103, saturation: 92, hue: 100 },
      { op: 'gammaCorrect', gamma: 0.95 },
      { op: 'statistic', kind: 'Median', width: 9, height: 9 },
      reliefOverlay(),
    ],
  }),
  defineStyle({
    id: 'oil:baroque',
    label: 'Baroque Oil',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 100, saturation: 105, hue: 100 },
      { op: 'oilPaint', radius: 4 },
      { op: 'sigmoidalContrast', contrast: 7, midpoint: 50 },
      reliefOverlay(),
    ],
  }),
  defineStyle({
    id: 'oil:studio',
    label: 'Studio Oil',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 108, saturation: 100, hue: 100 },
      { op: 'statistic', kind: 'Median', width: 3, height: 3 },
      { op: 'oilPaint', radius: 2 },
      { op: 'brightnessContrast', brightness: 4, contrast: 8 },
    ],
  }),
  defineStyle({
    id: 'oil:canvas',
    label: 'Canvas Oil',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'statistic', kind: 'Median', width: 7, height: 7 },
      { op: 'oilPaint', radius: 3 },
      {
        op: 'composite',
        compose: CompositeOperator.Overlay,
        source: [{ op: 'clone', commands: [{ op: 'grayscale' }, { op: 'blur', radius: 0, sigma: 1.5 }] }],
      },
    ],
  }),
];

