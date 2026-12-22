import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatScan, scanRepo } from '../core/convert/scan.ts';
import { git } from '../core/git.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { NOW, tempDir } from './helpers.ts';

const ENV = {
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

function put(root: string, files: Record<string, string>) {
  for (const [rel, text] of Object.entries(files)) {
    const abs = join(root, rel);
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text);
  }
}

function initGit(root: string, files: Record<string, string>) {
  git(root, ['init', '-b', 'main'], { env: ENV });
  put(root, files);
  git(root, ['add', '-A'], { env: ENV });
  git(root, ['commit', '-q', '-m', 'init'], { env: ENV });
}

describe('scanRepo (nexus convert scan)', () => {
  it('reports clean git state, zero traps (exit code 1 happy path), charters, stack, and Tier 1 on a simple repo', () => {
    const root = tempDir('nexus-scan-clean-');
    initGit(root, {
      'package.json': '{"name":"demo"}\n',
      'README.md': '# Demo\n',
      'PRODUCT.md': '# Product\n',
      'src/index.ts': 'export const ok = true;\n',
      'docs/notes.md': '# Old notes\n',
      '.gitignore': '/logs/\n/reports/\n',
    });
    const r = scanRepo(root);
    expect(r.git.insideGit).toBe(true);
    expect(r.git.branch).toBe('main');
    expect(r.git.clean).toBe(true);
    expect(r.git.headExists).toBe(true);
    expect(r.hasVault).toBe(false);
    expect(r.alignmentDocs).toEqual(['PRODUCT.md']);
    expect(r.charters).toContain('README.md');
    expect(r.gitignoreTraps).toEqual([]);
    expect(r.staticSiteGenerators).toEqual([]);
    expect(r.coupledRefs).toEqual([]);
    expect(r.legacyMdCount).toBe(1);
    expect(r.tier).toBe(1);
    expect(r.suggestedComponents).toContain('src');
    expect(r.suggestedTags[0]).toBe('start-here');
    expect(r.suggestedTags.length).toBeGreaterThanOrEqual(6);
    expect(r.suggestedTags.length).toBeLessThanOrEqual(10);
    expect(r.suggestedTags).not.toContain('src');
    const formatted = formatScan(r).join('\n');
    expect(formatted).toContain('Tier 1');
    expect(formatted).toContain('tags         start-here');
  });

  it('detects unanchored .gitignore traps, static-site generators, code-coupled docs/ refs, and classifies Tier 2', () => {
    const root = tempDir('nexus-scan-traps-');
    initGit(root, {
      '.gitignore': 'logs\nreports/\n',
      'mkdocs.yml': 'site_name: Demo\n',
      'docs/index.md': '# Site\n',
      'services/api/docs/guide.md': '# API\n',
      'tests/check.ts': "const p = 'docs/index.md';\n",
      'pyproject.toml': '[project]\nname = "demo"\n',
    });
    const r = scanRepo(root);
    expect(r.gitignoreTraps.map((t) => t.path)).toEqual([
      '.build/probe/logs/x.json',
      '.build/probe/documents/reports/x.md',
    ]);
    expect(r.staticSiteGenerators).toContain('mkdocs.yml');
    expect(r.docDirs.map((d) => d.path)).toEqual(['docs', 'services/api/docs']);
    expect(r.coupledRefs.length).toBeGreaterThanOrEqual(1);
    expect(r.coupledRefs[0]).toMatchObject({ file: 'tests/check.ts', line: 1 });
    expect(r.tier).toBe(2);
    expect(r.stacks).toContain('python');
  });

  it('ignores negated .gitignore rules (!pattern) and external URLs containing docs/', () => {
    const root = tempDir('nexus-scan-negate-');
    initGit(root, {
      '.gitignore': 'logs\n!.build/\n!.build/**\n',
      'docs/readme.md': '# Docs\n',
      'src/app.ts': 'const url = "https://playwright.dev/docs/intro";\n',
    });
    const r = scanRepo(root);
    expect(r.gitignoreTraps).toEqual([]);
    expect(r.coupledRefs).toEqual([]);
    expect(r.tier).toBe(1);
  });

  it('runs via CLI `nexus convert scan --json`', async () => {
    const root = tempDir('nexus-scan-cli-');
    initGit(root, { 'README.md': '# Hello\n' });
    const out: string[] = [];
    const err: string[] = [];
    const io: CliIO = { cwd: root, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env: {} };
    expect(await main(['convert', 'scan', '--json'], io)).toBe(0);
    const parsed = JSON.parse(out.join('\n')) as { tier: number; git: { insideGit: boolean } };
    expect(parsed.git.insideGit).toBe(true);
    expect(parsed.tier).toBe(1);
    expect(err).toEqual([]);
  });

  it('derives orthogonal suggestedTags from real repo signals and excludes suggestedComponents', () => {
    const root = tempDir('nexus-scan-tags-');
    initGit(root, {
      'package.json': JSON.stringify({
        name: 'studio-app',
        dependencies: { react: '^19.0.0', firebase: '^11.0.0', zod: '^3.0.0' },
        devDependencies: { typescript: '^5.0.0', vitest: '^3.0.0' },
      }),
      'tsconfig.json': '{}\n',
      'firebase.json': '{}\n',
      'SECURITY.md': '# Security\n',
      '.github/workflows/ci.yml': 'name: CI\n',
      'packages/auth/index.ts': 'export const ok = true;\n',
      'packages/api/index.ts': 'export const ok = true;\n',
    });
    const r = scanRepo(root);
    expect(r.suggestedComponents).toEqual(['api', 'auth']);
    expect(r.suggestedTags[0]).toBe('start-here');
    expect(r.suggestedTags).toContain('stack/typescript');
    expect(r.suggestedTags).toContain('ci');
    expect(r.suggestedTags).toContain('firebase');
    expect(r.suggestedTags).toContain('deploy');
    expect(r.suggestedTags).toContain('testing');
    expect(r.suggestedTags).toContain('security');
    expect(r.suggestedTags).toContain('design-system');
    expect(r.suggestedTags).toContain('data-model');
    expect(r.suggestedTags).not.toContain('auth');
    expect(r.suggestedTags).not.toContain('api');
    expect(r.suggestedTags.length).toBeLessThanOrEqual(10);
  });
});
