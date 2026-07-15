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

/**
 * Initialize magick-wasm with the WASM binary.
 * Must be called once before any image processing.
 */
export async function initMagickEngine(): Promise<void> {
  if (initialized) return;

  // WASM file is served from the public directory
  const wasmUrl = '/magick.wasm';
  const response = await fetch(wasmUrl);
  const wasmBytes = new Uint8Array(await response.arrayBuffer());

  await initializeImageMagick(wasmBytes);
  initialized = true;

  console.log('ImageMagick version:', Magick.imageMagickVersion);
  console.log('Quantum depth:', Quantum.depth);
  console.log('Delegates:', Magick.delegates);
  console.log('Features:', Magick.features);
}

/**
 * Read an image from a File or Blob into a MagickImage.
 */
export function readImageFromBlob(blob: Blob): Promise<IMagickImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const array = new Uint8Array(reader.result as ArrayBuffer);
      ImageMagick.read(array, (image) => {
        resolve(image);
      });
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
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
 * Get image dimensions from a Blob without fully loading it.
 */
export function getImageInfoFromBlob(blob: Blob): Promise<{ width: number; height: number; format: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const array = new Uint8Array(reader.result as ArrayBuffer);
      ImageMagick.read(array, (image) => {
          const info = {
            width: image.width,
            height: image.height,
            format: image.format,
          };
        // Immediately dispose since we only needed info
        image.dispose();
        resolve(info);
      });
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
}
