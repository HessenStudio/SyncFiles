import { defineStyle, grayscaleClonePipeline } from './shared';

export const charcoalStyles = [
  defineStyle({
    id: 'charcoal:soft',
    label: 'Soft Charcoal',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'grayscale' },
      { op: 'gaussianBlur', radius: 0, sigma: 1.2 },
      { op: 'brightnessContrast', brightness: 0, contrast: 22 },
    ],
  }),
  defineStyle({
    id: 'charcoal:smudged',
    label: 'Smudged Charcoal',
    pipeline: [
      { op: 'autoOrient' },
      ...grayscaleClonePipeline([{ op: 'blur', radius: 0, sigma: 2 }]),
      { op: 'contrastStretch', blackPoint: 0.2, whitePoint: 0.02 },
    ],
  }),
  defineStyle({
    id: 'charcoal:portrait',
    label: 'Portrait Charcoal',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'grayscale' },
      { op: 'statistic', kind: 'Median', width: 5, height: 5 },
      { op: 'sigmoidalContrast', contrast: 9, midpoint: 45 },
    ],
  }),
];

