import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../cockpit/src/styles/tokens.css', import.meta.url), 'utf8');

/** The solid colours tokens.css sets in one theme, by name; the dark theme is laid over the light one, as in the browser. */
export function themeColours(theme: 'light' | 'dark'): Record<string, string> {
  const out: Record<string, string> = {};
  const read = (block: string) => {
    for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g)) out[m[1] ?? ''] = m[2] ?? '';
  };
  const [light = '', dark = ''] = css.split(':root[data-theme="dark"]');
  read(light);
  if (theme === 'dark') read(dark);
  return out;
}

const channels = (hex: string) => (hex.match(/[0-9a-f]{2}/gi) ?? []).map((x) => parseInt(x, 16));

/** `share` of one colour laid over another, as color-mix(in srgb, … transparent) paints a wash. */
export function over(top: string, share: number, under: string): string {
  const [a, b] = [channels(top), channels(under)];
  return `#${a.map((v, i) => Math.round(v * share + (b[i] ?? 0) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const c = channels(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
  };
  const [x = 0, y = 0] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
