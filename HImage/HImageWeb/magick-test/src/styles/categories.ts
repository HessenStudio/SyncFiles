export const styleCategories = [
  { id: 'cat_classic', label: 'Classic', groups: ['oil', 'watercolor', 'sketch', 'charcoal', 'ballpoint', 'vin-wc', 'handpaint', 'marker'] },
  { id: 'cat_illustration', label: 'Illustration', groups: ['cartoon', 'illust', 'handpaint'] },
  { id: 'cat_modern', label: 'Modern', groups: ['popart', 'abstract', 'pixelate', 'mosaic', 'duotone', 'tritone'] },
  { id: 'cat_vintage', label: 'Vintage', groups: ['vintage', 'sepia', 'antique', 'aged-photo', 'lomo', 'night', 'neon', 'twilight'] },
  { id: 'cat_effects', label: 'Effects', groups: ['etching', 'vignette', 'swirl', 'solarize', 'chromatic', 'monochrome', 'emboss', 'posterize', 'edge', 'invert'] },
] as const;

export type StyleCategoryId = (typeof styleCategories)[number]['id'];

