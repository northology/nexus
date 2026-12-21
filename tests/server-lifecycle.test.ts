import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GITIGNORE_LINES } from '../core/init/init.ts';
import {
  probeServerHealth,
  readServerRecord,
  removeServerRecordIfOwned,
  serverRecordPath,
  stopRecordedServer,
  writeServerRecord,
  type ServerRecord,
} from '../server/lifecycle.ts';
import { startServer, type RunningServer } from '../server/server.ts';
import { ARTIFACTS, NOW, exampleRepo, tempDir } from './helpers.ts';
import { isolatedEnv } from './governance-helpers.ts';

const COCKPIT = join(ARTIFACTS, 'cockpit-placeholder');
const open: RunningServer[] = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((s) => s.close()));
});

async function start(root: string): Promise<RunningServer> {
  const s = await startServer({ root, cockpitDir: COCKPIT, port: 0, now: () => NOW, inventory: { ...isolatedEnv(tempDir()), ceiling: tempDir() } });
  open.push(s);
  return s;
}

describe('server lifecycle (.nexus/server.json)', () => {
  it('adds .nexus/server.json to GITIGNORE_LINES', () => {
    expect(GITIGNORE_LINES).toContain('.nexus/server.json');
  });

  it('writes .nexus/server.json without CSRF token and removes only when pid and port match', () => {
    const root = tempDir('nexus-srv-rec-');
    const rec: ServerRecord & { token?: string } = {
      pid: 4242,
      port: 4410,
      assetPort: 51234,
      url: 'http://127.0.0.1:4410/',
      assets: 'http://127.0.0.1:51234/',
      root,
      started: NOW,
      token: 'secret-csrf-token',
    };
    writeServerRecord(root, rec);
    const raw = readFileSync(serverRecordPath(root), 'utf8');
    expect(raw).not.toContain('secret-csrf-token');
    expect(raw).not.toContain('"token"');
    expect(readServerRecord(root)).toMatchObject({ pid: 4242, port: 4410, assetPort: 51234, root });

    // A secondary server closing on a different port or pid never unlinks the primary record.
    expect(removeServerRecordIfOwned(root, 4242, 4500)).toBe(false);
    expect(removeServerRecordIfOwned(root, 9999, 4410)).toBe(false);
    expect(existsSync(serverRecordPath(root))).toBe(true);

    // Owner unlinks cleanly.
    expect(removeServerRecordIfOwned(root, 4242, 4410)).toBe(true);
    expect(existsSync(serverRecordPath(root))).toBe(false);
  });

  it('probeServerHealth distinguishes live, dead, and foreign-root servers', async () => {
    const rootA = exampleRepo();
    const rootB = exampleRepo();
    const sA = await start(rootA);

    expect(await probeServerHealth(sA.url, rootA, process.pid)).toBe('live');
    expect(await probeServerHealth(sA.url, rootB, process.pid)).toBe('foreign');
    expect(await probeServerHealth(sA.url, rootA, process.pid + 99999)).toBe('foreign');

    await sA.close();
    open.pop();
    expect(await probeServerHealth(sA.url, rootA, process.pid)).toBe('dead');
  });

  it('refuses to kill a foreign-root server on the recorded port and removes only the stale local record (Review Focus #4)', async () => {
    const rootA = exampleRepo();
    const rootB = exampleRepo();
    const sB = await start(rootB);
    writeServerRecord(rootA, {
      pid: process.pid,
      port: sB.port,
      assetPort: Number(new URL(sB.assets).port),
      url: sB.url,
      assets: sB.assets,
      root: rootA,
      started: NOW,
    });
    const kill = vi.fn();
    const res = await stopRecordedServer(rootA, { kill });
    expect(res.outcome).toBe('foreign');
    expect(kill).not.toHaveBeenCalled();
    expect(existsSync(serverRecordPath(rootA))).toBe(false);
  });

  it('stops a verified live matching-root server and directly removes .nexus/server.json (Windows-safe)', async () => {
    const root = exampleRepo();
    const s = await start(root);
    writeServerRecord(root, {
      pid: process.pid,
      port: s.port,
      assetPort: Number(new URL(s.assets).port),
      url: s.url,
      assets: s.assets,
      root,
      started: NOW,
    });
    let alive = true;
    const kill = vi.fn((_pid: number, sig?: NodeJS.Signals | number) => {
      if (sig === 'SIGTERM') {
        alive = false;
        void s.close();
      } else if (!alive) {
        const err = new Error('ESRCH') as NodeJS.ErrnoException;
        err.code = 'ESRCH';
        throw err;
      }
    });
    const res = await stopRecordedServer(root, { kill, waitMs: 500 });
    expect(res.outcome).toBe('stopped');
    expect(kill).toHaveBeenCalledWith(process.pid, 'SIGTERM');
    expect(existsSync(serverRecordPath(root))).toBe(false);
    // Clean stale file when already dead.
    writeFileSync(serverRecordPath(root), JSON.stringify({ pid: 999999, port: s.port, assetPort: 0, url: s.url, assets: s.assets, root, started: NOW }));
    const stale = await stopRecordedServer(root, { kill: vi.fn() });
    expect(stale.outcome).toBe('stale');
    expect(existsSync(serverRecordPath(root))).toBe(false);
  });

  it('rejects malformed, non-positive pid, or non-loopback server.json coordinates', () => {
    const root = exampleRepo();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    const badRecords = [
      { pid: 0, port: 4410, assetPort: 4411, url: 'http://127.0.0.1:4410/', assets: 'http://127.0.0.1:4411/', root, started: NOW },
      { pid: -1, port: 4410, assetPort: 4411, url: 'http://127.0.0.1:4410/', assets: 'http://127.0.0.1:4411/', root, started: NOW },
      { pid: 1234, port: 4410, assetPort: 4411, url: 'http://evil.example:4410/', assets: 'http://127.0.0.1:4411/', root, started: NOW },
      { pid: 1234, port: 4410, assetPort: 4411, url: 'http://127.0.0.1:4410/?x=1&calc', assets: 'http://127.0.0.1:4411/', root, started: NOW },
      { pid: 1234, port: 4410, assetPort: 4411, url: 'http://127.0.0.1:9999/', assets: 'http://127.0.0.1:4411/', root, started: NOW },
      { pid: 1234, port: 4410, assetPort: 4411, url: 'http://127.0.0.1:4410/', assets: 'http://evil.example:4411/', root, started: NOW },
    ];
    for (const rec of badRecords) {
      writeFileSync(serverRecordPath(root), JSON.stringify(rec));
      expect(readServerRecord(root), JSON.stringify(rec)).toBeNull();
    }
  });

  it('keeps .nexus/server.json if SIGTERM times out while the server PID stays alive', async () => {
    const root = exampleRepo();
    const s = await start(root);
    writeServerRecord(root, {
      pid: process.pid,
      port: s.port,
      assetPort: Number(new URL(s.assets).port),
      url: s.url,
      assets: s.assets,
      root,
      started: NOW,
    });
    const res = await stopRecordedServer(root, { kill: vi.fn(), waitMs: 60 });
    expect(res.outcome).toBe('timeout');
    expect(existsSync(serverRecordPath(root))).toBe(true);
  });
});
