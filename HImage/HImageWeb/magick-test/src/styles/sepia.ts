import { defineStyle } from './shared';

export const sepiaStyles = [
  defineStyle({ id: 'sepia:standard', label: 'Standard Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 102, saturation: 100, hue: 45 }] }),
  defineStyle({ id: 'sepia:light', label: 'Light Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 106, saturation: 92, hue: 42 }] }),
  defineStyle({ id: 'sepia:heavy', label: 'Heavy Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 96, saturation: 110, hue: 50 }, { op: 'brightnessContrast', brightness: 2, contrast: 12 }] }),
  defineStyle({ id: 'sepia:faded', label: 'Faded Sepia', pipeline: [{ op: 'autoOrient' }, { op: 'gammaCorrect', gamma: 0.88 }, { op: 'contrastStretch', blackPoint: 0.22, whitePoint: 0.12 }] }),
  defineStyle({ id: 'sepia:print', label: 'Sepia Print', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 110, saturation: 95, hue: 44 }] }),
];

