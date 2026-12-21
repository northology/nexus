import { randomBytes } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DESIGN_DIR } from './design.ts';
import { NexusError } from './errors.ts';
import { fsCode, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { assertReadableName, isReadableName } from './names.ts';
import { validate } from './schemas.ts';
import { readJson, writeJson } from './store.ts';
import type { DesignFeedback, DesignPin, DesignPinInput, DesignPinKind, PendingDesignFeedback } from './types.ts';

export type { DesignFeedback, DesignPin, DesignPinInput, DesignPinKind, PendingDesignFeedback };

export const FEEDBACK_FILE = 'feedback.json';
export const MAX_PINS_PER_STUDY = 100;

function emptyFeedback(updated = '1970-01-01T00:00:00Z'): DesignFeedback {
  return { version: 1, updated, pins: [] };
}

export function feedbackPath(root: string, slug: string): string {
  return join(root, ...DESIGN_DIR, slug, FEEDBACK_FILE);
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100 || 0;
}

function resolveSlugFeedback(root: string, slug: string): { file: string; displayFile: string; exists: boolean } {
  assertReadableName(slug, 'design study name');
  const designRoot = resolve(root, ...DESIGN_DIR);
  const slugDir = join(designRoot, slug);
  const file = join(slugDir, FEEDBACK_FILE);
  const displayFile = `.scratch/design/${slug}/${FEEDBACK_FILE}`;

  const rootRefusal = linkRefusal(root, designRoot);
  if (rootRefusal !== null) throw new NexusError(`.scratch/design: ${refusalText(rootRefusal)}`, 403);
  const slugRefusal = linkRefusal(root, slugDir);
  if (slugRefusal !== null) throw new NexusError(`.scratch/design/${slug}: ${refusalText(slugRefusal)}`, 403);
  const fileRefusal = linkRefusal(root, file);
  if (fileRefusal !== null) throw new NexusError(`${displayFile}: ${refusalText(fileRefusal)}`, 403);

  let designLstat;
  try {
    designLstat = lstatSync(designRoot);
  } catch (e) {
    if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') throw new NexusError(`No design study "${slug}"`, 404);
    throw new NexusError(`.scratch/design cannot be checked: ${(e as Error).message}`, 403);
  }
  if (designLstat.isSymbolicLink()) throw new NexusError('.scratch/design cannot be accessed through a link', 403);
  if (!designLstat.isDirectory()) throw new NexusError(`No design study "${slug}"`, 404);

  let realRoot: string;
  let realDesignRoot: string;
  try {
    realRoot = realpathSync.native(root);
    realDesignRoot = realpathSync.native(designRoot);
  } catch (e) {
    throw new NexusError(`.scratch/design cannot be checked: ${(e as Error).message}`, 403);
  }
  if (!isInside(realRoot, realDesignRoot)) throw new NexusError('.scratch/design leads outside the repository', 403);

  let slugLstat;
  try {
    slugLstat = lstatSync(slugDir);
  } catch (e) {
    if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') throw new NexusError(`No design study "${slug}"`, 404);
    throw new NexusError(`.scratch/design/${slug} cannot be checked: ${(e as Error).message}`, 403);
  }
  if (slugLstat.isSymbolicLink()) throw new NexusError(`.scratch/design/${slug} cannot be accessed through a link`, 403);
  if (!slugLstat.isDirectory()) throw new NexusError(`No design study "${slug}"`, 404);

  let realSlugDir: string;
  try {
    realSlugDir = realpathSync.native(slugDir);
  } catch (e) {
    throw new NexusError(`.scratch/design/${slug} cannot be checked: ${(e as Error).message}`, 403);
  }
  if (!isInside(realDesignRoot, realSlugDir)) throw new NexusError(`.scratch/design/${slug} leads outside .scratch/design`, 403);

  let fileExists = false;
  try {
    const fileLstat = lstatSync(file);
    if (fileLstat.isSymbolicLink()) throw new NexusError(`${displayFile} cannot be accessed through a link`, 403);
    if (!fileLstat.isFile()) throw new NexusError(`${displayFile} is not a regular file`, 403);
    const realFile = realpathSync.native(file);
    if (!isInside(realSlugDir, realFile)) throw new NexusError(`${displayFile} leads outside .scratch/design/${slug}`, 403);
    fileExists = true;
  } catch (e) {
    if (e instanceof NexusError) throw e;
    if (fsCode(e) !== 'ENOENT' && fsCode(e) !== 'ENOTDIR') {
      throw new NexusError(`${displayFile} cannot be checked: ${(e as Error).message}`, 403);
    }
  }

  return { file, displayFile, exists: fileExists };
}

/**
 * Reads and validates `.scratch/design/<slug>/feedback.json`. Returns an empty default when absent,
 * `404` for unknown slugs, and `403` when any path segment is a link or escapes containment.
 */
export function readDesignFeedback(root: string, slug: string): DesignFeedback {
  const { file, displayFile, exists } = resolveSlugFeedback(root, slug);
  if (!exists) return emptyFeedback();
  const data = readJson(file);
  const errors = validate('design-feedback', data);
  if (errors.length) throw new NexusError(`${displayFile} is invalid: ${errors.join('; ')}`);
  return data as DesignFeedback;
}

/**
 * Normalizes, validates, and atomically writes `.scratch/design/<slug>/feedback.json`.
 * Calling with an empty array deletes `feedback.json` so resolved/cleared studies leave no empty file behind.
 */
export function writeDesignFeedback(root: string, slug: string, inputs: unknown, now: string): DesignFeedback {
  if (!Array.isArray(inputs)) throw new NexusError('Feedback pins must be an array');
  const { file } = resolveSlugFeedback(root, slug);
  const pins: DesignPin[] = inputs.map((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new NexusError(`Pin ${i + 1} must be an object`);
    const r = raw as Record<string, unknown>;
    const pin: Record<string, unknown> = {
      id: typeof r['id'] === 'string' && r['id'].trim() ? r['id'].trim() : `p-${randomBytes(4).toString('hex')}`,
      page: typeof r['page'] === 'string' ? r['page'].trim() : '',
      viewport: typeof r['viewport'] === 'string' ? r['viewport'].trim() : '',
      theme: r['theme'],
      xPct: typeof r['xPct'] === 'number' && Number.isFinite(r['xPct']) ? roundTwo(r['xPct']) : r['xPct'],
      yPct: typeof r['yPct'] === 'number' && Number.isFinite(r['yPct']) ? roundTwo(r['yPct']) : r['yPct'],
      kind: r['kind'],
      note: typeof r['note'] === 'string' ? r['note'].trim() : '',
      created: typeof r['created'] === 'string' && r['created'] ? r['created'] : now,
    };
    if (r['scrollY'] !== undefined) {
      pin['scrollY'] = typeof r['scrollY'] === 'number' && Number.isFinite(r['scrollY']) ? Math.round(r['scrollY']) || 0 : r['scrollY'];
    }
    if (r['docH'] !== undefined) {
      pin['docH'] = typeof r['docH'] === 'number' && Number.isFinite(r['docH']) ? Math.round(r['docH']) || 0 : r['docH'];
    }
    if (r['resolved'] === true) pin['resolved'] = true;
    else if (r['resolved'] !== undefined && r['resolved'] !== false) pin['resolved'] = r['resolved'];
    return pin as unknown as DesignPin;
  });

  const feedback: DesignFeedback = { version: 1, updated: now, pins };
  const errors = validate('design-feedback', feedback);
  if (errors.length) throw new NexusError(`Design feedback is invalid: ${errors.join('; ')}`);

  if (pins.length === 0) {
    if (existsSync(file)) rmSync(file, { force: true });
    return { version: 1, updated: now, pins: [] };
  }
  writeJson(file, feedback);
  return feedback;
}

/** Walks up from `start` until a folder containing a contained, non-symlink `.scratch/design` directory is found. */
export function findDesignRoot(start: string): string | null {
  for (let dir = resolve(start); ; ) {
    try {
      const designRoot = join(dir, ...DESIGN_DIR);
      if (linkRefusal(dir, designRoot) === null) {
        const st = lstatSync(designRoot);
        if (!st.isSymbolicLink() && st.isDirectory()) {
          if (isInside(realpathSync.native(dir), realpathSync.native(designRoot))) return dir;
        }
      }
    } catch {
      // keep walking up
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Fast, fail-silent scan of `.scratch/design/` for studies with unresolved pins.
 * Skips symlinks, non-directories, invalid slugs, missing files, and invalid/corrupt JSON without throwing.
 */
export function listPendingDesignFeedback(root: string): PendingDesignFeedback[] {
  try {
    const designRoot = resolve(root, ...DESIGN_DIR);
    if (linkRefusal(root, designRoot) !== null) return [];
    const rootLstat = lstatSync(designRoot);
    if (rootLstat.isSymbolicLink() || !rootLstat.isDirectory()) return [];
    const realRoot = realpathSync.native(root);
    const realDesignRoot = realpathSync.native(designRoot);
    if (!isInside(realRoot, realDesignRoot)) return [];

    const out: PendingDesignFeedback[] = [];
    for (const entry of readdirSync(designRoot, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || !isReadableName(entry.name)) continue;
      if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
      try {
        const slugDir = join(designRoot, entry.name);
        if (linkRefusal(root, slugDir) !== null) continue;
        const realSlugDir = realpathSync.native(slugDir);
        if (!isInside(realDesignRoot, realSlugDir)) continue;

        const file = join(slugDir, FEEDBACK_FILE);
        if (linkRefusal(root, file) !== null) continue;
        const fileLstat = lstatSync(file);
        if (fileLstat.isSymbolicLink() || !fileLstat.isFile()) continue;
        const realFile = realpathSync.native(file);
        if (!isInside(realSlugDir, realFile)) continue;

        const data = readJson(realFile);
        if (validate('design-feedback', data).length > 0) continue;
        const feedback = data as DesignFeedback;
        const totalCount = feedback.pins.length;
        const unresolvedCount = feedback.pins.filter((p) => p.resolved !== true).length;
        if (unresolvedCount > 0) {
          out.push({
            slug: entry.name,
            unresolvedCount,
            totalCount,
            file: `.scratch/design/${entry.name}/${FEEDBACK_FILE}`,
          });
        }
      } catch {
        // skip unreadable or invalid study feedback without failing the scan
      }
    }
    return out.sort((a, b) => a.slug.localeCompare(b.slug));
  } catch {
    return [];
  }
}
