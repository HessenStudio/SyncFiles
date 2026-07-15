import {
  CompositeOperator,
  Kernel,
  MagickColor,
  MorphologyMethod,
  Percentage,
  type Channels,
} from '@imagemagick/magick-wasm';
import type { ImageCommand, TranslationResult, TranslationWarning } from './translation-types';

type ExecutableContext = {
  warnings: TranslationWarning[];
};

const defaultWarnings = {
  statisticMedian: 'Median is not exposed as a direct magick-wasm API; using morphology Smooth + bilateralBlur.',
  statisticMode: 'Mode is not exposed as a direct magick-wasm API; using color flattening + morphology Smooth.',
  shade: 'shade() is not exposed by magick-wasm 0.0.41; using a relief clone and overlay composite.',
};

export function translateCommands(commands: ImageCommand[]): TranslationResult {
  const warnings: TranslationWarning[] = [];
  const translated: ImageCommand[] = [];

  for (const command of commands) {
    if (command.op === 'statistic') {
      warnings.push({
        op: `statistic:${command.kind}`,
        message: command.kind === 'Median' ? defaultWarnings.statisticMedian : defaultWarnings.statisticMode,
        substitute: command.kind === 'Median' ? 'morphology Smooth + bilateralBlur' : 'quantization + morphology Smooth',
      });
      translated.push(
        {
          op: 'morphology',
          method: MorphologyMethod.Smooth,
          kernel: Kernel.Disk,
          args: `${command.width}x${command.height}`,
        },
        { op: 'bilateralBlur', width: 0, height: Math.max(command.width, command.height) / 2 }
      );
      continue;
    }

    if (command.op === 'shade') {
      warnings.push({
        op: 'shade',
        message: defaultWarnings.shade,
        substitute: 'relief clone + grayscale edge map',
      });
    }

    if (command.op === 'composite') {
      translated.push({ ...command, source: translateCommands(command.source).commands });
      continue;
    }

    if (command.op === 'clone') {
      translated.push({ ...command, commands: translateCommands(command.commands).commands });
      continue;
    }

    translated.push(command);
  }

  return { commands: translated, warnings };
}

export function describePipeline(commands: ImageCommand[]): string[] {
  return translateCommands(commands).commands.map((command) => {
    switch (command.op) {
      case 'resize':
        return `resize ${command.width}x${command.height}`;
      case 'modulate':
        return `modulate ${command.brightness ?? 100},${command.saturation ?? 100},${command.hue ?? 100}`;
      case 'statistic':
        return `statistic ${command.kind} ${command.width}x${command.height}`;
      case 'composite':
        return `composite ${command.compose} (${command.source.length} source commands)`;
      default:
        return command.op;
    }
  });
}

export async function executeCommands(image: any, commands: ImageCommand[]): Promise<void> {
  const context: ExecutableContext = { warnings: [] };
  await applyCommands(image, commands, context);
}

async function applyCommands(image: any, commands: ImageCommand[], context: ExecutableContext): Promise<void> {
  for (const command of commands) {
    switch (command.op) {
      case 'autoOrient':
        image.autoOrient();
        break;
      case 'grayscale':
        image.grayscale();
        break;
      case 'resize':
        image.resize(command.width, command.height);
        break;
      case 'thumbnail':
        image.thumbnail(command.width, command.height);
        break;
      case 'modulate':
        image.modulate(new Percentage(command.brightness ?? 100), new Percentage(command.saturation ?? 100), new Percentage(command.hue ?? 100));
        break;
      case 'gammaCorrect':
        image.gammaCorrect(command.gamma);
        break;
      case 'bilateralBlur':
        image.bilateralBlur(command.width, command.height, command.intensitySigma ?? command.height, command.spatialSigma ?? command.height);
        break;
      case 'blur':
        image.blur(command.radius, command.sigma);
        break;
      case 'gaussianBlur':
        image.gaussianBlur(command.radius, command.sigma);
        break;
      case 'oilPaint':
        image.oilPaint(command.radius);
        break;
      case 'cannyEdge':
        image.cannyEdge(command.radius, command.sigma, new Percentage(command.lower), new Percentage(command.upper));
        break;
      case 'negate':
        image.negate();
        break;
      case 'threshold':
        image.threshold(new Percentage(command.percentage));
        break;
      case 'contrastStretch':
        image.contrastStretch(new Percentage(command.blackPoint), new Percentage(command.whitePoint ?? command.blackPoint));
        break;
      case 'sigmoidalContrast':
        image.sigmoidalContrast(command.contrast, new Percentage(command.midpoint));
        break;
      case 'brightnessContrast':
        image.brightnessContrast(new Percentage(command.brightness), new Percentage(command.contrast));
        break;
      case 'statistic':
        image.morphology(new (await import('@imagemagick/magick-wasm')).MorphologySettings(MorphologyMethod.Smooth, Kernel.Disk, `${command.width}x${command.height}`));
        image.bilateralBlur(0, Math.max(command.width, command.height) / 2);
        break;
      case 'morphology':
        image.morphology(new (await import('@imagemagick/magick-wasm')).MorphologySettings(command.method, command.kernel, command.args));
        break;
      case 'composite': {
        const overlay = await buildImageFromCommands(command.source, context, image.width, image.height);
        if (command.gravity) {
          image.compositeGravity(overlay, command.gravity, command.compose);
        } else {
          image.composite(overlay, command.compose);
        }
        overlay.dispose();
        break;
      }
      case 'clone':
        await image.clone(async (clone: any) => {
          await applyCommands(clone, command.commands, context);
        });
        break;
      case 'evaluate':
        image.evaluate(command.channels as Channels, command.operator, command.value);
        break;
      case 'createSolid':
      case 'set':
      case 'strip':
      case 'shadow':
      case 'shade':
      case 'wave':
      case 'addNoise':
      case 'separateChannels':
      case 'connectedComponents':
      case 'flatten':
      case 'vignette':
      case 'format':
        await applySpecialCommand(image, command, context);
        break;
      default:
        throw new Error(`Unsupported command: ${JSON.stringify(command)}`);
    }
  }
}

async function applySpecialCommand(image: any, command: any, context: ExecutableContext): Promise<void> {
  switch (command.op) {
    case 'createSolid':
      return;
    case 'set':
      if (command.key === 'quality') {
        image.quality = Number(command.value);
      } else if (command.key === 'depth') {
        image.depth = Number(command.value);
      } else if (command.key === 'colorSpace') {
        image.colorSpace = command.value;
      }
      return;
    case 'strip':
      image.strip();
      return;
    case 'shadow':
      if (command.color) {
        image.shadow(command.x, command.y, command.sigma, new Percentage(command.alpha), new MagickColor(command.color));
      } else {
        image.shadow(command.x, command.y, command.sigma, new Percentage(command.alpha));
      }
      return;
    case 'shade':
      await applyShadeFallback(image, command.azimuth, command.elevation, context);
      return;
    case 'wave':
      if (command.method) {
        image.wave(command.method, command.amplitude, command.length);
      } else {
        image.wave(command.amplitude, command.length);
      }
      return;
    case 'addNoise':
      image.addNoise(command.noiseType, command.attenuate ?? 0.3);
      return;
    case 'separateChannels':
      if (command.channels) {
        await image.separate(command.channels as Channels, async () => undefined);
      } else {
        await image.separate(async () => undefined);
      }
      return;
    case 'connectedComponents':
      image.connectedComponents(command.connectivity as any);
      return;
    case 'flatten':
      return;
    case 'vignette':
      image.vignette(command.radius, command.sigma, command.x, command.y);
      return;
    case 'format':
      image.format = command.format;
      return;
    default:
      throw new Error(`Unsupported command: ${JSON.stringify(command)}`);
  }
}

async function applyShadeFallback(image: any, azimuth: number, elevation: number, context: ExecutableContext): Promise<void> {
  context.warnings.push({
    op: 'shade',
    message: defaultWarnings.shade,
    substitute: 'clone + grayscale + negate + blur + overlay',
  });

  await image.clone(async (clone: any) => {
    clone.grayscale();
    clone.negate();
    clone.blur(0, 2);
    clone.sigmoidalContrast(4, new Percentage(50));
    image.composite(clone, CompositeOperator.Overlay);
  });

  image.brightnessContrast(new Percentage(3), new Percentage(8));
  void azimuth;
  void elevation;
}

async function buildImageFromCommands(commands: ImageCommand[], context: ExecutableContext, width: number, height: number): Promise<any> {
  const firstSolid = commands.find((command): command is Extract<ImageCommand, { op: 'createSolid' }> => command.op === 'createSolid');
  const solid = (await import('@imagemagick/magick-wasm')).MagickImage.create(
    new MagickColor(firstSolid?.color ?? '#808080'),
    Math.max(1, firstSolid?.width ?? width),
    Math.max(1, firstSolid?.height ?? height)
  );
  await applyCommands(solid, commands.filter((command) => command.op !== 'createSolid'), context);
  return solid;
}

export function createPrototypeStyles(): ImageCommand[][] {
  return [
    [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 110, saturation: 115, hue: 100 },
      { op: 'gammaCorrect', gamma: 1.05 },
      { op: 'statistic', kind: 'Median', width: 7, height: 7 },
      { op: 'bilateralBlur', width: 0, height: 20 },
      { op: 'oilPaint', radius: 3 },
      { op: 'shade', azimuth: 135, elevation: 45 },
      { op: 'sigmoidalContrast', contrast: 6, midpoint: 55 },
      { op: 'brightnessContrast', brightness: 5, contrast: 0 },
    ],
    [
      { op: 'autoOrient' },
      { op: 'statistic', kind: 'Median', width: 3, height: 3 },
      { op: 'modulate', brightness: 100, saturation: 150, hue: 100 },
      { op: 'contrastStretch', blackPoint: 0.3, whitePoint: 0.3 },
      { op: 'cannyEdge', radius: 0, sigma: 1, lower: 5, upper: 15 },
      { op: 'threshold', percentage: 95 },
    ],
    [
      { op: 'autoOrient' },
      { op: 'modulate', brightness: 100, saturation: 200, hue: 80 },
      { op: 'resize', width: 512, height: 512 },
      { op: 'set', key: 'quality', value: 92 },
    ],
  ];
}

