import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { isUnsafeRepoRelPath, type NexusConfig } from './config.ts';
import { fold, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { assertReadableName } from './names.ts';
import { stripBom } from './store.ts';
import type { DesignCanon, DesignCanonDoc, DesignMeta, DesignResponse, DesignStudy, DesignStudyFile, DesignSwatch } from './types.ts';
import { readFrontmatter } from './vault/frontmatter.ts';

export type { DesignCanon, DesignCanonDoc, DesignMeta, DesignResponse, DesignStudy, DesignStudyFile, DesignSwatch };

export const DESIGN_DIR = ['.scratch', 'design'] as const;

const MAX_CANON_BYTES = 512 * 1024;
/** Strictly valid 3-, 4-, 6-, or 8-digit CSS hex colour strings. */
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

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
  pages: Map<string, { label?: string; meta?: DesignMeta }>;
  modified: string;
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
  const pages = new Map<string, { label?: string; meta?: DesignMeta }>();
  const rawPages = obj['pages'];
  if (typeof rawPages === 'object' && rawPages !== null && !Array.isArray(rawPages)) {
    for (const [key, val] of Object.entries(rawPages as Record<string, unknown>)) {
      if (typeof val !== 'object' || val === null || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const normKey = key.replace(/\\/g, '/').replace(/^\.\//, '');
      const label = asNonEmptyString(rec['label']);
      const pageMeta = parseMeta(rec);
      pages.set(normKey, { ...(label ? { label } : {}), ...(pageMeta ? { meta: pageMeta } : {}) });
    }
  }
  return {
    ...(title ? { title } : {}),
    ...(track ? { track } : {}),
    ...(meta ? { meta } : {}),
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
        if (st.isDirectory()) walk(abs, nextRel);
        else if (st.isFile() && child.name.toLowerCase().endsWith('.html')) {
          const info = manifest?.pages.get(nextRel);
          files.push({
            path: nextRel,
            modified: st.mtime.toISOString(),
            ...(info?.label ? { label: info.label } : {}),
            ...(info?.meta ? { meta: info.meta } : {}),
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
    files.sort((a, b) => a.path.localeCompare(b.path));
    let baseUpdated = '';
    try {
      baseUpdated = statSync(realSlug).mtime.toISOString();
    } catch {
      continue;
    }
    let updated = manifest && manifest.modified > baseUpdated ? manifest.modified : baseUpdated;
    for (const f of files) if (f.modified > updated) updated = f.modified;
    studies.push({
      slug: entry.name,
      ...(manifest?.title ? { title: manifest.title } : {}),
      ...(manifest?.track ? { track: manifest.track } : {}),
      ...(manifest?.meta ? { meta: manifest.meta } : {}),
      files,
      updated,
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
  return {
    name,
    text,
    ...(swatches.length > 0 ? { swatches } : {}),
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

/** Combined payload for GET /api/design. */
export function readDesignPayload(root: string): DesignResponse {
  const { studies, problems: studyProblems } = listDesignStudies(root);
  const { canon, problems: canonProblems } = readDesignCanon(root);
  return { studies, problems: [...studyProblems, ...canonProblems], canon };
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
