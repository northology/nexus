import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { writeQueue } from '../core/queue.ts';
import { formatMaintain, maintainVault } from '../core/vault/maintain.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { NOW, tempDir } from './helpers.ts';
import { note, vaultRepo } from './vault-helpers.ts';

const IDENTITY = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };

function git(root: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, ...IDENTITY } }).trim();
}
function put(root: string, rel: string, text: string): void {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}
function commitAll(root: string, message: string): string {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', message);
  return git(root, 'rev-parse', 'HEAD');
}

function repo(files: Record<string, string> = {}): { root: string; first: string } {
  const root = vaultRepo(files, 'clean');
  put(root, 'app/dashboard/metrics/index.ts', 'export const a = 1;\n');
  put(root, 'services/api/retrieval/main.ts', 'export const b = 1;\n');
  git(root, 'init', '-q', '-b', 'main');
  return { root, first: commitAll(root, 'init') };
}

function io(cwd: string) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = { cwd, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env: {} };
  return { value, out, err };
}

const noteFor = (r: ReturnType<typeof maintainVault>, file: string) => r.notes.find((n) => n.note === file);

describe('maintainVault: thing notes and coverage', () => {
  it('counts source commits since the note, detects uncommitted edits, gone sources, and single-file sources', () => {
    const { root, first } = repo();
    put(root, 'services/api/retrieval/main.ts', 'export const b = 2;\n');
    commitAll(root, 'retrieval 1');
    put(root, 'services/api/retrieval/more.ts', 'export {};\n');
    commitAll(root, 'retrieval 2');
    const n = noteFor(maintainVault(root), 'docs/dev/systems/api/retrieval.md');
    expect(n).toMatchObject({ class: 'system', component: 'api', source: 'services/api/retrieval', state: 'present', noteCommit: first, sourceCommits: 2, uncommitted: false });

    put(root, 'app/dashboard/metrics/index.ts', 'export const a = 3;\n');
    expect(noteFor(maintainVault(root), 'docs/data/methods/metrics-index.md')).toMatchObject({ state: 'present', uncommitted: true });

    rmSync(join(root, 'services', 'api', 'retrieval'), { recursive: true });
    commitAll(root, 'drop retrieval');
    const r = maintainVault(root);
    expect(noteFor(r, 'docs/dev/systems/api/retrieval.md')).toMatchObject({ state: 'gone' });
    expect(noteFor(r, 'docs/data/datasets/event-log.md')).toMatchObject({ source: 'v_gold_events', state: 'not-a-path', sourceCommits: 0 });
  });

  it('excludes built-in lockfiles, minified bundles, and config.auditIgnore globs from uncovered', () => {
    const { root } = repo();
    put(root, 'pnpm-lock.yaml', 'lockfileVersion: 9\n');
    put(root, 'uv.lock', 'version = 1\n');
    put(root, 'dist/app.min.js', 'console.log(1);\n');
    put(root, 'generated/schema.json', '{}\n');
    put(root, 'scripts/a.ts', 'export {};\n');
    put(root, '.nexus/config.json', JSON.stringify({ auditIgnore: ['generated/**'] }));

    const r = maintainVault(root);
    expect(r.uncovered.entries.map((e) => e.path)).toEqual(['scripts/a.ts']);
    expect(r.uncovered.ignored).toBe(4);
  });
});

describe('maintainVault: five lenses (issues, decisions, rules, duplicates, alignment, queue)', () => {
  it('gathers open issues, active decisions, duplicate hints, rule overlaps, alignment docs, and idle queue', () => {
    const issuesLog = {
      entries: [
        { build: 'b1', name: 'metrics-axis', text: 'Duplicate of note metrics-axis.', status: 'open', source: 's', time: '2026-01-01T00:00:00Z' },
        { build: 'b1', name: 'retrieval-cache-slow', text: 'services/api/retrieval/main.ts is slow.', status: 'open', source: 's', time: '2026-01-01T00:00:00Z' },
        { build: 'b2', name: 'retrieval-cache-timeout', text: 'services/api/retrieval/main.ts times out.', status: 'open', source: 's', time: '2026-01-02T00:00:00Z' },
        { build: 'b1', name: 'closed-one', text: 'fixed', status: 'closed', closedBy: 'b2', source: 's', time: '2026-01-01T00:00:00Z' },
      ],
    };
    const decisionsLog = {
      entries: [
        { build: 'b1', name: 'use-sqlite-cache', text: 'Cache results in SQLite.', status: 'accepted', source: 's', time: '2026-01-01T00:00:00Z' },
        { build: 'b2', name: 'old-decision', text: 'Old choice', status: 'superseded', supersededBy: 'b3', source: 's', time: '2026-01-01T00:00:00Z' },
      ],
    };
    const { root } = repo({
      'docs/governance/issues.json': `${JSON.stringify(issuesLog, null, 2)}\n`,
      'docs/governance/decisions.json': `${JSON.stringify(decisionsLog, null, 2)}\n`,
      'docs/governance/rules/second-pipeline-rule.md': note({ class: 'rule', status: 'active', tier: 'scoped', paths: ['data/pipelines/**'] }, '# Second pipeline rule\n'),
    });
    put(root, 'PRODUCT.md', '# Product\n');
    put(root, '.nexus/config.json', JSON.stringify({ staticRules: ['PRODUCT.md'] }));
    commitAll(root, 'add product');
    put(root, 'services/api/retrieval/main.ts', 'export const b = 2;\n');
    commitAll(root, 'bump code');
    writeQueue(root, [{ action: 'suggest', section: 'rules', title: 'Add backup rule', note: 'Need nightly backups' }], NOW);

    const r = maintainVault(root);
    // Closed issue and superseded decision are omitted.
    expect(r.issues.map((i) => i.name)).not.toContain('closed-one');
    expect(r.decisions.map((d) => d.name)).toContain('use-sqlite-cache');
    expect(r.decisions.map((d) => d.name)).not.toContain('old-decision');

    // Cross-source duplicate detected for metrics-axis (in both issues.json and issues/metrics-axis.md).
    expect(r.duplicates).toContainEqual({ kind: 'issue', names: ['metrics-axis'], reason: 'cross-source' });
    // Shared-path overlap detected between merge-loads and second-pipeline-rule.
    expect(r.ruleOverlaps).toContainEqual({ rules: ['merge-loads', 'second-pipeline-rule'], reason: 'shared-path' });

    // Alignment docs reported with staticRules & commitsSince.
    expect(r.alignment.find((a) => a.file === 'PRODUCT.md')).toMatchObject({ present: true, inStaticRules: true, commitsSince: 1 });
    expect(r.alignment.find((a) => a.file === 'DESIGN.md')).toMatchObject({ present: false, inStaticRules: false });

    // Idle queue included.
    expect(r.queue).toHaveLength(1);
    expect(r.queue[0]?.title).toBe('Add backup rule');
  });

  it('refuses outside a git repository and without a vault', () => {
    expect(() => maintainVault(vaultRepo({}, 'clean'))).toThrow(/needs a git repository/);
    const bare = tempDir('nexus-vault-');
    git(bare, 'init', '-q');
    expect(() => maintainVault(bare)).toThrow(/not a nexus vault/);
  });

  it('matches trailing-slash directory globs in auditIgnore (M4)', () => {
    const { root } = repo();
    put(root, '.nexus/config.json', JSON.stringify({ auditIgnore: ['generated/'] }) + '\n');
    put(root, 'generated/out/schema.ts', 'export const x = 1;\n');
    put(root, 'scripts/live.ts', 'export const y = 2;\n');
    const r = maintainVault(root);
    const uncoveredPaths = r.uncovered.entries.map((e) => e.path);
    expect(uncoveredPaths).toContain('scripts/live.ts');
    expect(uncoveredPaths.some((p) => p.startsWith('generated'))).toBe(false);
    expect(r.uncovered.ignored).toBeGreaterThanOrEqual(1);
  });
});

describe('nexus docs maintain CLI (and clean removal of docs audit)', () => {
  it('runs nexus docs maintain [--json] and rejects retired docs audit', async () => {
    const { root } = repo();
    put(root, 'scripts/a.ts', 'export {};\n');
    const text = io(root);
    expect(await main(['docs', 'maintain'], text.value)).toBe(0);
    expect(text.out[0]).toMatch(/^nexus docs maintain: \d+ thing notes?, 1 uncovered file, \d+ open issues?, \d+ active decisions?, \d+ active rules?$/);
    expect(formatMaintain(maintainVault(root))[0]).toBe(text.out[0]);

    const json = io(root);
    expect(await main(['docs', 'maintain', '--json'], json.value)).toBe(0);
    expect(JSON.parse(json.out.join('\n'))).toMatchObject({ uncovered: { files: 1 }, alignment: expect.any(Array) });

    // Retired docs audit has no hidden alias.
    const retired = io(root);
    expect(await main(['docs', 'audit'], retired.value)).toBe(1);
    expect(retired.err[0]).toContain('docs maintain');
  });

  it('detects generated-rule drift across all harnesses configured in .nexus/config.json', () => {
    const root = vaultRepo({
      '.nexus/config.json': JSON.stringify({ harnesses: ['claude-code', 'antigravity'] }),
      'docs/governance/rules/rule-a.md': note({ class: 'rule', component: 'shared', status: 'active', tier: 'always' }, '# Rule A\n'),
    });
    git(root, 'init', '-b', 'main');
    commitAll(root, 'init');
    const report = maintainVault(root);
    expect(report.generated.map((g) => g.file)).toEqual(
      expect.arrayContaining(['.claude/rules/nexus/rule-a.md', '.agents/rules/nexus-rule-a.md']),
    );
  });
});
