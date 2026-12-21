import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sanitizeForConvert } from '../core/convert/sanitize.ts';
import { readFrontmatter } from '../core/vault/frontmatter.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { NOW, tempDir } from './helpers.ts';

describe('sanitizeForConvert (nexus convert sanitize)', () => {
  it('sanitizes a single markdown file and a directory tree (mirroring subpaths and copying non-.md verbatim)', () => {
    const root = tempDir('nexus-csan-');
    mkdirSync(join(root, 'legacy', 'sub'), { recursive: true });
    writeFileSync(join(root, 'legacy', 'old.md'), '---\ntags: [bad]\nstatus: stale\n---\n# Old\n');
    writeFileSync(join(root, 'legacy', 'sub', 'hr.md'), '---\n\n# Rule\n\n---\n');
    writeFileSync(join(root, 'legacy', 'sub', 'data.csv'), 'a,b\n1,2\n');
    writeFileSync(join(root, 'legacy', '.hidden.md'), '# Hidden\n');

    const single = sanitizeForConvert(root, 'legacy/old.md', 'docs/superpowers/archive/seed/old.md', 'seed');
    expect(single.written).toEqual(['docs/superpowers/archive/seed/old.md']);
    expect(single.fallbackTxt).toEqual([]);
    const singleText = readFileSync(join(root, 'docs/superpowers/archive/seed/old.md'), 'utf8');
    expect(readFrontmatter(singleText).data).toEqual({ class: 'report', component: 'shared', build: 'seed' });
    expect(singleText).toContain('```yaml\ntags: [bad]\nstatus: stale\n```');

    const tree = sanitizeForConvert(root, 'legacy', 'docs/superpowers/archive/seed/tree', 'seed');
    expect(tree.written).toEqual([
      'docs/superpowers/archive/seed/tree/old.md',
      'docs/superpowers/archive/seed/tree/sub/data.csv',
      'docs/superpowers/archive/seed/tree/sub/hr.md',
    ]);
    expect(existsSync(join(root, 'docs/superpowers/archive/seed/tree/.hidden.md'))).toBe(false);
    expect(readFileSync(join(root, 'docs/superpowers/archive/seed/tree/sub/hr.md'), 'utf8')).toContain('***\n\n# Rule');
    expect(readFileSync(join(root, 'docs/superpowers/archive/seed/tree/sub/data.csv'), 'utf8')).toBe('a,b\n1,2\n');
  });

  it('refuses relative ../ escapes and symlinks pointing outside the repo', () => {
    const parent = tempDir('nexus-csan-parent-');
    const root = join(parent, 'repo');
    mkdirSync(root, { recursive: true });
    writeFileSync(join(parent, 'secret.md'), '# Secret\n');
    writeFileSync(join(root, 'ok.md'), '# Ok\n');

    expect(() => sanitizeForConvert(root, '../secret.md', 'out.md', 'seed')).toThrow(/outside the repo/i);
    expect(() => sanitizeForConvert(root, 'ok.md', '../escape.md', 'seed')).toThrow(/outside the repo/i);
    expect(() => sanitizeForConvert(root, 'ok.md', '.git/hooks/pre-commit', 'seed')).toThrow(/\.git/i);
    expect(() => sanitizeForConvert(root, 'ok.md', 'ok.md', 'seed')).toThrow(/in place/i);
    mkdirSync(join(root, 'sub', 'nested'), { recursive: true });
    expect(() => sanitizeForConvert(root, 'sub', 'sub/nested', 'seed')).toThrow(/inside source/i);
    expect(() => sanitizeForConvert(root, 'ok.md', 'sub', 'seed')).toThrow(/existing directory/i);

    let linked = false;
    try {
      symlinkSync(join(parent, 'secret.md'), join(root, 'link.md'));
      symlinkSync(join(parent, 'dangling-outside.md'), join(root, 'dangling-dest.md'));
      linked = true;
    } catch {
      // Symlinks may require elevated privileges on some Windows setups.
    }
    if (linked) {
      expect(() => sanitizeForConvert(root, 'link.md', 'out.md', 'seed')).toThrow(/outside the repo|link/i);
      expect(() => sanitizeForConvert(root, 'ok.md', 'dangling-dest.md', 'seed')).toThrow(/symbolic link|outside/i);
      expect(existsSync(join(parent, 'dangling-outside.md'))).toBe(false);
    }
  });

  it('runs via CLI `nexus convert sanitize <src> <dest> --build <name> --json`', async () => {
    const root = tempDir('nexus-csan-cli-');
    writeFileSync(join(root, 'old.md'), '---\nowner: x\n---\n# Old\n');
    const out: string[] = [];
    const err: string[] = [];
    const io: CliIO = { cwd: root, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env: {} };
    expect(await main(['convert', 'sanitize', 'old.md', 'out/old.md', '--build', 'seed', '--json'], io)).toBe(0);
    expect(JSON.parse(out.join('\n'))).toEqual({ written: ['out/old.md'], fallbackTxt: [] });
    expect(err).toEqual([]);
  });
});
