import { randomBytes } from 'node:crypto';
import { lstatSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DESIGN_DIR } from './design-paths.ts';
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
  return withOwnIds(data as DesignFeedback);
}

/**
 * Gives a pin whose id an earlier pin already has one of its own (`p-1` → `p-1-2`). Only a file edited by hand holds
 * such a pair, and a save would refuse it, so without this every change to that study would fail.
 */
function withOwnIds(feedback: DesignFeedback): DesignFeedback {
  const seen = new Set<string>();
  const taken = new Set(feedback.pins.map((p) => p.id));
  const pins = feedback.pins.map((pin) => {
    let id = pin.id;
    for (let n = 2; seen.has(id) || (id !== pin.id && taken.has(id)); n += 1) id = `${pin.id.slice(0, 58)}-${n}`;
    seen.add(id);
    return id === pin.id ? pin : { ...pin, id };
  });
  return { ...feedback, pins };
}

/**
 * Normalizes, validates, and atomically writes `.scratch/design/<slug>/feedback.json`.
 * Calling with an empty array deletes `feedback.json` so resolved/cleared studies leave no empty file behind.
 */
export function writeDesignFeedback(root: string, slug: string, inputs: unknown, now: string): DesignFeedback {
  if (!Array.isArray(inputs)) throw new NexusError('Feedback pins must be an array');
  if (inputs.length > MAX_PINS_PER_STUDY) {
    throw new NexusError(`Design feedback is invalid: ${inputs.length} pins, and a study holds at most ${MAX_PINS_PER_STUDY}`);
  }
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
  // Resolve and delete act on a pin by its id, so two pins sharing one would change together.
  const seen = new Map<string, number>();
  pins.forEach((pin, i) => {
    const first = seen.get(pin.id);
    if (first !== undefined) throw new NexusError(`Design feedback is invalid: pins ${first + 1} and ${i + 1} share the id "${pin.id}"`);
    seen.set(pin.id, i);
  });

  if (pins.length === 0) {
    rmSync(file, { force: true });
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
 * Open pins for one study folder, or null when it has none. Fail-silent: a link, a missing file or invalid JSON is
 * null too. `realDesignRoot` is the resolved `.scratch/design/`, already checked to be inside the repository.
 */
export function pendingDesignFeedbackFor(root: string, realDesignRoot: string, slug: string): PendingDesignFeedback | null {
  try {
    const slugDir = join(resolve(root, ...DESIGN_DIR), slug);
    if (linkRefusal(root, slugDir) !== null || lstatSync(slugDir).isSymbolicLink()) return null;
    const realSlugDir = realpathSync.native(slugDir);
    if (!isInside(realDesignRoot, realSlugDir)) return null;

    const file = join(slugDir, FEEDBACK_FILE);
    if (linkRefusal(root, file) !== null) return null;
    const fileLstat = lstatSync(file);
    if (fileLstat.isSymbolicLink() || !fileLstat.isFile()) return null;
    const realFile = realpathSync.native(file);
    if (!isInside(realSlugDir, realFile)) return null;

    const data = readJson(realFile);
    if (validate('design-feedback', data).length > 0) return null;
    const { pins } = data as DesignFeedback;
    const unresolvedCount = pins.filter((p) => p.resolved !== true).length;
    if (unresolvedCount === 0) return null;
    return { slug, unresolvedCount, totalCount: pins.length, file: `.scratch/design/${slug}/${FEEDBACK_FILE}` };
  } catch {
    return null;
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
    const realDesignRoot = realpathSync.native(designRoot);
    if (!isInside(realpathSync.native(root), realDesignRoot)) return [];

    const out: PendingDesignFeedback[] = [];
    for (const entry of readdirSync(designRoot, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || !isReadableName(entry.name)) continue;
      if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
      const pending = pendingDesignFeedbackFor(root, realDesignRoot, entry.name);
      if (pending) out.push(pending);
    }
    return out.sort((a, b) => a.slug.localeCompare(b.slug));
  } catch {
    return [];
  }
}
