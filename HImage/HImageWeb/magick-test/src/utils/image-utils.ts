import { ImageMagick } from '@imagemagick/magick-wasm';
import type { IMagickImage } from '@imagemagick/magick-wasm';

export type ImageFileInfo = {
  width: number;
  height: number;
  format: string;
  mimeType: string;
};

export async function detectImageFormat(blob: Blob): Promise<string> {
  const info = await readImageInfo(blob);
  return info.format.toUpperCase();
}

export async function readImageInfo(blob: Blob): Promise<ImageFileInfo> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return new Promise((resolve, reject) => {
    try {
      ImageMagick.read(bytes, (image: IMagickImage) => {
        const info = {
          width: image.width,
          height: image.height,
          format: String(image.format),
          mimeType: blob.type || formatToMime(String(image.format)),
        };
        image.dispose();
        resolve(info);
      });
    } catch (error) {
      reject(error);
    }
  });
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const base64 = await blobToBase64(blob);
  return `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const [meta, payload = ''] = dataUrl.split(',');
  const mime = meta.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream';
  const binary = atob(payload);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: mime });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function fileToBlob(file: File): Promise<Blob> {
  return file.slice(0, file.size, file.type || undefined);
}

export async function inferMimeType(file: Blob): Promise<string> {
  const format = await detectImageFormat(file);
  return formatToMime(format);
}

function formatToMime(format: string): string {
  const normalized = format.toUpperCase();
  if (normalized.includes('JPG') || normalized.includes('JPEG')) return 'image/jpeg';
  if (normalized.includes('PNG')) return 'image/png';
  if (normalized.includes('WEBP')) return 'image/webp';
  if (normalized.includes('TIFF') || normalized.includes('TIF')) return 'image/tiff';
  return 'application/octet-stream';
}

