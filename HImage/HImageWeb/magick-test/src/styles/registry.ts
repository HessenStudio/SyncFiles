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

export const styleRegistry: StyleDefinition[] = [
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

const byId = new Map(styleRegistry.map((style) => [style.id, style]));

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
