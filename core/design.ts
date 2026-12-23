import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { CONFIG_FILE, isUnsafeRepoRelPath, readConfig, type DesignCanonSlot, type NexusConfig } from './config.ts';
import { pendingDesignFeedbackFor } from './design-feedback.ts';
import { DESIGN_DIR } from './design-paths.ts';
import { parseDtcgTokens } from './dtcg.ts';
import { fold, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { readImageMeta } from './image-meta.ts';
import { assertReadableName } from './names.ts';
import { stripBom } from './store.ts';
import { readStudyVerification, validateLoopbackUrl } from './visual-evidence.ts';
import type {
  DesignBeat,
  DesignCanon,
  DesignCanonDoc,
  DesignCanonKit,
  DesignCanonRef,
  DesignCanonTokensSource,
  DesignMediaKind,
  DesignMeta,
  DesignPlate,
  DesignPlateBg,
  DesignPlateKind,
  DesignResponse,
  DesignScaleToken,
  DesignStudy,
  DesignStudyBrief,
  DesignStudyFile,
  DesignStudyStage,
  DesignStudyVerification,
  DesignSwatch,
  DesignTokens,
  DesignTypeToken,
  DesignVerifyConfig,
  DesignViewportPreset,
} from './types.ts';
import { readFrontmatter } from './vault/frontmatter.ts';

export type {
  DesignBeat,
  DesignCanon,
  DesignCanonDoc,
  DesignCanonKit,
  DesignCanonRef,
  DesignCanonTokensSource,
  DesignMediaKind,
  DesignMeta,
  DesignPlate,
  DesignPlateBg,
  DesignPlateKind,
  DesignResponse,
  DesignScaleToken,
  DesignStudy,
  DesignStudyBrief,
  DesignStudyFile,
  DesignStudyStage,
  DesignStudyVerification,
  DesignSwatch,
  DesignTokens,
  DesignTypeToken,
  DesignVerifyConfig,
  DesignViewportPreset,
};

export interface ResolvedDesignCanonPaths {
  tokens: { rel: string; real: string } | null;
  kit: { rel: string; entry: string; real: string; rootReal: string; singleFileOnly: boolean; inDocsDesign: boolean } | null;
  plates: { rel: string; real: string; manifestReal: string | null } | null;
}

export { DESIGN_DIR };
export const DESIGN_BEATS: readonly DesignBeat[] = ['brief', 'worlds', 'kit', 'proof', 'verify'];

const DESIGN_BEAT_SET = new Set<string>(DESIGN_BEATS);
const PLATE_KIND_SET = new Set<string>(['cutout', 'plate', 'texture']);
const PLATE_BG_SET = new Set<string>(['light', 'dark', 'check']);
const MAX_CANON_BYTES = 512 * 1024;
const MAX_PRESETS = 4;
const PRESET_MIN = 240;
const PRESET_MAX = 3840;
const MAX_LABEL_LEN = 24;
const MAX_PROVENANCE_LEN = 240;
const MAX_REF_FILES = 24;
/** Folders, links and markdown files checked on disk for each entry of `designReferences` before its walk stops. */
export const MAX_REF_WALK_ENTRIES = 256;
const MAX_TOKEN_STR_LEN = 160;
const THUMB_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const RASTER_STUDY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const HTML_OR_RASTER_EXTS = new Set(['.html', '.png', '.jpg', '.jpeg', '.webp']);
export const PLATE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const TEXTURE_NAME_RE = /(?:grain|texture|noise|paper|tile)/i;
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

interface ParsedPageEntry {
  label?: string;
  meta?: DesignMeta;
  thumb?: string;
  beat?: DesignBeat;
}

interface ParsedPlateEntry {
  label?: string;
  kind?: DesignPlateKind;
  provenance?: string;
  bgHint?: DesignPlateBg;
}

interface ParsedStudyManifest {
  title?: string;
  track?: 'ui' | 'viz';
  meta?: DesignMeta;
  stage?: DesignBeat;
  kit?: string;
  verify?: DesignVerifyConfig;
  presets: DesignViewportPreset[];
  pages: Map<string, ParsedPageEntry>;
  plates: Map<string, ParsedPlateEntry>;
  modified: string;
}

function defaultPlateKind(filePath: string): DesignPlateKind {
  const name = basename(filePath);
  if (TEXTURE_NAME_RE.test(name)) return 'texture';
  const ext = extname(name).toLowerCase();
  if (ext === '.png' || ext === '.svg') return 'cutout';
  return 'plate';
}

function defaultPlateBg(kind: DesignPlateKind): DesignPlateBg {
  return kind === 'cutout' ? 'check' : 'light';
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

function resolveContainedSlugFile(
  root: string,
  slug: string,
  slugDir: string,
  realSlug: string,
  fieldDesc: string,
  rawPath: unknown,
  allowedExts: ReadonlySet<string>,
  extLabel: string,
  problems: string[],
): string | undefined {
  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} must be a non-empty string`);
    return undefined;
  }
  const trimmed = rawPath.trim();
  const norm = trimmed.replace(/\\/g, '/').replace(/^\.\//, '');
  if (!norm || isUnsafeRepoRelPath(trimmed) || isUnsafeRepoRelPath(norm) || norm.split('/').some((seg) => seg.startsWith('.'))) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${trimmed}) must stay inside .scratch/design/${slug}`);
    return undefined;
  }
  if (!allowedExts.has(extname(norm).toLowerCase())) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}) must use ${extLabel}`);
    return undefined;
  }
  const absTarget = resolve(slugDir, norm);
  if (!isInside(resolve(slugDir), absTarget)) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}) leads outside .scratch/design/${slug}`);
    return undefined;
  }
  const refusal = linkRefusal(root, absTarget);
  if (refusal !== null) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}): ${refusalText(refusal)}`);
    return undefined;
  }
  if (!existsSync(absTarget)) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}) does not exist`);
    return undefined;
  }
  let realTarget: string;
  let st;
  try {
    realTarget = realpathSync.native(absTarget);
    st = statSync(realTarget);
  } catch (e) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}): ${(e as Error).message}`);
    return undefined;
  }
  if (!st.isFile() || !isInside(realSlug, realTarget)) {
    problems.push(`.scratch/design/${slug}/study.json: ${fieldDesc} (${norm}) leads outside .scratch/design/${slug}`);
    return undefined;
  }
  return relative(realSlug, realTarget).replace(/\\/g, '/');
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
  return resolveContainedSlugFile(
    root,
    slug,
    slugDir,
    realSlug,
    `pages.${pageKey}.thumb`,
    rawThumb,
    THUMB_EXTS,
    '.png, .jpg, .jpeg, .webp, or .svg',
    problems,
  );
}

const HTML_EXTS = new Set(['.html']);

function parsePlates(
  root: string,
  slug: string,
  slugDir: string,
  realSlug: string,
  rawPlates: unknown,
  problems: string[],
): Map<string, ParsedPlateEntry> {
  const out = new Map<string, ParsedPlateEntry>();
  if (rawPlates === undefined) return out;
  if (typeof rawPlates !== 'object' || rawPlates === null || Array.isArray(rawPlates)) {
    problems.push(`.scratch/design/${slug}/study.json: plates must be an object`);
    return out;
  }
  for (const [key, val] of Object.entries(rawPlates as Record<string, unknown>)) {
    const resolved = resolveContainedSlugFile(
      root,
      slug,
      slugDir,
      realSlug,
      `plates.${key}`,
      key,
      PLATE_EXTS,
      '.png, .jpg, .jpeg, .webp, or .svg',
      problems,
    );
    if (!resolved) continue;
    if (typeof val !== 'object' || val === null || Array.isArray(val)) {
      problems.push(`.scratch/design/${slug}/study.json: plates.${resolved} must be an object`);
      continue;
    }
    const rec = val as Record<string, unknown>;
    const label = asNonEmptyString(rec['label']);
    let kind: DesignPlateKind | undefined;
    if (rec['kind'] !== undefined) {
      if (typeof rec['kind'] === 'string' && PLATE_KIND_SET.has(rec['kind'])) kind = rec['kind'] as DesignPlateKind;
      else problems.push(`.scratch/design/${slug}/study.json: plates.${resolved}.kind must be cutout, plate, or texture`);
    }
    let provenance: string | undefined;
    if (rec['provenance'] !== undefined) {
      if (typeof rec['provenance'] === 'string') {
        const trimmed = rec['provenance'].trim();
        if (!trimmed || trimmed.length > MAX_PROVENANCE_LEN) {
          problems.push(`.scratch/design/${slug}/study.json: plates.${resolved}.provenance must be 1-${MAX_PROVENANCE_LEN} characters`);
        } else {
          provenance = trimmed;
        }
      } else {
        problems.push(`.scratch/design/${slug}/study.json: plates.${resolved}.provenance must be a string`);
      }
    }
    let bgHint: DesignPlateBg | undefined;
    if (rec['bgHint'] !== undefined) {
      if (typeof rec['bgHint'] === 'string' && PLATE_BG_SET.has(rec['bgHint'])) bgHint = rec['bgHint'] as DesignPlateBg;
      else problems.push(`.scratch/design/${slug}/study.json: plates.${resolved}.bgHint must be light, dark, or check`);
    }
    out.set(resolved, {
      ...(label ? { label } : {}),
      ...(kind ? { kind } : {}),
      ...(provenance ? { provenance } : {}),
      ...(bgHint ? { bgHint } : {}),
    });
  }
  return out;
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

  let stage: DesignBeat | undefined;
  if (obj['stage'] !== undefined) {
    if (typeof obj['stage'] === 'string' && DESIGN_BEAT_SET.has(obj['stage'])) {
      stage = obj['stage'] as DesignBeat;
    } else {
      problems.push(`.scratch/design/${slug}/study.json: stage must be one of ${DESIGN_BEATS.join(', ')}`);
    }
  }

  let kit: string | undefined;
  if (obj['kit'] !== undefined) {
    kit = resolveContainedSlugFile(root, slug, slugDir, realSlug, 'kit', obj['kit'], HTML_EXTS, '.html', problems);
  }

  let verify: DesignVerifyConfig | undefined;
  if (obj['verify'] !== undefined) {
    if (typeof obj['verify'] !== 'object' || obj['verify'] === null || Array.isArray(obj['verify'])) {
      problems.push(`.scratch/design/${slug}/study.json: verify must be an object`);
    } else {
      const rawVerify = obj['verify'] as Record<string, unknown>;
      let target: string | undefined;
      let missingTarget: string | undefined;
      if (rawVerify['target'] !== undefined) {
        target = resolveContainedSlugFile(
          root,
          slug,
          slugDir,
          realSlug,
          'verify.target',
          rawVerify['target'],
          HTML_OR_RASTER_EXTS,
          '.html, .png, .jpg, .jpeg, or .webp',
          problems,
        );
        if (target === undefined && typeof rawVerify['target'] === 'string') missingTarget = rawVerify['target'].trim().slice(0, 300) || undefined;
      }
      let liveUrl: string | undefined;
      if (rawVerify['liveUrl'] !== undefined) {
        const checked = validateLoopbackUrl(rawVerify['liveUrl']);
        if (checked.ok) liveUrl = checked.url;
        else problems.push(`.scratch/design/${slug}/study.json: verify.liveUrl: ${checked.reason}`);
      }
      if (target !== undefined || missingTarget !== undefined || liveUrl !== undefined) {
        verify = {
          ...(target !== undefined ? { target } : {}),
          ...(missingTarget !== undefined ? { missingTarget } : {}),
          ...(liveUrl !== undefined ? { liveUrl } : {}),
        };
      }
    }
  }

  const presets = parsePresets(slug, obj['presets'], problems);
  const pages = new Map<string, ParsedPageEntry>();
  const rawPages = obj['pages'];
  if (typeof rawPages === 'object' && rawPages !== null && !Array.isArray(rawPages)) {
    for (const [key, val] of Object.entries(rawPages as Record<string, unknown>)) {
      if (typeof val !== 'object' || val === null || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const normKey = key.replace(/\\/g, '/').replace(/^\.\//, '');
      if (extname(normKey).toLowerCase() === '.svg') {
        problems.push(`.scratch/design/${slug}/study.json: pages.${normKey}: .svg files belong in plates/, not pages`);
        continue;
      }
      const label = asNonEmptyString(rec['label']);
      const pageMeta = parseMeta(rec);
      const thumb = parseThumb(root, slug, slugDir, realSlug, normKey, rec['thumb'], problems);
      let beat: DesignBeat | undefined;
      if (rec['beat'] !== undefined) {
        if (typeof rec['beat'] === 'string' && DESIGN_BEAT_SET.has(rec['beat'])) {
          beat = rec['beat'] as DesignBeat;
        } else {
          problems.push(`.scratch/design/${slug}/study.json: pages.${normKey}.beat must be one of ${DESIGN_BEATS.join(', ')}`);
        }
      }
      pages.set(normKey, {
        ...(label ? { label } : {}),
        ...(pageMeta ? { meta: pageMeta } : {}),
        ...(thumb ? { thumb } : {}),
        ...(beat ? { beat } : {}),
      });
    }
  }
  const plates = parsePlates(root, slug, slugDir, realSlug, obj['plates'], problems);
  return {
    ...(title ? { title } : {}),
    ...(track ? { track } : {}),
    ...(meta ? { meta } : {}),
    ...(stage ? { stage } : {}),
    ...(kit ? { kit } : {}),
    ...(verify ? { verify } : {}),
    presets,
    pages,
    plates,
    modified: st.mtime.toISOString(),
  };
}

function slugFileModified(root: string, slugDir: string, realSlug: string, fileName: string): string | undefined {
  const abs = join(slugDir, fileName);
  if (linkRefusal(root, abs) !== null || !existsSync(abs)) return undefined;
  try {
    const realFile = realpathSync.native(abs);
    if (!isInside(realSlug, realFile)) return undefined;
    const st = statSync(realFile);
    return st.isFile() ? st.mtime.toISOString() : undefined;
  } catch {
    return undefined;
  }
}

function inferBeat(file: DesignStudyFile, kitPath: string | undefined, manifestBeat: DesignBeat | undefined): DesignBeat {
  if (manifestBeat !== undefined) return manifestBeat;
  if (kitPath !== undefined && file.path === kitPath) return 'kit';
  if (file.path.startsWith('worlds/')) return 'worlds';
  if (file.path.startsWith('proofs/') || file.path.startsWith('surfaces/')) return 'proof';
  if (file.path.startsWith('verify/')) return 'verify';
  return file.media === 'image' ? 'worlds' : 'proof';
}

function inferActiveBeat(
  manifestStage: DesignBeat | undefined,
  files: DesignStudyFile[],
  plates: DesignPlate[],
  briefs: DesignStudyBrief[],
  kitPath: string | undefined,
  hasVerify: boolean,
): DesignBeat {
  if (manifestStage !== undefined) return manifestStage;
  const populated = new Set<DesignBeat>();
  for (const f of files) {
    if (f.beat) populated.add(f.beat);
  }
  if (hasVerify) populated.add('verify');
  if (kitPath !== undefined || plates.length > 0) populated.add('kit');
  if (briefs.length > 0) populated.add('brief');
  for (let i = DESIGN_BEATS.length - 1; i >= 0; i--) {
    const beat = DESIGN_BEATS[i]!;
    if (populated.has(beat)) return beat;
  }
  return 'brief';
}

/**
 * Lists standalone design studies under `.scratch/design/<slug>/`, collecting `.html` files, stage-aware raster items,
 * and `plates/` strictly inside each slug and reading optional `study.json` metadata. Never creates `.scratch/design/`
 * and refuses links that leave the slug or repo.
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
    const thumbSet = new Set<string>();
    if (manifest) {
      for (const page of manifest.pages.values()) {
        if (page.thumb) thumbSet.add(fold(page.thumb));
      }
    }

    const files: DesignStudyFile[] = [];
    const plates: DesignPlate[] = [];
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
        const ext = extname(child.name).toLowerCase();
        if (st.isDirectory()) {
          walk(abs, nextRel);
        } else if (st.isFile() && ext === '.html') {
          const info = manifest?.pages.get(nextRel);
          files.push({
            path: nextRel,
            modified: st.mtime.toISOString(),
            ...(info?.label ? { label: info.label } : {}),
            ...(info?.meta ? { meta: info.meta } : {}),
            ...(info?.thumb ? { thumb: info.thumb } : {}),
          });
        } else if (st.isFile() && ext === '.md') {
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
        } else if (st.isFile() && PLATE_EXTS.has(ext) && (nextRel.startsWith('plates/') || manifest?.plates.has(nextRel))) {
          const info = manifest?.plates.get(nextRel);
          const imgMeta = readImageMeta(realChild);
          const kind = info?.kind ?? defaultPlateKind(nextRel);
          const bgHint = info?.bgHint ?? defaultPlateBg(kind);
          plates.push({
            path: nextRel,
            modified: st.mtime.toISOString(),
            kind,
            bytes: imgMeta?.bytes ?? st.size,
            bgHint,
            ...(info?.label ? { label: info.label } : {}),
            ...(imgMeta?.width !== undefined ? { width: imgMeta.width } : {}),
            ...(imgMeta?.height !== undefined ? { height: imgMeta.height } : {}),
            ...(info?.provenance ? { provenance: info.provenance } : {}),
          });
        } else if (
          st.isFile() &&
          RASTER_STUDY_EXTS.has(ext) &&
          (nextRel.startsWith('worlds/') ||
            nextRel.startsWith('verify/') ||
            (!nextRel.includes('/') && !thumbSet.has(fold(nextRel))) ||
            manifest?.pages.has(nextRel))
        ) {
          const info = manifest?.pages.get(nextRel);
          const imgMeta = readImageMeta(realChild);
          files.push({
            path: nextRel,
            modified: st.mtime.toISOString(),
            media: 'image',
            bytes: imgMeta?.bytes ?? st.size,
            ...(imgMeta?.width !== undefined ? { width: imgMeta.width } : {}),
            ...(imgMeta?.height !== undefined ? { height: imgMeta.height } : {}),
            ...(info?.label ? { label: info.label } : {}),
            ...(info?.meta ? { meta: info.meta } : {}),
            ...(info?.thumb ? { thumb: info.thumb } : {}),
          });
        }
      }
    };
    try {
      walk(slugDir, '');
    } catch (e) {
      problems.push(`.scratch/design/${entry.name}: ${(e as Error).message}`);
      continue;
    }

    const verification = readStudyVerification(root, entry.name, slugDir, realSlug, problems);

    // Include explicitly declared study-local raster targets (e.g. proofs/hero.png or surfaces/dash.webp)
    // without changing general directory walking for undeclared rasters.
    const declaredTargets: string[] = [];
    if (manifest?.verify?.target) declaredTargets.push(manifest.verify.target);
    const evidenceTargetPath = verification?.evidence?.targetPath;
    if (evidenceTargetPath) {
      const normEv = evidenceTargetPath.replace(/\\/g, '/').replace(/^\.\//, '');
      const studyPrefix = `.scratch/design/${entry.name}/`;
      if (fold(normEv).startsWith(fold(studyPrefix))) {
        declaredTargets.push(normEv.slice(studyPrefix.length));
      }
    }
    for (const cand of declaredTargets) {
      const norm = cand.replace(/\\/g, '/').replace(/^\.\//, '');
      if (!norm || isUnsafeRepoRelPath(cand) || isUnsafeRepoRelPath(norm) || norm.split('/').some((seg) => seg.startsWith('.'))) {
        continue;
      }
      if (!RASTER_STUDY_EXTS.has(extname(norm).toLowerCase())) continue;
      const absTarget = resolve(slugDir, norm);
      if (!isInside(resolve(slugDir), absTarget)) continue;
      if (linkRefusal(root, absTarget) !== null || !existsSync(absTarget)) continue;
      let realTarget: string;
      let st;
      try {
        realTarget = realpathSync.native(absTarget);
        st = statSync(realTarget);
      } catch {
        continue;
      }
      if (!st.isFile() || !isInside(realSlug, realTarget)) continue;
      const relTarget = relative(realSlug, realTarget).replace(/\\/g, '/');
      if (files.some((f) => fold(f.path) === fold(relTarget))) continue;
      const info = manifest?.pages.get(relTarget);
      const imgMeta = readImageMeta(realTarget);
      files.push({
        path: relTarget,
        modified: st.mtime.toISOString(),
        media: 'image',
        bytes: imgMeta?.bytes ?? st.size,
        ...(imgMeta?.width !== undefined ? { width: imgMeta.width } : {}),
        ...(imgMeta?.height !== undefined ? { height: imgMeta.height } : {}),
        ...(info?.label ? { label: info.label } : {}),
        ...(info?.meta ? { meta: info.meta } : {}),
        ...(info?.thumb ? { thumb: info.thumb } : {}),
      });
    }

    files.sort((a, b) => a.path.localeCompare(b.path));
    plates.sort((a, b) => a.path.localeCompare(b.path));
    briefs.sort((a, b) => a.path.localeCompare(b.path));

    const kitPath = manifest?.kit ?? (files.some((f) => f.path === 'kit.html') ? 'kit.html' : undefined);
    const hasStageDir = files.some(
      (f) =>
        f.path.startsWith('worlds/') ||
        f.path.startsWith('proofs/') ||
        f.path.startsWith('surfaces/') ||
        f.path.startsWith('verify/'),
    );
    const hasPageBeat = manifest ? Array.from(manifest.pages.values()).some((p) => p.beat !== undefined) : false;
    const hasVerify = manifest?.verify !== undefined || verification !== undefined;
    const stageAware =
      manifest?.stage !== undefined ||
      plates.length > 0 ||
      kitPath !== undefined ||
      hasStageDir ||
      hasPageBeat ||
      hasVerify;

    let stage: DesignStudyStage | undefined;
    if (stageAware) {
      for (const f of files) {
        f.beat = inferBeat(f, kitPath, manifest?.pages.get(f.path)?.beat);
      }
      stage = {
        active: inferActiveBeat(manifest?.stage, files, plates, briefs, kitPath, hasVerify),
        beats: [...DESIGN_BEATS],
        ...(kitPath ? { kit: kitPath } : {}),
      };
    }

    let baseUpdated = '';
    try {
      baseUpdated = statSync(realSlug).mtime.toISOString();
    } catch {
      continue;
    }
    let updated = manifest && manifest.modified > baseUpdated ? manifest.modified : baseUpdated;
    for (const f of files) if (f.modified > updated) updated = f.modified;
    for (const p of plates) if (p.modified > updated) updated = p.modified;
    for (const b of briefs) if (b.modified > updated) updated = b.modified;
    if (verification?.evidence !== undefined) {
      const m = slugFileModified(root, slugDir, realSlug, 'visual-evidence.json');
      if (m && m > updated) updated = m;
    }
    if (verification?.critic !== undefined) {
      const m = slugFileModified(root, slugDir, realSlug, 'critic.json');
      if (m && m > updated) updated = m;
    }
    const unresolvedPins = pendingDesignFeedbackFor(root, realDesignRoot, entry.name)?.unresolvedCount ?? 0;
    studies.push({
      slug: entry.name,
      ...(manifest?.title ? { title: manifest.title } : {}),
      ...(manifest?.track ? { track: manifest.track } : {}),
      ...(manifest?.meta ? { meta: manifest.meta } : {}),
      ...(manifest && manifest.presets.length > 0 ? { presets: manifest.presets } : {}),
      files,
      ...(briefs.length > 0 ? { briefs } : {}),
      ...(stage ? { stage } : {}),
      ...(plates.length > 0 ? { plates } : {}),
      ...(manifest?.verify ? { verify: manifest.verify } : {}),
      ...(verification ? { verification } : {}),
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
  return { colors, typography, spacing, rounded, source: 'design-md', sourcePath: 'DESIGN.md' };
}

function hasAnyPlateImage(root: string, dirAbs: string, dirReal: string): boolean {
  const seen = new Set<string>();
  const walk = (dir: string): boolean => {
    const realDir = fold(realpathSync.native(dir));
    if (seen.has(realDir)) return false;
    seen.add(realDir);
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    for (const child of entries) {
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
      if (!isInside(dirReal, realChild)) continue;
      if (st.isDirectory()) {
        if (walk(abs)) return true;
      } else if (st.isFile() && PLATE_EXTS.has(extname(child.name).toLowerCase())) {
        return true;
      }
    }
    return false;
  };
  return walk(dirAbs);
}

function resolvePlatesManifest(
  root: string,
  realRoot: string,
  docsDesignReal: string,
  platesAbs: string,
  platesReal: string,
  isDefaultDocsDesignPlates: boolean,
  problems?: string[],
): string | null {
  const checkManifest = (candAbs: string, containerReal: string, label: string): string | null => {
    const refusal = linkRefusal(root, candAbs);
    if (refusal !== null) {
      problems?.push(`${label}: ${refusalText(refusal)}`);
      return null;
    }
    if (!existsSync(candAbs)) return null;
    let realFile: string;
    let st;
    try {
      realFile = realpathSync.native(candAbs);
      st = statSync(realFile);
    } catch (e) {
      problems?.push(`${label}: ${(e as Error).message}`);
      return null;
    }
    if (!st.isFile()) return null;
    if (!isInside(containerReal, realFile) || !isInside(realRoot, realFile)) {
      problems?.push(`${label}: leads outside the repository`);
      return null;
    }
    if (st.size > MAX_CANON_BYTES) {
      problems?.push(`${label}: exceeds ${MAX_CANON_BYTES} byte read limit`);
      return null;
    }
    return realFile;
  };

  const relDir = relative(realRoot, platesReal).replace(/\\/g, '/');
  const primary = checkManifest(join(platesAbs, 'plates.json'), platesReal, `${relDir}/plates.json`);
  if (primary !== null) return primary;
  if (isDefaultDocsDesignPlates) {
    return checkManifest(join(root, 'docs', 'design', 'plates.json'), docsDesignReal, 'docs/design/plates.json');
  }
  return null;
}

function hasDotSegment(p: string): boolean {
  const norm = p.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
  if (!norm) return true;
  return norm.split('/').some((seg) => seg.startsWith('.'));
}

/**
 * Resolves permanent Living Canon targets (`tokens`, `kit`, `plates`) using explicit `.nexus/config.json`
 * `designCanon` overrides when set, or zero-config `docs/design/` defaults when omitted.
 * Enforces `isUnsafeRepoRelPath`, dot-segment rejection, `linkRefusal`, and `realpathSync` containment on every slot.
 */
export function resolveDesignCanonPaths(
  root: string,
  config: Pick<NexusConfig, 'designCanon'>,
  problems?: string[],
  rejectedSlots?: ReadonlySet<DesignCanonSlot>,
): ResolvedDesignCanonPaths {
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    problems?.push((e as Error).message);
    return { tokens: null, kit: null, plates: null };
  }
  const resolvedRoot = resolve(root);
  const docsDesignAbs = join(realRoot, 'docs', 'design');
  let docsDesignReal = docsDesignAbs;
  try {
    if (existsSync(docsDesignAbs) && linkRefusal(root, docsDesignAbs) === null) {
      docsDesignReal = realpathSync.native(docsDesignAbs);
    }
  } catch {
    // keep default docsDesignAbs
  }

  const dc = config.designCanon;

  // 1. Tokens
  let tokens: ResolvedDesignCanonPaths['tokens'] = null;
  if (dc?.tokens !== undefined) {
    const raw = dc.tokens.trim();
    if (!raw || isUnsafeRepoRelPath(raw)) {
      problems?.push(`designCanon.tokens: ${dc.tokens} must stay inside the repository`);
    } else if (hasDotSegment(raw)) {
      problems?.push(`designCanon.tokens: ${raw} cannot contain dot-prefixed segments`);
    } else if (extname(raw).toLowerCase() !== '.json') {
      problems?.push(`designCanon.tokens: ${raw} must be a .json file`);
    } else {
      const abs = resolve(root, raw);
      if (!isInside(resolvedRoot, abs)) {
        problems?.push(`designCanon.tokens: ${raw} leads outside the repository`);
      } else {
        const refusal = linkRefusal(root, abs);
        if (refusal !== null) {
          problems?.push(`designCanon.tokens: ${raw}: ${refusalText(refusal)}`);
        } else if (!existsSync(abs)) {
          problems?.push(`designCanon.tokens: ${raw} does not exist`);
        } else {
          try {
            const real = realpathSync.native(abs);
            const st = statSync(real);
            const relReal = relative(realRoot, real).replace(/\\/g, '/');
            if (!isInside(realRoot, real)) {
              problems?.push(`designCanon.tokens: ${raw} resolves outside the repository`);
            } else if (hasDotSegment(relReal)) {
              problems?.push(`designCanon.tokens: ${raw} resolves to a hidden dot-prefixed path`);
            } else if (!st.isFile()) {
              problems?.push(`designCanon.tokens: ${raw} must be a file`);
            } else if (extname(real).toLowerCase() !== '.json') {
              problems?.push(`designCanon.tokens: ${raw} must be a .json file`);
            } else if (st.size > MAX_CANON_BYTES) {
              problems?.push(`designCanon.tokens: ${raw} exceeds ${MAX_CANON_BYTES} byte read limit`);
            } else {
              tokens = { rel: relReal, real };
            }
          } catch (e) {
            problems?.push(`designCanon.tokens: ${raw}: ${(e as Error).message}`);
          }
        }
      }
    }
  } else if (!rejectedSlots?.has('tokens')) {
    const abs = resolve(root, 'docs', 'design', 'tokens.json');
    const refusal = linkRefusal(root, abs);
    if (refusal !== null) {
      problems?.push(`docs/design/tokens.json: ${refusalText(refusal)}`);
    } else if (existsSync(abs)) {
      try {
        const real = realpathSync.native(abs);
        const st = statSync(real);
        if (!isInside(realRoot, real)) {
          problems?.push('docs/design/tokens.json: leads outside the repository');
        } else if (st.isFile()) {
          if (st.size > MAX_CANON_BYTES) {
            problems?.push(`docs/design/tokens.json: exceeds ${MAX_CANON_BYTES} byte read limit`);
          } else {
            tokens = { rel: relative(realRoot, real).replace(/\\/g, '/'), real };
          }
        }
      } catch (e) {
        problems?.push(`docs/design/tokens.json: ${(e as Error).message}`);
      }
    }
  }

  // 2. Kit
  const makeKit = (real: string): ResolvedDesignCanonPaths['kit'] => {
    const rootReal = dirname(real);
    return {
      rel: relative(realRoot, real).replace(/\\/g, '/'),
      entry: basename(real),
      real,
      rootReal,
      singleFileOnly: fold(rootReal) === fold(realRoot),
      inDocsDesign: fold(rootReal) === fold(docsDesignReal) || fold(rootReal) === fold(docsDesignAbs),
    };
  };

  let kit: ResolvedDesignCanonPaths['kit'] = null;
  if (dc?.kit !== undefined) {
    const raw = dc.kit.trim();
    if (!raw || isUnsafeRepoRelPath(raw)) {
      problems?.push(`designCanon.kit: ${dc.kit} must stay inside the repository`);
    } else if (hasDotSegment(raw)) {
      problems?.push(`designCanon.kit: ${raw} cannot contain dot-prefixed segments`);
    } else if (extname(raw).toLowerCase() !== '.html') {
      problems?.push(`designCanon.kit: ${raw} must be an .html file`);
    } else {
      const abs = resolve(root, raw);
      if (!isInside(resolvedRoot, abs)) {
        problems?.push(`designCanon.kit: ${raw} leads outside the repository`);
      } else {
        const refusal = linkRefusal(root, abs);
        if (refusal !== null) {
          problems?.push(`designCanon.kit: ${raw}: ${refusalText(refusal)}`);
        } else if (!existsSync(abs)) {
          problems?.push(`designCanon.kit: ${raw} does not exist`);
        } else {
          try {
            const real = realpathSync.native(abs);
            const st = statSync(real);
            const relReal = relative(realRoot, real).replace(/\\/g, '/');
            if (!isInside(realRoot, real)) {
              problems?.push(`designCanon.kit: ${raw} resolves outside the repository`);
            } else if (hasDotSegment(relReal)) {
              problems?.push(`designCanon.kit: ${raw} resolves to a hidden dot-prefixed path`);
            } else if (!st.isFile()) {
              problems?.push(`designCanon.kit: ${raw} must be a file`);
            } else if (extname(real).toLowerCase() !== '.html') {
              problems?.push(`designCanon.kit: ${raw} must be an .html file`);
            } else {
              kit = makeKit(real);
            }
          } catch (e) {
            problems?.push(`designCanon.kit: ${raw}: ${(e as Error).message}`);
          }
        }
      }
    }
  } else if (!rejectedSlots?.has('kit')) {
    for (const candidate of [
      ['docs', 'design', 'kit', 'kit.html'],
      ['docs', 'design', 'kit.html'],
    ] as const) {
      const label = candidate.join('/');
      const abs = resolve(root, ...candidate);
      const refusal = linkRefusal(root, abs);
      if (refusal !== null) {
        problems?.push(`${label}: ${refusalText(refusal)}`);
        break;
      }
      if (!existsSync(abs)) continue;
      try {
        const real = realpathSync.native(abs);
        const st = statSync(real);
        if (!isInside(realRoot, real)) {
          problems?.push(`${label}: leads outside the repository`);
          break;
        }
        if (st.isFile()) {
          kit = makeKit(real);
          break;
        }
      } catch (e) {
        problems?.push(`${label}: ${(e as Error).message}`);
        break;
      }
    }
  }

  // 3. Plates
  let plates: ResolvedDesignCanonPaths['plates'] = null;
  if (dc?.plates !== undefined) {
    const raw = dc.plates.trim();
    if (!raw || isUnsafeRepoRelPath(raw)) {
      problems?.push(`designCanon.plates: ${dc.plates} must stay inside the repository`);
    } else if (hasDotSegment(raw)) {
      problems?.push(`designCanon.plates: ${raw} cannot contain dot-prefixed segments`);
    } else {
      const abs = resolve(root, raw);
      if (!isInside(resolvedRoot, abs)) {
        problems?.push(`designCanon.plates: ${raw} leads outside the repository`);
      } else {
        const refusal = linkRefusal(root, abs);
        if (refusal !== null) {
          problems?.push(`designCanon.plates: ${raw}: ${refusalText(refusal)}`);
        } else if (!existsSync(abs)) {
          problems?.push(`designCanon.plates: ${raw} does not exist`);
        } else {
          try {
            const real = realpathSync.native(abs);
            const st = statSync(real);
            const relReal = relative(realRoot, real).replace(/\\/g, '/');
            if (!isInside(realRoot, real)) {
              problems?.push(`designCanon.plates: ${raw} resolves outside the repository`);
            } else if (fold(real) === fold(realRoot)) {
              problems?.push(`designCanon.plates: ${raw} must point to a subfolder inside the repository`);
            } else if (hasDotSegment(relReal)) {
              problems?.push(`designCanon.plates: ${raw} resolves to a hidden dot-prefixed path`);
            } else if (!st.isDirectory()) {
              problems?.push(`designCanon.plates: ${raw} must be a directory`);
            } else {
              const manifestReal = resolvePlatesManifest(root, realRoot, docsDesignReal, abs, real, false, problems);
              plates = { rel: relReal, real, manifestReal };
            }
          } catch (e) {
            problems?.push(`designCanon.plates: ${raw}: ${(e as Error).message}`);
          }
        }
      }
    }
  } else if (!rejectedSlots?.has('plates')) {
    const defaultPlatesAbs = resolve(root, 'docs', 'design', 'plates');
    const platesRefusal = linkRefusal(root, defaultPlatesAbs);
    if (platesRefusal !== null) {
      problems?.push(`docs/design/plates: ${refusalText(platesRefusal)}`);
    } else if (existsSync(defaultPlatesAbs)) {
      try {
        const real = realpathSync.native(defaultPlatesAbs);
        const st = statSync(real);
        if (!isInside(realRoot, real) || fold(real) === fold(realRoot)) {
          problems?.push('docs/design/plates: leads outside the repository');
        } else if (st.isDirectory()) {
          const manifestReal = resolvePlatesManifest(root, realRoot, docsDesignReal, defaultPlatesAbs, real, true, problems);
          plates = { rel: relative(realRoot, real).replace(/\\/g, '/'), real, manifestReal };
        }
      } catch (e) {
        problems?.push(`docs/design/plates: ${(e as Error).message}`);
      }
    } else {
      const assetsAbs = resolve(root, 'docs', 'design', 'assets');
      const assetsRefusal = linkRefusal(root, assetsAbs);
      if (assetsRefusal !== null) {
        problems?.push(`docs/design/assets: ${refusalText(assetsRefusal)}`);
      } else if (existsSync(assetsAbs)) {
        try {
          const real = realpathSync.native(assetsAbs);
          const st = statSync(real);
          if (!isInside(realRoot, real) || fold(real) === fold(realRoot)) {
            problems?.push('docs/design/assets: leads outside the repository');
          } else if (st.isDirectory() && hasAnyPlateImage(root, assetsAbs, real)) {
            const manifestReal = resolvePlatesManifest(root, realRoot, docsDesignReal, assetsAbs, real, false, problems);
            plates = { rel: relative(realRoot, real).replace(/\\/g, '/'), real, manifestReal };
          }
        } catch (e) {
          problems?.push(`docs/design/assets: ${(e as Error).message}`);
        }
      }
    }
  }

  return { tokens, kit, plates };
}

function readCanonPlatesManifest(
  root: string,
  realRoot: string,
  platesReal: string,
  manifestReal: string,
  problems: string[],
): Map<string, ParsedPlateEntry> {
  const out = new Map<string, ParsedPlateEntry>();
  const label = relative(realRoot, manifestReal).replace(/\\/g, '/');
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripBom(readFileSync(manifestReal, 'utf8')));
  } catch (e) {
    problems.push(`${label}: ${(e as Error).message}`);
    return out;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    problems.push(`${label}: manifest must be a JSON object`);
    return out;
  }
  const obj = parsed as Record<string, unknown>;
  let entriesObj: Record<string, unknown>;
  if ('plates' in obj) {
    if (typeof obj['plates'] !== 'object' || obj['plates'] === null || Array.isArray(obj['plates'])) {
      problems.push(`${label}: plates must be an object`);
      return out;
    }
    entriesObj = obj['plates'] as Record<string, unknown>;
  } else {
    entriesObj = obj;
  }

  for (const [key, val] of Object.entries(entriesObj)) {
    const trimmed = key.trim();
    const norm = trimmed.replace(/\\/g, '/').replace(/^\.\//, '');
    if (!norm || isUnsafeRepoRelPath(trimmed) || isUnsafeRepoRelPath(norm) || norm.split('/').some((seg) => seg.startsWith('.'))) {
      problems.push(`${label}: ${key} must stay inside plates directory`);
      continue;
    }
    if (!PLATE_EXTS.has(extname(norm).toLowerCase())) {
      problems.push(`${label}: ${norm} must use .png, .jpg, .jpeg, .webp, or .svg`);
      continue;
    }
    const absTarget = resolve(platesReal, norm);
    if (!isInside(platesReal, absTarget)) {
      problems.push(`${label}: ${norm} leads outside plates directory`);
      continue;
    }
    const refusal = linkRefusal(root, absTarget);
    if (refusal !== null) {
      problems.push(`${label}: ${norm}: ${refusalText(refusal)}`);
      continue;
    }
    if (!existsSync(absTarget)) {
      problems.push(`${label}: ${norm} does not exist`);
      continue;
    }
    let realTarget: string;
    let st;
    try {
      realTarget = realpathSync.native(absTarget);
      st = statSync(realTarget);
    } catch (e) {
      problems.push(`${label}: ${norm}: ${(e as Error).message}`);
      continue;
    }
    if (!st.isFile() || !isInside(platesReal, realTarget) || !isInside(realRoot, realTarget)) {
      problems.push(`${label}: ${norm} leads outside plates directory`);
      continue;
    }
    const resolvedKey = relative(platesReal, realTarget).replace(/\\/g, '/');
    if (typeof val !== 'object' || val === null || Array.isArray(val)) {
      problems.push(`${label}: ${resolvedKey} must be an object`);
      continue;
    }
    const rec = val as Record<string, unknown>;
    const entryLabel = asNonEmptyString(rec['label']);
    let kind: DesignPlateKind | undefined;
    if (rec['kind'] !== undefined) {
      if (typeof rec['kind'] === 'string' && PLATE_KIND_SET.has(rec['kind'])) kind = rec['kind'] as DesignPlateKind;
      else problems.push(`${label}: ${resolvedKey}.kind must be cutout, plate, or texture`);
    }
    let provenance: string | undefined;
    if (rec['provenance'] !== undefined) {
      if (typeof rec['provenance'] === 'string') {
        const pt = rec['provenance'].trim();
        if (!pt || pt.length > MAX_PROVENANCE_LEN) {
          problems.push(`${label}: ${resolvedKey}.provenance must be 1-${MAX_PROVENANCE_LEN} characters`);
        } else {
          provenance = pt;
        }
      } else {
        problems.push(`${label}: ${resolvedKey}.provenance must be a string`);
      }
    }
    let bgHint: DesignPlateBg | undefined;
    if (rec['bgHint'] !== undefined) {
      if (typeof rec['bgHint'] === 'string' && PLATE_BG_SET.has(rec['bgHint'])) bgHint = rec['bgHint'] as DesignPlateBg;
      else problems.push(`${label}: ${resolvedKey}.bgHint must be light, dark, or check`);
    }
    out.set(resolvedKey, {
      ...(entryLabel ? { label: entryLabel } : {}),
      ...(kind ? { kind } : {}),
      ...(provenance ? { provenance } : {}),
      ...(bgHint ? { bgHint } : {}),
    });
  }
  return out;
}

function readCanonPlates(
  root: string,
  realRoot: string,
  platesSlot: NonNullable<ResolvedDesignCanonPaths['plates']>,
  problems: string[],
): DesignPlate[] {
  const manifest = platesSlot.manifestReal
    ? readCanonPlatesManifest(root, realRoot, platesSlot.real, platesSlot.manifestReal, problems)
    : new Map<string, ParsedPlateEntry>();
  const plates: DesignPlate[] = [];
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
      if (!isInside(platesSlot.real, realChild) || !isInside(realRoot, realChild)) continue;
      const nextRel = rel ? `${rel}/${child.name}` : child.name;
      if (st.isDirectory()) {
        walk(abs, nextRel);
      } else if (st.isFile() && PLATE_EXTS.has(extname(child.name).toLowerCase())) {
        const info = manifest.get(nextRel);
        const imgMeta = readImageMeta(realChild);
        const kind = info?.kind ?? defaultPlateKind(nextRel);
        const bgHint = info?.bgHint ?? defaultPlateBg(kind);
        plates.push({
          path: nextRel,
          modified: st.mtime.toISOString(),
          kind,
          bytes: imgMeta?.bytes ?? st.size,
          bgHint,
          ...(info?.label ? { label: info.label } : {}),
          ...(imgMeta?.width !== undefined ? { width: imgMeta.width } : {}),
          ...(imgMeta?.height !== undefined ? { height: imgMeta.height } : {}),
          ...(info?.provenance ? { provenance: info.provenance } : {}),
        });
      }
    }
  };
  try {
    walk(platesSlot.real, '');
  } catch (e) {
    problems.push(`${platesSlot.rel}: ${(e as Error).message}`);
  }
  plates.sort((a, b) => a.path.localeCompare(b.path));
  return plates;
}

function readSafeConfig(
  root: string,
  realRoot: string,
  problems: string[],
): { config: NexusConfig; rejectedDesignCanon?: ReadonlySet<DesignCanonSlot> } {
  const empty: NexusConfig = { staticRules: [], protect: [] };
  const configFile = join(root, CONFIG_FILE);
  const configRefusal = linkRefusal(root, configFile);
  if (configRefusal !== null) {
    problems.push(`${CONFIG_FILE}: ${refusalText(configRefusal)}`);
    return { config: empty };
  }
  if (existsSync(configFile)) {
    try {
      const realConfig = realpathSync.native(configFile);
      if (!isInside(realRoot, realConfig)) {
        problems.push(`${CONFIG_FILE}: leads outside the repository`);
        return { config: empty };
      }
    } catch (e) {
      problems.push(`${CONFIG_FILE}: ${(e as Error).message}`);
      return { config: empty };
    }
  }
  const { config, problem: configProblem, rejectedDesignCanon } = readConfig(root);
  if (configProblem !== null) problems.push(`${CONFIG_FILE}: ${configProblem}`);
  return { config, ...(rejectedDesignCanon ? { rejectedDesignCanon } : {}) };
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

function readDesignCanonWithConfig(
  root: string,
  realRoot: string,
  config: NexusConfig,
  problems: string[],
  rejectedDesignCanon?: ReadonlySet<DesignCanonSlot>,
): DesignCanon {
  const product = readCanonDoc(root, realRoot, 'PRODUCT.md', problems);
  const design = readCanonDoc(root, realRoot, 'DESIGN.md', problems);
  const resolved = resolveDesignCanonPaths(root, config, problems, rejectedDesignCanon);

  let tokens: DesignCanonTokensSource | undefined;
  if (resolved.tokens) {
    try {
      const st = statSync(resolved.tokens.real);
      const raw = JSON.parse(stripBom(readFileSync(resolved.tokens.real, 'utf8')));
      const parsed = parseDtcgTokens(raw, resolved.tokens.rel, problems);
      if (parsed) {
        tokens = {
          path: resolved.tokens.rel,
          modified: st.mtime.toISOString(),
          tokens: parsed,
        };
      }
    } catch (e) {
      problems.push(`${resolved.tokens.rel}: ${(e as Error).message}`);
    }
  }

  let kit: DesignCanonKit | undefined;
  if (resolved.kit) {
    try {
      const st = statSync(resolved.kit.real);
      kit = {
        path: resolved.kit.rel,
        entry: resolved.kit.entry,
        modified: st.mtime.toISOString(),
      };
    } catch (e) {
      problems.push(`${resolved.kit.rel}: ${(e as Error).message}`);
    }
  }

  let plates: DesignPlate[] | undefined;
  let platesDir: string | undefined;
  if (resolved.plates) {
    const found = readCanonPlates(root, realRoot, resolved.plates, problems);
    if (found.length > 0) {
      plates = found;
      platesDir = resolved.plates.rel;
    }
  }

  return {
    product,
    design,
    ...(tokens ? { tokens } : {}),
    ...(kit ? { kit } : {}),
    ...(plates && platesDir ? { plates, platesDir } : {}),
  };
}

/** Reads repo-root PRODUCT.md, DESIGN.md, and permanent Living Canon (`docs/design/` or `designCanon` overrides) read-only. */
export function readDesignCanon(root: string): { canon: DesignCanon; problems: string[] } {
  const problems: string[] = [];
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    return { canon: { product: null, design: null }, problems: [(e as Error).message] };
  }
  const { config, rejectedDesignCanon } = readSafeConfig(root, realRoot, problems);
  const canon = readDesignCanonWithConfig(root, realRoot, config, problems, rejectedDesignCanon);
  return { canon, problems };
}

export interface DesignReferenceFile { rel: string; real: string; size: number; mtimeMs: number }

/**
 * Every markdown file behind `references` (as `resolveDesignReferences` returned them), each once, in a stable order.
 * The cockpit's reader and its watcher share this walk, so the watcher sees exactly the files the reader can show, and
 * both stop an entry's walk after `MAX_REF_WALK_ENTRIES`. A refused link, an unreadable folder and the stop itself go to `onProblem`.
 */
export function walkDesignReferences(
  root: string,
  realRoot: string,
  references: readonly string[],
  onProblem: (problem: string) => void = () => {},
): DesignReferenceFile[] {
  const files: DesignReferenceFile[] = [];
  const seenDirs = new Set<string>();
  const seenFiles = new Set<string>();
  let checked = 0;

  const addFile = (rel: string, real: string, st: { size: number; mtimeMs: number }): void => {
    const key = fold(real);
    if (seenFiles.has(key)) return;
    seenFiles.add(key);
    files.push({ rel, real, size: st.size, mtimeMs: st.mtimeMs });
  };

  /** False once the walk has checked all it may. */
  const walk = (dir: string, rel: string): boolean => {
    const realDir = fold(realpathSync.native(dir));
    if (seenDirs.has(realDir)) return true;
    seenDirs.add(realDir);
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const isMd = entry.name.toLowerCase().endsWith('.md');
      if (entry.isFile() && !isMd) continue;
      if (checked >= MAX_REF_WALK_ENTRIES) return false;
      checked += 1;
      const abs = join(dir, entry.name);
      const nextRel = `${rel}/${entry.name}`;
      const refusal = linkRefusal(root, abs);
      if (refusal !== null) {
        onProblem(`designReferences: ${nextRel}: ${refusalText(refusal)}`);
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
        onProblem(`designReferences: ${nextRel} resolves outside the repository`);
        continue;
      }
      if (st.isDirectory()) {
        if (!walk(abs, nextRel)) return false;
      } else if (st.isFile() && isMd) addFile(nextRel, realChild, st);
    }
    return true;
  };

  for (const rel of references) {
    checked = 0;
    const abs = resolve(root, rel);
    const refusal = linkRefusal(root, abs);
    if (refusal !== null) {
      onProblem(`designReferences: ${rel}: ${refusalText(refusal)}`);
      continue;
    }
    try {
      const realTarget = realpathSync.native(abs);
      const st = statSync(realTarget);
      if (!isInside(realRoot, realTarget)) {
        onProblem(`designReferences: ${rel} resolves outside the repository`);
      } else if (st.isDirectory()) {
        if (!walk(abs, rel)) {
          onProblem(`designReferences: ${rel}: stopped after checking ${MAX_REF_WALK_ENTRIES} folders and markdown files`);
        }
      } else if (st.isFile() && rel.toLowerCase().endsWith('.md')) addFile(rel, realTarget, st);
    } catch (e) {
      onProblem(`designReferences: ${rel}: ${(e as Error).message}`);
    }
  }
  return files;
}

function readDesignReferencesWithConfig(root: string, realRoot: string, config: NexusConfig, problems: string[]): DesignCanonRef[] {
  const { references, problems: refProblems } = resolveDesignReferences(root, config);
  problems.push(...refProblems);

  const refs: DesignCanonRef[] = [];
  let capped = false;
  for (const file of walkDesignReferences(root, realRoot, references, (p) => problems.push(p))) {
    if (file.size > MAX_CANON_BYTES) {
      problems.push(`designReferences: ${file.rel}: exceeds ${MAX_CANON_BYTES} byte read limit`);
      continue;
    }
    if (refs.length >= MAX_REF_FILES) {
      if (!capped) problems.push(`designReferences: capped at ${MAX_REF_FILES} markdown files`);
      capped = true;
      continue;
    }
    try {
      refs.push({ path: file.rel, label: file.rel.replace(/\.md$/i, ''), text: bodyText(readFileSync(file.real, 'utf8')) });
    } catch (e) {
      problems.push(`designReferences: ${file.rel}: ${(e as Error).message}`);
    }
  }
  return refs.sort((a, b) => a.path.localeCompare(b.path));
}

/** Combined payload for GET /api/design. */
export function readDesignPayload(root: string): DesignResponse {
  const { studies, problems: studyProblems } = listDesignStudies(root);
  const canonProblems: string[] = [];
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    return { studies, problems: [...studyProblems, (e as Error).message], canon: { product: null, design: null } };
  }
  const { config, rejectedDesignCanon } = readSafeConfig(root, realRoot, canonProblems);
  const canon = readDesignCanonWithConfig(root, realRoot, config, canonProblems, rejectedDesignCanon);
  const refProblems: string[] = [];
  const references = readDesignReferencesWithConfig(root, realRoot, config, refProblems);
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
