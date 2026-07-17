import { CompositeOperator } from '@imagemagick/magick-wasm';
import { defineStyle } from './shared';

export const handpaintStyles = [
  defineStyle({
    id: 'handpaint:brush',
    label: 'Brush Paint',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 108, saturation: 112, hue: 100 },
      { op: 'oilPaint', radius: 2 },
      { op: 'brightnessContrast', brightness: 4, contrast: 6 },
    ],
  }),
  defineStyle({
    id: 'handpaint:gouache',
    label: 'Gouache',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'statistic', kind: 'Median', width: 5, height: 5 },
      { op: 'modulate', brightness: 104, saturation: 108, hue: 100 },
      { op: 'threshold', percentage: 96 },
    ],
  }),
  defineStyle({
    id: 'handpaint:acrylic',
    label: 'Acrylic',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 110, saturation: 118, hue: 100 },
      {
        op: 'composite',
        compose: CompositeOperator.Multiply,
        source: [{ op: 'clone', commands: [{ op: 'grayscale' }, { op: 'blur', radius: 0, sigma: 1.2 }] }],
      },
    ],
  }),
  defineStyle({
    id: 'handpaint:poster-paint',
    label: 'Poster Paint',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 105, saturation: 130, hue: 100 },
      { op: 'sigmoidalContrast', contrast: 4, midpoint: 55 },
      { op: 'threshold', percentage: 97 },
    ],
  }),
];

