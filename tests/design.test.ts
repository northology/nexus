import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listDesignStudies, parseDesignSwatches, parseDesignTokens, readDesignCanon, readDesignPayload, resolveDesignReferences } from '../core/design.ts';
import { writeDesignFeedback } from '../core/design-feedback.ts';
import { designSignature, watchDesign } from '../server/events.ts';
import { NOW, tempDir } from './helpers.ts';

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

  it('validates study.json presets[] and per-page thumb paths with containment and extension checks', (ctx) => {
    const root = tempDir();
    const outside = tempDir();
    const dir = join(root, '.scratch', 'design', 'media-study');
    mkdirSync(join(dir, 'thumbs'), { recursive: true });
    writeFileSync(join(root, '.scratch', 'design', 'other.png'), 'x');
    writeFileSync(join(outside, 'secret.png'), 'secret');
    writeFileSync(join(dir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(dir, 'b.html'), '<h1>B</h1>');
    writeFileSync(join(dir, 'c.html'), '<h1>C</h1>');
    writeFileSync(join(dir, 'd.html'), '<h1>D</h1>');
    writeFileSync(join(dir, 'e.html'), '<h1>E</h1>');
    writeFileSync(join(dir, 'f.html'), '<h1>F</h1>');
    writeFileSync(join(dir, 'thumbs', 'a.png'), 'png');
    writeFileSync(join(dir, 'thumbs', 'b.webp'), 'webp');
    writeFileSync(join(dir, 'thumbs', 'c.svg'), '<svg/>');

    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'secret.png'), join(dir, 'thumbs', 'escape.png'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }

    writeFileSync(
      join(dir, 'study.json'),
      JSON.stringify({
        presets: [
          { label: 'Slides 16:9', width: 1200, height: 675 },
          { label: 'Tiny', width: 240, height: 240 },
          { label: 'Max4K', width: 3840, height: 2160 },
          { label: 'Compact', width: 800, height: 600 },
          { label: '', width: 800, height: 600 },
          { label: 'X'.repeat(25), width: 800, height: 600 },
          { label: 'TooNarrow', width: 239, height: 600 },
          { label: 'TooWide', width: 3841, height: 600 },
          { label: 'Float', width: 800, height: 600.5 },
          { label: 'Str', width: '800', height: 600 },
          { label: 'FifthValid', width: 1024, height: 768 },
        ],
        pages: {
          'a.html': { thumb: 'thumbs/a.png' },
          'b.html': { thumb: './thumbs\\b.webp' },
          'c.html': { thumb: 'thumbs/c.svg' },
          'd.html': { thumb: '../other.png' },
          'e.html': { thumb: 'thumbs/not-an-image.html' },
          'f.html': { thumb: hasSymlink ? 'thumbs/escape.png' : 'thumbs/missing.png' },
        },
      }),
    );

    const res = listDesignStudies(root);
    expect(res.studies).toHaveLength(1);
    const study = res.studies[0];
    expect(study?.presets).toEqual([
      { label: 'Slides 16:9', width: 1200, height: 675 },
      { label: 'Tiny', width: 240, height: 240 },
      { label: 'Max4K', width: 3840, height: 2160 },
      { label: 'Compact', width: 800, height: 600 },
    ]);
    expect(study?.files.find((f) => f.path === 'a.html')?.thumb).toBe('thumbs/a.png');
    expect(study?.files.find((f) => f.path === 'b.html')?.thumb).toBe('thumbs/b.webp');
    expect(study?.files.find((f) => f.path === 'c.html')?.thumb).toBe('thumbs/c.svg');
    expect(study?.files.find((f) => f.path === 'd.html')?.thumb).toBeUndefined();
    expect(study?.files.find((f) => f.path === 'e.html')?.thumb).toBeUndefined();
    expect(study?.files.find((f) => f.path === 'f.html')?.thumb).toBeUndefined();
    expect(res.problems.some((p) => p.includes('presets'))).toBe(true);
    expect(res.problems.some((p) => p.includes('d.html') || p.includes('../other.png'))).toBe(true);
    expect(res.problems.some((p) => p.includes('e.html') || p.includes('not-an-image.html'))).toBe(true);
    expect(res.problems.some((p) => p.includes('f.html') || p.includes(hasSymlink ? 'escape.png' : 'missing.png'))).toBe(true);
    void ctx;
  });

  it('collects study-local .md briefs sorted with containment and size cap', () => {
    const root = tempDir();
    const outside = tempDir();
    const dir = join(root, '.scratch', 'design', 'brief-study');
    mkdirSync(join(dir, 'notes'), { recursive: true });
    writeFileSync(join(dir, 'index.html'), '<h1>Index</h1>');
    writeFileSync(join(dir, 'z-brief.md'), '---\ntitle: Z\n---\n\n# Brief\n\nDirection.\n');
    writeFileSync(join(dir, 'notes', 'a-spec.md'), '# Spec\n\nDetails.\n');
    writeFileSync(join(dir, 'huge.md'), 'x'.repeat(512 * 1024 + 1));
    writeFileSync(join(outside, 'leak.md'), '# Secret\n');

    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'leak.md'), join(dir, 'escape.md'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }

    const res = listDesignStudies(root);
    expect(res.studies).toHaveLength(1);
    const briefs = res.studies[0]?.briefs ?? [];
    expect(briefs.map((b) => b.path)).toEqual(['notes/a-spec.md', 'z-brief.md']);
    expect(briefs[0]).toMatchObject({ path: 'notes/a-spec.md', label: 'notes/a-spec', text: '# Spec\n\nDetails.\n' });
    expect(briefs[1]).toMatchObject({ path: 'z-brief.md', label: 'z-brief', text: '# Brief\n\nDirection.\n' });
    expect(briefs[1]?.text).not.toContain('title: Z');
    expect(res.problems.some((p) => p.includes('huge.md'))).toBe(true);
    if (hasSymlink) expect(briefs.some((b) => b.path === 'escape.md')).toBe(false);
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

  it('parses full DESIGN.md frontmatter tokens and CSS --token fallback safely', () => {
    const tokenProblems: string[] = [];
    const tokens = parseDesignTokens(
      {
        colors: {
          ground: '#F5F5F3',
          ink: '#111',
          bad5: '#12345',
          bad7: '#1234567',
          badCss: 'url(javascript:alert(1))',
        },
        typography: {
          title: {
            fontFamily: 'Schibsted Grotesk, sans-serif',
            fontSize: '22px',
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
          },
          unsafe: {
            fontFamily: 'foo; background:url(x)',
            fontSize: '14px',
          },
          badEntry: 'not-an-object',
          empty: {},
        },
        spacing: {
          gutter: '24px',
          unit: 4,
          unsafe: '12px; color: red',
          obj: { bad: true },
        },
        rounded: {
          sm: '2px',
          zero: 0,
          bad: 'url(x)',
        },
      },
      'Ignored because colors block is present: --extra: #00ff00;',
      tokenProblems,
    );
    expect(tokenProblems).toEqual([
      'DESIGN.md: typography.unsafe.fontFamily ignored (invalid or unsafe value)',
      'DESIGN.md: typography.badEntry ignored (must be an object)',
      'DESIGN.md: spacing.unsafe ignored (invalid or unsafe value)',
      'DESIGN.md: spacing.obj ignored (invalid or unsafe value)',
      'DESIGN.md: rounded.bad ignored (invalid or unsafe value)',
    ]);
    expect(tokens).toEqual({
      colors: [
        { name: 'ground', hex: '#F5F5F3' },
        { name: 'ink', hex: '#111' },
      ],
      typography: [
        {
          name: 'title',
          fontFamily: 'Schibsted Grotesk, sans-serif',
          fontSize: '22px',
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacing: '-0.02em',
        },
        {
          name: 'unsafe',
          fontSize: '14px',
        },
      ],
      spacing: [
        { name: 'gutter', value: '24px' },
        { name: 'unit', value: '4' },
      ],
      rounded: [
        { name: 'sm', value: '2px' },
        { name: 'zero', value: '0' },
      ],
    });

    const fallback = parseDesignTokens(
      null,
      [
        '```css',
        ':root {',
        '  --ground: #F5F5F3;',
        '  --ink: #111;',
        '  --alpha: #11111122;',
        '  --short4: #abcd;',
        '  --bad5: #12345;',
        '  --bad7: #1234567;',
        '  --bad9: #123456789;',
        '  --inject: #fff url(javascript:alert(1));',
        '  --inject2: url(javascript:alert(1));',
        '}',
        '[data-theme="dark"] {',
        '  --ground: #141414;',
        '}',
        '```',
      ].join('\n'),
    );
    expect(fallback).toEqual({
      colors: [
        { name: 'ground', hex: '#F5F5F3' },
        { name: 'ink', hex: '#111' },
        { name: 'alpha', hex: '#11111122' },
        { name: 'short4', hex: '#abcd' },
      ],
      typography: [],
      spacing: [],
      rounded: [],
    });

    expect(parseDesignTokens({ colors: { bad: 'red' } }, '--should-not-fallback: #123456;')).toBeUndefined();
    expect(parseDesignTokens(null, '# Plain doc without tokens')).toBeUndefined();

    const root = tempDir();
    writeFileSync(
      join(root, 'DESIGN.md'),
      ['---', 'name: demo', '---', '', '```css', ':root { --accent: #C2301F; }', '```'].join('\n'),
    );
    const loaded = readDesignCanon(root);
    expect(loaded.problems).toEqual([]);
    expect(loaded.canon.design?.swatches).toBeUndefined();
    expect(loaded.canon.design?.tokens?.colors).toEqual([{ name: 'accent', hex: '#C2301F' }]);

    const badRoot = tempDir();
    writeFileSync(
      join(badRoot, 'DESIGN.md'),
      [
        '---',
        'typography:',
        '  body:',
        '    fontFamily: "Inter; background:url(x)"',
        '    fontSize: "14px"',
        'spacing: "invalid"',
        'rounded:',
        '  bad: "url(javascript:alert(1))"',
        '---',
        '',
        '# Bad tokens',
      ].join('\n'),
    );
    const badLoaded = readDesignCanon(badRoot);
    expect(badLoaded.problems).toEqual([
      'DESIGN.md: typography.body.fontFamily ignored (invalid or unsafe value)',
      'DESIGN.md: spacing must be an object',
      'DESIGN.md: rounded.bad ignored (invalid or unsafe value)',
    ]);
    expect(badLoaded.canon.design?.tokens?.typography).toEqual([{ name: 'body', fontSize: '14px' }]);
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

  it('wires .nexus/config.json designReferences into readDesignPayload with 24-file cap and containment', () => {
    const root = tempDir();
    const outside = tempDir();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, 'refs'), { recursive: true });
    writeFileSync(join(root, 'single.md'), '---\nid: s\n---\n\n# Single Ref\n');
    writeFileSync(join(root, 'refs', 'ignored.html'), '<h1>Not MD</h1>');
    writeFileSync(join(root, 'refs', 'too-big.md'), 'y'.repeat(512 * 1024 + 1));
    for (let i = 1; i <= 25; i++) {
      writeFileSync(join(root, 'refs', `card-${String(i).padStart(2, '0')}.md`), `# Card ${i}\n`);
    }
    writeFileSync(join(outside, 'secret.md'), '# Secret\n');
    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'secret.md'), join(root, 'refs', 'escape.md'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }

    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        staticRules: [],
        protect: [],
        designReferences: ['single.md', 'refs', 'missing.md', '../outside'],
      }),
    );

    const payload = readDesignPayload(root);
    const refs = payload.canon.references ?? [];
    expect(refs).toHaveLength(24);
    expect(refs.some((r) => r.path === 'single.md' && r.text === '# Single Ref\n')).toBe(true);
    expect(refs.some((r) => r.path === 'refs/card-01.md')).toBe(true);
    expect(refs.some((r) => r.path === 'refs/too-big.md')).toBe(false);
    expect(refs.some((r) => r.path === 'refs/ignored.html')).toBe(false);
    if (hasSymlink) {
      expect(refs.some((r) => r.path === 'refs/escape.md')).toBe(false);
      expect(payload.problems.some((p) => p.includes('refs/escape.md') && p.includes('outside the repository'))).toBe(true);
    }
    expect(payload.problems.some((p) => p.includes('missing.md'))).toBe(true);
    expect(payload.problems.some((p) => p.includes('../outside'))).toBe(true);
    expect(payload.problems.some((p) => p.includes('too-big.md'))).toBe(true);
    expect(payload.problems.some((p) => p.includes('24'))).toBe(true);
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

  it('changes designSignature when .nexus/config.json or configured designReferences change without creating .scratch/design/', () => {
    const root = tempDir();
    const sig0 = designSignature(root);
    expect(existsSync(join(root, '.scratch', 'design'))).toBe(false);

    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, 'refs'), { recursive: true });
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({ staticRules: [], protect: [], designReferences: ['refs/guide.md', 'refs'] }),
    );
    const sig1 = designSignature(root);
    expect(sig1).not.toBe(sig0);

    writeFileSync(join(root, 'refs', 'guide.md'), '# Guide v1\n');
    const sig2 = designSignature(root);
    expect(sig2).not.toBe(sig1);

    writeFileSync(join(root, 'refs', 'guide.md'), '# Guide v2 with more text\n');
    const sig3 = designSignature(root);
    expect(sig3).not.toBe(sig2);

    writeFileSync(join(root, 'refs', 'extra.md'), '# Extra\n');
    const sig4 = designSignature(root);
    expect(sig4).not.toBe(sig3);
    expect(existsSync(join(root, '.scratch', 'design'))).toBe(false);
  });

  it('sets DesignStudy.unresolvedPins when > 0 and omits it when 0', () => {
    const root = tempDir();
    const openDir = join(root, '.scratch', 'design', 'open-pins');
    const cleanDir = join(root, '.scratch', 'design', 'clean-pins');
    const resolvedDir = join(root, '.scratch', 'design', 'resolved-pins');
    mkdirSync(openDir, { recursive: true });
    mkdirSync(cleanDir, { recursive: true });
    mkdirSync(resolvedDir, { recursive: true });
    writeFileSync(join(openDir, 'a.html'), '<h1>Open</h1>');
    writeFileSync(join(cleanDir, 'a.html'), '<h1>Clean</h1>');
    writeFileSync(join(resolvedDir, 'a.html'), '<h1>Resolved</h1>');

    writeDesignFeedback(
      root,
      'open-pins',
      [
        { page: 'a.html', viewport: '1440', theme: 'light', xPct: 20, yPct: 30, kind: 'fix', note: 'Open 1' },
        { page: 'a.html', viewport: '375', theme: 'dark', xPct: 50, yPct: 50, kind: 'tweak', note: 'Open 2' },
        { page: 'a.html', viewport: 'fit', theme: 'light', xPct: 10, yPct: 10, kind: 'keep', note: 'Closed', resolved: true },
      ],
      NOW,
    );
    writeDesignFeedback(
      root,
      'resolved-pins',
      [{ page: 'a.html', viewport: 'fit', theme: 'light', xPct: 10, yPct: 10, kind: 'keep', note: 'Closed', resolved: true }],
      NOW,
    );

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));
    expect(bySlug.get('open-pins')?.unresolvedPins).toBe(2);
    expect(bySlug.get('clean-pins')?.unresolvedPins).toBeUndefined();
    expect('unresolvedPins' in (bySlug.get('clean-pins') ?? {})).toBe(false);
    expect(bySlug.get('resolved-pins')?.unresolvedPins).toBeUndefined();
    expect('unresolvedPins' in (bySlug.get('resolved-pins') ?? {})).toBe(false);
  });
});
