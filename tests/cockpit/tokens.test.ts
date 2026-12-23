import { describe, it, expect } from 'vitest';
import { contrast, over, themeColours } from './theme.ts';

const WASH = { light: 0.1, dark: 0.11 } as const; // --wash in tokens.css: the accent's share on a selected row

describe.each(['light', 'dark'] as const)('the %s theme', (theme) => {
  const t = themeColours(theme);
  const c = (name: string) => {
    const hex = t[name];
    if (!hex) throw new Error(`tokens.css has no solid --${name} in the ${theme} theme`);
    return hex;
  };
  const surfaces = ['ground', 'ground-top', 'sheet', 'inset', 'raise'];

  it('reads as text at 4.5:1 on every surface', () => {
    for (const text of ['ink', 'g1', 'g2', 'g3', 'accent', 'signal-text']) for (const s of surfaces) expect(contrast(c(text), c(s)), `--${text} on --${s}`).toBeGreaterThanOrEqual(4.5);
  });
  it('reads at 4.5:1 on a selected row, whose wash tints the sheet', () => {
    const row = over(c('accent'), WASH[theme], c('sheet'));
    for (const text of ['ink', 'g1', 'g2', 'g3', 'accent', 'signal-text']) expect(contrast(c(text), row), `--${text} on the wash`).toBeGreaterThanOrEqual(4.5);
  });
  it('reads at 4.5:1 on a filled button', () => {
    expect(contrast(c('sheet'), c('accent'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c('sheet'), c('ink'))).toBeGreaterThanOrEqual(4.5);
  });
  it('draws the edges of controls, the accent and the red at 3:1', () => {
    for (const mark of ['line', 'accent', 'signal']) for (const s of ['sheet', 'inset', 'raise']) expect(contrast(c(mark), c(s)), `--${mark} on --${s}`).toBeGreaterThanOrEqual(3);
  });
});
