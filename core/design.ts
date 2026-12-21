import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { CONFIG_FILE, isUnsafeRepoRelPath, readConfig, type NexusConfig } from './config.ts';
import { listPendingDesignFeedback } from './design-feedback.ts';
import { fold, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { assertReadableName } from './names.ts';
import { stripBom } from './store.ts';
import type {
  DesignCanon,
  DesignCanonDoc,
  DesignCanonRef,
  DesignMeta,
  DesignResponse,
  DesignScaleToken,
  DesignStudy,
  DesignStudyBrief,
  DesignStudyFile,
  DesignSwatch,
  DesignTokens,
  DesignTypeToken,
  DesignViewportPreset,
} from './types.ts';
import { readFrontmatter } from './vault/frontmatter.ts';

export type {
  DesignCanon,
  DesignCanonDoc,
  DesignCanonRef,
  DesignMeta,
  DesignResponse,
  DesignScaleToken,
  DesignStudy,
  DesignStudyBrief,
  DesignStudyFile,
  DesignSwatch,
  DesignTokens,
  DesignTypeToken,
  DesignViewportPreset,
};

export const DESIGN_DIR = ['.scratch', 'design'] as const;

const MAX_CANON_BYTES = 512 * 1024;
const MAX_PRESETS = 4;
const PRESET_MIN = 240;
const PRESET_MAX = 3840;
const MAX_LABEL_LEN = 24;
const MAX_REF_FILES = 24;
const MAX_TOKEN_STR_LEN = 160;
const THUMB_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
/** Strictly valid 3-, 4-, 6-, or 8-digit CSS hex colour strings. */
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
/** CSS custom-property fallback scanner for DESIGN.md files without a YAML `colors:` block. */
const CSS_HEX_TOKEN = /(?<![a-zA-Z0-9_-])--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]+)(?=\s*(?:;|}|\/\*|`|$))/gm;
/** Reject CSS control characters, comments, and dynamic URL/expression injections in parsed token strings. */
const UNSAFE_CSS_VALUE = /[;{}<>\\\r\n\0]|\/\*|\*\/|url\s*\(|expression\s*\(|javascript\s*:/i;

function bodyText(raw: string): string {
  const fm = readFrontmatter(raw);
  return fm.data !== null ? fm.body.join('\n').trimStart() : stripBom(raw);
}

function asSafeTokenString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_TOKEN_STR_LEN || UNSAFE_CSS_VALUE.test(trimmed)) return undefined;
  return trimmed;
}

function asSafeTokenStringOrNumber(value: unknown): string | number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  return asSafeTokenString(value);
}

function isReadableSlug(name: string): boolean {
  try {
    assertReadableName(name, 'design study name');
    return true;
  } catch {
    return false;
  }
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parseMeta(raw: Record<string, unknown>): DesignMeta | undefined {
  const track = raw['track'] === 'ui' || raw['track'] === 'viz' ? raw['track'] : undefined;
  const idiom = asNonEmptyString(raw['idiom']);
  const task = asNonEmptyString(raw['task']);
  const rawN = raw['n'];
  const n = typeof rawN === 'number' && Number.isFinite(rawN) ? rawN : asNonEmptyString(rawN);
  const source = asNonEmptyString(raw['source']);
  if (!track && !idiom && !task && n === undefined && !source) return undefined;
  return {
    ...(track ? { track } : {}),
    ...(idiom ? { idiom } : {}),
    ...(task ? { task } : {}),
    ...(n !== undefined ? { n } : {}),
    ...(source ? { source } : {}),
  };
}

interface ParsedStudyManifest {
  title?: string;
  track?: 'ui' | 'viz';
  meta?: DesignMeta;
  presets: DesignViewportPreset[];
  pages: Map<string, { label?: string; meta?: DesignMeta; thumb?: string }>;
  modified: string;
}

function parsePresets(slug: string, rawPresets: unknown, problems: string[]): DesignViewportPreset[] {
  if (rawPresets === undefined) return [];
  if (!Array.isArray(rawPresets)) {
    problems.push(`.scratch/design/${slug}/study.json: presets must be an array`);
    return [];
  }
  const out: DesignViewportPreset[] = [];
  rawPresets.forEach((entry, i) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      problems.push(`.scratch/design/${slug}/study.json: presets[${i}] must be an object`);
      return;
    }
    const rec = entry as Record<string, unknown>;
    const label = typeof rec['label'] === 'string' ? rec['label'].trim() : '';
    const width = rec['width'];
    const height = rec['height'];
    if (!label || label.length > MAX_LABEL_LEN) {
      problems.push(`.scratch/design/${slug}/study.json: presets[${i}].label must be 1-${MAX_LABEL_LEN} characters`);
      return;
    }
    if (typeof width !== 'number' || !Number.isInteger(width) || width < PRESET_MIN || width > PRESET_MAX) {
      problems.push(`.scratch/design/${slug}/study.json: presets[${i}].width must be an integer in ${PRESET_MIN}..${PRESET_MAX}`);
      return;
    }
    if (typeof height !== 'number' || !Number.isInteger(height) || height < PRESET_MIN || height > PRESET_MAX) {
      problems.push(`.scratch/design/${slug}/study.json: presets[${i}].height must be an integer in ${PRESET_MIN}..${PRESET_MAX}`);
      return;
    }
    if (out.length >= MAX_PRESETS) {
      problems.push(`.scratch/design/${slug}/study.json: presets[${i}] ignored (max ${MAX_PRESETS} custom presets)`);
      return;
    }
    out.push({ label, width, height });
  });
  return out;
}

function parseThumb(
  root: string,
  slug: string,
  slugDir: string,
  realSlug: string,
  pageKey: string,
  rawThumb: unknown,
  problems: string[],
): string | undefined {
  if (rawThumb === undefined) return undefined;
  if (typeof rawThumb !== 'string' || !rawThumb.trim()) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb must be a non-empty string`);
    return undefined;
  }
  const trimmed = rawThumb.trim();
  const norm = trimmed.replace(/\\/g, '/').replace(/^\.\//, '');
  if (!norm || isUnsafeRepoRelPath(trimmed) || isUnsafeRepoRelPath(norm)) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${trimmed}) must stay inside .scratch/design/${slug}`);
    return undefined;
  }
  if (!THUMB_EXTS.has(extname(norm).toLowerCase())) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}) must use .png, .jpg, .jpeg, .webp, or .svg`);
    return undefined;
  }
  const absThumb = resolve(slugDir, norm);
  if (!isInside(resolve(slugDir), absThumb)) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}) leads outside .scratch/design/${slug}`);
    return undefined;
  }
  const refusal = linkRefusal(root, absThumb);
  if (refusal !== null) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}): ${refusalText(refusal)}`);
    return undefined;
  }
  if (!existsSync(absThumb)) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}) does not exist`);
    return undefined;
  }
  let realThumb: string;
  let st;
  try {
    realThumb = realpathSync.native(absThumb);
    st = statSync(realThumb);
  } catch (e) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}): ${(e as Error).message}`);
    return undefined;
  }
  if (!st.isFile() || !isInside(realSlug, realThumb)) {
    problems.push(`.scratch/design/${slug}/study.json: pages.${pageKey}.thumb (${norm}) leads outside .scratch/design/${slug}`);
    return undefined;
  }
  return relative(realSlug, realThumb).replace(/\\/g, '/');
}

function readStudyManifest(root: string, slug: string, slugDir: string, realSlug: string, problems: string[]): ParsedStudyManifest | null {
  const file = join(slugDir, 'study.json');
  const refusal = linkRefusal(root, file);
  if (refusal !== null) {
    problems.push(`.scratch/design/${slug}/study.json: ${refusalText(refusal)}`);
    return null;
  }
  if (!existsSync(file)) return null;
  let realFile: string;
  let st;
  try {
    realFile = realpathSync.native(file);
    st = statSync(realFile);
  } catch (e) {
    problems.push(`.scratch/design/${slug}/study.json: ${(e as Error).message}`);
    return null;
  }
  if (!st.isFile()) return null;
  if (!isInside(realSlug, realFile)) {
    problems.push(`.scratch/design/${slug}/study.json: leads outside .scratch/design/${slug}`);
    return null;
  }
  if (st.size > MAX_CANON_BYTES) {
    problems.push(`.scratch/design/${slug}/study.json: exceeds ${MAX_CANON_BYTES} byte read limit`);
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripBom(readFileSync(realFile, 'utf8')));
  } catch (e) {
    problems.push(`.scratch/design/${slug}/study.json: ${(e as Error).message}`);
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    problems.push(`.scratch/design/${slug}/study.json: manifest must be a JSON object`);
    return null;
  }
  const obj = parsed as Record<string, unknown>;
  const title = asNonEmptyString(obj['title']);
  const track = obj['track'] === 'ui' || obj['track'] === 'viz' ? obj['track'] : undefined;
  const meta = parseMeta(obj);
  const presets = parsePresets(slug, obj['presets'], problems);
  const pages = new Map<string, { label?: string; meta?: DesignMeta; thumb?: string }>();
  const rawPages = obj['pages'];
  if (typeof rawPages === 'object' && rawPages !== null && !Array.isArray(rawPages)) {
    for (const [key, val] of Object.entries(rawPages as Record<string, unknown>)) {
      if (typeof val !== 'object' || val === null || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const normKey = key.replace(/\\/g, '/').replace(/^\.\//, '');
      const label = asNonEmptyString(rec['label']);
      const pageMeta = parseMeta(rec);
      const thumb = parseThumb(root, slug, slugDir, realSlug, normKey, rec['thumb'], problems);
      pages.set(normKey, {
        ...(label ? { label } : {}),
        ...(pageMeta ? { meta: pageMeta } : {}),
        ...(thumb ? { thumb } : {}),
      });
    }
  }
  return {
    ...(title ? { title } : {}),
    ...(track ? { track } : {}),
    ...(meta ? { meta } : {}),
    presets,
    pages,
    modified: st.mtime.toISOString(),
  };
}

/**
 * Lists standalone design studies under `.scratch/design/<slug>/`, collecting `.html` files strictly inside each slug
 * and reading optional `study.json` metadata. Never creates `.scratch/design/` and refuses links that leave the slug or repo.
 */
export function listDesignStudies(root: string): { studies: DesignStudy[]; problems: string[] } {
  const designRoot = resolve(root, ...DESIGN_DIR);
  const problems: string[] = [];
  const rootRefusal = linkRefusal(root, designRoot);
  if (rootRefusal !== null) {
    problems.push(`.scratch/design: ${refusalText(rootRefusal)}`);
    return { studies: [], problems };
  }
  if (!existsSync(designRoot)) return { studies: [], problems };
  let realDesignRoot: string;
  let realRoot: string;
  try {
    if (!statSync(designRoot).isDirectory()) return { studies: [], problems };
    realDesignRoot = realpathSync.native(designRoot);
    realRoot = realpathSync.native(root);
  } catch (e) {
    problems.push(`.scratch/design: ${(e as Error).message}`);
    return { studies: [], problems };
  }
  if (!isInside(realRoot, realDesignRoot)) {
    problems.push('.scratch/design: leads outside the repository');
    return { studies: [], problems };
  }

  let slugEntries;
  try {
    slugEntries = readdirSync(designRoot, { withFileTypes: true });
  } catch (e) {
    problems.push(`.scratch/design: ${(e as Error).message}`);
    return { studies: [], problems };
  }

  const pendingPins = new Map(listPendingDesignFeedback(root).map((p) => [p.slug, p.unresolvedCount]));
  const studies: DesignStudy[] = [];
  for (const entry of slugEntries) {
    if (entry.name.startsWith('.') || !isReadableSlug(entry.name)) continue;
    const slugDir = join(designRoot, entry.name);
    const slugRefusal = linkRefusal(root, slugDir);
    if (slugRefusal !== null) {
      problems.push(`.scratch/design/${entry.name}: ${refusalText(slugRefusal)}`);
      continue;
    }
    let realSlug: string;
    try {
      if (!statSync(slugDir).isDirectory()) continue;
      realSlug = realpathSync.native(slugDir);
    } catch {
      continue;
    }
    if (!isInside(realDesignRoot, realSlug)) {
      problems.push(`.scratch/design/${entry.name}: leads outside .scratch/design`);
      continue;
    }

    const manifest = readStudyManifest(root, entry.name, slugDir, realSlug, problems);
    const files: DesignStudyFile[] = [];
    const briefs: DesignStudyBrief[] = [];
    const seen = new Set<string>();
    const walk = (dir: string, rel: string): void => {
      const realDir = fold(realpathSync.native(dir));
      if (seen.has(realDir)) return;
      seen.add(realDir);
      for (const child of readdirSync(dir, { withFileTypes: true })) {
        if (child.name.startsWith('.')) continue;
        const abs = join(dir, child.name);
        if (linkRefusal(root, abs) !== null) continue;
        let realChild: string;
        let st;
        try {
          realChild = realpathSync.native(abs);
          st = statSync(realChild);
        } catch {
          continue;
        }
        if (!isInside(realSlug, realChild)) continue;
        const nextRel = rel ? `${rel}/${child.name}` : child.name;
        const lower = child.name.toLowerCase();
        if (st.isDirectory()) walk(abs, nextRel);
        else if (st.isFile() && lower.endsWith('.html')) {
          const info = manifest?.pages.get(nextRel);
          files.push({
            path: nextRel,
            modified: st.mtime.toISOString(),
            ...(info?.label ? { label: info.label } : {}),
            ...(info?.meta ? { meta: info.meta } : {}),
            ...(info?.thumb ? { thumb: info.thumb } : {}),
          });
        } else if (st.isFile() && lower.endsWith('.md')) {
          if (st.size > MAX_CANON_BYTES) {
            problems.push(`.scratch/design/${entry.name}/${nextRel}: exceeds ${MAX_CANON_BYTES} byte read limit`);
            continue;
          }
          try {
            const raw = readFileSync(realChild, 'utf8');
            briefs.push({
              path: nextRel,
              label: nextRel.replace(/\.md$/i, ''),
              text: bodyText(raw),
              modified: st.mtime.toISOString(),
            });
          } catch (e) {
            problems.push(`.scratch/design/${entry.name}/${nextRel}: ${(e as Error).message}`);
          }
        }
      }
    };
    try {
      walk(slugDir, '');
    } catch (e) {
      problems.push(`.scratch/design/${entry.name}: ${(e as Error).message}`);
      continue;
    }
    files.sort((a, b) => a.path.localeCompare(b.path));
    briefs.sort((a, b) => a.path.localeCompare(b.path));
    let baseUpdated = '';
    try {
      baseUpdated = statSync(realSlug).mtime.toISOString();
    } catch {
      continue;
    }
    let updated = manifest && manifest.modified > baseUpdated ? manifest.modified : baseUpdated;
    for (const f of files) if (f.modified > updated) updated = f.modified;
    for (const b of briefs) if (b.modified > updated) updated = b.modified;
    const unresolvedPins = pendingPins.get(entry.name) ?? 0;
    studies.push({
      slug: entry.name,
      ...(manifest?.title ? { title: manifest.title } : {}),
      ...(manifest?.track ? { track: manifest.track } : {}),
      ...(manifest?.meta ? { meta: manifest.meta } : {}),
      ...(manifest && manifest.presets.length > 0 ? { presets: manifest.presets } : {}),
      files,
      ...(briefs.length > 0 ? { briefs } : {}),
      updated,
      ...(unresolvedPins > 0 ? { unresolvedPins } : {}),
    });
  }
  studies.sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
  return { studies, problems };
}

/** Extracts strictly validated 3/4/6/8-digit CSS hex swatches from a frontmatter `colors` map. */
export function parseDesignSwatches(colors: unknown): DesignSwatch[] {
  if (typeof colors !== 'object' || colors === null || Array.isArray(colors)) return [];
  const out: DesignSwatch[] = [];
  for (const [name, value] of Object.entries(colors as Record<string, unknown>)) {
    if (typeof value !== 'string') continue;
    const hex = value.trim();
    if (HEX_COLOR.test(hex)) out.push({ name, hex });
  }
  return out;
}

function parseCssHexFallback(markdown: string): DesignSwatch[] {
  const out: DesignSwatch[] = [];
  const seen = new Set<string>();
  CSS_HEX_TOKEN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CSS_HEX_TOKEN.exec(markdown)) !== null) {
    const name = match[1];
    const hex = match[2];
    if (!name || !hex || !HEX_COLOR.test(hex) || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, hex });
  }
  return out;
}

function parseTypeTokens(raw: unknown, problems?: string[]): DesignTypeToken[] {
  if (raw === undefined || raw === null) return [];
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    problems?.push('DESIGN.md: typography must be an object');
    return [];
  }
  const out: DesignTypeToken[] = [];
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const name = key.trim();
    if (!name) continue;
    if (typeof val !== 'object' || val === null || Array.isArray(val)) {
      problems?.push(`DESIGN.md: typography.${name} ignored (must be an object)`);
      continue;
    }
    const rec = val as Record<string, unknown>;
    const strField = (field: 'fontFamily' | 'fontSize' | 'letterSpacing'): string | undefined => {
      if (rec[field] === undefined) return undefined;
      const safe = asSafeTokenString(rec[field]);
      if (safe === undefined) problems?.push(`DESIGN.md: typography.${name}.${field} ignored (invalid or unsafe value)`);
      return safe;
    };
    const strOrNumField = (field: 'fontWeight' | 'lineHeight'): string | number | undefined => {
      if (rec[field] === undefined) return undefined;
      const safe = asSafeTokenStringOrNumber(rec[field]);
      if (safe === undefined) problems?.push(`DESIGN.md: typography.${name}.${field} ignored (invalid or unsafe value)`);
      return safe;
    };
    const fontFamily = strField('fontFamily');
    const fontSize = strField('fontSize');
    const fontWeight = strOrNumField('fontWeight');
    const lineHeight = strOrNumField('lineHeight');
    const letterSpacing = strField('letterSpacing');
    if (!fontFamily && !fontSize && fontWeight === undefined && lineHeight === undefined && !letterSpacing) continue;
    out.push({
      name,
      ...(fontFamily ? { fontFamily } : {}),
      ...(fontSize ? { fontSize } : {}),
      ...(fontWeight !== undefined ? { fontWeight } : {}),
      ...(lineHeight !== undefined ? { lineHeight } : {}),
      ...(letterSpacing ? { letterSpacing } : {}),
    });
  }
  return out;
}

function parseScaleTokens(raw: unknown, section: 'spacing' | 'rounded', problems?: string[]): DesignScaleToken[] {
  if (raw === undefined || raw === null) return [];
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    problems?.push(`DESIGN.md: ${section} must be an object`);
    return [];
  }
  const out: DesignScaleToken[] = [];
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const name = key.trim();
    if (!name) continue;
    const safe = typeof val === 'number' && Number.isFinite(val) ? String(val) : asSafeTokenString(val);
    if (safe !== undefined) out.push({ name, value: safe });
    else problems?.push(`DESIGN.md: ${section}.${name} ignored (invalid or unsafe value)`);
  }
  return out;
}

/**
 * Parses structured DESIGN.md tokens (`colors`, `typography`, `spacing`, `rounded`) from YAML frontmatter.
 * When `colors` is absent in frontmatter, falls back to scanning `--token: #hex` declarations in markdown.
 * When `problems` is provided, dropped invalid or unsafe `typography`, `spacing`, and `rounded` values are reported;
 * invalid `colors` entries follow `parseDesignSwatches`'s silent-drop contract so existing callers/tests stay unchanged.
 */
export function parseDesignTokens(fmData: Record<string, unknown> | null, rawMarkdown: string, problems?: string[]): DesignTokens | undefined {
  const hasColorsKey = fmData !== null && 'colors' in fmData && fmData['colors'] !== undefined && fmData['colors'] !== null;
  const colors = hasColorsKey ? parseDesignSwatches(fmData['colors']) : parseCssHexFallback(rawMarkdown);
  const typography = fmData !== null ? parseTypeTokens(fmData['typography'], problems) : [];
  const spacing = fmData !== null ? parseScaleTokens(fmData['spacing'], 'spacing', problems) : [];
  const rounded = fmData !== null ? parseScaleTokens(fmData['rounded'], 'rounded', problems) : [];
  if (colors.length === 0 && typography.length === 0 && spacing.length === 0 && rounded.length === 0) return undefined;
  return { colors, typography, spacing, rounded };
}

function readCanonDoc(root: string, realRoot: string, name: 'PRODUCT.md' | 'DESIGN.md', problems: string[]): DesignCanonDoc | null {
  const file = resolve(root, name);
  const refusal = linkRefusal(root, file);
  if (refusal !== null) {
    problems.push(`${name}: ${refusalText(refusal)}`);
    return null;
  }
  if (!existsSync(file)) return null;
  let realFile: string;
  let st;
  try {
    realFile = realpathSync.native(file);
    st = statSync(realFile);
  } catch (e) {
    problems.push(`${name}: ${(e as Error).message}`);
    return null;
  }
  if (!st.isFile()) return null;
  if (!isInside(realRoot, realFile)) {
    problems.push(`${name}: leads outside the repository`);
    return null;
  }
  if (st.size > MAX_CANON_BYTES) {
    problems.push(`${name}: exceeds ${MAX_CANON_BYTES} byte read limit`);
    return null;
  }
  let raw: string;
  try {
    raw = readFileSync(realFile, 'utf8');
  } catch (e) {
    problems.push(`${name}: ${(e as Error).message}`);
    return null;
  }
  const fm = readFrontmatter(raw);
  const text = fm.data !== null ? fm.body.join('\n').trimStart() : raw;
  const swatches = name === 'DESIGN.md' && fm.data !== null ? parseDesignSwatches(fm.data['colors']) : [];
  const tokens = name === 'DESIGN.md' ? parseDesignTokens(fm.data, text, problems) : undefined;
  return {
    name,
    text,
    ...(swatches.length > 0 ? { swatches } : {}),
    ...(tokens ? { tokens } : {}),
  };
}

/** Reads repo-root PRODUCT.md and DESIGN.md read-only for the Cockpit Design Canon split pane. */
export function readDesignCanon(root: string): { canon: DesignCanon; problems: string[] } {
  const problems: string[] = [];
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    return { canon: { product: null, design: null }, problems: [(e as Error).message] };
  }
  const product = readCanonDoc(root, realRoot, 'PRODUCT.md', problems);
  const design = readCanonDoc(root, realRoot, 'DESIGN.md', problems);
  return { canon: { product, design }, problems };
}

function readDesignReferences(root: string, problems: string[]): DesignCanonRef[] {
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    problems.push((e as Error).message);
    return [];
  }
  const configFile = join(root, CONFIG_FILE);
  const configRefusal = linkRefusal(root, configFile);
  if (configRefusal !== null) {
    problems.push(`${CONFIG_FILE}: ${refusalText(configRefusal)}`);
    return [];
  }
  if (existsSync(configFile)) {
    try {
      const realConfig = realpathSync.native(configFile);
      if (!isInside(realRoot, realConfig)) {
        problems.push(`${CONFIG_FILE}: leads outside the repository`);
        return [];
      }
    } catch (e) {
      problems.push(`${CONFIG_FILE}: ${(e as Error).message}`);
      return [];
    }
  }
  const { config, problem: configProblem } = readConfig(root);
  if (configProblem !== null) problems.push(`${CONFIG_FILE}: ${configProblem}`);
  const { references, problems: refProblems } = resolveDesignReferences(root, config);
  problems.push(...refProblems);
  if (references.length === 0) return [];

  const refs: DesignCanonRef[] = [];
  const seenDirs = new Set<string>();
  const seenFiles = new Set<string>();
  let capped = false;

  const addMdFile = (entryRel: string, realFile: string, size: number): void => {
    const key = fold(realFile);
    if (seenFiles.has(key)) return;
    seenFiles.add(key);
    if (size > MAX_CANON_BYTES) {
      problems.push(`designReferences: ${entryRel}: exceeds ${MAX_CANON_BYTES} byte read limit`);
      return;
    }
    if (refs.length >= MAX_REF_FILES) {
      if (!capped) {
        problems.push(`designReferences: capped at ${MAX_REF_FILES} markdown files`);
        capped = true;
      }
      return;
    }
    try {
      const raw = readFileSync(realFile, 'utf8');
      refs.push({ path: entryRel, label: entryRel.replace(/\.md$/i, ''), text: bodyText(raw) });
    } catch (e) {
      problems.push(`designReferences: ${entryRel}: ${(e as Error).message}`);
    }
  };

  const walk = (dir: string, rel: string): void => {
    const realDir = fold(realpathSync.native(dir));
    if (seenDirs.has(realDir)) return;
    seenDirs.add(realDir);
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const abs = join(dir, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      const refusal = linkRefusal(root, abs);
      if (refusal !== null) {
        problems.push(`designReferences: ${nextRel}: ${refusalText(refusal)}`);
        continue;
      }
      let realChild: string;
      let st;
      try {
        realChild = realpathSync.native(abs);
        st = statSync(realChild);
      } catch {
        continue;
      }
      if (!isInside(realRoot, realChild)) {
        problems.push(`designReferences: ${nextRel} resolves outside the repository`);
        continue;
      }
      if (st.isDirectory()) walk(abs, nextRel);
      else if (st.isFile() && entry.name.toLowerCase().endsWith('.md')) addMdFile(nextRel, realChild, st.size);
    }
  };

  for (const rel of references) {
    const abs = resolve(root, rel);
    const refusal = linkRefusal(root, abs);
    if (refusal !== null) {
      problems.push(`designReferences: ${rel}: ${refusalText(refusal)}`);
      continue;
    }
    let realTarget: string;
    let st;
    try {
      realTarget = realpathSync.native(abs);
      st = statSync(realTarget);
    } catch (e) {
      problems.push(`designReferences: ${rel}: ${(e as Error).message}`);
      continue;
    }
    if (!isInside(realRoot, realTarget)) {
      problems.push(`designReferences: ${rel} resolves outside the repository`);
      continue;
    }
    if (st.isDirectory()) {
      try {
        walk(abs, rel);
      } catch (e) {
        problems.push(`designReferences: ${rel}: ${(e as Error).message}`);
      }
    } else if (st.isFile() && rel.toLowerCase().endsWith('.md')) {
      addMdFile(rel, realTarget, st.size);
    }
  }

  refs.sort((a, b) => a.path.localeCompare(b.path));
  return refs;
}

/** Combined payload for GET /api/design. */
export function readDesignPayload(root: string): DesignResponse {
  const { studies, problems: studyProblems } = listDesignStudies(root);
  const { canon, problems: canonProblems } = readDesignCanon(root);
  const refProblems: string[] = [];
  const references = readDesignReferences(root, refProblems);
  return {
    studies,
    problems: [...studyProblems, ...canonProblems, ...refProblems],
    canon: { ...canon, ...(references.length > 0 ? { references } : {}) },
  };
}

/**
 * Validates optional `.nexus/config.json` `designReferences` paths with linkRefusal and inside-repo containment.
 * Never throws; invalid or escaping entries are reported in `problems` and omitted from `references`.
 */
export function resolveDesignReferences(root: string, config: Pick<NexusConfig, 'designReferences'>): { references: string[]; problems: string[] } {
  const list = config.designReferences ?? [];
  if (list.length === 0) return { references: [], problems: [] };
  const references: string[] = [];
  const problems: string[] = [];
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    return { references: [], problems: [(e as Error).message] };
  }
  for (const entry of list) {
    if (!entry || isUnsafeRepoRelPath(entry)) {
      problems.push(`designReferences: ${entry} must stay inside the repository`);
      continue;
    }
    const abs = resolve(root, entry);
    if (!isInside(resolve(root), abs)) {
      problems.push(`designReferences: ${entry} leads outside the repository`);
      continue;
    }
    const refusal = linkRefusal(root, abs);
    if (refusal !== null) {
      problems.push(`designReferences: ${entry}: ${refusalText(refusal)}`);
      continue;
    }
    if (!existsSync(abs)) {
      problems.push(`designReferences: ${entry} does not exist`);
      continue;
    }
    let realTarget: string;
    try {
      realTarget = realpathSync.native(abs);
    } catch (e) {
      problems.push(`designReferences: ${entry}: ${(e as Error).message}`);
      continue;
    }
    if (!isInside(realRoot, realTarget)) {
      problems.push(`designReferences: ${entry} resolves outside the repository`);
      continue;
    }
    const rel = relative(realRoot, realTarget).replace(/\\/g, '/');
    if (!rel) {
      problems.push(`designReferences: ${entry} must point to a subfolder or file inside the repository`);
      continue;
    }
    references.push(rel);
  }
  return { references, problems };
}
