import { defineStyle } from './shared';

export const ballpointStyles = [
  defineStyle({ id: 'ballpoint:notebook', label: 'Ballpoint Notebook', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 100, saturation: 120, hue: 100 }, { op: 'cannyEdge', radius: 0, sigma: 1, lower: 8, upper: 18 }, { op: 'threshold', percentage: 90 }] }),
  defineStyle({ id: 'ballpoint:blue', label: 'Blue Ballpoint', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 102, saturation: 130, hue: 100 }, { op: 'brightnessContrast', brightness: 0, contrast: 12 }] }),
  defineStyle({ id: 'ballpoint:fine', label: 'Fine Ballpoint', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'sigmoidalContrast', contrast: 6, midpoint: 52 }] }),
];

