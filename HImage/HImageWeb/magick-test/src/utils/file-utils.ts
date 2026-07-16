import { blobToDataUrl, dataUrlToBlob } from './image-utils';

export async function fileToArrayBuffer(file: File | Blob): Promise<ArrayBuffer> {
  return file.arrayBuffer();
}

export async function fileToDataUrl(file: File | Blob): Promise<string> {
  return blobToDataUrl(file);
}

export async function dataUrlToFile(dataUrl: string, fileName = 'image', lastModified = Date.now()): Promise<File> {
  const blob = await dataUrlToBlob(dataUrl);
  return new File([blob], fileName, { type: blob.type, lastModified });
}

export async function fileToText(file: File | Blob): Promise<string> {
  return file.text();
}

