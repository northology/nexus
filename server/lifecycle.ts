import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { linkRefusal } from '../core/fs-guard.ts';
import { stripBom, writeJson } from '../core/store.ts';

export const SERVER_RECORD = ['.nexus', 'server.json'] as const;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function isValidLoopbackUrl(rawUrl: string, expectedPort: number): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:') return false;
    if (!LOOPBACK_HOSTS.has(u.hostname.toLowerCase())) return false;
    if (Number(u.port) !== expectedPort) return false;
    if (u.pathname !== '/' || u.search !== '' || u.hash !== '') return false;
    return true;
  } catch {
    return false;
  }
}

export interface ServerRecord {
  pid: number;
  port: number;
  assetPort: number;
  url: string;
  assets: string;
  root: string;
  started: string;
}

export type HealthStatus = 'live' | 'dead' | 'foreign';

export function serverRecordPath(root: string): string {
  return join(root, ...SERVER_RECORD);
}

export function sameCanonicalRoot(a: string, b: string): boolean {
  const norm = (p: string): string => {
    let r = resolve(p);
    try {
      r = realpathSync.native(r);
    } catch {
      // Compare resolved path if realpath is unavailable.
    }
    r = r.split(sep).join('/').replace(/\/+$/, '');
    return process.platform === 'win32' ? r.toLowerCase() : r;
  };
  return norm(a) === norm(b);
}

export function readServerRecord(root: string): ServerRecord | null {
  const file = serverRecordPath(root);
  if (linkRefusal(root, file) !== null || !existsSync(file)) return null;
  try {
    const raw = JSON.parse(stripBom(readFileSync(file, 'utf8'))) as Record<string, unknown>;
    if (
      typeof raw['pid'] !== 'number' ||
      !Number.isInteger(raw['pid']) ||
      raw['pid'] <= 0 ||
      typeof raw['port'] !== 'number' ||
      !Number.isInteger(raw['port']) ||
      raw['port'] < 1 ||
      raw['port'] > 65535 ||
      typeof raw['assetPort'] !== 'number' ||
      !Number.isInteger(raw['assetPort']) ||
      raw['assetPort'] < 0 ||
      raw['assetPort'] > 65535 ||
      typeof raw['url'] !== 'string' ||
      !isValidLoopbackUrl(raw['url'], raw['port']) ||
      typeof raw['assets'] !== 'string' ||
      (raw['assetPort'] > 0 && !isValidLoopbackUrl(raw['assets'], raw['assetPort'])) ||
      typeof raw['root'] !== 'string' ||
      typeof raw['started'] !== 'string'
    ) {
      return null;
    }
    return {
      pid: raw['pid'],
      port: raw['port'],
      assetPort: raw['assetPort'],
      url: raw['url'],
      assets: raw['assets'],
      root: raw['root'],
      started: raw['started'],
    };
  } catch {
    return null;
  }
}

/** Writes .nexus/server.json atomically, containing only non-sensitive server coordinates (never the CSRF token). */
export function writeServerRecord(root: string, record: ServerRecord): void {
  const file = serverRecordPath(root);
  mkdirSync(dirname(file), { recursive: true });
  const clean: ServerRecord = {
    pid: record.pid,
    port: record.port,
    assetPort: record.assetPort,
    url: record.url,
    assets: record.assets,
    root: record.root,
    started: record.started,
  };
  writeJson(file, clean);
}

/** Removes .nexus/server.json only when the recorded pid and port match this server instance. */
export function removeServerRecordIfOwned(root: string, pid: number, port: number): boolean {
  const current = readServerRecord(root);
  if (!current || current.pid !== pid || current.port !== port) return false;
  rmSync(serverRecordPath(root), { force: true });
  return true;
}

export async function probeServerHealth(
  url: string,
  expectedRoot: string,
  expectedPid: number,
  opts: { timeoutMs?: number; fetch?: typeof fetch } = {},
): Promise<HealthStatus> {
  const doFetch = opts.fetch ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 1000;
  try {
    const base = url.replace(/\/?$/, '/');
    const res = await doFetch(`${base}api/health`, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
    if (!res.ok) return 'foreign';
    const body = (await res.json()) as { ok?: unknown; root?: unknown; pid?: unknown };
    if (body.ok !== true || typeof body.root !== 'string' || typeof body.pid !== 'number') return 'foreign';
    return sameCanonicalRoot(body.root, expectedRoot) && body.pid === expectedPid ? 'live' : 'foreign';
  } catch {
    return 'dead';
  }
}

export async function stopRecordedServer(
  root: string,
  opts: { timeoutMs?: number; fetch?: typeof fetch; kill?: (pid: number, signal?: NodeJS.Signals | number) => void; waitMs?: number } = {},
): Promise<{ outcome: 'missing' | 'stale' | 'foreign' | 'stopped' | 'timeout'; record?: ServerRecord }> {
  const file = serverRecordPath(root);
  const record = readServerRecord(root);
  if (!record) {
    if (existsSync(file)) rmSync(file, { force: true });
    return { outcome: 'missing' };
  }
  const health = await probeServerHealth(record.url, root, record.pid, {
    ...(opts.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
    ...(opts.fetch ? { fetch: opts.fetch } : {}),
  });
  if (health === 'dead') {
    rmSync(file, { force: true });
    return { outcome: 'stale', record };
  }
  if (health === 'foreign') {
    rmSync(file, { force: true });
    return { outcome: 'foreign', record };
  }
  const kill = opts.kill ?? ((pid: number, signal?: NodeJS.Signals | number) => process.kill(pid, signal));
  try {
    kill(record.pid, 'SIGTERM');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ESRCH') throw e;
  }
  const deadline = Date.now() + (opts.waitMs ?? 2000);
  let exited = false;
  while (Date.now() < deadline) {
    try {
      kill(record.pid, 0);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ESRCH') {
        exited = true;
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  if (!exited) return { outcome: 'timeout', record };
  // Remove directly after confirming exit: on Windows, SIGTERM terminates Node immediately without running exit hooks.
  rmSync(file, { force: true });
  return { outcome: 'stopped', record };
}
