import { defineStyle } from './shared';

export const markerStyles = [
  defineStyle({
    id: 'marker:sketch',
    label: 'Marker Sketch',
    pipeline: [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 102, saturation: 140, hue: 100 },
      { op: 'contrastStretch', blackPoint: 0.1, whitePoint: 0.02 },
      { op: 'threshold', percentage: 90 },
    ],
  }),
];

