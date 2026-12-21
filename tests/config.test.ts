import { describe, it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readConfig } from '../core/config.ts';
import { validate } from '../core/schemas.ts';
import { tempDir } from './helpers.ts';

function withConfig(data: unknown): string {
  const root = tempDir();
  mkdirSync(join(root, '.nexus'), { recursive: true });
  writeFileSync(join(root, '.nexus', 'config.json'), typeof data === 'string' ? data : JSON.stringify(data));
  return root;
}

describe('readConfig forward compatibility', () => {
  it('preserves valid protect and staticRules when unknown or invalid optional keys are present', () => {
    const root = withConfig({
      futureFlag: true,
      harnesses: 'bad',
      protect: ['secrets/**'],
      staticRules: ['CLAUDE.md'],
    });
    const res = readConfig(root);
    expect(res.config).toEqual({
      protect: ['secrets/**'],
      staticRules: ['CLAUDE.md'],
    });
    expect(res.problem).toMatch(/futureFlag/);
    expect(res.problem).toMatch(/harnesses/);
  });

  it('reads valid harnesses cleanly with no problem', () => {
    const root = withConfig({
      harnesses: ['claude-code', 'antigravity'],
      protect: ['ops/**'],
    });
    expect(readConfig(root)).toEqual({
      config: {
        staticRules: [],
        protect: ['ops/**'],
        harnesses: ['claude-code', 'antigravity'],
      },
      problem: null,
    });
  });

  it('keeps valid protect entries even when staticRules is invalid', () => {
    const root = withConfig({
      staticRules: ['rules/*.md'],
      protect: ['secrets/**', '../outside/**'],
    });
    const res = readConfig(root);
    expect(res.config).toEqual({
      staticRules: [],
      protect: ['secrets/**'],
    });
    expect(res.problem).toMatch(/staticRules/);
    expect(res.problem).toMatch(/\.\./);
  });

  it('validates harnesses and auditIgnore in config.schema.json and drops .. entries in auditIgnore', () => {
    expect(validate('config', { harnesses: ['claude-code', 'antigravity'], protect: ['ops/**'], auditIgnore: ['generated/**'] })).toEqual([]);
    expect(validate('config', { harnesses: ['unknown-harness'] })).not.toEqual([]);
    expect(validate('config', { harnesses: ['codex', 'codex'] })).not.toEqual([]);
    const root = withConfig({ protect: ['secrets/**'], auditIgnore: ['generated/**', '../escape/**'] });
    const res = readConfig(root);
    expect(res.config).toEqual({ staticRules: [], protect: ['secrets/**'], auditIgnore: ['generated/**'] });
    expect(res.problem).toMatch(/auditIgnore.*\.\./);
  });

  it('validates designReferences and drops .., absolute, drive-relative, and ~/ entries without dropping valid settings', () => {
    expect(validate('config', { designReferences: ['docs/visual-refs', 'specimens/chart.html'] })).toEqual([]);
    expect(validate('config', { designReferences: [''] })).not.toEqual([]);
    const root = withConfig({
      protect: ['secrets/**'],
      staticRules: ['DESIGN.md'],
      designReferences: ['docs/visual-refs', '../outside', '/etc/passwd', 'C:\\temp\\ref', 'C:relative', '~/personal/ref'],
    });
    const res = readConfig(root);
    expect(res.config).toEqual({
      staticRules: ['DESIGN.md'],
      protect: ['secrets/**'],
      designReferences: ['docs/visual-refs'],
    });
    expect(res.problem).toMatch(/\.\.\/outside/);
    expect(res.problem).toMatch(/\/etc\/passwd/);
    expect(res.problem).toMatch(/C:\\temp\\ref/);
    expect(res.problem).toMatch(/C:relative/);
    expect(res.problem).toMatch(/~\/personal\/ref/);
  });
});
