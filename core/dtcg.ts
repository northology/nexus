import type { DesignScaleToken, DesignSwatch, DesignTokens, DesignTypeToken } from './types.ts';

const MAX_DTCG_DEPTH = 16;
const MAX_DTCG_TOKENS_PER_KIND = 500;
const MAX_ALIAS_DEPTH = 12;
const MAX_DESC_LEN = 240;
const MAX_TOKEN_STR_LEN = 160;

/** Strictly valid 3-, 4-, 6-, or 8-digit CSS hex colour strings. */
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
/** Reject CSS control characters, comments, and dynamic URL/expression injections. */
const UNSAFE_CSS_VALUE = /[;{}<>\\\r\n\0]|\/\*|\*\/|url\s*\(|expression\s*\(|javascript\s*:/i;
/** W3C DTCG alias syntax: `{group.token}`. */
const ALIAS_RE = /^\{([^{}]+)\}$/;
/** Path segment heuristic routing `dimension` tokens into `rounded[]`. */
const ROUNDED_SEGMENT_RE = /^(?:radius|radii|rounded|corner)$|-radius$/i;

const DIMENSION_UNITS = new Set(['px', 'rem', 'em', '%']);
const SILENT_SKIP_TYPES = new Set([
  'shadow',
  'duration',
  'cubicBezier',
  'border',
  'gradient',
  'transition',
  'strokeStyle',
  'number',
  'fontFamily',
  'fontWeight',
]);

const COLOR_PREFIXES = new Set(['color', 'colors', 'semantic', 'primitive', 'primitives', 'modes', 'mode']);
const TYPOGRAPHY_PREFIXES = new Set(['typography', 'type', 'text', 'font', 'semantic', 'primitive', 'primitives']);
const SPACING_PREFIXES = new Set(['spacing', 'space', 'dimension', 'dimensions', 'semantic', 'primitive', 'primitives']);
const ROUNDED_PREFIXES = new Set(['radius', 'radii', 'rounded', 'corner', 'dimension', 'dimensions', 'semantic', 'primitive', 'primitives']);

interface RawTokenNode {
  path: string;
  segments: string[];
  rawValue: unknown;
  type: string | undefined;
  description: string | undefined;
  extensions: Record<string, unknown> | undefined;
}

type AliasResult =
  | { ok: true; value: unknown; type: string | undefined; aliasOf: string | undefined; visited: Set<string> }
  | { ok: false };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asSafeCssString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (UNSAFE_CSS_VALUE.test(value)) return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_TOKEN_STR_LEN) return undefined;
  return trimmed;
}

function asDescription(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > MAX_DESC_LEN ? trimmed.slice(0, MAX_DESC_LEN) : trimmed;
}

function asTypeName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function toHexByte(channel: number): string {
  const clamped = Math.min(1, Math.max(0, channel));
  return Math.round(clamped * 255).toString(16).padStart(2, '0');
}

function stripLeadingPrefixes(segments: string[], prefixes: ReadonlySet<string>): string {
  let start = 0;
  while (start < segments.length - 1 && prefixes.has(segments[start]!.toLowerCase())) {
    start += 1;
  }
  return segments.slice(start).join('-');
}

function colorDisplayParts(segments: string[]): { baseName: string; pathMode: 'light' | 'dark' | undefined } {
  let pathMode: 'light' | 'dark' | undefined;
  const nonMode: string[] = [];
  for (const seg of segments) {
    const low = seg.toLowerCase();
    if (low === 'light' || low === 'dark') {
      if (pathMode === undefined) pathMode = low;
    } else {
      nonMode.push(seg);
    }
  }
  if (nonMode.length === 0) {
    return { baseName: segments.join('-'), pathMode: undefined };
  }
  return { baseName: stripLeadingPrefixes(nonMode, COLOR_PREFIXES), pathMode };
}

function parseColorValue(value: unknown, sourcePath: string, tokenPath: string, problems?: string[]): string | undefined {
  if (typeof value === 'string') {
    if (!UNSAFE_CSS_VALUE.test(value)) {
      const trimmed = value.trim();
      if (HEX_COLOR.test(trimmed)) return trimmed;
    }
    problems?.push(`${sourcePath}: token "${tokenPath}" has invalid color value`);
    return undefined;
  }

  if (!isPlainObject(value)) {
    problems?.push(`${sourcePath}: token "${tokenPath}" has invalid color value`);
    return undefined;
  }

  let alpha: number | undefined;
  if (value['alpha'] !== undefined) {
    if (typeof value['alpha'] !== 'number' || !Number.isFinite(value['alpha'])) {
      problems?.push(`${sourcePath}: token "${tokenPath}" has invalid color alpha`);
      return undefined;
    }
    alpha = Math.min(1, Math.max(0, value['alpha']));
  }

  if (value['hex'] !== undefined) {
    if (typeof value['hex'] === 'string' && !UNSAFE_CSS_VALUE.test(value['hex'])) {
      const hex = value['hex'].trim();
      if (HEX_COLOR.test(hex)) {
        if (alpha !== undefined && alpha < 1 && hex.length === 7) {
          return `${hex}${toHexByte(alpha)}`;
        }
        return hex;
      }
    }
    problems?.push(`${sourcePath}: token "${tokenPath}" has invalid structured color hex`);
    return undefined;
  }

  const space = typeof value['colorSpace'] === 'string' ? value['colorSpace'].trim().toLowerCase() : '';
  if (space !== 'srgb') {
    problems?.push(`${sourcePath}: token "${tokenPath}" uses unsupported colorSpace "${space || 'unknown'}" without hex fallback`);
    return undefined;
  }

  const comps = value['components'];
  if (!Array.isArray(comps) || comps.length !== 3) {
    problems?.push(`${sourcePath}: token "${tokenPath}" has malformed sRGB components`);
    return undefined;
  }
  for (const c of comps) {
    if (typeof c !== 'number' || !Number.isFinite(c)) {
      problems?.push(`${sourcePath}: token "${tokenPath}" has non-finite sRGB component`);
      return undefined;
    }
  }
  const [r, g, b] = comps as [number, number, number];
  const base = `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
  return alpha !== undefined && alpha < 1 ? `${base}${toHexByte(alpha)}` : base;
}

function parseDimensionValue(value: unknown, sourcePath: string, tokenPath: string, problems?: string[]): string | undefined {
  if (typeof value === 'string') {
    const safe = asSafeCssString(value);
    if (safe !== undefined) return safe;
    problems?.push(`${sourcePath}: token "${tokenPath}" has invalid or unsafe dimension value`);
    return undefined;
  }
  if (isPlainObject(value)) {
    const num = value['value'];
    const unit = value['unit'];
    if (typeof num === 'number' && Number.isFinite(num) && typeof unit === 'string' && DIMENSION_UNITS.has(unit)) {
      return `${num}${unit}`;
    }
  }
  problems?.push(`${sourcePath}: token "${tokenPath}" has invalid dimension value`);
  return undefined;
}

function findModeEntry(modes: Record<string, unknown>, target: 'light' | 'dark'): unknown {
  if (Object.prototype.hasOwnProperty.call(modes, target)) return modes[target];
  for (const [k, v] of Object.entries(modes)) {
    if (k.toLowerCase() === target) return v;
  }
  return undefined;
}

function getExtensionModes(extensions: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!extensions) return undefined;
  if (isPlainObject(extensions['modes'])) return extensions['modes'];
  if (isPlainObject(extensions['com.nexus.modes'])) return extensions['com.nexus.modes'];
  return undefined;
}

/**
 * Parses a W3C DTCG 2025.10 JSON token tree into `DesignTokens` with pure JS/Node logic.
 * Resolves `{alias}` chains with cycle detection and bounded depth, rejects unsafe CSS values,
 * pairs Theme x Mode color swatches, and skips unsupported DTCG types without false problems.
 */
export function parseDtcgTokens(raw: unknown, sourcePath: string, problems?: string[]): DesignTokens | undefined {
  if (!isPlainObject(raw)) {
    problems?.push(`${sourcePath}: DTCG tokens file must be a JSON object`);
    return undefined;
  }

  const tokenMap = new Map<string, RawTokenNode>();
  const tokenList: RawTokenNode[] = [];

  const walk = (group: Record<string, unknown>, segments: string[], inheritedType: string | undefined): void => {
    const groupType = asTypeName(group['$type']) ?? inheritedType;
    const keys = Object.keys(group).sort();
    let depthReported = false;

    for (const key of keys) {
      if (!key || key.startsWith('$')) continue;
      const child = group[key];
      if (!isPlainObject(child)) continue;

      const nextSegments = [...segments, key];
      const dotPath = nextSegments.join('.');
      if (nextSegments.length > MAX_DTCG_DEPTH) {
        if (!depthReported) {
          problems?.push(`${sourcePath}: group "${segments.join('.')}" exceeds max nesting depth (${MAX_DTCG_DEPTH})`);
          depthReported = true;
        }
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(child, '$value')) {
        const node: RawTokenNode = {
          path: dotPath,
          segments: nextSegments,
          rawValue: child['$value'],
          type: asTypeName(child['$type']) ?? groupType,
          description: asDescription(child['$description']),
          extensions: isPlainObject(child['$extensions']) ? child['$extensions'] : undefined,
        };
        tokenMap.set(dotPath, node);
        tokenList.push(node);
      } else {
        walk(child, nextSegments, groupType);
      }
    }
  };

  walk(raw, [], undefined);

  const resolveAlias = (
    rawVal: unknown,
    ownerPath: string,
    initialType: string | undefined,
    initialVisiting?: ReadonlySet<string>,
  ): AliasResult => {
    let currentVal: unknown = rawVal;
    let currentType = initialType;
    let immediateAlias: string | undefined;
    let hops = 0;
    const visiting = new Set<string>(initialVisiting ?? [ownerPath]);

    while (typeof currentVal === 'string') {
      const match = ALIAS_RE.exec(currentVal);
      if (!match) break;
      const refPath = match[1]!;
      if (immediateAlias === undefined) immediateAlias = refPath;

      if (visiting.has(refPath)) {
        problems?.push(`${sourcePath}: token "${ownerPath}" has circular alias "{${refPath}}"`);
        return { ok: false };
      }
      hops += 1;
      if (hops > MAX_ALIAS_DEPTH) {
        problems?.push(`${sourcePath}: token "${ownerPath}" exceeds max alias depth (${MAX_ALIAS_DEPTH})`);
        return { ok: false };
      }
      const target = tokenMap.get(refPath);
      if (!target) {
        problems?.push(`${sourcePath}: token "${ownerPath}" references unknown alias "{${refPath}}"`);
        return { ok: false };
      }
      visiting.add(refPath);
      currentVal = target.rawValue;
      if (currentType === undefined && target.type !== undefined) {
        currentType = target.type;
      }
    }

    return { ok: true, value: currentVal, type: currentType, aliasOf: immediateAlias, visited: visiting };
  };

  const colors: DesignSwatch[] = [];
  const typography: DesignTypeToken[] = [];
  const spacing: DesignScaleToken[] = [];
  const rounded: DesignScaleToken[] = [];
  const cappedKinds = new Set<string>();

  const pushColor = (swatch: DesignSwatch): void => {
    if (colors.length >= MAX_DTCG_TOKENS_PER_KIND) {
      if (!cappedKinds.has('color')) {
        problems?.push(`${sourcePath}: color tokens capped at ${MAX_DTCG_TOKENS_PER_KIND}`);
        cappedKinds.add('color');
      }
      return;
    }
    colors.push(swatch);
  };

  const pushTypography = (token: DesignTypeToken): void => {
    if (typography.length >= MAX_DTCG_TOKENS_PER_KIND) {
      if (!cappedKinds.has('typography')) {
        problems?.push(`${sourcePath}: typography tokens capped at ${MAX_DTCG_TOKENS_PER_KIND}`);
        cappedKinds.add('typography');
      }
      return;
    }
    typography.push(token);
  };

  const pushScale = (kind: 'spacing' | 'rounded', token: DesignScaleToken): void => {
    const arr = kind === 'rounded' ? rounded : spacing;
    if (arr.length >= MAX_DTCG_TOKENS_PER_KIND) {
      if (!cappedKinds.has(kind)) {
        problems?.push(`${sourcePath}: ${kind} tokens capped at ${MAX_DTCG_TOKENS_PER_KIND}`);
        cappedKinds.add(kind);
      }
      return;
    }
    arr.push(token);
  };

  const makeSwatch = (
    name: string,
    hex: string,
    node: RawTokenNode,
    aliasOf: string | undefined,
  ): DesignSwatch => ({
    name,
    hex,
    tokenPath: node.path,
    ...(aliasOf !== undefined ? { aliasOf } : {}),
    ...(node.description !== undefined ? { description: node.description } : {}),
  });

  for (const node of tokenList) {
    if (node.type !== undefined && SILENT_SKIP_TYPES.has(node.type)) continue;
    if (node.type !== undefined && node.type !== 'color' && node.type !== 'typography' && node.type !== 'dimension') {
      continue;
    }

    const resolved = resolveAlias(node.rawValue, node.path, node.type);
    if (!resolved.ok) continue;

    const effectiveType = resolved.type;
    if (effectiveType === undefined || SILENT_SKIP_TYPES.has(effectiveType)) continue;

    if (effectiveType === 'color') {
      const baseHex = parseColorValue(resolved.value, sourcePath, node.path, problems);
      if (baseHex === undefined) continue;

      const { baseName, pathMode } = colorDisplayParts(node.segments);
      const extModes = getExtensionModes(node.extensions);
      const rawLight = extModes ? findModeEntry(extModes, 'light') : undefined;
      const rawDark = extModes ? findModeEntry(extModes, 'dark') : undefined;

      if (rawLight !== undefined || rawDark !== undefined) {
        let lightSwatch: DesignSwatch | undefined;
        let darkSwatch: DesignSwatch | undefined;

        if (rawLight !== undefined) {
          const lightRes = resolveAlias(rawLight, node.path, 'color', new Set([node.path]));
          if (lightRes.ok) {
            const hex = parseColorValue(lightRes.value, sourcePath, `${node.path} (light)`, problems);
            if (hex !== undefined) {
              lightSwatch = makeSwatch(`${baseName} (light)`, hex, node, lightRes.aliasOf);
            }
          }
        }

        if (rawDark !== undefined) {
          const darkRes = resolveAlias(rawDark, node.path, 'color', new Set([node.path]));
          if (darkRes.ok) {
            const hex = parseColorValue(darkRes.value, sourcePath, `${node.path} (dark)`, problems);
            if (hex !== undefined) {
              darkSwatch = makeSwatch(`${baseName} (dark)`, hex, node, darkRes.aliasOf);
            }
          }
        }

        if (rawLight !== undefined && rawDark !== undefined) {
          if (lightSwatch) pushColor(lightSwatch);
          if (darkSwatch) pushColor(darkSwatch);
        } else if (rawDark !== undefined) {
          if (!darkSwatch || baseHex.toLowerCase() !== darkSwatch.hex.toLowerCase()) {
            pushColor(makeSwatch(`${baseName} (light)`, baseHex, node, resolved.aliasOf));
          }
          if (darkSwatch) pushColor(darkSwatch);
        } else {
          if (lightSwatch) pushColor(lightSwatch);
          if (lightSwatch && baseHex.toLowerCase() !== lightSwatch.hex.toLowerCase()) {
            pushColor(makeSwatch(`${baseName} (dark)`, baseHex, node, resolved.aliasOf));
          } else if (!lightSwatch) {
            const fallbackName = pathMode ? `${baseName} (${pathMode})` : baseName;
            pushColor(makeSwatch(fallbackName, baseHex, node, resolved.aliasOf));
          }
        }
      } else {
        const displayName = pathMode ? `${baseName} (${pathMode})` : baseName;
        pushColor(makeSwatch(displayName, baseHex, node, resolved.aliasOf));
      }
      continue;
    }

    if (effectiveType === 'typography') {
      if (!isPlainObject(resolved.value)) {
        problems?.push(`${sourcePath}: token "${node.path}" has invalid typography value`);
        continue;
      }
      const rec = resolved.value;

      const resolveField = (rawField: unknown): { ok: true; value: unknown } | { ok: false } => {
        const res = resolveAlias(rawField, node.path, undefined, resolved.visited);
        return res.ok ? { ok: true, value: res.value } : { ok: false };
      };

      let fontFamily: string | undefined;
      if (rec['fontFamily'] !== undefined) {
        const f = resolveField(rec['fontFamily']);
        if (f.ok) {
          if (typeof f.value === 'string') {
            const safe = asSafeCssString(f.value);
            if (safe !== undefined) fontFamily = safe;
            else problems?.push(`${sourcePath}: token "${node.path}" has invalid or unsafe fontFamily`);
          } else if (Array.isArray(f.value) && f.value.length > 0) {
            const parts: string[] = [];
            let valid = true;
            for (const item of f.value) {
              const safe = asSafeCssString(item);
              if (safe === undefined) {
                valid = false;
                break;
              }
              parts.push(safe);
            }
            const joined = valid ? parts.join(', ') : '';
            if (valid && joined.length <= MAX_TOKEN_STR_LEN) fontFamily = joined;
            else problems?.push(`${sourcePath}: token "${node.path}" has invalid or unsafe fontFamily`);
          } else {
            problems?.push(`${sourcePath}: token "${node.path}" has invalid or unsafe fontFamily`);
          }
        }
      }

      const parseTypoDimension = (fieldName: 'fontSize' | 'letterSpacing'): string | undefined => {
        if (rec[fieldName] === undefined) return undefined;
        const f = resolveField(rec[fieldName]);
        if (!f.ok) return undefined;
        return parseDimensionValue(f.value, sourcePath, `${node.path}.${fieldName}`, problems);
      };

      const parseTypoStrOrNum = (fieldName: 'fontWeight' | 'lineHeight'): string | number | undefined => {
        if (rec[fieldName] === undefined) return undefined;
        const f = resolveField(rec[fieldName]);
        if (!f.ok) return undefined;
        if (typeof f.value === 'number') {
          if (Number.isFinite(f.value)) return f.value;
          problems?.push(`${sourcePath}: token "${node.path}" has non-finite ${fieldName}`);
          return undefined;
        }
        const safe = asSafeCssString(f.value);
        if (safe !== undefined) return safe;
        problems?.push(`${sourcePath}: token "${node.path}" has invalid or unsafe ${fieldName}`);
        return undefined;
      };

      const fontSize = parseTypoDimension('fontSize');
      const fontWeight = parseTypoStrOrNum('fontWeight');
      const lineHeight = parseTypoStrOrNum('lineHeight');
      const letterSpacing = parseTypoDimension('letterSpacing');

      if (!fontFamily && !fontSize && fontWeight === undefined && lineHeight === undefined && !letterSpacing) {
        continue;
      }

      pushTypography({
        name: stripLeadingPrefixes(node.segments, TYPOGRAPHY_PREFIXES),
        ...(fontFamily !== undefined ? { fontFamily } : {}),
        ...(fontSize !== undefined ? { fontSize } : {}),
        ...(fontWeight !== undefined ? { fontWeight } : {}),
        ...(lineHeight !== undefined ? { lineHeight } : {}),
        ...(letterSpacing !== undefined ? { letterSpacing } : {}),
        tokenPath: node.path,
        ...(resolved.aliasOf !== undefined ? { aliasOf: resolved.aliasOf } : {}),
        ...(node.description !== undefined ? { description: node.description } : {}),
      });
      continue;
    }

    if (effectiveType === 'dimension') {
      const dim = parseDimensionValue(resolved.value, sourcePath, node.path, problems);
      if (dim === undefined) continue;
      const isRounded = node.segments.some((seg) => ROUNDED_SEGMENT_RE.test(seg));
      const kind = isRounded ? 'rounded' : 'spacing';
      const name = stripLeadingPrefixes(node.segments, isRounded ? ROUNDED_PREFIXES : SPACING_PREFIXES);
      pushScale(kind, {
        name,
        value: dim,
        tokenPath: node.path,
        ...(resolved.aliasOf !== undefined ? { aliasOf: resolved.aliasOf } : {}),
        ...(node.description !== undefined ? { description: node.description } : {}),
      });
    }
  }

  if (colors.length === 0 && typography.length === 0 && spacing.length === 0 && rounded.length === 0) {
    return undefined;
  }

  return {
    colors,
    typography,
    spacing,
    rounded,
    source: 'dtcg',
    sourcePath,
  };
}
