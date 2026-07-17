import { CompositeOperator } from '@imagemagick/magick-wasm';
import { defineStyle, softenPipeline } from './shared';

export const watercolorStyles = [
  defineStyle({
    id: 'watercolor:soft',
    label: 'Soft Watercolor',
    params: {
      washStrength: { type: 'number', label: 'Wash Strength', default: 0.6, min: 0, max: 1, step: 0.05 },
    },
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 108, saturation: 88, hue: 100 },
      ...softenPipeline(5, 1.1),
      { op: 'threshold', percentage: 98 },
    ],
  }),
  defineStyle({
    id: 'watercolor:wet-on-wet',
    label: 'Wet on Wet',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'gaussianBlur', radius: 0, sigma: 2.2 },
      { op: 'modulate', brightness: 104, saturation: 92, hue: 100 },
      { op: 'vignette', radius: 0, sigma: 10, x: 15, y: 15 },
    ],
  }),
  defineStyle({
    id: 'watercolor:dry-brush',
    label: 'Dry Brush Watercolor',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'statistic', kind: 'Median', width: 3, height: 3 },
      { op: 'brightnessContrast', brightness: 2, contrast: 12 },
      {
        op: 'composite',
        compose: CompositeOperator.SoftLight,
        source: [{ op: 'clone', commands: [{ op: 'grayscale' }, { op: 'blur', radius: 0, sigma: 1 }] }],
      },
    ],
  }),
  defineStyle({
    id: 'watercolor:wash',
    label: 'Paper Wash',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 106, saturation: 82, hue: 100 },
      { op: 'contrastStretch', blackPoint: 0.18, whitePoint: 0.05 },
      { op: 'gaussianBlur', radius: 0, sigma: 1.4 },
    ],
  }),
];

