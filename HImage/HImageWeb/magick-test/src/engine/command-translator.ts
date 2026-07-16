import {
  CompositeOperator,
  Kernel,
  MagickColor,
  MorphologyMethod,
  Percentage,
  type Channels,
  type IMagickImage,
} from '@imagemagick/magick-wasm';
import type { ImageCommand, TranslationResult, TranslationWarning } from './translation-types';

type ExecutableContext = {
  warnings: TranslationWarning[];
};

const fallbackWarnings = {
  statisticMedian:
    'Median is not exposed as a direct magick-wasm API; using morphology Smooth + bilateralBlur.',
  statisticMode:
    'Mode is not exposed as a direct magick-wasm API; using quantization-inspired smoothing fallback.',
  shade:
    'shade() is not exposed directly; using a relief-style clone fallback with overlay compositing.',
  unsupported: 'Command is not mapped directly; it will be skipped.',
};

export function translateCommands(commands: ImageCommand[]): TranslationResult {
  const warnings: TranslationWarning[] = [];
  const translated = commands.flatMap((command) => translateCommand(command, warnings));
  return { commands: translated, warnings };
}

function translateCommand(command: ImageCommand, warnings: TranslationWarning[]): ImageCommand[] {
  switch (command.op) {
    case 'statistic':
      warnings.push({
        op: `statistic:${command.kind}`,
        message: command.kind === 'Median' ? fallbackWarnings.statisticMedian : fallbackWarnings.statisticMode,
        substitute:
          command.kind === 'Median'
            ? 'morphology Smooth + bilateralBlur'
            : 'morphology Smooth + color flattening',
      });
      return [
        {
          op: 'morphology',
          method: MorphologyMethod.Smooth,
          kernel: Kernel.Disk,
          args: `${command.width}x${command.height}`,
        },
        {
          op: 'bilateralBlur',
          width: 0,
          height: Math.max(command.width, command.height),
          spatialSigma: Math.max(command.width, command.height) / 2,
        },
      ];
    case 'shade':
      warnings.push({
        op: 'shade',
        message: fallbackWarnings.shade,
        substitute: 'clone + grayscale + negate + blur + overlay composite',
      });
      return [command];
    case 'composite':
      return [
        {
          ...command,
          source: translateCommands(command.source).commands,
        },
      ];
    case 'clone':
      return [
        {
          ...command,
          commands: translateCommands(command.commands).commands,
        },
      ];
    case 'noop':
      warnings.push({
        op: 'noop',
        message: command.reason ?? fallbackWarnings.unsupported,
        substitute: 'skip',
      });
      return [];
    default:
      return [command];
  }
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

export async function executeCommands(
  image: IMagickImage,
  commands: ImageCommand[]
): Promise<{ warnings: TranslationWarning[] }> {
  const context: ExecutableContext = { warnings: [] };
  await applyCommands(image, translateCommands(commands).commands, context);
  return { warnings: context.warnings };
}

async function applyCommands(
  image: IMagickImage,
  commands: ImageCommand[],
  context: ExecutableContext
): Promise<void> {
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
        image.modulate(
          new Percentage(command.brightness ?? 100),
          new Percentage(command.saturation ?? 100),
          new Percentage(command.hue ?? 100)
        );
        break;
      case 'gammaCorrect':
        image.gammaCorrect(command.gamma);
        break;
      case 'bilateralBlur':
        image.bilateralBlur(
          command.width,
          command.height,
          command.intensitySigma ?? command.height,
          command.spatialSigma ?? command.height
        );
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
        image.bilateralBlur(
          0,
          Math.max(command.width, command.height),
          Math.max(command.width, command.height) / 2,
          Math.max(command.width, command.height) / 2
        );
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
        await image.clone(async (clone: IMagickImage) => {
          await applyCommands(clone, command.commands, context);
        });
        break;
      case 'evaluate':
        image.evaluate(command.channels as Channels, command.operator as any, command.value);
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
      case 'noop':
        context.warnings.push({
          op: 'noop',
          message: command.reason ?? fallbackWarnings.unsupported,
          substitute: 'skip',
        });
        break;
      default: {
        const exhaustiveCheck: never = command;
        throw new Error(`Unsupported command: ${JSON.stringify(exhaustiveCheck)}`);
      }
    }
  }
}

async function applySpecialCommand(image: IMagickImage, command: ImageCommand, context: ExecutableContext): Promise<void> {
  switch (command.op) {
    case 'createSolid':
      return;
    case 'set':
      if (command.key === 'quality') {
        image.quality = Number(command.value);
      } else if (command.key === 'depth') {
        image.depth = Number(command.value);
      } else if (command.key === 'colorSpace') {
        image.colorSpace = command.value as any;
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
        (image as any).wave(command.amplitude, command.length);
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
      throw new Error(`Unsupported special command: ${JSON.stringify(command)}`);
  }
}

async function applyShadeFallback(
  image: IMagickImage,
  azimuth: number,
  elevation: number,
  context: ExecutableContext
): Promise<void> {
  context.warnings.push({
    op: 'shade',
    message: fallbackWarnings.shade,
    substitute: 'clone + grayscale + negate + blur + overlay',
  });

  await image.clone(async (clone: IMagickImage) => {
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

async function buildImageFromCommands(
  commands: ImageCommand[],
  context: ExecutableContext,
  width: number,
  height: number
): Promise<IMagickImage> {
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
