/**
 * Generate L1 style example WebP images (max width 400px) + manifest.json.
 *
 * Usage:
 *   npm run gen:examples
 *   npm run gen:examples -- --limit 5
 *   npm run gen:examples -- --only oil:classical,cartoon:anime
 */
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initMagickEngine,
  postProcessToWebP,
  withImageFromBytes,
} from '../src/engine/magick-bridge.ts';
import { runPipeline } from '../src/engine/pipeline-runner.ts';
import { styleRegistry } from '../src/styles/registry.ts';
import type { StyleDefinition } from '../src/engine/translation-types.ts';
import { MagickFormat } from '@imagemagick/magick-wasm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const examplePath = join(root, 'src/styles/example.jpg');
const wasmPath = join(root, 'public/magick.wasm');
const outDir = join(root, 'public/examples');

const PREVIEW_WIDTH = 400;
const MAX_TOTAL_BYTES = 5 * 1024 * 1024;
/** Process at slightly larger size, then downscale to PREVIEW_WIDTH. */
const WORK_WIDTH = 480;

type ManifestEntry = {
  id: string;
  url: string;
  source?: string;
  label?: string;
};

function parseArgs(argv: string[]) {
  let limit = Infinity;
  let only: Set<string> | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--limit') {
      limit = Number(argv[++i]);
    } else if (arg === '--only') {
      only = new Set(
        argv[++i]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
  }
  return { limit, only };
}

function styleFilename(id: string) {
  return `${id.replace(/:/g, '-')}.webp`;
}

async function generateOne(
  style: StyleDefinition,
  sourceBytes: Uint8Array,
  destination: string,
): Promise<ManifestEntry> {
  const { bytes, warnings } = await withImageFromBytes(sourceBytes, async (image) => {
    if (image.width > WORK_WIDTH) {
      const ratio = WORK_WIDTH / image.width;
      image.resize(Math.round(image.width * ratio), Math.round(image.height * ratio));
    }
    image.autoOrient();
    image.strip();

    const { image: styled, warnings } = await runPipeline({
      image,
      style,
      postprocess: [{ op: 'strip' }],
      outputFormat: MagickFormat.WebP,
    });

    if (styled.width > PREVIEW_WIDTH) {
      const ratio = PREVIEW_WIDTH / styled.width;
      styled.resize(Math.round(styled.width * ratio), Math.round(styled.height * ratio));
    }

    const webpBlob = await postProcessToWebP(styled, 80);
    const arrayBuf = await webpBlob.arrayBuffer();
    return { bytes: Buffer.from(arrayBuf), warnings };
  });

  const filename = styleFilename(style.id);
  writeFileSync(join(destination, filename), bytes);

  if (warnings.length) {
    console.warn(`  ⚠ ${style.id}: ${warnings.length} translation warning(s)`);
  }

  return {
    id: style.id,
    url: `/examples/${filename}`,
    source: 'example.jpg',
    label: style.label,
  };
}

async function generate() {
  const { limit, only } = parseArgs(process.argv.slice(2));
  const stagingDir = mkdtempSync(join(root, '.examples-'));

  const [sourceBytes, wasmBytes] = await Promise.all([
    readFile(examplePath),
    readFile(wasmPath),
  ]);

  await initMagickEngine({ wasmBytes: new Uint8Array(wasmBytes) });

  const seenIds = new Set<string>();
  let styles = styleRegistry.filter((style) => {
    if (seenIds.has(style.id)) return false;
    seenIds.add(style.id);
    return true;
  });
  if (only) {
    styles = styles.filter((s) => only.has(s.id));
  }
  styles = styles.slice(0, Number.isFinite(limit) ? limit : styles.length);

  console.log(`Generating ${styles.length} example(s) → ${outDir}`);

  const manifest: ManifestEntry[] = [];
  let failed = 0;

  for (let i = 0; i < styles.length; i++) {
    const style = styles[i];
    const progress = `[${i + 1}/${styles.length}]`;
    try {
      const entry = await generateOne(style, new Uint8Array(sourceBytes), stagingDir);
      manifest.push(entry);
      console.log(`${progress} ✔ ${style.id}`);
    } catch (error) {
      failed += 1;
      console.error(`${progress} ✖ ${style.id}:`, error instanceof Error ? error.message : error);
    }
  }

  const manifestPath = join(stagingDir, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  const totalBytes = manifest.reduce(
    (total, entry) => total + statSync(join(stagingDir, entry.url.split('/').pop()!)).size,
    0,
  );
  if (failed || manifest.length !== styles.length || totalBytes > MAX_TOTAL_BYTES) {
    rmSync(stagingDir, { recursive: true, force: true });
    if (totalBytes > MAX_TOTAL_BYTES) console.error(`❌ Preview bundle exceeds 5 MB (${totalBytes} bytes)`);
    process.exitCode = 1;
    return;
  }

  if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
  mkdirSync(dirname(outDir), { recursive: true });
  renameSync(stagingDir, outDir);
  console.log(`\n✅ Wrote ${manifest.length} entries (${totalBytes} bytes) → ${outDir}`);
}

generate().catch((err) => {
  console.error('Generation failed:', err);
  process.exit(1);
});
