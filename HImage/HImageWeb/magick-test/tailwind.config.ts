import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { canvas: '#FAF8F5', charcoal: '#2C2416', oil: '#4A3728', vermilion: '#C84B31', cerulean: '#2D6A7B', umber: '#8B6F47', ochre: '#D4A843' }, fontFamily: { display: ['Fraunces', 'serif'], body: ['Instrument Serif', 'serif'], ui: ['Inter', 'system-ui', 'sans-serif'] } } },
} satisfies Config;
