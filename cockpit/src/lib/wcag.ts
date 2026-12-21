import type { DesignSwatch } from '../../../core/types.ts';
import type { MarkKind } from './marks.ts';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Rgba extends Rgb {
  a: number;
}

export type WcagGrade = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export interface ContrastRow {
  fg: DesignSwatch;
  bg: DesignSwatch;
  ratio: number;
  grade: WcagGrade;
  mark: MarkKind;
}

export interface ClassifiedSwatch {
  swatch: DesignSwatch;
  affinity: 'light' | 'dark' | 'neutral';
  baseLabel: string;
  baseKey: string;
  hadParenTheme: boolean;
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const PAREN_THEME_RE = /\s*\((light|dark)\)\s*$/i;
const SUFFIX_THEME_RE = /[-_\s]+(light|dark)$/i;
const PREFIX_THEME_RE = /^(light|dark)[-_\s]+/i;
const OPAQUE_WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const OPAQUE_DARK: Rgba = { r: 0x14, g: 0x14, b: 0x14, a: 1 };

/** Returns the default opaque backdrop colour used for compositing translucent swatches in a theme. */
export function themeBackdrop(theme: 'light' | 'dark'): Rgba {
  return theme === 'dark' ? { ...OPAQUE_DARK } : { ...OPAQUE_WHITE };
}

/** Parses 3-, 4-, 6-, or 8-digit CSS hex colour strings (requiring leading `#`). */
export function parseHexRgba(hex: string): Rgba | null {
  const match = HEX_RE.exec(hex.trim());
  if (!match?.[1]) return null;
  const raw = match[1];
  const expand = (s: string) => s.split('').map((c) => c + c).join('');
  const full = raw.length <= 4 ? expand(raw) : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

/** Alpha-composites foreground over background using Porter-Duff source-over. */
export function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  if (fg.a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  if (bg.a >= 1) {
    const inv = 1 - fg.a;
    return {
      r: fg.a * fg.r + inv * bg.r,
      g: fg.a * fg.g + inv * bg.g,
      b: fg.a * fg.b + inv * bg.b,
      a: 1,
    };
  }
  const outA = fg.a + bg.a * (1 - fg.a);
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const inv = 1 - fg.a;
  return {
    r: (fg.r * fg.a + bg.r * bg.a * inv) / outA,
    g: (fg.g * fg.a + bg.g * bg.a * inv) / outA,
    b: (fg.b * fg.a + bg.b * bg.a * inv) / outA,
    a: outA,
  };
}

function lineariseChannel(value: number): number {
  const c = Math.min(255, Math.max(0, value)) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Computes WCAG 2.1 relative luminance using the 0.04045 sRGB linearisation threshold. */
export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * lineariseChannel(rgb.r) + 0.7152 * lineariseChannel(rgb.g) + 0.0722 * lineariseChannel(rgb.b);
}

/** Returns the WCAG 2.1 contrast ratio between two hex colours, compositing alpha over `backdrop` first. */
export function contrastRatio(fgHex: string, bgHex: string, backdrop: Rgba = OPAQUE_WHITE): number {
  const fg = parseHexRgba(fgHex);
  const bg = parseHexRgba(bgHex);
  if (!fg || !bg) return 0;
  const effectiveBg = bg.a < 1 ? compositeOver(bg, backdrop) : bg;
  const effectiveFg = compositeOver(fg, effectiveBg);
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(effectiveBg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function wcagGrade(ratio: number): WcagGrade {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

/** Line-form mark mapping strictly without signal red (DESIGN.md). */
export function wcagMark(grade: WcagGrade): MarkKind {
  if (grade === 'AAA' || grade === 'AA') return 'solid';
  if (grade === 'AA Large') return 'half';
  return 'dashed';
}

/**
 * Classifies swatches as light, dark, or neutral using palette context:
 * - Parentheticals `(light)` / `(dark)` and explicit suffixes `-light` / `_light` / `-dark` / `_dark` always classify.
 * - Prefixes `^(light|dark)[-_ ]` classify only when a matching neutral base or opposite-theme counterpart exists.
 */
export function classifySwatches(swatches: readonly DesignSwatch[]): ClassifiedSwatch[] {
  type Parsed =
    | { swatch: DesignSwatch; kind: 'explicit'; affinity: 'light' | 'dark'; baseLabel: string; baseKey: string; hadParenTheme: boolean }
    | { swatch: DesignSwatch; kind: 'prefix'; tag: 'light' | 'dark'; baseLabel: string; baseKey: string }
    | { swatch: DesignSwatch; kind: 'neutral'; baseLabel: string; baseKey: string };

  const neutralBases = new Set<string>();
  const themedByBase = new Map<string, Set<'light' | 'dark'>>();
  const recordTheme = (baseKey: string, tag: 'light' | 'dark') => {
    let set = themedByBase.get(baseKey);
    if (!set) {
      set = new Set();
      themedByBase.set(baseKey, set);
    }
    set.add(tag);
  };

  const parsed: Parsed[] = swatches.map((swatch) => {
    const trimmed = swatch.name.trim();
    const paren = PAREN_THEME_RE.exec(trimmed);
    if (paren?.[1]) {
      const affinity = paren[1].toLowerCase() === 'dark' ? 'dark' : 'light';
      const baseLabel = trimmed.slice(0, paren.index).trim() || trimmed;
      const baseKey = baseLabel.toLowerCase();
      recordTheme(baseKey, affinity);
      return { swatch, kind: 'explicit', affinity, baseLabel, baseKey, hadParenTheme: true };
    }
    const suffix = SUFFIX_THEME_RE.exec(trimmed);
    if (suffix?.[1]) {
      const affinity = suffix[1].toLowerCase() === 'dark' ? 'dark' : 'light';
      const baseLabel = trimmed.slice(0, suffix.index).trim() || trimmed;
      const baseKey = baseLabel.toLowerCase();
      recordTheme(baseKey, affinity);
      return { swatch, kind: 'explicit', affinity, baseLabel, baseKey, hadParenTheme: false };
    }
    const prefix = PREFIX_THEME_RE.exec(trimmed);
    if (prefix?.[1]) {
      const tag = prefix[1].toLowerCase() === 'dark' ? 'dark' : 'light';
      const baseLabel = trimmed.slice(prefix[0].length).trim() || trimmed;
      const baseKey = baseLabel.toLowerCase();
      return { swatch, kind: 'prefix', tag, baseLabel, baseKey };
    }
    const baseKey = trimmed.toLowerCase();
    neutralBases.add(baseKey);
    return { swatch, kind: 'neutral', baseLabel: trimmed, baseKey };
  });

  // Collect tentative prefix tags separately so identical prefixes never confirm themselves.
  const prefixTagsByBase = new Map<string, Set<'light' | 'dark'>>();
  for (const item of parsed) {
    if (item.kind !== 'prefix') continue;
    let set = prefixTagsByBase.get(item.baseKey);
    if (!set) {
      set = new Set();
      prefixTagsByBase.set(item.baseKey, set);
    }
    set.add(item.tag);
  }

  return parsed.map((item): ClassifiedSwatch => {
    if (item.kind === 'explicit') {
      return {
        swatch: item.swatch,
        affinity: item.affinity,
        baseLabel: item.baseLabel,
        baseKey: item.baseKey,
        hadParenTheme: item.hadParenTheme,
      };
    }
    if (item.kind === 'prefix') {
      const opposite: 'light' | 'dark' = item.tag === 'dark' ? 'light' : 'dark';
      const hasCounterpart =
        neutralBases.has(item.baseKey) ||
        themedByBase.get(item.baseKey)?.has(opposite) === true ||
        prefixTagsByBase.get(item.baseKey)?.has(opposite) === true;
      if (hasCounterpart) {
        return {
          swatch: item.swatch,
          affinity: item.tag,
          baseLabel: item.baseLabel,
          baseKey: item.baseKey,
          hadParenTheme: false,
        };
      }
      const trimmed = item.swatch.name.trim();
      return {
        swatch: item.swatch,
        affinity: 'neutral',
        baseLabel: trimmed,
        baseKey: trimmed.toLowerCase(),
        hadParenTheme: false,
      };
    }
    return {
      swatch: item.swatch,
      affinity: 'neutral',
      baseLabel: item.baseLabel,
      baseKey: item.baseKey,
      hadParenTheme: false,
    };
  });
}

/**
 * Pairs foreground tokens against `ground` and `sheet` for the requested theme,
 * falling back to `#FFFFFF` (light) or `#141414` (dark) when neither background is labelled.
 */
export function buildContrastMatrix(swatches: DesignSwatch[], theme: 'light' | 'dark'): ContrastRow[] {
  const valid = swatches.filter((s) => parseHexRgba(s.hex) !== null);
  const classified = classifySwatches(valid);
  const backdrop = themeBackdrop(theme);

  const themedBases = new Set(classified.filter((c) => c.affinity === theme).map((c) => c.baseKey));
  const selected = classified.filter((c) => c.affinity === theme || (c.affinity === 'neutral' && !themedBases.has(c.baseKey)));

  const ground = selected.find((c) => /^(?:ground|background|bg)$/.test(c.baseKey))?.swatch;
  const sheet = selected.find((c) => /^(?:sheet|surface)$/.test(c.baseKey))?.swatch;
  const bgSet = new Set<DesignSwatch>();
  const bgs: DesignSwatch[] = [];
  if (ground) {
    bgs.push(ground);
    bgSet.add(ground);
  }
  if (sheet && !bgSet.has(sheet)) {
    bgs.push(sheet);
    bgSet.add(sheet);
  }
  if (bgs.length === 0) {
    bgs.push({ name: 'ground', hex: theme === 'dark' ? '#141414' : '#FFFFFF' });
  }

  const rows: ContrastRow[] = [];
  for (const { swatch: fg } of selected) {
    if (bgSet.has(fg)) continue;
    for (const bg of bgs) {
      const ratio = contrastRatio(fg.hex, bg.hex, backdrop);
      const grade = wcagGrade(ratio);
      rows.push({ fg, bg, ratio, grade, mark: wcagMark(grade) });
    }
  }
  return rows;
}
