import { defineStyle } from './shared';

const illustBase = [
  { op: 'autoOrient' as const },
  { op: 'modulate' as const, brightness: 108, saturation: 112, hue: 100 },
  { op: 'gaussianBlur' as const, radius: 0, sigma: 0.8 },
  { op: 'sigmoidalContrast' as const, contrast: 5, midpoint: 55 },
];

export const illustStyles = [
  defineStyle({ id: 'illust:storybook', label: 'Storybook Illustration', pipeline: [...illustBase, { op: 'brightnessContrast', brightness: 3, contrast: 6 }] }),
  defineStyle({ id: 'illust:watercolor', label: 'Illustration Watercolor', pipeline: [...illustBase, { op: 'statistic', kind: 'Median', width: 5, height: 5 }] }),
  defineStyle({ id: 'illust:poster', label: 'Poster Illustration', pipeline: [...illustBase, { op: 'threshold', percentage: 96 }] }),
];

