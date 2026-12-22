import type {
  DesignCanon,
  DesignStudyBrief,
  DesignSwatch,
  DesignTokens,
} from '../../../core/types.ts';
import { classifySwatches, type WcagGrade } from './wcag.ts';

export type CanonTab = 'tokens' | 'kit' | 'plates' | 'design' | 'product' | 'brief' | 'refs';

export interface CanonTokenSource {
  source: 'dtcg' | 'design-md';
  path: string;
}

export interface SwatchEntry {
  id: string;
  swatch: DesignSwatch;
  variant: 'light' | 'dark' | 'single';
}

export interface SwatchGroup {
  key: string;
  label: string;
  cssVar: string;
  entries: SwatchEntry[];
}

const PAREN_THEME_RE = /\s*\((light|dark)\)\s*$/i;
const CSS_LEN_RE = /^(-?\d+(?:\.\d+)?)\s*(px|rem|em)?$/i;

/**
 * Normalizes a token label into a valid CSS custom property name (without leading `--`).
 * Strips parenthetical `(light)` / `(dark)` tags and replaces whitespace or invalid chars with `-`.
 */
export function toCssVarName(raw: string): string {
  return raw
    .trim()
    .replace(/^--+/, '')
    .replace(PAREN_THEME_RE, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Formats a token name as `var(--<name>)`, or returns an empty string when no valid identifier remains. */
export function formatCssVar(raw: string): string {
  const name = toCssVarName(raw);
  return name ? `var(--${name})` : '';
}

function entriesFromClassified(swatches: readonly DesignSwatch[]) {
  const classified = classifySwatches(swatches);
  const counts = new Map<string, number>();
  return classified.map((info) => {
    const { swatch } = info;
    const sig = `${swatch.name}\0${swatch.hex.toLowerCase()}`;
    const seen = counts.get(sig) ?? 0;
    counts.set(sig, seen + 1);
    const variant: SwatchEntry['variant'] = info.affinity === 'neutral' ? 'single' : info.affinity;
    const entry: SwatchEntry = {
      id: seen === 0 ? sig : `${sig}\0${seen}`,
      swatch,
      variant,
    };
    return { entry, info };
  });
}

/** Stable unique key for a swatch within a list, disambiguating duplicate name+hex entries. */
export function buildSwatchEntries(swatches: DesignSwatch[]): SwatchEntry[] {
  return entriesFromClassified(swatches).map((x) => x.entry);
}

/**
 * Groups paired light/dark swatches (e.g. `ground` + `ground-dark` or `ink (light)` + `ink (dark)`)
 * while preserving full names on standalone dark-only or light-only non-parenthetical tokens and
 * keeping unpaired `light-`/`dark-` prefixed colour names intact.
 */
export function groupSwatches(swatches: DesignSwatch[]): SwatchGroup[] {
  interface Bucket {
    baseLabel: string;
    hadParenTheme: boolean;
    entries: SwatchEntry[];
  }
  const buckets = new Map<string, Bucket>();
  for (const { entry, info } of entriesFromClassified(swatches)) {
    let bucket = buckets.get(info.baseKey);
    if (!bucket) {
      bucket = { baseLabel: info.baseLabel, hadParenTheme: info.hadParenTheme, entries: [] };
      buckets.set(info.baseKey, bucket);
    }
    if (!bucket.entries.some((e) => e.swatch.hex.toLowerCase() === entry.swatch.hex.toLowerCase() && e.variant === entry.variant)) {
      bucket.entries.push(entry);
    }
  }
  const variantOrder: Record<SwatchEntry['variant'], number> = { single: 0, light: 1, dark: 2 };
  return [...buckets.entries()].map(([key, bucket]) => {
    const entries = [...bucket.entries].sort((a, b) => variantOrder[a.variant] - variantOrder[b.variant]);
    const isSingle = entries.length === 1;
    const only = entries[0];
    const label = isSingle && only && !bucket.hadParenTheme ? only.swatch.name : bucket.baseLabel;
    return {
      key,
      label,
      cssVar: formatCssVar(label),
      entries,
    };
  });
}

/** Parses simple px/rem/em/unitless lengths into pixels; returns null for complex CSS expressions. */
export function parseCssLengthPx(value: string): number | null {
  const match = CSS_LEN_RE.exec(value.trim());
  if (!match?.[1]) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 0) return null;
  const unit = (match[2] ?? 'px').toLowerCase();
  return unit === 'rem' || unit === 'em' ? num * 16 : num;
}

/** Formats a WCAG contrast ratio cleanly (`17.3:1` for >=10, `5.15:1` for <10). */
export function formatContrastRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return '0.00:1';
  if (ratio >= 10) return `${ratio.toFixed(1)}:1`;
  // Avoid rounding a sub-threshold ratio up into a passing value label (e.g. 4.496 -> 4.50).
  const rounded = Number(ratio.toFixed(2));
  const crossedThreshold = (ratio < 3 && rounded >= 3) || (ratio < 4.5 && rounded >= 4.5) || (ratio < 7 && rounded >= 7);
  const shown = crossedThreshold ? Math.floor(ratio * 100) / 100 : rounded;
  return `${shown.toFixed(2)}:1`;
}

/** Concise graphite label for a WCAG grade (`<AA` for failing ratios). */
export function wcagGradeLabel(grade: WcagGrade): 'AAA' | 'AA' | 'AA Large' | '<AA' {
  return grade === 'Fail' ? '<AA' : grade;
}

function hasNonEmptyTokens(tokens: DesignTokens | undefined): tokens is DesignTokens {
  return (
    tokens !== undefined &&
    (tokens.colors.length > 0 || tokens.typography.length > 0 || tokens.spacing.length > 0 || tokens.rounded.length > 0)
  );
}

/** Returns structured tokens from DTCG `canon.tokens` first, falling back to `DESIGN.md` tokens or legacy swatches. */
export function canonTokensOf(canon: DesignCanon): DesignTokens | null {
  if (hasNonEmptyTokens(canon.tokens?.tokens)) return canon.tokens.tokens;
  if (hasNonEmptyTokens(canon.design?.tokens)) return canon.design.tokens;
  const swatches = canon.design?.swatches;
  if (swatches && swatches.length > 0) {
    return { colors: swatches, typography: [], spacing: [], rounded: [] };
  }
  return null;
}

/** Reports which source (`dtcg` or `design-md`) supplies active tokens in `canonTokensOf(canon)`. */
export function canonTokenSourceOf(canon: DesignCanon): CanonTokenSource | null {
  if (hasNonEmptyTokens(canon.tokens?.tokens)) {
    return { source: 'dtcg', path: canon.tokens.path };
  }
  if (hasNonEmptyTokens(canon.design?.tokens) || (canon.design?.swatches?.length ?? 0) > 0) {
    return { source: 'design-md', path: 'DESIGN.md' };
  }
  return null;
}

/** Lists only the Canon tabs that currently have content, in display order. */
export function canonTabsOf(canon: DesignCanon, briefs?: DesignStudyBrief[]): CanonTab[] {
  const tabs: CanonTab[] = [];
  if (canonTokensOf(canon) !== null) tabs.push('tokens');
  if (canon.kit !== undefined) tabs.push('kit');
  if ((canon.plates?.length ?? 0) > 0) tabs.push('plates');
  if (canon.design !== null) tabs.push('design');
  if (canon.product !== null) tabs.push('product');
  if (briefs && briefs.length > 0) tabs.push('brief');
  if (canon.references && canon.references.length > 0) tabs.push('refs');
  return tabs;
}

/** Returns true when at least one Canon tab has content to render. */
export function hasCanonContent(canon: DesignCanon, briefs?: DesignStudyBrief[]): boolean {
  return canonTabsOf(canon, briefs).length > 0;
}
