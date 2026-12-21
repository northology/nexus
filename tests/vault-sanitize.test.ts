import { describe, expect, it } from 'vitest';
import { readFrontmatter } from '../core/vault/frontmatter.ts';
import { withMarker } from '../core/vault/generated.ts';
import { sanitizeArchivedMarkdown } from '../core/vault/sanitize.ts';

describe('sanitizeArchivedMarkdown', () => {
  it('fences valid leading YAML frontmatter into a yaml block under clean nexus frontmatter', () => {
    const raw = '---\ntags: [unregistered]\nstatus: legacy-draft\nowner: team\n---\n# Legacy Doc\n\nBody text.\n';
    const out = sanitizeArchivedMarkdown(raw, { build: 'my-build', dest: 'docs/superpowers/archive/my-build/legacy.md' });
    expect(out.dest).toBe('docs/superpowers/archive/my-build/legacy.md');
    expect(readFrontmatter(out.text).data).toEqual({ class: 'report', component: 'shared', build: 'my-build' });
    expect(out.text).toContain('```yaml\ntags: [unregistered]\nstatus: legacy-draft\nowner: team\n```\n# Legacy Doc\n\nBody text.\n');
  });

  it('supports a custom archive class such as brief', () => {
    const raw = '---\ntitle: Initiative\ntags: [unregistered]\n---\n# Brief\n';
    const out = sanitizeArchivedMarkdown(raw, { cls: 'brief', build: 'my-build', dest: 'docs/superpowers/archive/my-build/brief.md' });
    expect(readFrontmatter(out.text).data).toEqual({ class: 'brief', component: 'shared', build: 'my-build' });
    expect(out.text).toContain('```yaml\ntitle: Initiative\ntags: [unregistered]\n```\n# Brief\n');
  });

  it('rewrites a bare leading --- horizontal rule to *** instead of misreading two rules as frontmatter', () => {
    const raw = '---\n\n# Heading\n\nSome text.\n\n---\n\nFooter.\n';
    const out = sanitizeArchivedMarkdown(raw, { build: 'my-build', dest: 'docs/superpowers/archive/my-build/hr.md' });
    expect(readFrontmatter(out.text).data).toEqual({ class: 'report', component: 'shared', build: 'my-build' });
    expect(out.text).not.toContain('```yaml');
    expect(out.text).toContain('***\n\n# Heading\n\nSome text.\n\n---\n\nFooter.\n');

    // A heading-only body between two --- rules parses as an empty YAML comment block; must still be treated as an HR.
    const headingOnly = '---\n\n# Rule\n\n---\n';
    const out2 = sanitizeArchivedMarkdown(headingOnly, { build: 'my-build', dest: 'docs/superpowers/archive/my-build/hr2.md' });
    expect(out2.text).not.toContain('```yaml');
    expect(out2.text).toContain('***\n\n# Rule\n\n---\n');
  });

  it('rewrites an unclosed leading --- horizontal rule to *** cleanly', () => {
    const raw = '---\n# Solo rule\n';
    const out = sanitizeArchivedMarkdown(raw, { build: 'my-build', dest: 'docs/superpowers/archive/my-build/solo.md' });
    expect(readFrontmatter(out.text).data).toEqual({ class: 'report', component: 'shared', build: 'my-build' });
    expect(out.text).toContain('***\n# Solo rule\n');
  });

  it('falls back to .txt when body holds a dataviewjs block, sits in assets/, or carries a generated marker', () => {
    const js = '# Query\n\n```dataviewjs\ndv.list([1])\n```\n';
    expect(sanitizeArchivedMarkdown(js, { build: 'b', dest: 'a/q.md' })).toEqual({ dest: 'a/q.md.txt', text: js });
    expect(sanitizeArchivedMarkdown('# Shot\n', { build: 'b', dest: 'a/assets/s.md' })).toEqual({ dest: 'a/assets/s.md.txt', text: '# Shot\n' });
    const gen = withMarker('# Hub\n', 'the vault');
    expect(sanitizeArchivedMarkdown(gen, { build: 'b', dest: 'a/h.md' })).toEqual({ dest: 'a/h.md.txt', text: gen });
  });

  it('strips a leading UTF-8 BOM and uses a collision-safe fence when legacy YAML contains backticks', () => {
    const bomYaml = '\uFEFF---\ntags: [bad]\nexample: |\n  ```\n  ```dataviewjs\n  dv.list()\n  ```\n---\n# Title\n';
    const out = sanitizeArchivedMarkdown(bomYaml, { build: 'b', dest: 'a/bom.md' });
    expect(out.dest).toBe('a/bom.md');
    expect(readFrontmatter(out.text).data).toEqual({ class: 'report', component: 'shared', build: 'b' });
    expect(out.text).toContain('````yaml\n');
    expect(out.text).not.toContain('\uFEFF');

    const bomHr = '\uFEFF---\n\n# Heading\n';
    const outHr = sanitizeArchivedMarkdown(bomHr, { build: 'b', dest: 'a/hr.md' });
    expect(outHr.text).toContain('***\n\n# Heading\n');
  });
});
