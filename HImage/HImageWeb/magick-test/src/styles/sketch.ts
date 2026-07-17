import { defineStyle, grayscaleClonePipeline } from './shared';

export const sketchStyles = [
  defineStyle({
    id: 'sketch:pencil',
    label: 'Pencil Sketch',
    pipeline: [
      { op: 'autoOrient' },
      ...grayscaleClonePipeline([{ op: 'blur', radius: 0, sigma: 1.5 }]),
      { op: 'sigmoidalContrast', contrast: 8, midpoint: 50 },
      { op: 'threshold', percentage: 92 },
    ],
  }),
  defineStyle({
    id: 'sketch:graphite',
    label: 'Graphite Sketch',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'grayscale' },
      { op: 'statistic', kind: 'Median', width: 3, height: 3 },
      { op: 'brightnessContrast', brightness: 0, contrast: 18 },
      { op: 'negate' },
    ],
  }),
  defineStyle({
    id: 'sketch:line-art',
    label: 'Line Art Sketch',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'grayscale' },
      { op: 'cannyEdge', radius: 0, sigma: 1, lower: 8, upper: 20 },
      { op: 'threshold', percentage: 85 },
    ],
  }),
];

