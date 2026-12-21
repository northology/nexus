import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listDesignStudies, parseDesignSwatches, readDesignCanon, readDesignPayload, resolveDesignReferences } from '../core/design.ts';
import { designSignature, watchDesign } from '../server/events.ts';
import { tempDir } from './helpers.ts';

const stops: (() => void)[] = [];
afterEach(() => {
  while (stops.length) stops.pop()?.();
});

describe('listDesignStudies & study.json manifest', () => {
  it('reads plain HTML folders without study.json and never creates .scratch/design/', () => {
    const empty = tempDir();
    expect(listDesignStudies(empty)).toEqual({ studies: [], problems: [] });
    expect(existsSync(join(empty, '.scratch', 'design'))).toBe(false);

    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'grid-study');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(dir, 'b.html'), '<h1>B</h1>');
    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    expect(res.studies).toHaveLength(1);
    expect(res.studies[0]?.files.map((f) => f.path)).toEqual(['a.html', 'b.html']);
  });

  it('parses optional study.json metadata for study and pages', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'lag-study');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'slope.html'), '<h1>Slope</h1>');
    writeFileSync(join(dir, 'dots.html'), '<h1>Dots</h1>');
    writeFileSync(
      join(dir, 'study.json'),
      JSON.stringify({
        title: 'Lag distribution comparison',
        track: 'viz',
        task: 'rank-change',
        n: 42,
        source: 'sample.csv',
        pages: {
          'slope.html': { label: 'Slope chart', idiom: 'slope-chart' },
          './dots.html': { label: 'Dot plot', idiom: 'cleveland-dot', n: '42 rows' },
        },
      }),
    );
    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const study = res.studies[0];
    expect(study?.title).toBe('Lag distribution comparison');
    expect(study?.track).toBe('viz');
    expect(study?.meta).toEqual({ track: 'viz', task: 'rank-change', n: 42, source: 'sample.csv' });
    expect(study?.files.find((f) => f.path === 'slope.html')).toMatchObject({
      label: 'Slope chart',
      meta: { idiom: 'slope-chart' },
    });
    expect(study?.files.find((f) => f.path === 'dots.html')).toMatchObject({
      label: 'Dot plot',
      meta: { idiom: 'cleveland-dot', n: '42 rows' },
    });
  });

  it('degrades gracefully on malformed study.json without dropping HTML pages', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'bad-manifest');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), '<h1>Still shown</h1>');
    writeFileSync(join(dir, 'study.json'), '{ invalid');
    const res = listDesignStudies(root);
    expect(res.studies).toHaveLength(1);
    expect(res.studies[0]?.files.map((f) => f.path)).toEqual(['index.html']);
    expect(res.problems.some((p) => p.includes('study.json'))).toBe(true);
  });

  it('parses UTF-8 BOM-encoded study.json written by Windows PowerShell without errors (FG-B1)', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'bom-study');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), '<h1>BOM OK</h1>');
    writeFileSync(join(dir, 'study.json'), `\uFEFF${JSON.stringify({ title: 'BOM Study', track: 'ui', pages: { 'index.html': { label: 'Home' } } })}`);
    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    expect(res.studies[0]).toMatchObject({ slug: 'bom-study', title: 'BOM Study', track: 'ui' });
    expect(res.studies[0]?.files[0]?.label).toBe('Home');
  });
});

describe('readDesignCanon & strict hex swatch validation', () => {
  it('validates strictly 3/4/6/8-digit CSS hex values and rejects 5/7-digit and non-hex strings', () => {
    const swatches = parseDesignSwatches({
      short3: '#abc',
      short4: '#abcd',
      full6: '#F5F5F3',
      full8: '#11111122',
      bad5: '#12345',
      bad7: '#1234567',
      bad9: '#123456789',
      badFn: 'url(javascript:alert(1))',
      badRgb: 'rgb(17, 17, 17)',
      badName: 'red',
      badEmpty: '',
      nonString: 123,
    });
    expect(swatches).toEqual([
      { name: 'short3', hex: '#abc' },
      { name: 'short4', hex: '#abcd' },
      { name: 'full6', hex: '#F5F5F3' },
      { name: 'full8', hex: '#11111122' },
    ]);
  });

  it('strips YAML frontmatter from DESIGN.md and omits swatches when colors: is absent', () => {
    const root = tempDir();
    writeFileSync(join(root, 'PRODUCT.md'), '# Product\n\nFocused cockpit.\n');
    writeFileSync(
      join(root, 'DESIGN.md'),
      [
        '---',
        'name: demo',
        'colors:',
        '  ground: "#F5F5F3"',
        '  ink: "#111"',
        '  bad5: "#12345"',
        '  bad7: "#1234567"',
        '  inject: "red; background:url(x)"',
        '---',
        '',
        '# Design System',
        '',
        'Ruled sheet.',
      ].join('\n'),
    );
    const { canon, problems } = readDesignCanon(root);
    expect(problems).toEqual([]);
    expect(canon.product).toEqual({ name: 'PRODUCT.md', text: '# Product\n\nFocused cockpit.\n' });
    expect(canon.design?.text).toBe('# Design System\n\nRuled sheet.');
    expect(canon.design?.text).not.toContain('colors:');
    expect(canon.design?.swatches).toEqual([
      { name: 'ground', hex: '#F5F5F3' },
      { name: 'ink', hex: '#111' },
    ]);

    const noColors = tempDir();
    writeFileSync(join(noColors, 'DESIGN.md'), '# Plain Design\n\nNo frontmatter here.\n');
    const plain = readDesignCanon(noColors);
    expect(plain.problems).toEqual([]);
    expect(plain.canon.design).toEqual({ name: 'DESIGN.md', text: '# Plain Design\n\nNo frontmatter here.\n' });
    expect(plain.canon.design?.swatches).toBeUndefined();
    expect(plain.canon.product).toBeNull();
  });

  it('refuses symlinked DESIGN.md leaving the repository', (ctx) => {
    const root = tempDir();
    const outside = tempDir();
    writeFileSync(join(outside, 'secret.md'), '# Outside\n');
    try {
      symlinkSync(join(outside, 'secret.md'), join(root, 'DESIGN.md'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') return ctx.skip();
      throw e;
    }
    const res = readDesignPayload(root);
    expect(res.canon.design).toBeNull();
    expect(res.problems.some((p) => p.includes('DESIGN.md'))).toBe(true);
  });
});

describe('resolveDesignReferences', () => {
  it('returns valid inside-repo paths and refuses .., absolute, drive-relative, missing, and escaping symlinks', (ctx) => {
    const root = tempDir();
    const outside = tempDir();
    mkdirSync(join(root, 'refs'), { recursive: true });
    writeFileSync(join(root, 'refs', 'gold.html'), '<h1>Gold</h1>');
    writeFileSync(join(outside, 'secret.html'), '<h1>Secret</h1>');

    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'secret.html'), join(root, 'refs', 'escape.html'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }

    const res = resolveDesignReferences(root, {
      designReferences: [
        'refs',
        'refs/gold.html',
        '.',
        './',
        '../outside',
        '/etc/passwd',
        'C:relative',
        '~/home-refs',
        'refs/missing.html',
        ...(hasSymlink ? ['refs/escape.html'] : []),
      ],
    });
    expect(res.references).toEqual(['refs', 'refs/gold.html']);
    expect(res.problems.some((p) => p.includes('subfolder or file'))).toBe(true);
    expect(res.problems.some((p) => p.includes('../outside'))).toBe(true);
    expect(res.problems.some((p) => p.includes('/etc/passwd'))).toBe(true);
    expect(res.problems.some((p) => p.includes('C:relative'))).toBe(true);
    expect(res.problems.some((p) => p.includes('~/home-refs'))).toBe(true);
    expect(res.problems.some((p) => p.includes('refs/missing.html'))).toBe(true);
    if (hasSymlink) expect(res.problems.some((p) => p.includes('refs/escape.html'))).toBe(true);
  });
});

describe('watchDesign & designSignature', () => {
  it('fires on .scratch/design creation/edits and DESIGN.md edits without ever creating .scratch/design/', async () => {
    const root = tempDir();
    expect(designSignature(root)).toBe('PRODUCT.md:-|DESIGN.md:-');
    expect(existsSync(join(root, '.scratch', 'design'))).toBe(false);

    let fires = 0;
    const stop = watchDesign(root, () => {
      fires += 1;
    }, { pollMs: 40, debounceMs: 20, fsCoalesceMs: 10 });
    stops.push(stop);

    await new Promise((r) => setTimeout(r, 80));
    expect(fires).toBe(0);
    expect(existsSync(join(root, '.scratch', 'design'))).toBe(false);

    writeFileSync(join(root, 'DESIGN.md'), '# Design\n');
    await new Promise((r) => setTimeout(r, 150));
    expect(fires).toBeGreaterThanOrEqual(1);
    const afterCanon = fires;

    mkdirSync(join(root, '.scratch', 'design', 'live-study'), { recursive: true });
    writeFileSync(join(root, '.scratch', 'design', 'live-study', 'a.html'), '<h1>Live</h1>');
    await new Promise((r) => setTimeout(r, 180));
    expect(fires).toBeGreaterThan(afterCanon);
  });
});
