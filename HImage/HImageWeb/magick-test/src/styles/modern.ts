import { defineStyle } from './shared';

export const modernStyles = [
  defineStyle({ id: 'abstract:soft', label: 'Soft Abstract', pipeline: [{ op: 'autoOrient' }, { op: 'gaussianBlur', radius: 0, sigma: 2 }, { op: 'brightnessContrast', brightness: 4, contrast: 14 }] }),
  defineStyle({ id: 'abstract:sharp', label: 'Sharp Abstract', pipeline: [{ op: 'autoOrient' }, { op: 'sigmoidalContrast', contrast: 8, midpoint: 50 }, { op: 'brightnessContrast', brightness: 0, contrast: 18 }] }),
  defineStyle({ id: 'pixelate:retro', label: 'Retro Pixelate', pipeline: [{ op: 'autoOrient' }, { op: 'resize', width: 128, height: 128 }, { op: 'resize', width: 512, height: 512 }] }),
  defineStyle({ id: 'pixelate:8bit', label: '8-Bit Pixelate', pipeline: [{ op: 'autoOrient' }, { op: 'resize', width: 96, height: 96 }, { op: 'resize', width: 512, height: 512 }] }),
  defineStyle({ id: 'pixelate:micro', label: 'Micro Pixelate', pipeline: [{ op: 'autoOrient' }, { op: 'resize', width: 64, height: 64 }, { op: 'resize', width: 512, height: 512 }] }),
  defineStyle({ id: 'pixelate:poster', label: 'Pixel Poster', pipeline: [{ op: 'autoOrient' }, { op: 'resize', width: 160, height: 160 }, { op: 'resize', width: 640, height: 640 }] }),
  defineStyle({ id: 'mosaic:tile', label: 'Tile Mosaic', pipeline: [{ op: 'autoOrient' }, { op: 'statistic', kind: 'Median', width: 11, height: 11 }, { op: 'gaussianBlur', radius: 0, sigma: 0.5 }] }),
  defineStyle({ id: 'mosaic:glass', label: 'Glass Mosaic', pipeline: [{ op: 'autoOrient' }, { op: 'statistic', kind: 'Median', width: 7, height: 7 }, { op: 'brightnessContrast', brightness: 0, contrast: 20 }] }),
  defineStyle({ id: 'mosaic:stone', label: 'Stone Mosaic', pipeline: [{ op: 'autoOrient' }, { op: 'statistic', kind: 'Median', width: 9, height: 9 }, { op: 'sigmoidalContrast', contrast: 6, midpoint: 55 }] }),
  defineStyle({ id: 'duotone:cyan', label: 'Cyan Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 95, saturation: 170, hue: 180 }] }),
  defineStyle({ id: 'duotone:magenta', label: 'Magenta Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 98, saturation: 170, hue: 300 }] }),
  defineStyle({ id: 'duotone:amber', label: 'Amber Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 102, saturation: 160, hue: 30 }] }),
  defineStyle({ id: 'duotone:violet', label: 'Violet Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 100, saturation: 165, hue: 270 }] }),
  defineStyle({ id: 'duotone:forest', label: 'Forest Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 98, saturation: 160, hue: 120 }] }),
  defineStyle({ id: 'duotone:night', label: 'Night Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 88, saturation: 150, hue: 220 }] }),
  defineStyle({ id: 'duotone:sepia', label: 'Sepia Duotone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'modulate', brightness: 106, saturation: 110, hue: 45 }] }),
  defineStyle({ id: 'tritone:classic', label: 'Classic Tritone', pipeline: [{ op: 'autoOrient' }, { op: 'grayscale' }, { op: 'brightnessContrast', brightness: 4, contrast: 10 }] }),
];

