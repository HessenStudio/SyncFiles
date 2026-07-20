import {
  initializeImageMagick,
  ImageMagick,
  Magick,
  MagickFormat,
  type IMagickImage,
  Quantum,
  Channels,
  CompositeOperator,
  MorphologyMethod,
  Kernel,
  NoiseType,
  Gravity,
  MagickColor,
  MagickGeometry,
  Percentage,
  ConnectedComponentsSettings,
  FilterType,
  ColorSpace,
  PixelInterpolateMethod,
} from '@imagemagick/magick-wasm';

let initialized = false;

export type InitMagickOptions = {
  /** Preloaded WASM bytes (Node scripts / tests). */
  wasmBytes?: Uint8Array;
  /** Override WASM URL (browser default: `/magick.wasm`). */
  wasmUrl?: string;
};

/**
 * Initialize magick-wasm with the WASM binary.
 * Must be called once before any image processing.
 */
export async function initMagickEngine(options: InitMagickOptions = {}): Promise<void> {
  if (initialized) return;

  let wasmBytes = options.wasmBytes;
  if (!wasmBytes) {
    const wasmUrl = options.wasmUrl ?? '/magick.wasm';
    const response = await fetch(wasmUrl);
    if (!response.ok) {
      throw new Error(`Failed to load magick.wasm from ${wasmUrl}`);
    }
    wasmBytes = new Uint8Array(await response.arrayBuffer());
  }

  await initializeImageMagick(wasmBytes);
  initialized = true;

  console.log('ImageMagick version:', Magick.imageMagickVersion);
  console.log('Quantum depth:', Quantum.depth);
  console.log('Delegates:', Magick.delegates);
  console.log('Features:', Magick.features);
}

/**
 * Run work against an image loaded from raw bytes.
 * The MagickImage is only valid inside `fn` (magick-wasm disposes it afterwards).
 */
export async function withImageFromBytes<T>(
  bytes: Uint8Array,
  fn: (image: IMagickImage) => Promise<T> | T,
): Promise<T> {
  return ImageMagick.read(bytes, async (image) => fn(image));
}

/**
 * Run work against an image loaded from a File or Blob.
 * The MagickImage is only valid inside `fn` (magick-wasm disposes it afterwards).
 */
export async function withImageFromBlob<T>(
  blob: Blob,
  fn: (image: IMagickImage) => Promise<T> | T,
): Promise<T> {
  const buffer = await blob.arrayBuffer();
  return withImageFromBytes(new Uint8Array(buffer), fn);
}

/**
 * Write a MagickImage to a Blob in the specified format.
 */
export function writeImageToBlob(
  image: IMagickImage,
  format: MagickFormat = MagickFormat.WebP,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve) => {
    if (quality !== undefined) {
      image.quality = quality;
    }
    image.write(format, (data: Uint8Array) => {
      const mimeType = formatToMime(format);
      const payload = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as BlobPart;
      resolve(new Blob([payload], { type: mimeType }));
    });
  });
}

function formatToMime(format: string): string {
  const map: Record<string, string> = {
    WEBP: 'image/webp',
    JPEG: 'image/jpeg',
    JPG: 'image/jpeg',
    PNG: 'image/png',
    TIFF: 'image/tiff',
  };
  return map[format] || 'image/png';
}

/**
 * Preprocess an image: auto-orient, resize to max 1920x1080, sRGB, 8-bit depth, strip metadata.
 * Mirrors HImageTools preprocess.zsh.
 */
export function preprocessImage(image: IMagickImage): void {
  image.autoOrient();
  // Resize: only shrink if larger than 1920x1080
  const w = image.width;
  const h = image.height;
  const maxW = 1920;
  const maxH = 1080;

  if (w > maxW || h > maxH) {
    const ratio = Math.min(maxW / w, maxH / h);
    image.resize(Math.round(w * ratio), Math.round(h * ratio));
  }

  // Colorspace sRGB + 8-bit depth
  image.colorSpace = ColorSpace.sRGB;
  image.depth = 8;
  image.strip();
}

/**
 * Post-process optimization: strip metadata, set quality, write as WebP.
 * Mirrors HImageTools compress.zsh.
 */
export async function postProcessToWebP(
  image: IMagickImage,
  quality: number = 80
): Promise<Blob> {
  image.strip();
  return writeImageToBlob(image, MagickFormat.WebP, quality);
}

// Re-export commonly needed types
export {
  MagickFormat,
  MagickColor,
  MagickGeometry,
  Percentage,
  Channels,
  CompositeOperator,
  MorphologyMethod,
  Kernel,
  NoiseType,
  Gravity,
  FilterType,
  ColorSpace,
  PixelInterpolateMethod,
  ConnectedComponentsSettings,
};

/**
 * Get image dimensions from a Blob without keeping the MagickImage alive.
 */
export async function getImageInfoFromBlob(
  blob: Blob,
): Promise<{ width: number; height: number; format: string }> {
  return withImageFromBlob(blob, (image) => ({
    width: image.width,
    height: image.height,
    format: image.format,
  }));
}
