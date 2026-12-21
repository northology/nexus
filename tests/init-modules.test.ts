import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAnswers, type InitAnswers } from '../core/init/answers.ts';
import { applyPlan, GITATTRIBUTES_LINES, GITIGNORE_LINES, planInit } from '../core/init/init.ts';
import { addConfig } from '../core/init/shared.ts';
import { runInit } from '../core/init/run.ts';
import { insideGit } from '../core/git.ts';
import { checkVault } from '../core/vault/check.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { NOW, tempDir, treeHash } from './helpers.ts';
import { testStandard } from './init-helpers.ts';
import { applyGenerate, planGenerateAll } from '../core/vault/generate.ts';
import { note, STANDARD, vaultRepo } from './vault-helpers.ts';

function cliIo(cwd: string, env: Record<string, string> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = { cwd, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env };
  return { value, out, err };
}

describe('Core Must-Haves and greenfield git init', () => {
  it('creates .gitattributes, hardened .gitignore (incl. /nul), .nexus/config.json, README.md, .env.example, ideation template, and runs git init -b main', async () => {
    const root = tempDir('nexus-core-init-');
    const answers = parseAnswers({ answers: 1, components: ['api'], tags: ['core'], harnesses: ['claude-code', 'antigravity'] });

    // --check skips git init and writes nothing
    const checkRes = await runInit(root, { standard: STANDARD, answers, fetcher: null, check: true });
    expect(checkRes.plan.problems).toEqual([]);
    expect(checkRes.written).toBe(false);
    expect(checkRes.gitInit).toBe(true);
    expect(insideGit(root)).toBe(false);

    // Apply writes everything and initializes git -b main
    const res = await runInit(root, { standard: STANDARD, answers, fetcher: null, check: false });
    expect(res.plan.problems).toEqual([]);
    expect(res.written).toBe(true);
    expect(res.gitInit).toBe(true);
    expect(insideGit(root)).toBe(true);

    expect(readFileSync(join(root, '.gitattributes'), 'utf8')).toContain('*.sh text eol=lf');
    const gitignore = readFileSync(join(root, '.gitignore'), 'utf8');
    for (const line of ['.env', '.env.*', '!.env.example', '.scratch/', '.superpowers/', '.claude/settings.local.json', '/nul']) {
      expect(gitignore).toContain(line);
    }
    expect(existsSync(join(root, 'README.md'))).toBe(true);
    expect(existsSync(join(root, '.env.example'))).toBe(true);
    expect(existsSync(join(root, 'docs/_meta/templates/ideation-template.md'))).toBe(true);
    expect(JSON.parse(readFileSync(join(root, '.nexus/config.json'), 'utf8'))).toEqual({
      staticRules: ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md'],
      harnesses: ['claude-code', 'antigravity'],
    });
    expect(readFileSync(join(root, 'GEMINI.md'), 'utf8')).toContain('@[Repo rules](./AGENTS.md)');
    expect(readFileSync(join(root, 'GEMINI.md'), 'utf8')).not.toContain('@[Repo rules](./CLAUDE.md)');
    expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toContain('<!-- nexus:rules:start -->');
    expect(checkVault(root)).toMatchObject({ vault: true, findings: [] });
  });

  it('handles /nul in .gitignore cleanly on Windows and marks present on re-check (Review Focus #2)', () => {
    const root = tempDir('nexus-nul-');
    writeFileSync(join(root, '.gitignore'), `${GITIGNORE_LINES.join('\n')}\n`);
    writeFileSync(join(root, '.gitattributes'), `${GITATTRIBUTES_LINES.join('\n')}\n`);
    const plan = planInit(root, { standard: STANDARD, answers: parseAnswers({ answers: 1, components: [], tags: [] }), downloads: null, repoName: 'demo' });
    expect(plan.problems).toEqual([]);
    expect(plan.actions.find((a) => a.path === '.gitignore')?.kind).toBe('present');
    expect(plan.actions.find((a) => a.path === '.gitattributes')?.kind).toBe('present');
  });

  it('treats pre-existing README.md, .env.example, and GEMINI.md as present without overwriting them', () => {
    const root = tempDir('nexus-stubs-');
    writeFileSync(join(root, 'README.md'), '# Existing Readme\n');
    writeFileSync(join(root, '.env.example'), 'EXISTING=1\n');
    writeFileSync(join(root, 'GEMINI.md'), '# Existing Gemini\n');
    const answers = parseAnswers({ answers: 1, components: [], tags: [], harnesses: ['antigravity'] });
    const plan = planInit(root, { standard: STANDARD, answers, downloads: null, repoName: 'demo' });
    expect(plan.problems).toEqual([]);
    for (const file of ['README.md', '.env.example', 'GEMINI.md']) {
      expect(plan.actions.find((a) => a.path === file)?.kind).toBe('present');
    }
    applyPlan(root, plan);
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe('# Existing Readme\n');
    expect(readFileSync(join(root, '.env.example'), 'utf8')).toBe('EXISTING=1\n');
    expect(readFileSync(join(root, 'GEMINI.md'), 'utf8')).toBe('# Existing Gemini\n');
  });
});

describe('Optional Repo Foundation Menu', () => {
  it('scaffolds pythonUv, nodePnpm, githubCi, license, and hygiene cleanly with create-only safety', () => {
    const root = tempDir('nexus-modules-');
    const answers: InitAnswers = parseAnswers({
      answers: 1,
      components: ['api', 'web'],
      tags: [],
      modules: {
        pythonUv: true,
        nodePnpm: true,
        githubCi: true,
        license: 'MIT',
        hygiene: { editorconfig: true, preCommit: true },
      },
    });
    const plan = planInit(root, { standard: STANDARD, answers, downloads: null, repoName: 'acme-app' });
    expect(plan.problems).toEqual([]);
    applyPlan(root, plan);

    const pyproject = readFileSync(join(root, 'pyproject.toml'), 'utf8');
    expect(pyproject).toContain('pythonpath = ["src", "."]');
    expect(readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8')).toContain('allowBuilds');
    expect(existsSync(join(root, 'package.json'))).toBe(true);
    expect(existsSync(join(root, 'tsconfig.json'))).toBe(true);
    const ci = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
    expect(ci).toContain('contents: read');
    expect(ci).toContain('northology/nexus/actions/docs-check@nexus--v');
    expect(ci).toMatch(/actions\/docs-check@nexus--v\d+\.\d+\.\d+/);
    expect(ci).not.toContain('@main');
    expect(existsSync(join(root, 'vitest.config.ts'))).toBe(true);
    expect(readFileSync(join(root, 'pyproject.toml'), 'utf8')).toContain('[dependency-groups]');
    expect(ci).toMatch(/pnpm\/action-setup@v4\r?\n\s+with:\r?\n\s+version:\s*11/);
    const lic = readFileSync(join(root, 'LICENSE'), 'utf8');
    expect(lic).toContain('MIT License');
    expect(lic).toMatch(/Copyright \(c\) 20\d\d /);
    expect(lic).not.toContain('<YEAR>');
    expect(lic).not.toContain('<OWNER>');
    expect(existsSync(join(root, '.editorconfig'))).toBe(true);
    expect(readFileSync(join(root, '.githooks/pre-commit'), 'utf8')).toContain('#!/usr/bin/env sh');
    const gitignore = readFileSync(join(root, '.gitignore'), 'utf8');
    expect(gitignore).toContain('.venv/');
    expect(gitignore).toContain('node_modules/');
  });
});

describe('addConfig and symmetrical --add-harness', () => {
  it('merges staticRules and harnesses additively while preserving protect and unknown keys', () => {
    const existing = JSON.stringify({ protect: ['secrets/**'], futureFlag: true, staticRules: ['CLAUDE.md'], harnesses: ['claude-code'] }, null, 2);
    const r = addConfig(existing, { staticRules: ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md'], harnesses: ['antigravity'] });
    expect(r.status).toBe('add');
    expect(JSON.parse(r.text ?? '')).toEqual({
      protect: ['secrets/**'],
      futureFlag: true,
      staticRules: ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md'],
      harnesses: ['claude-code', 'antigravity'],
    });
  });

  it('supports symmetrical --add-harness claude-code on an Antigravity-initialised repo via CLI', async () => {
    const s = testStandard();
    const root = tempDir('nexus-add-harness-');
    const answers = parseAnswers({ answers: 1, components: ['core'], tags: [], harnesses: ['antigravity'] });
    await runInit(root, { standard: s.standard, answers, fetcher: null, check: false, harness: 'antigravity' });
    expect(existsSync(join(root, 'CLAUDE.md'))).toBe(false);
    expect(existsSync(join(root, '.claude/settings.json'))).toBe(false);

    const t = cliIo(root, { NEXUS_STANDARD_DIR: s.standard });
    expect(await main(['init', '--add-harness', 'claude-code'], t.value)).toBe(0);
    expect(existsSync(join(root, 'CLAUDE.md'))).toBe(true);
    expect(existsSync(join(root, '.claude/settings.json'))).toBe(true);
    expect(JSON.parse(readFileSync(join(root, '.nexus/config.json'), 'utf8'))).toMatchObject({
      harnesses: ['antigravity', 'claude-code'],
      staticRules: expect.arrayContaining(['AGENTS.md', 'GEMINI.md', 'CLAUDE.md']),
    });
  });

  it('stops with an actionable conflict and zero writes when --add-harness codex hits a legacy 1.4.x AGENTS.md block (Review Focus #1)', async () => {
    const root = tempDir('nexus-legacy-block-');
    mkdirSync(join(root, 'docs', '_meta', 'classes'), { recursive: true });
    writeFileSync(join(root, 'AGENTS.md'), [
      '# Legacy Repo',
      '',
      '<!-- nexus:start -->',
      '## Docs vault (nexus)',
      '- Legacy 1.4.x antigravity block without rules markers.',
      '<!-- nexus:end -->',
      '',
    ].join('\n'));
    const before = treeHash(root);
    const t = cliIo(root, { NEXUS_STANDARD_DIR: STANDARD });
    expect(await main(['init', '--add-harness', 'codex'], t.value)).toBe(1);
    expect(t.err.join('\n')).toMatch(/AGENTS\.md.*other content|older 1\.4\.x/i);
    expect(treeHash(root)).toBe(before);
  });

  it('preserves pre-existing 1.4.x Claude Code harness in .nexus/config.json when joining Antigravity so docs generate keeps updating .claude/rules/nexus/', async () => {
    const root = vaultRepo({
      'docs/governance/rules/keep-clean.md': note({ class: 'rule', component: 'shared', status: 'active', tier: 'always' }, '# Keep clean\n'),
      // Legacy 1.4.x Claude Code repo: CLAUDE.md has nexus block, no .nexus/config.json harnesses
      'CLAUDE.md': readFileSync(join(STANDARD, 'claude-block.md'), 'utf8'),
    });

    const t = cliIo(root, { NEXUS_STANDARD_DIR: STANDARD });
    expect(await main(['init', '--add-harness', 'antigravity'], t.value)).toBe(0);
    expect(JSON.parse(readFileSync(join(root, '.nexus/config.json'), 'utf8'))).toMatchObject({
      harnesses: ['claude-code', 'antigravity'],
      staticRules: expect.arrayContaining(['CLAUDE.md', 'AGENTS.md', 'GEMINI.md']),
    });
    const gen = planGenerateAll(root);
    applyGenerate(root, gen);
    expect(existsSync(join(root, '.claude/rules/nexus/keep-clean.md'))).toBe(true);
    expect(existsSync(join(root, '.agents/rules/nexus-keep-clean.md'))).toBe(true);
  });
});
