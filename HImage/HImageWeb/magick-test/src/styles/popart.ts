import { CompositeOperator } from '@imagemagick/magick-wasm';
import { defineStyle } from './shared';

const popBase = [
  { op: 'autoOrient' as const },
  { op: 'modulate' as const, brightness: 100, saturation: 200, hue: 85 },
  { op: 'resize' as const, width: 512, height: 512 },
];

function popStyle(id: string, label: string, color: string) {
  return defineStyle({
    id,
    label,
    pipeline: [
      ...popBase,
      {
        op: 'composite',
        compose: CompositeOperator.Over,
        source: [{ op: 'createSolid', color, width: 1, height: 1 }],
      },
    ],
  });
}

export const popartStyles = [
  popStyle('popart:warhol', 'Warhol Pop', '#ff3366'),
  popStyle('popart:neon', 'Neon Pop', '#00d1ff'),
  popStyle('popart:primary', 'Primary Pop', '#ffcc00'),
  popStyle('popart:duo', 'Duo Pop', '#ff66aa'),
  popStyle('popart:halftone', 'Halftone Pop', '#66ffcc'),
  popStyle('popart:poster', 'Poster Pop', '#8844ff'),
  popStyle('popart:comic', 'Comic Pop', '#ff8844'),
  popStyle('popart:acid', 'Acid Pop', '#99ff33'),
  popStyle('popart:soft', 'Soft Pop', '#ffaaee'),
  popStyle('popart:flat', 'Flat Pop', '#33ccff'),
  popStyle('popart:mono', 'Mono Pop', '#111111'),
];

