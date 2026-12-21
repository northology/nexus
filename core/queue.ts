import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NexusError } from './errors.ts';
import { linkRefusal } from './fs-guard.ts';
import { activeBuilds } from './lifecycle.ts';
import { assertReadableName } from './names.ts';
import { BUILD_DIR, buildPath, listBuilds } from './paths.ts';
import { validate } from './schemas.ts';
import { readJson, writeJson } from './store.ts';
import type { ChangeQueue, ChangeQueueItem, QueueAction, QueueItemInput, QueueSection, QueueState } from './types.ts';

export type { ChangeQueue, ChangeQueueItem, QueueAction, QueueItemInput, QueueSection, QueueState };

export const IDLE_QUEUE_FILE = ['.nexus', 'change-queue.json'] as const;
export const BUILD_QUEUE_FILE = 'change-queue.json';

export interface QueueTarget {
  mode: 'build' | 'idle';
  build: string | null;
  file: string;
  displayFile: string;
}

function emptyQueue(updated = '1970-01-01T00:00:00Z'): ChangeQueue {
  return { version: 1, updated, items: [] };
}

export function idleQueuePath(root: string): string {
  return join(root, ...IDLE_QUEUE_FILE);
}

/** The nearest folder at or above `start` holding `.nexus/change-queue.json`, or null. */
export function findIdleQueueRoot(start: string): string | null {
  for (let dir = start; ; ) {
    try {
      if (statSync(idleQueuePath(dir)).isFile()) return dir;
    } catch {
      // keep walking up
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function buildQueuePath(root: string, build: string): string {
  return buildPath(root, build, BUILD_QUEUE_FILE);
}

/**
 * Resolves where the Repo Change Queue lives for this checkout.
 * Checks all un-decommissioned builds in `listBuilds(root)` (preferring `activeBuilds(root)[0]` when omitted) so a
 * build's queued changes remain visible through `close-out` until decommission removes `.build/<build>/`.
 * When `requestedBuild` is explicitly provided and does not exist in `listBuilds(root)`, throws 404.
 */
export function resolveQueueTarget(root: string, requestedBuild?: string | null, opts: { idle?: boolean } = {}): QueueTarget {
  if (opts.idle) {
    return { mode: 'idle', build: null, file: idleQueuePath(root), displayFile: IDLE_QUEUE_FILE.join('/') };
  }
  const builds = existsSync(join(root, BUILD_DIR)) ? listBuilds(root) : [];
  if (requestedBuild) {
    assertReadableName(requestedBuild, 'build name');
    if (!builds.includes(requestedBuild)) {
      throw new NexusError(`No build "${requestedBuild}" in this repo`, 404);
    }
    return {
      mode: 'build',
      build: requestedBuild,
      file: buildQueuePath(root, requestedBuild),
      displayFile: `${BUILD_DIR}/${requestedBuild}/${BUILD_QUEUE_FILE}`,
    };
  }
  if (builds.length > 0) {
    const active = activeBuilds(root);
    const chosen = active[0] ?? builds[0]!;
    return {
      mode: 'build',
      build: chosen,
      file: buildQueuePath(root, chosen),
      displayFile: `${BUILD_DIR}/${chosen}/${BUILD_QUEUE_FILE}`,
    };
  }
  return { mode: 'idle', build: null, file: idleQueuePath(root), displayFile: IDLE_QUEUE_FILE.join('/') };
}

function readQueueFile(root: string, file: string, displayFile: string): ChangeQueue {
  if (linkRefusal(root, file) !== null) throw new NexusError(`${displayFile} cannot be read through a link`, 403);
  if (!existsSync(file)) return emptyQueue();
  const data = readJson(file);
  const errors = validate('change-queue', data);
  if (errors.length) throw new NexusError(`${displayFile} is invalid: ${errors.join('; ')}`);
  return data as ChangeQueue;
}

export function readQueue(root: string, opts: { build?: string | null; idle?: boolean } = {}): QueueState {
  const target = resolveQueueTarget(root, opts.build, { ...(opts.idle !== undefined ? { idle: opts.idle } : {}) });
  return {
    mode: target.mode,
    build: target.build,
    file: target.displayFile,
    queue: readQueueFile(root, target.file, target.displayFile),
  };
}

/**
 * Called by the cockpit server only (`POST /api/queue`). Normalizes and validates items against the change-queue
 * schema and writes atomically to `.build/<build>/change-queue.json` (build mode) or `.nexus/change-queue.json`
 * (idle mode). Never mutates vault files and never grants wall permits.
 */
export function writeQueue(root: string, inputs: unknown, now: string, requestedBuild?: string | null): QueueState {
  if (!Array.isArray(inputs)) throw new NexusError('Queue items must be an array');
  const target = resolveQueueTarget(root, requestedBuild);
  if (linkRefusal(root, target.file) !== null) throw new NexusError(`${target.displayFile} cannot be written through a link`, 403);
  const items: ChangeQueueItem[] = inputs.map((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new NexusError(`Queue item ${i + 1} must be an object`);
    const r = raw as Record<string, unknown>;
    const item: ChangeQueueItem = {
      id: typeof r['id'] === 'string' && r['id'].trim() ? r['id'].trim() : `q-${randomBytes(4).toString('hex')}`,
      action: r['action'] as QueueAction,
      section: r['section'] as QueueSection,
      title: typeof r['title'] === 'string' ? r['title'].trim() : '',
      note: typeof r['note'] === 'string' ? r['note'].trim() : '',
      created: typeof r['created'] === 'string' && r['created'] ? r['created'] : now,
      ...(typeof r['targetId'] === 'string' && r['targetId'] ? { targetId: r['targetId'] } : {}),
      ...(typeof r['location'] === 'string' && r['location'] ? { location: r['location'] } : {}),
    };
    return item;
  });
  const queue: ChangeQueue = { version: 1, updated: now, items };
  const errors = validate('change-queue', queue);
  if (errors.length) throw new NexusError(`Queue is invalid: ${errors.join('; ')}`);
  mkdirSync(dirname(target.file), { recursive: true });
  writeJson(target.file, queue);
  return { mode: target.mode, build: target.build, file: target.displayFile, queue };
}

/**
 * Clears ONLY the idle `.nexus/change-queue.json` file. Never touches walled `.build/<build>/change-queue.json`, so
 * pre-approved CLI access cannot erase a user's build-scoped queue.
 */
export function clearIdleQueue(root: string): boolean {
  const file = idleQueuePath(root);
  if (linkRefusal(root, file) !== null) return false;
  if (!existsSync(file)) return false;
  rmSync(file, { force: true });
  return true;
}

/** Stat signature across idle and build queue files so watchRepo pushes live SSE updates when a queue changes. */
export function queueSignature(root: string): string {
  const paths: string[] = [idleQueuePath(root)];
  const buildDir = join(root, BUILD_DIR);
  if (linkRefusal(root, buildDir) === null && existsSync(buildDir)) {
    for (const b of listBuilds(root)) paths.push(buildQueuePath(root, b));
  }
  const parts: string[] = [];
  for (const p of paths) {
    if (linkRefusal(root, p) !== null) continue;
    try {
      const s = statSync(p);
      parts.push(`${p}:${s.size}-${s.mtimeMs}`);
    } catch {
      // missing file
    }
  }
  return parts.sort().join(',');
}

export function formatQueueLines(items: ChangeQueueItem[]): string[] {
  return items.map((i) => {
    const loc = i.location ? ` (${i.location})` : '';
    const note = i.note ? ` · ${i.note}` : '';
    return `  ${i.action.padEnd(7)} [${i.section}] ${i.title}${loc}${note}`;
  });
}
