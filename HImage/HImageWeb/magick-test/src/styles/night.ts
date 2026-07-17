import { defineStyle } from './shared';

export const nightStyles = [
  defineStyle({ id: 'night:moonlight', label: 'Moonlight', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 72, saturation: 90, hue: 220 }, { op: 'vignette', radius: 0, sigma: 12, x: 15, y: 15 }] }),
  defineStyle({ id: 'night:streetlight', label: 'Streetlight', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 78, saturation: 110, hue: 205 }, { op: 'brightnessContrast', brightness: -8, contrast: 12 }] }),
  defineStyle({ id: 'night:neon', label: 'Neon Night', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 90, saturation: 170, hue: 250 }, { op: 'sigmoidalContrast', contrast: 5, midpoint: 50 }] }),
  defineStyle({ id: 'night:twilight', label: 'Twilight', pipeline: [{ op: 'autoOrient' }, { op: 'modulate', brightness: 85, saturation: 120, hue: 240 }, { op: 'gammaCorrect', gamma: 0.9 }] }),
  defineStyle({ id: 'night:fog', label: 'Fog Night', pipeline: [{ op: 'autoOrient' }, { op: 'gaussianBlur', radius: 0, sigma: 2 }, { op: 'modulate', brightness: 80, saturation: 70, hue: 210 }] }),
];

