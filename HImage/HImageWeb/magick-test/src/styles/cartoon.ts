import { defineStyle } from './shared';

const cartoonBase = [
  { op: 'autoOrient' as const },
  { op: 'statistic' as const, kind: 'Median' as const, width: 3, height: 3 },
  { op: 'modulate' as const, brightness: 100, saturation: 155, hue: 100 },
  { op: 'contrastStretch' as const, blackPoint: 0.25, whitePoint: 0.2 },
  { op: 'cannyEdge' as const, radius: 0, sigma: 1, lower: 5, upper: 15 },
  { op: 'threshold' as const, percentage: 94 },
];

export const cartoonStyles = Array.from(
  [
    ['anime', 'Anime Cartoon'],
    ['comic', 'Comic Ink'],
    ['cell', 'Cell Shading'],
    ['manga', 'Manga Tone'],
    ['storybook', 'Storybook'],
    ['vector', 'Vector Toon'],
    ['retro', 'Retro Cartoon'],
    ['pop', 'Pop Cartoon'],
  ],
  ([suffix, label], index) =>
    defineStyle({
      id: `cartoon:${suffix}`,
      label,
      pipeline: [
        ...cartoonBase,
        { op: 'brightnessContrast', brightness: index - 2, contrast: 4 + index },
      ],
    })
);

