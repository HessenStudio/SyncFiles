import { defineStyle } from './shared';

export const vinWcStyles = [
  defineStyle({ id: 'vin-wc:standard', label: 'Vintage Watercolor', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 100, saturation: 105, hue: 100 }, { op: 'vignette', radius: 0, sigma: 10, x: 12, y: 12 }] }),
  defineStyle({ id: 'vin-wc:decay', label: 'Vintage Decay', pipeline: [{ op: 'autoOrient' }, { op: 'gammaCorrect', gamma: 0.9 }, { op: 'contrastStretch', blackPoint: 0.25, whitePoint: 0.08 }] }),
  defineStyle({ id: 'vin-wc:heavy', label: 'Vintage Heavy', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 98, saturation: 112, hue: 100 }, { op: 'brightnessContrast', brightness: 0, contrast: 16 }] }),
  defineStyle({ id: 'vin-wc:vibrant', label: 'Vintage Vibrant', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 104, saturation: 120, hue: 100 }, { op: 'sigmoidalContrast', contrast: 5, midpoint: 54 }] }),
  defineStyle({ id: 'vin-wc:antique', label: 'Vintage Antique', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 110, saturation: 85, hue: 45 }] }),
];

