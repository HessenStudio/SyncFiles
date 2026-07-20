import type { StyleDefinition } from '../engine/translation-types';
import { ballpointStyles } from './ballpoint';
import { cartoonStyles } from './cartoon';
import { charcoalStyles } from './charcoal';
import { effectsStyles } from './effects';
import { handpaintStyles } from './handpaint';
import { illustStyles } from './illust';
import { markerStyles } from './marker';
import { modernStyles } from './modern';
import { nightStyles } from './night';
import { oilStyles } from './oil';
import { popartStyles } from './popart';
import { sepiaStyles } from './sepia';
import { sketchStyles } from './sketch';
import { styleCategories, type StyleCategoryId } from './categories';
import { vinWcStyles } from './vin-wc';
import { vintageStyles } from './vintage';
import { watercolorStyles } from './watercolor';
import { loadExampleManifest } from '../utils/example-manifest';

export let styleRegistry: StyleDefinition[] = [
  ...oilStyles,
  ...watercolorStyles,
  ...sketchStyles,
  ...charcoalStyles,
  ...ballpointStyles,
  ...vinWcStyles,
  ...handpaintStyles,
  ...markerStyles,
  ...cartoonStyles,
  ...illustStyles,
  ...popartStyles,
  ...modernStyles,
  ...vintageStyles,
  ...sepiaStyles,
  ...nightStyles,
  ...effectsStyles,
];

export { styleCategories } from './categories';

let byId = new Map(styleRegistry.map((style) => [style.id, style]));

function rebuildIndex() {
  byId = new Map(styleRegistry.map((style) => [style.id, style]));
}

/** Attach preview URLs from the examples manifest. Safe to call when manifest is missing. */
export async function enrichStylesWithPreview() {
  const manifest = await loadExampleManifest();
  if (Object.keys(manifest).length === 0) return;
  styleRegistry = styleRegistry.map((style) => ({
    ...style,
    previewUrl: manifest[style.id]?.url ?? style.previewUrl,
  }));
  rebuildIndex();
}

export function getStyleById(id: string): StyleDefinition | undefined {
  return byId.get(id);
}

export function listStylesByGroup(group: string): StyleDefinition[] {
  return styleRegistry.filter((style) => style.id.startsWith(`${group}:`));
}

export function listStylesByCategory(categoryId: StyleCategoryId): StyleDefinition[] {
  const category = styleCategories.find((item) => item.id === categoryId);
  if (!category) return [];
  return category.groups.flatMap((group) => listStylesByGroup(group));
}

export function searchStyles(query: string): StyleDefinition[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...styleRegistry];
  return styleRegistry.filter((style) => {
    return [style.id, style.label].some((value) => value.toLowerCase().includes(normalized));
  });
}

export function getStyleHierarchy() {
  return styleCategories.map((category) => ({
    ...category,
    styles: listStylesByCategory(category.id),
  }));
}
