import { describe, it, expect } from 'vitest';
import type { DesignSwatch } from '../../core/types.ts';
import {
  buildContrastMatrix,
  classifySwatches,
  compositeOver,
  contrastRatio,
  parseHexRgba,
  relativeLuminance,
  themeBackdrop,
  wcagGrade,
  wcagMark,
} from '../../cockpit/src/lib/wcag.ts';

describe('parseHexRgba', () => {
  it('parses 3-, 4-, 6-, and 8-digit hex strings', () => {
    expect(parseHexRgba('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseHexRgba('#0008')).toEqual({ r: 0, g: 0, b: 0, a: 0x88 / 255 });
    expect(parseHexRgba('#C2301F')).toEqual({ r: 0xc2, g: 0x30, b: 0x1f, a: 1 });
    expect(parseHexRgba('#11111122')).toEqual({ r: 0x11, g: 0x11, b: 0x11, a: 0x22 / 255 });
  });

  it('returns null for invalid hex strings', () => {
    expect(parseHexRgba('')).toBeNull();
    expect(parseHexRgba('111111')).toBeNull();
    expect(parseHexRgba('bad')).toBeNull();
    expect(parseHexRgba('#12')).toBeNull();
    expect(parseHexRgba('#12345')).toBeNull();
    expect(parseHexRgba('#gggggg')).toBeNull();
    expect(parseHexRgba('rgb(0,0,0)')).toBeNull();
  });
});

describe('compositeOver and relativeLuminance', () => {
  it('uses the WCAG 2.1 0.04045 sRGB threshold for relative luminance', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 6);
    // 10/255 = 0.039215... <= 0.04045 -> linear path (c / 12.92).
    expect(relativeLuminance({ r: 10, g: 10, b: 10 })).toBeCloseTo(10 / 255 / 12.92, 8);
    // 11/255 = 0.043137... > 0.04045 -> gamma path.
    const c11 = 11 / 255;
    expect(relativeLuminance({ r: 11, g: 11, b: 11 })).toBeCloseTo(((c11 + 0.055) / 1.055) ** 2.4, 8);
  });

  it('composites translucent foreground over opaque background', () => {
    const fg = parseHexRgba('#11111122');
    const bg = parseHexRgba('#F5F5F3');
    if (!fg || !bg) throw new Error('expected valid hex');
    const out = compositeOver(fg, bg);
    const a = 0x22 / 255;
    expect(out.r).toBeCloseTo(a * 0x11 + (1 - a) * 0xf5, 5);
    expect(out.g).toBeCloseTo(a * 0x11 + (1 - a) * 0xf5, 5);
    expect(out.b).toBeCloseTo(a * 0x11 + (1 - a) * 0xf3, 5);
  });
});

describe('contrastRatio, wcagGrade, and wcagMark', () => {
  it('grades #111111 on #F5F5F3 as AAA with solid mark', () => {
    const ratio = contrastRatio('#111111', '#F5F5F3');
    expect(ratio).toBeGreaterThanOrEqual(17.0);
    expect(wcagGrade(ratio)).toBe('AAA');
    expect(wcagMark(wcagGrade(ratio))).toBe('solid');
  });

  it('grades #C2301F on #F5F5F3 as ~5.15 AA with solid mark', () => {
    const ratio = contrastRatio('#C2301F', '#F5F5F3');
    expect(ratio).toBeCloseTo(5.15, 2);
    expect(wcagGrade(ratio)).toBe('AA');
    expect(wcagMark(wcagGrade(ratio))).toBe('solid');
  });

  it('composites #11111122 over #F5F5F3 as Fail (< 3.0) with dashed mark', () => {
    const ratio = contrastRatio('#11111122', '#F5F5F3');
    expect(ratio).toBeLessThan(3.0);
    expect(wcagGrade(ratio)).toBe('Fail');
    expect(wcagMark(wcagGrade(ratio))).toBe('dashed');
  });

  it('handles 3-digit and 4-digit hex inputs and AA Large (3.0-4.49, half)', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
    const semi = contrastRatio('#0008', '#fff');
    expect(semi).toBeGreaterThanOrEqual(3.0);
    expect(semi).toBeLessThan(4.5);
    expect(wcagGrade(semi)).toBe('AA Large');
    expect(wcagMark('AA Large')).toBe('half');
  });

  it('returns 0 / Fail / dashed for invalid hex inputs', () => {
    expect(contrastRatio('bad', '#F5F5F3')).toBe(0);
    expect(contrastRatio('#111111', 'bad')).toBe(0);
    expect(wcagGrade(3.0)).toBe('AA Large');
    expect(wcagGrade(4.5)).toBe('AA');
    expect(wcagGrade(7.0)).toBe('AAA');
    expect(wcagGrade(2.99)).toBe('Fail');
    expect(wcagMark('AAA')).toBe('solid');
    expect(wcagMark('AA')).toBe('solid');
    expect(wcagMark('AA Large')).toBe('half');
    expect(wcagMark('Fail')).toBe('dashed');
  });
});

describe('buildContrastMatrix', () => {
  const swatches: DesignSwatch[] = [
    { name: 'ground', hex: '#F5F5F3' },
    { name: 'sheet', hex: '#FAFAF8' },
    { name: 'ink', hex: '#111111' },
    { name: 'signal-text', hex: '#C2301F' },
    { name: 'select', hex: '#11111122' },
    { name: 'ground-dark', hex: '#141414' },
    { name: 'sheet-dark', hex: '#191919' },
    { name: 'ink-dark', hex: '#EDEDEA' },
    { name: 'signal-text-dark', hex: '#FF5A4B' },
    { name: 'select-dark', hex: '#EDEDEA2E' },
  ];

  it('pairs light foreground tokens against ground and sheet', () => {
    const rows = buildContrastMatrix(swatches, 'light');
    expect(rows.map((r) => [r.fg.name, r.bg.name])).toEqual([
      ['ink', 'ground'],
      ['ink', 'sheet'],
      ['signal-text', 'ground'],
      ['signal-text', 'sheet'],
      ['select', 'ground'],
      ['select', 'sheet'],
    ]);
    expect(rows[0]).toMatchObject({ grade: 'AAA', mark: 'solid' });
    expect(rows[2]).toMatchObject({ grade: 'AA', mark: 'solid' });
    expect(rows[4]).toMatchObject({ grade: 'Fail', mark: 'dashed' });
  });

  it('pairs dark foreground tokens against ground-dark and sheet-dark', () => {
    const rows = buildContrastMatrix(swatches, 'dark');
    expect(rows.map((r) => [r.fg.name, r.bg.name])).toEqual([
      ['ink-dark', 'ground-dark'],
      ['ink-dark', 'sheet-dark'],
      ['signal-text-dark', 'ground-dark'],
      ['signal-text-dark', 'sheet-dark'],
      ['select-dark', 'ground-dark'],
      ['select-dark', 'sheet-dark'],
    ]);
    expect(rows[0]).toMatchObject({ grade: 'AAA', mark: 'solid' });
    expect(rows[2]?.ratio).toBeGreaterThanOrEqual(4.5);
    expect(rows[4]).toMatchObject({ grade: 'Fail', mark: 'dashed' });
  });

  it('retains neutral swatches without a theme-specific override in dark mode', () => {
    const mixed: DesignSwatch[] = [
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'ground-dark', hex: '#141414' },
      { name: 'accent', hex: '#FF5A4B' },
    ];
    const rows = buildContrastMatrix(mixed, 'dark');
    expect(rows.map((r) => [r.fg.name, r.bg.name])).toEqual([['accent', 'ground-dark']]);
  });

  it('falls back to #FFFFFF / #141414 when ground and sheet are unlabelled', () => {
    const minimal: DesignSwatch[] = [{ name: 'accent', hex: '#C2301F' }];
    const light = buildContrastMatrix(minimal, 'light');
    expect(light).toHaveLength(1);
    expect(light[0]?.bg.hex).toBe('#FFFFFF');
    expect(light[0]?.fg.name).toBe('accent');

    const dark = buildContrastMatrix(minimal, 'dark');
    expect(dark).toHaveLength(1);
    expect(dark[0]?.bg.hex).toBe('#141414');
    expect(dark[0]?.fg.name).toBe('accent');
  });

  it('uses an optional dark backdrop (#141414) for translucent background swatches', () => {
    const lightBgRatio = contrastRatio('#EDEDEA', '#FFFFFF22');
    const darkBgRatio = contrastRatio('#EDEDEA', '#FFFFFF22', themeBackdrop('dark'));
    expect(themeBackdrop('dark')).toEqual({ r: 0x14, g: 0x14, b: 0x14, a: 1 });
    expect(themeBackdrop('light')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(lightBgRatio).toBeLessThan(1.5);
    expect(darkBgRatio).toBeGreaterThan(10);

    const rows = buildContrastMatrix(
      [
        { name: 'ground-dark', hex: '#FFFFFF22' },
        { name: 'ink-dark', hex: '#EDEDEA' },
      ],
      'dark',
    );
    expect(rows[0]?.ratio).toBeCloseTo(darkBgRatio, 5);
  });
});

describe('classifySwatches', () => {
  it('keeps standalone light-/dark- prefixes neutral while pairing counterparts and explicit suffixes/parentheticals', () => {
    const swatches: DesignSwatch[] = [
      { name: 'light-blue', hex: '#90CAF9' },
      { name: 'dark-slate', hex: '#334155' },
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'dark-ground', hex: '#141414' },
      { name: 'light-surface', hex: '#FFFFFF' },
      { name: 'dark-surface', hex: '#1B1B1B' },
      { name: 'accent-dark', hex: '#FF5A4B' },
      { name: 'border_light', hex: '#DCDCD8' },
      { name: 'Ink (Dark)', hex: '#EDEDEA' },
    ];
    expect(
      classifySwatches(swatches).map((c) => ({
        name: c.swatch.name,
        affinity: c.affinity,
        baseKey: c.baseKey,
        hadParenTheme: c.hadParenTheme,
      })),
    ).toEqual([
      { name: 'light-blue', affinity: 'neutral', baseKey: 'light-blue', hadParenTheme: false },
      { name: 'dark-slate', affinity: 'neutral', baseKey: 'dark-slate', hadParenTheme: false },
      { name: 'ground', affinity: 'neutral', baseKey: 'ground', hadParenTheme: false },
      { name: 'dark-ground', affinity: 'dark', baseKey: 'ground', hadParenTheme: false },
      { name: 'light-surface', affinity: 'light', baseKey: 'surface', hadParenTheme: false },
      { name: 'dark-surface', affinity: 'dark', baseKey: 'surface', hadParenTheme: false },
      { name: 'accent-dark', affinity: 'dark', baseKey: 'accent', hadParenTheme: false },
      { name: 'border_light', affinity: 'light', baseKey: 'border', hadParenTheme: false },
      { name: 'Ink (Dark)', affinity: 'dark', baseKey: 'ink', hadParenTheme: true },
    ]);
  });

  it('keeps standalone light-blue and dark-slate visible in both light and dark contrast matrices', () => {
    const swatches: DesignSwatch[] = [
      { name: 'light-blue', hex: '#90CAF9' },
      { name: 'dark-slate', hex: '#334155' },
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'dark-ground', hex: '#141414' },
    ];
    expect(buildContrastMatrix(swatches, 'light').map((r) => [r.fg.name, r.bg.name])).toEqual([
      ['light-blue', 'ground'],
      ['dark-slate', 'ground'],
    ]);
    expect(buildContrastMatrix(swatches, 'dark').map((r) => [r.fg.name, r.bg.name])).toEqual([
      ['light-blue', 'dark-ground'],
      ['dark-slate', 'dark-ground'],
    ]);
  });
});
