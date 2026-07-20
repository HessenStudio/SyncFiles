export type ExampleEntry = {
  id: string; // style id, e.g. "oil:classical"
  url: string; // public path, e.g. "/examples/oil-classical.webp"
  source?: string; // optional description of the original image
};

let manifest: Record<string, ExampleEntry> | null = null;

export async function loadExampleManifest(): Promise<Record<string, ExampleEntry>> {
  if (manifest) return manifest;
  try {
    const resp = await fetch('/examples/manifest.json');
    if (!resp.ok) {
      manifest = {};
      return manifest;
    }
    const data: ExampleEntry[] = await resp.json();
    manifest = data.reduce((acc, cur) => ({ ...acc, [cur.id]: cur }), {});
    return manifest;
  } catch {
    manifest = {};
    return manifest;
  }
}
