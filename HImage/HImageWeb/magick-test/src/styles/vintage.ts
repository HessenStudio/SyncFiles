import { defineStyle } from './shared';

export const vintageStyles = [
  defineStyle({ id: 'vintage:film', label: 'Vintage Film', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 96, saturation: 72, hue: 100 }, { op: 'vignette', radius: 0, sigma: 8, x: 12, y: 12 }] }),
  defineStyle({ id: 'vintage:print', label: 'Vintage Print', pipeline: [{ op: 'autoOrient' }, { op: 'contrastStretch', blackPoint: 0.22, whitePoint: 0.08 }, { op: 'sigmoidalContrast', contrast: 5, midpoint: 50 }] }),
  defineStyle({ id: 'vintage:camera', label: 'Vintage Camera', pipeline: [{ op: 'autoOrient' }, { op: 'gammaCorrect', gamma: 0.92 }, { op: 'brightnessContrast', brightness: -2, contrast: 10 }] }),
  defineStyle({ id: 'sepia:warm', label: 'Warm Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 108, saturation: 75, hue: 45 }] }),
  defineStyle({ id: 'sepia:old-paper', label: 'Old Paper Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'contrastStretch', blackPoint: 0.2, whitePoint: 0.1 }] }),
  defineStyle({ id: 'sepia:antique', label: 'Antique Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'brightnessContrast', brightness: 5, contrast: 6 }] }),
  defineStyle({ id: 'sepia:soft', label: 'Soft Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'gaussianBlur', radius: 0, sigma: 0.8 }] }),
  defineStyle({ id: 'sepia:deep', label: 'Deep Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'sigmoidalContrast', contrast: 7, midpoint: 52 }] }),
  defineStyle({ id: 'antique:plate', label: 'Antique Plate', pipeline: [{ op: 'autoOrient' }, { op: 'statistic', kind: 'Median', width: 5, height: 5 }, { op: 'brightnessContrast', brightness: 2, contrast: 8 }] }),
  defineStyle({ id: 'aged-photo:fade', label: 'Aged Photo', pipeline: [{ op: 'autoOrient' }, { op: 'gammaCorrect', gamma: 0.86 }, { op: 'vignette', radius: 0, sigma: 6, x: 10, y: 10 }] }),
  defineStyle({ id: 'lomo:cross', label: 'Lomo Cross', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 102, saturation: 140, hue: 95 }, { op: 'contrastStretch', blackPoint: 0.12, whitePoint: 0.05 }] }),
  defineStyle({ id: 'night:moonlight', label: 'Moonlight Night', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 70, saturation: 90, hue: 220 }, { op: 'vignette', radius: 0, sigma: 12, x: 15, y: 15 }] }),
  defineStyle({ id: 'night:deep-blue', label: 'Deep Blue Night', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 62, saturation: 110, hue: 210 }, { op: 'brightnessContrast', brightness: -10, contrast: 14 }] }),
  defineStyle({ id: 'night:street', label: 'Street Night', pipeline: [{ op: 'autoOrient' }, { op: 'gammaCorrect', gamma: 0.8 }, { op: 'modulate', brightness: 78, saturation: 125, hue: 200 }] }),
  defineStyle({ id: 'night:fog', label: 'Fog Night', pipeline: [{ op: 'autoOrient' }, { op: 'gaussianBlur', radius: 0, sigma: 2 }, { op: 'modulate', brightness: 80, saturation: 70, hue: 210 }] }),
  defineStyle({ id: 'night:neon', label: 'Neon Night', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 95, saturation: 180, hue: 250 }, { op: 'sigmoidalContrast', contrast: 5, midpoint: 48 }] }),
  defineStyle({ id: 'twilight:dusk', label: 'Twilight Dusk', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 88, saturation: 120, hue: 255 }, { op: 'vignette', radius: 0, sigma: 10, x: 14, y: 14 }] }),
];

