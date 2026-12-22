import { describe, it, expect } from 'vitest';
import type { DesignCanon, DesignStudyBrief, DesignSwatch } from '../../core/types.ts';
import {
  buildSwatchEntries,
  canonTabsOf,
  canonTokensOf,
  canonTokenSourceOf,
  formatContrastRatio,
  formatCssVar,
  groupSwatches,
  hasCanonContent,
  parseCssLengthPx,
  toCssVarName,
  wcagGradeLabel,
} from '../../cockpit/src/lib/canon.ts';

describe('toCssVarName and formatCssVar', () => {
  it('sanitizes whitespace, theme tags, leading dashes, and invalid characters', () => {
    expect(toCssVarName('signal-text')).toBe('signal-text');
    expect(toCssVarName('--signal-text')).toBe('signal-text');
    expect(toCssVarName('Ground (light)')).toBe('ground');
    expect(toCssVarName('Surface / Primary (Dark)')).toBe('surface-primary');
    expect(toCssVarName('  Brand  Blue!  ')).toBe('brand-blue');
    expect(toCssVarName('row_gap')).toBe('row_gap');
    expect(toCssVarName('highlight')).toBe('highlight');
    expect(formatCssVar('Ground (dark)')).toBe('var(--ground)');
    expect(formatCssVar('   !!!   ')).toBe('');
  });
});

describe('groupSwatches and buildSwatchEntries', () => {
  it('pairs light/dark suffix and parenthetical tokens while keeping standalone names intact', () => {
    const swatches: DesignSwatch[] = [
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'ground-dark', hex: '#141414' },
      { name: 'Ink (Dark)', hex: '#EDEDEA' },
      { name: 'Ink (Light)', hex: '#111111' },
      { name: 'midnight-dark', hex: '#0A0A0C' },
    ];
    const groups = groupSwatches(swatches);
    expect(groups.map((g) => ({ key: g.key, label: g.label, cssVar: g.cssVar, hexes: g.entries.map((e) => e.swatch.hex) }))).toEqual([
      { key: 'ground', label: 'ground', cssVar: 'var(--ground)', hexes: ['#F5F5F3', '#141414'] },
      { key: 'ink', label: 'Ink', cssVar: 'var(--ink)', hexes: ['#111111', '#EDEDEA'] },
      { key: 'midnight', label: 'midnight-dark', cssVar: 'var(--midnight-dark)', hexes: ['#0A0A0C'] },
    ]);
  });

  it('keeps standalone light-/dark- prefixed swatches intact while pairing counterparts', () => {
    const swatches: DesignSwatch[] = [
      { name: 'light-blue', hex: '#90CAF9' },
      { name: 'dark-slate', hex: '#334155' },
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'dark-ground', hex: '#141414' },
      { name: 'light-surface', hex: '#FFFFFF' },
      { name: 'dark-surface', hex: '#1B1B1B' },
    ];
    const groups = groupSwatches(swatches);
    expect(groups.map((g) => ({ key: g.key, label: g.label, hexes: g.entries.map((e) => e.swatch.hex) }))).toEqual([
      { key: 'light-blue', label: 'light-blue', hexes: ['#90CAF9'] },
      { key: 'dark-slate', label: 'dark-slate', hexes: ['#334155'] },
      { key: 'ground', label: 'ground', hexes: ['#F5F5F3', '#141414'] },
      { key: 'surface', label: 'surface', hexes: ['#FFFFFF', '#1B1B1B'] },
    ]);
  });

  it('produces unique ids even when swatches share name and hex', () => {
    const dupes: DesignSwatch[] = [
      { name: 'accent', hex: '#C2301F' },
      { name: 'accent', hex: '#C2301F' },
    ];
    const entries = buildSwatchEntries(dupes);
    expect(entries).toHaveLength(2);
    expect(entries[0]?.id).not.toBe(entries[1]?.id);
  });
});

describe('parseCssLengthPx, formatContrastRatio, and wcagGradeLabel', () => {
  it('parses px, rem, em, and unitless values and rejects complex expressions', () => {
    expect(parseCssLengthPx('60px')).toBe(60);
    expect(parseCssLengthPx('1.5rem')).toBe(24);
    expect(parseCssLengthPx('2em')).toBe(32);
    expect(parseCssLengthPx('12')).toBe(12);
    expect(parseCssLengthPx('clamp(12px, 2vw, 16px)')).toBeNull();
    expect(parseCssLengthPx('-4px')).toBeNull();
    expect(parseCssLengthPx('auto')).toBeNull();
  });

  it('formats WCAG ratios without rounding sub-threshold ratios up to passing labels', () => {
    expect(formatContrastRatio(14.84)).toBe('14.8:1');
    expect(formatContrastRatio(5.15)).toBe('5.15:1');
    expect(formatContrastRatio(4.496)).toBe('4.49:1');
    expect(formatContrastRatio(2.996)).toBe('2.99:1');
    expect(formatContrastRatio(6.996)).toBe('6.99:1');
    expect(formatContrastRatio(0)).toBe('0.00:1');
  });

  it('maps Fail to <AA while preserving passing grade labels', () => {
    expect(wcagGradeLabel('AAA')).toBe('AAA');
    expect(wcagGradeLabel('AA')).toBe('AA');
    expect(wcagGradeLabel('AA Large')).toBe('AA Large');
    expect(wcagGradeLabel('Fail')).toBe('<AA');
  });
});

describe('canonTokensOf, canonTabsOf, and hasCanonContent', () => {
  const brief: DesignStudyBrief = { path: 'brief.md', label: 'brief', text: '# Brief', modified: '2026-12-20T00:00:00Z' };

  it('returns false and empty tabs when nothing is present', () => {
    const empty: DesignCanon = { product: null, design: null };
    expect(canonTokensOf(empty)).toBeNull();
    expect(canonTabsOf(empty)).toEqual([]);
    expect(hasCanonContent(empty)).toBe(false);
  });

  it('orders populated tabs with Tokens first and falls back to legacy swatches', () => {
    const full: DesignCanon = {
      product: { name: 'PRODUCT.md', text: '# Product' },
      design: { name: 'DESIGN.md', text: '# Design', swatches: [{ name: 'ink', hex: '#111111' }] },
      references: [{ path: 'refs/grid.md', label: 'refs/grid', text: '# Grid' }],
    };
    expect(canonTokensOf(full)?.colors).toHaveLength(1);
    expect(canonTokenSourceOf(full)).toEqual({ source: 'design-md', path: 'DESIGN.md' });
    expect(canonTabsOf(full, [brief])).toEqual(['tokens', 'design', 'product', 'brief', 'refs']);
    expect(hasCanonContent(full, [brief])).toBe(true);
  });

  it('prefers DTCG tokens over DESIGN.md tokens and reports DTCG source metadata', () => {
    const dtcgCanon: DesignCanon = {
      product: null,
      design: {
        name: 'DESIGN.md',
        text: '# Design',
        tokens: {
          colors: [{ name: 'legacy', hex: '#222222' }],
          typography: [],
          spacing: [],
          rounded: [],
        },
      },
      tokens: {
        path: 'docs/design/tokens.json',
        modified: '2026-12-21T00:00:00Z',
        tokens: {
          colors: [{ name: 'ink', hex: '#111111', aliasOf: 'primitive.stone.900' }],
          typography: [],
          spacing: [],
          rounded: [],
          source: 'dtcg',
          sourcePath: 'docs/design/tokens.json',
        },
      },
    };
    expect(canonTokensOf(dtcgCanon)?.colors[0]?.name).toBe('ink');
    expect(canonTokenSourceOf(dtcgCanon)).toEqual({ source: 'dtcg', path: 'docs/design/tokens.json' });
  });

  it('falls back to DESIGN.md tokens when DTCG tokens are empty and returns null when neither has tokens', () => {
    const emptyDtcg: DesignCanon = {
      product: null,
      design: {
        name: 'DESIGN.md',
        text: '# Design',
        tokens: {
          colors: [{ name: 'fallback', hex: '#333333' }],
          typography: [],
          spacing: [],
          rounded: [],
        },
      },
      tokens: {
        path: 'docs/design/tokens.json',
        modified: '2026-12-21T00:00:00Z',
        tokens: { colors: [], typography: [], spacing: [], rounded: [] },
      },
    };
    expect(canonTokensOf(emptyDtcg)?.colors[0]?.name).toBe('fallback');
    expect(canonTokenSourceOf(emptyDtcg)).toEqual({ source: 'design-md', path: 'DESIGN.md' });

    const neither: DesignCanon = { product: null, design: { name: 'DESIGN.md', text: '# Design' } };
    expect(canonTokensOf(neither)).toBeNull();
    expect(canonTokenSourceOf(neither)).toBeNull();
  });

  it('orders Tokens | Kit | Plates | DESIGN.md | PRODUCT.md | Brief | Refs and hides absent Living Canon tabs', () => {
    const fullLiving: DesignCanon = {
      product: { name: 'PRODUCT.md', text: '# Product' },
      design: { name: 'DESIGN.md', text: '# Design' },
      tokens: {
        path: 'docs/design/tokens.json',
        modified: '2026-12-21T00:00:00Z',
        tokens: {
          colors: [{ name: 'ink', hex: '#111111' }],
          typography: [],
          spacing: [],
          rounded: [],
        },
      },
      kit: { path: 'docs/design/kit/kit.html', entry: 'kit.html', modified: '2026-12-21T00:00:00Z' },
      plates: [
        { path: 'hero.png', modified: '2026-12-21T00:00:00Z', kind: 'cutout', bytes: 512 },
      ],
      platesDir: 'docs/design/plates',
      references: [{ path: 'refs/grid.md', label: 'refs/grid', text: '# Grid' }],
    };
    expect(canonTabsOf(fullLiving, [brief])).toEqual(['tokens', 'kit', 'plates', 'design', 'product', 'brief', 'refs']);

    const kitOnly: DesignCanon = {
      product: null,
      design: null,
      kit: { path: 'docs/design/kit/kit.html', entry: 'kit.html', modified: '2026-12-21T00:00:00Z' },
      plates: [],
    };
    expect(canonTabsOf(kitOnly)).toEqual(['kit']);
    expect(hasCanonContent(kitOnly)).toBe(true);

    const platesOnly: DesignCanon = {
      product: null,
      design: null,
      plates: [{ path: 'grain.webp', modified: '2026-12-21T00:00:00Z', kind: 'texture', bytes: 256 }],
    };
    expect(canonTabsOf(platesOnly)).toEqual(['plates']);
    expect(hasCanonContent(platesOnly)).toBe(true);
  });
});
