import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBuild, readBuild } from '../core/build.ts';
import { decommissionProblems } from '../core/decommission/record.ts';
import { openGate, submitAnswers } from '../core/gates.ts';
import { proposeGuardrail } from '../core/guardrails.ts';
import { git } from '../core/git.ts';
import { inventoryEnv } from '../core/governance/env.ts';
import { governanceInventory } from '../core/governance/inventory.ts';
import { GITIGNORE_LINES } from '../core/init/init.ts';
import { abandonBuild, activeBuilds, changeStage, isPausedBuild, pauseBuild, resumeBuild } from '../core/lifecycle.ts';
import { checkPhaseStart } from '../core/phases.ts';
import { readSnapshot } from '../core/snapshot.ts';
import { phaseStatus } from '../core/status.ts';
import { runGuard } from '../hooks/guard.ts';
import { buildInProgress } from '../scripts/guard-loader.ts';
import { exampleRepo, tempDir } from './helpers.ts';

const NOW = '2026-12-20T12:00:00Z';
const LATER = '2026-12-20T12:30:00Z';

function gitRepo(): string {
  const dir = tempDir();
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'user.name', 'Test User']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  writeFileSync(join(dir, 'README.md'), '# test\n');
  git(dir, ['add', 'README.md']);
  git(dir, ['commit', '-m', 'init']);
  return dir;
}

function approveGate(root: string, build: string, name: string, title = 'Approve gate'): void {
  openGate(root, build, { name, type: 'approve', title, why: 'User authorisation' }, NOW);
  submitAnswers(root, build, name, { decision: 'approve' }, NOW);
}

describe('mid-build pause, resume, and abandon lifecycle', () => {
  it('adds .nexus/abandoned/ to GITIGNORE_LINES', () => {
    expect(GITIGNORE_LINES).toContain('.nexus/abandoned/');
  });

  it('refuses pause without an approved pause-<phase>-<n> gate and lowers wall only when approved', () => {
    const root = exampleRepo();
    expect(() => pauseBuild(root, 'relay-rebuild', undefined, NOW)).toThrow(/pause-replay-1/i);
    // Unnumbered pause gate is rejected for pauseBuild; numbered pause-replay-1 works.
    approveGate(root, 'relay-rebuild', 'pause-replay-1', 'Pause replay');
    const paused = pauseBuild(root, 'relay-rebuild', undefined, NOW);
    expect(paused.gate).toBe('pause-replay-1');
    expect(paused.build.paused).toEqual({ gate: 'pause-replay-1', at: NOW });
    expect(isPausedBuild(root, 'relay-rebuild')).toBe(true);
    expect(activeBuilds(root)).toEqual([]);
    expect(buildInProgress(root)).toBe(false);

    // Ordinary repo/rule files are writable while paused, but gate answers, resumed markers, and change-queue stay walled!
    const opts = { home: tempDir(), win: process.platform === 'win32', now: new Date(NOW) };
    const allowRule = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, 'CLAUDE.md') } }, opts);
    expect(allowRule).toBe('');
    const denyAns = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, '.build', 'relay-rebuild', 'gates', 'pause-replay-1.answers.json') } }, opts);
    expect(denyAns).toContain('deny');
    const denyResumed = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, '.build', 'relay-rebuild', 'gates', 'pause-replay-1.resumed.json') } }, opts);
    expect(denyResumed).toContain('deny');
    const denyQueue = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, '.build', 'relay-rebuild', 'change-queue.json') } }, opts);
    expect(denyQueue).toContain('deny');
    // C1 regression: build.json stays walled while paused so an agent cannot clear paused or forge a replay.
    const denyBuild = runGuard({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, '.build', 'relay-rebuild', 'build.json') } }, opts);
    expect(denyBuild).toContain('deny');
  });

  it('blocks stage changes, non-abandon gates, and sibling decommission while paused; keeps guardrails listed and phaseStatus healthy', () => {
    const root = exampleRepo();
    // Accept one guardrail on relay-rebuild so inventory lists it while paused.
    proposeGuardrail(root, 'relay-rebuild', { name: 'stay-local-rule', text: 'Stay local always.', source: 'test', raisedBy: 'agent' }, NOW);
    openGate(root, 'relay-rebuild', { name: 'guardrails-test', type: 'mark-list', log: 'guardrails', title: 'Guardrails', why: 'Test', items: [{ name: 'stay-local-rule', text: 'Stay local always.' }] }, NOW);
    submitAnswers(root, 'relay-rebuild', 'guardrails-test', { marks: { 'stay-local-rule': 'accepted' } }, NOW);
    approveGate(root, 'relay-rebuild', 'pause-replay-1');
    pauseBuild(root, 'relay-rebuild', 'pause-replay-1', NOW);

    expect(() => changeStage(root, 'relay-rebuild', 'plan', LATER)).toThrow(/paused/i);
    expect(() => openGate(root, 'relay-rebuild', { name: 'extra-check', type: 'approve', title: 'Extra', why: 'No' }, LATER)).toThrow(/paused/i);
    // Abandon gate IS allowed while paused.
    openGate(root, 'relay-rebuild', { name: 'abandon-relay-rebuild', type: 'approve', title: 'Abandon', why: 'Walk away' }, LATER);

    const status = phaseStatus(root, 'relay-rebuild', new Date(LATER));
    expect(status.next).toContain('paused');
    expect(status.next).toContain('nexus resume');

    const home = tempDir();
    const inv = governanceInventory(root, inventoryEnv({ home, managedDir: join(home, 'managed'), configDir: join(home, '.claude') }));
    expect(inv.items.some((i) => i.kind === 'guardrail')).toBe(true);

    // Decommission problems refuse decommissioning the paused build itself.
    const probs = decommissionProblems(root, 'relay-rebuild', 'check');
    expect(probs.some((p) => /paused/i.test(p))).toBe(true);
  });

  it('prevents replay of an old pause approval after resume via walled .resumed.json (Review Focus #1)', () => {
    const root = exampleRepo();
    approveGate(root, 'relay-rebuild', 'pause-replay-1');
    pauseBuild(root, 'relay-rebuild', undefined, NOW);

    const resumed = resumeBuild(root, 'relay-rebuild', LATER);
    expect(resumed.gate).toBe('pause-replay-1');
    expect(resumed.build.paused).toBeUndefined();
    expect(resumed.build.pauses).toEqual([{ gate: 'pause-replay-1', pausedAt: NOW, resumedAt: LATER }]);
    expect(existsSync(join(root, '.build', 'relay-rebuild', 'gates', 'pause-replay-1.resumed.json'))).toBe(true);
    expect(isPausedBuild(root, 'relay-rebuild')).toBe(false);
    expect(activeBuilds(root)).toEqual(['relay-rebuild']);
    expect(buildInProgress(root)).toBe(true);

    // Snapshot and phaseStatus ignore .resumed.json cleanly.
    const snap = readSnapshot(root, 'relay-rebuild', { progress: false });
    expect(snap.problems).toEqual([]);
    expect(() => phaseStatus(root, 'relay-rebuild')).not.toThrow();

    // Tamper test: re-adding build.paused pointing to pause-replay-1 in build.json MUST NOT lower the wall!
    const buildFile = join(root, '.build', 'relay-rebuild', 'build.json');
    const tampered = { ...(JSON.parse(readFileSync(buildFile, 'utf8')) as object), paused: { gate: 'pause-replay-1', at: LATER } };
    writeFileSync(buildFile, JSON.stringify(tampered, null, 2));
    expect(isPausedBuild(root, 'relay-rebuild')).toBe(false);
    expect(activeBuilds(root)).toEqual(['relay-rebuild']);
    expect(buildInProgress(root)).toBe(true);

    // Restore clean build.json and verify a fresh pause-replay-2 gate works.
    writeFileSync(buildFile, JSON.stringify(resumed.build, null, 2));
    expect(() => pauseBuild(root, 'relay-rebuild', 'pause-replay-1', LATER)).toThrow(/already resumed/i);
    approveGate(root, 'relay-rebuild', 'pause-replay-2');
    const second = pauseBuild(root, 'relay-rebuild', undefined, LATER);
    expect(second.gate).toBe('pause-replay-2');
    expect(isPausedBuild(root, 'relay-rebuild')).toBe(true);
  });

  it('abandons single build cleanly, renames multi-phase branches preserving suffixes, and disambiguates same-day collisions (Review Focus #2)', () => {
    const root = gitRepo();
    git(root, ['checkout', '-b', 'build/demo-work']);
    createBuild(root, { name: 'demo-work', summary: 'demo', branch: 'build/demo-work', now: NOW, phase: 'phase-1' });
    git(root, ['checkout', '-b', 'build/demo-work-phase-2']);

    expect(() => abandonBuild(root, 'demo-work', { now: NOW })).toThrow(/abandon-demo-work/i);
    approveGate(root, 'demo-work', 'abandon-demo-work', 'Abandon demo-work');
    const first = abandonBuild(root, 'demo-work', { now: NOW, date: '2026-12-20' });
    expect(first.archive).toBe('.nexus/abandoned/demo-work-2026-12-20');
    expect(existsSync(join(root, '.build'))).toBe(false);
    expect(existsSync(join(root, '.nexus', 'abandoned', 'demo-work-2026-12-20', 'build.json'))).toBe(true);
    expect(first.renamedBranches).toEqual([
      { from: 'build/demo-work', to: 'abandoned/demo-work-2026-12-20' },
      { from: 'build/demo-work-phase-2', to: 'abandoned/demo-work-2026-12-20-phase-2' },
    ]);
    const branches1 = git(root, ['branch', '--format=%(refname:short)']).split(/\r?\n/).sort();
    expect(branches1).toContain('abandoned/demo-work-2026-12-20');
    expect(branches1).toContain('abandoned/demo-work-2026-12-20-phase-2');
    expect(branches1).not.toContain('build/demo-work');
    expect(branches1).not.toContain('build/demo-work-phase-2');

    // Second abandon of the same build name on the same date disambiguates both directory and branches (-2).
    git(root, ['checkout', 'main']);
    git(root, ['checkout', '-b', 'build/demo-work']);
    createBuild(root, { name: 'demo-work', summary: 'demo 2', branch: 'build/demo-work', now: LATER, phase: 'phase-1' });
    git(root, ['checkout', '-b', 'build/demo-work-phase-2']);
    approveGate(root, 'demo-work', 'abandon-demo-work', 'Abandon again');
    const second = abandonBuild(root, 'demo-work', { now: LATER, date: '2026-12-20' });
    expect(second.archive).toBe('.nexus/abandoned/demo-work-2026-12-20-2');
    expect(second.renamedBranches).toEqual([
      { from: 'build/demo-work', to: 'abandoned/demo-work-2026-12-20-2' },
      { from: 'build/demo-work-phase-2', to: 'abandoned/demo-work-2026-12-20-2-phase-2' },
    ]);
  });

  it('multi-build abandon leaves sibling build, its prefix-colliding branches, and .build/.gitattributes intact (Review Focus #2, I1)', () => {
    const root = gitRepo();
    git(root, ['checkout', '-b', 'build/demo']);
    createBuild(root, { name: 'demo', summary: 'demo', branch: 'build/demo', now: NOW, phase: 'phase-1' });
    git(root, ['checkout', '-b', 'build/demo-phase-2']);
    git(root, ['checkout', 'main']);
    git(root, ['checkout', '-b', 'build/demo-v2']);
    createBuild(root, { name: 'demo-v2', summary: 'demo v2', branch: 'build/demo-v2', now: NOW, phase: 'phase-1' });
    git(root, ['checkout', '-b', 'build/demo-v2-phase-4']);
    approveGate(root, 'demo', 'abandon-demo', 'Abandon demo');

    const res = abandonBuild(root, 'demo', { now: NOW, date: '2026-12-20' });
    expect(res.archive).toBe('.nexus/abandoned/demo-2026-12-20');
    expect(existsSync(join(root, '.build', 'demo'))).toBe(false);
    expect(existsSync(join(root, '.build', 'demo-v2', 'build.json'))).toBe(true);
    expect(existsSync(join(root, '.build', '.gitattributes'))).toBe(true);
    expect(readBuild(root, 'demo-v2').name).toBe('demo-v2');
    expect(res.renamedBranches).toEqual([
      { from: 'build/demo', to: 'abandoned/demo-2026-12-20' },
      { from: 'build/demo-phase-2', to: 'abandoned/demo-2026-12-20-phase-2' },
    ]);
    const branches = git(root, ['branch', '--format=%(refname:short)']).split(/\r?\n/);
    expect(branches).toContain('build/demo-v2');
    expect(branches).toContain('build/demo-v2-phase-4');
  });

  it('refuses non-approve, stepped, or future-phase pause/abandon gates and blocks phase start on colliding pause names', () => {
    const root = exampleRepo();
    expect(() =>
      openGate(root, 'relay-rebuild', { name: 'pause-replay-1', type: 'mark-list', title: 'Bad', why: 'Bad', items: [{ name: 'row-one', text: 'x' }] }, NOW),
    ).toThrow(/approve/i);
    expect(() =>
      openGate(root, 'relay-rebuild', { name: 'pause-replay-1', type: 'approve', step: 'spec', document: 'documents/specs/relay-rebuild-spec.md', title: 'Bad', why: 'Bad' }, NOW),
    ).toThrow(/step/i);
    expect(() =>
      openGate(root, 'relay-rebuild', { name: 'pause-phase-2-1', type: 'approve', title: 'Pre-staged pause', why: 'Bad' }, NOW),
    ).toThrow(/reserved/i);
    expect(() =>
      openGate(root, 'relay-rebuild', { name: 'abandon-relay-rebuild', type: 'approve', title: 'Bad', why: 'Bad', permit: { target: 'CLAUDE.md', change: 'no' } }, NOW),
    ).toThrow(/permit/i);

    // Even if an older/hand-planted pause-<next>-1 file exists in gates/, phase start refuses that phase name.
    openGate(root, 'relay-rebuild', { name: 'finish-replay', step: 'finish', type: 'approve', title: 'Finish', why: 'Finish' }, NOW);
    submitAnswers(root, 'relay-rebuild', 'finish-replay', { decision: 'approve' }, NOW);
    changeStage(root, 'relay-rebuild', 'close-out', NOW);
    writeFileSync(join(root, '.build', 'relay-rebuild', 'gates', 'pause-next-1.answers.json'), JSON.stringify({ gate: 'pause-next-1', decision: 'approve', submitted: NOW }));
    expect(() => checkPhaseStart(root, 'relay-rebuild', 'next')).toThrow(/pause gate/i);
  });
});
