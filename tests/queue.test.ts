import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createBuild, setStage } from '../core/build.ts';
import { openGate, submitAnswers, applyAnswers } from '../core/gates.ts';
import { GITIGNORE_LINES } from '../core/init/init.ts';
import { openPermits } from '../core/permits.ts';
import {
  clearIdleQueue,
  queueSignature,
  readQueue,
  resolveQueueTarget,
  writeQueue,
  type QueueItemInput,
} from '../core/queue.ts';
import { validate } from '../core/schemas.ts';
import { runGuard } from '../hooks/guard.ts';
import { runHook } from '../hooks/hook.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { startServer, type RunningServer } from '../server/server.ts';
import { repoSignature } from '../server/events.ts';
import { ARTIFACTS, NOW, exampleRepo, tempDir } from './helpers.ts';
import { isolatedEnv } from './governance-helpers.ts';

const COCKPIT = join(ARTIFACTS, 'cockpit-placeholder');
const open: RunningServer[] = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((s) => s.close()));
});

function cli(cwd: string) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = { cwd, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env: {} };
  return { out, err, value };
}

const SAMPLE_REVISE: QueueItemInput = {
  action: 'revise',
  section: 'decisions',
  targetId: 'a1b2c3d4e5f6',
  location: 'docs/governance/decisions.json#relay:keep-sqlite',
  title: 'Keep SQLite for local state',
  note: 'Document the WAL mode trade-off.',
};

describe('change-queue schema & GITIGNORE_LINES', () => {
  it('adds .nexus/change-queue.json to GITIGNORE_LINES', () => {
    expect(GITIGNORE_LINES).toContain('.nexus/change-queue.json');
  });

  it('requires non-blank note for revise and suggest, and allows empty/omitted note for remove', () => {
    const base = { version: 1, updated: NOW };
    expect(validate('change-queue', { ...base, items: [{ id: 'q-1', ...SAMPLE_REVISE, created: NOW }] })).toEqual([]);
    expect(validate('change-queue', { ...base, items: [{ id: 'q-1', ...SAMPLE_REVISE, note: '   ', created: NOW }] }).length).toBeGreaterThan(0);
    expect(validate('change-queue', { ...base, items: [{ id: 'q-2', action: 'suggest', section: 'rules', title: 'New rule', note: '', created: NOW }] }).length).toBeGreaterThan(0);
    expect(validate('change-queue', { ...base, items: [{ id: 'q-2', action: 'suggest', section: 'rules', title: 'New rule', note: 'Keep bundles small', created: NOW }] })).toEqual([]);
    expect(validate('change-queue', { ...base, items: [{ id: 'q-3', action: 'remove', section: 'memory', targetId: '112233445566', location: '~/.claude/x.md', title: 'Old tip', note: '', created: NOW }] })).toEqual([]);
  });
});

describe('resolveQueueTarget, readQueue, writeQueue & clearIdleQueue', () => {
  it('resolves to idle .nexus/change-queue.json when no build exists', () => {
    const root = tempDir('nexus-q-idle-');
    const target = resolveQueueTarget(root);
    expect(target.mode).toBe('idle');
    expect(target.build).toBeNull();
    expect(target.displayFile).toBe('.nexus/change-queue.json');

    const written = writeQueue(root, [SAMPLE_REVISE], NOW);
    expect(written.queue.items).toHaveLength(1);
    expect(readQueue(root).queue.items[0]?.title).toBe(SAMPLE_REVISE.title);
    expect(clearIdleQueue(root)).toBe(true);
    expect(readQueue(root).queue.items).toEqual([]);
  });

  it('keeps build queue visible through close-out (listBuilds) and returns 404 for unknown explicit build', () => {
    const root = tempDir('nexus-q-closeout-');
    createBuild(root, { name: 'alpha-build', branch: 'build/alpha-build', now: NOW });
    writeQueue(root, [SAMPLE_REVISE], NOW);
    // Finish alpha-build so activeBuilds(root) becomes empty, while listBuilds(root) still holds it.
    openGate(root, 'alpha-build', { name: 'finish-alpha-build', step: 'finish', phase: 'alpha-build', type: 'approve', title: 'Finish', why: 'Done' }, NOW);
    submitAnswers(root, 'alpha-build', 'finish-alpha-build', { decision: 'approve' }, NOW);
    applyAnswers(root, 'alpha-build', 'finish-alpha-build', NOW);
    setStage(root, 'alpha-build', 'close-out');

    const target = resolveQueueTarget(root);
    expect(target.mode).toBe('build');
    expect(target.build).toBe('alpha-build');
    expect(readQueue(root).queue.items).toHaveLength(1);

    // Explicit unknown build throws 404 rather than silently falling back.
    expect(() => resolveQueueTarget(root, 'no-such-build')).toThrow(expect.objectContaining({ status: 404 }));
    // Explicit --idle reads .nexus/change-queue.json even when a build exists.
    expect(readQueue(root, { idle: true }).mode).toBe('idle');
    expect(readQueue(root, { idle: true }).queue.items).toEqual([]);
  });

  it('wall blocks agent edits to .build/*/change-queue.json even in close-out, grants 0 permits, and clearIdleQueue never touches build queue (Review Focus #5)', () => {
    const root = tempDir('nexus-q-wall-');
    createBuild(root, { name: 'alpha-build', branch: 'build/alpha-build', now: NOW });
    writeQueue(root, [SAMPLE_REVISE], NOW);

    const queueFile = join(root, '.build', 'alpha-build', 'change-queue.json');
    expect(existsSync(queueFile)).toBe(true);

    // Zero permits granted for queued items.
    expect(openPermits(root, new Date(NOW))).toEqual([]);

    // Wall blocks Write during active build.
    const activeDeny = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: queueFile } }, { home: tempDir(), win: process.platform === 'win32', now: new Date(NOW) });
    expect(activeDeny).toContain('deny');

    // Finish build to close-out — wall STILL blocks .build/*/change-queue.json.
    openGate(root, 'alpha-build', { name: 'finish-alpha-build', step: 'finish', phase: 'alpha-build', type: 'approve', title: 'Finish', why: 'Done' }, NOW);
    submitAnswers(root, 'alpha-build', 'finish-alpha-build', { decision: 'approve' }, NOW);
    applyAnswers(root, 'alpha-build', 'finish-alpha-build', NOW);
    setStage(root, 'alpha-build', 'close-out');

    const closeoutDeny = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: queueFile } }, { home: tempDir(), win: process.platform === 'win32', now: new Date(NOW) });
    expect(closeoutDeny).toContain('deny');

    // clearIdleQueue does NOT erase .build/alpha-build/change-queue.json.
    clearIdleQueue(root);
    expect(readQueue(root, { build: 'alpha-build' }).queue.items).toHaveLength(1);
  });
});

describe('hook reminder, CLI queue commands, and server /api/queue', () => {
  it('hooks/hook.ts reminds on idle .nexus/change-queue.json only when truly idle and stays silent during builds', () => {
    const root = tempDir('nexus-q-hook-');
    mkdirSync(join(root, '.nexus'), { recursive: true });
    writeQueue(root, [SAMPLE_REVISE], NOW);
    const idleOut = runHook({ cwd: root }, { cli: '/bin/nexus.mjs', now: new Date(NOW) });
    expect(idleOut).toContain('1 pending Repo Change Queue item');
    expect(idleOut).toContain('.nexus/change-queue.json');
    expect(idleOut).toContain('queue clear');

    // Once a build exists, hook stays silent on change-queue.json.
    createBuild(root, { name: 'alpha-build', branch: 'build/alpha-build', now: NOW });
    writeQueue(root, [SAMPLE_REVISE], NOW, 'alpha-build');
    const buildOut = runHook({ cwd: root }, { cli: '/bin/nexus.mjs', now: new Date(NOW) });
    expect(buildOut).not.toContain('Repo Change Queue');
  });

  it('CLI nexus queue list [--build | --idle] [--json] and nexus queue clear work cleanly', async () => {
    const root = tempDir('nexus-q-cli-');
    writeQueue(root, [SAMPLE_REVISE], NOW);
    const listed = cli(root);
    expect(await main(['queue', 'list', '--json'], listed.value)).toBe(0);
    expect(JSON.parse(listed.out.join('\n')).queue.items).toHaveLength(1);

    const cleared = cli(root);
    expect(await main(['queue', 'clear'], cleared.value)).toBe(0);
    expect(cleared.out[0]).toContain('Cleared');
    expect(readQueue(root).queue.items).toEqual([]);
  });

  it('server GET/POST /api/queue requires CSRF token, respects optional build, 404s unknown build, and updates repoSignature', async () => {
    const root = exampleRepo();
    const env = { ...isolatedEnv(tempDir()), ceiling: tempDir() };
    const s = await startServer({ root, cockpitDir: COCKPIT, port: 0, now: () => NOW, inventory: env });
    open.push(s);

    const beforeSig = repoSignature(root, env);
    const initial = await (await fetch(`${s.url}api/queue`)).json();
    expect(initial.mode).toBe('build');
    expect(initial.build).toBe('relay-rebuild');
    expect(initial.queue.items).toEqual([]);

    // Missing token refused.
    const denied = await fetch(`${s.url}api/queue`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [SAMPLE_REVISE] }),
    });
    expect(denied.status).toBe(403);

    // Unknown explicit build returns 404.
    const unknown = await fetch(`${s.url}api/queue?build=ghost-build`);
    expect(unknown.status).toBe(404);

    // Valid token writes .build/relay-rebuild/change-queue.json and changes repoSignature.
    const saved = await fetch(`${s.url}api/queue`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-nexus-token': s.token },
      body: JSON.stringify({ build: 'relay-rebuild', items: [SAMPLE_REVISE] }),
    });
    expect(saved.status).toBe(200);
    const body = await saved.json();
    expect(body.ok).toBe(true);
    expect(body.queue.items).toHaveLength(1);
    expect(queueSignature(root)).not.toBe('');
    expect(repoSignature(root, env)).not.toBe(beforeSig);
  });

  it('idle hook still fires in a post-decommission repo that retains an empty .build/ directory', () => {
    const root = tempDir();
    mkdirSync(join(root, '.build'), { recursive: true });
    writeFileSync(join(root, '.build', '.gitattributes'), '*.json merge=union\n');
    writeQueue(root, [SAMPLE_REVISE], NOW);

    const out = runHook({ cwd: root }, { cli: '/cli/nexus.mjs', now: new Date(NOW) });
    expect(out).toContain('pending Repo Change Queue');
    expect(out).toContain('.nexus/change-queue.json');
    expect(out).toContain('queue clear');
  });
});
