import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdirSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DESIGN_BEATS,
  MAX_REF_WALK_ENTRIES,
  PLATE_EXTS,
  listDesignStudies,
  parseDesignSwatches,
  parseDesignTokens,
  readDesignCanon,
  readDesignPayload,
  resolveDesignCanonPaths,
  resolveDesignReferences,
} from '../core/design.ts';
import { readConfig } from '../core/config.ts';
import { validate } from '../core/schemas.ts';
import { writeDesignFeedback } from '../core/design-feedback.ts';
import { sha256Buffer } from '../core/visual-evidence.ts';
import { designSignature, watchDesign } from '../server/events.ts';
import { NOW, tempDir } from './helpers.ts';

function pngBytes(width: number, height: number): Buffer {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function jpegBytes(width: number, height: number): Buffer {
  const buf = Buffer.alloc(15);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xc0;
  buf.writeUInt16BE(9, 4);
  buf[6] = 8;
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  buf[11] = 3;
  buf[12] = 1;
  buf[13] = 0xff;
  buf[14] = 0xd9;
  return buf;
}

function webpBytes(width: number, height: number): Buffer {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8 ', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  buf[23] = 0x9d;
  buf[24] = 0x01;
  buf[25] = 0x2a;
  buf.writeUInt16LE(width & 0x3fff, 26);
  buf.writeUInt16LE(height & 0x3fff, 28);
  return buf;
}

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

  it('validates study.json presets[] and per-page thumb paths with containment and extension checks', () => {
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
      source: 'design-md',
      sourcePath: 'DESIGN.md',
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
      source: 'design-md',
      sourcePath: 'DESIGN.md',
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

  it('stops the designReferences walk at the same place in the reader and the watcher', () => {
    const root = tempDir();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    writeFileSync(join(root, '.nexus', 'config.json'), JSON.stringify({ staticRules: [], protect: [], designReferences: ['refs', 'brand.md'] }));
    writeFileSync(join(root, 'brand.md'), '# Brand\n'); // a crowded folder doesn't cost the entries after it their place
    // Folders with no markdown: nothing a count of cards would ever stop at.
    for (let i = 0; i < MAX_REF_WALK_ENTRIES + 5; i++) mkdirSync(join(root, 'refs', `d${String(i).padStart(4, '0')}`), { recursive: true });
    writeFileSync(join(root, 'refs', 'a-first.md'), '# First\n');
    writeFileSync(join(root, 'refs', 'z-last.md'), '# Last\n');

    const payload = readDesignPayload(root);
    expect(payload.canon.references?.map((r) => r.path)).toEqual(['brand.md', 'refs/a-first.md']);
    expect(payload.problems).toEqual([`designReferences: refs: stopped after checking ${MAX_REF_WALK_ENTRIES} folders and markdown files`]);
    const signature = designSignature(root);
    expect(signature).toContain('ref:refs/a-first.md:');
    expect(signature).toContain('ref:brand.md:');
    expect(signature).not.toContain('z-last.md');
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

describe('stage-aware mixed-media study discovery', () => {
  it('keeps legacy flat studies with art/ helper folders and thumb.png completely unchanged', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'legacy-flat');
    mkdirSync(join(dir, 'art'), { recursive: true });
    mkdirSync(join(dir, 'assets'), { recursive: true });
    writeFileSync(join(dir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(dir, 'b.html'), '<h1>B</h1>');
    writeFileSync(join(dir, 'art', 'helper.jpg'), jpegBytes(600, 400));
    writeFileSync(join(dir, 'assets', 'bg.png'), pngBytes(800, 600));
    writeFileSync(join(dir, 'thumb.png'), pngBytes(320, 200));
    writeFileSync(join(dir, 'logo.svg'), '<svg width="64" height="64"></svg>');
    writeFileSync(
      join(dir, 'study.json'),
      JSON.stringify({
        title: 'Legacy Study',
        pages: { 'a.html': { label: 'Alpha', thumb: 'thumb.png' } },
      }),
    );

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    expect(res.studies).toHaveLength(1);
    const study = res.studies[0]!;
    expect(study.files.map((f) => f.path)).toEqual(['a.html', 'b.html']);
    expect('stage' in study).toBe(false);
    expect('plates' in study).toBe(false);
    for (const f of study.files) {
      expect('media' in f).toBe(false);
      expect('beat' in f).toBe(false);
      expect('width' in f).toBe(false);
      expect('height' in f).toBe(false);
      expect('bytes' in f).toBe(false);
    }
    expect(study.files[0]?.thumb).toBe('thumb.png');
  });

  it('discovers all 5 beats, plates/, kit.html, image dimensions, and updates study.updated from plates', () => {
    expect(DESIGN_BEATS).toEqual(['brief', 'worlds', 'kit', 'proof', 'verify']);

    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'full-pipeline');
    mkdirSync(join(dir, 'worlds'), { recursive: true });
    mkdirSync(join(dir, 'plates'), { recursive: true });
    mkdirSync(join(dir, 'proofs'), { recursive: true });
    mkdirSync(join(dir, 'surfaces'), { recursive: true });
    mkdirSync(join(dir, 'verify'), { recursive: true });
    mkdirSync(join(dir, 'art'), { recursive: true });

    const png1440 = pngBytes(1440, 900);
    const png640 = pngBytes(640, 480);
    const jpg512 = jpegBytes(512, 512);
    const webp800 = webpBytes(800, 600);
    const svg120 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"></svg>';

    writeFileSync(join(dir, 'brief.md'), '# Brief\n');
    writeFileSync(join(dir, 'worlds', 'w1.png'), png1440);
    writeFileSync(join(dir, 'worlds', 'w2.html'), '<h1>World 2</h1>');
    writeFileSync(join(dir, 'kit.html'), '<h1>Kit</h1>');
    writeFileSync(join(dir, 'plates', 'hero-cutout.png'), png640);
    writeFileSync(join(dir, 'plates', 'paper-grain.jpg'), jpg512);
    writeFileSync(join(dir, 'plates', 'card-photo.webp'), webp800);
    writeFileSync(join(dir, 'plates', 'icon-badge.svg'), svg120);
    writeFileSync(join(dir, 'proofs', 'surface-a.html'), '<h1>Proof A</h1>');
    writeFileSync(join(dir, 'surfaces', 'surface-b.html'), '<h1>Surface B</h1>');
    writeFileSync(join(dir, 'verify', 'check-01.png'), png1440);
    writeFileSync(join(dir, 'art', 'ignored.png'), png640);

    const futureDate = new Date('2030-01-15T12:00:00.000Z');
    utimesSync(join(dir, 'plates', 'hero-cutout.png'), futureDate, futureDate);

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const study = res.studies[0]!;
    expect(study.stage).toEqual({
      active: 'verify',
      beats: ['brief', 'worlds', 'kit', 'proof', 'verify'],
      kit: 'kit.html',
    });
    expect(study.updated).toBe(futureDate.toISOString());

    const byPath = new Map(study.files.map((f) => [f.path, f]));
    expect([...byPath.keys()]).toEqual([
      'kit.html',
      'proofs/surface-a.html',
      'surfaces/surface-b.html',
      'verify/check-01.png',
      'worlds/w1.png',
      'worlds/w2.html',
    ]);
    expect(byPath.get('kit.html')?.beat).toBe('kit');
    expect(byPath.get('proofs/surface-a.html')?.beat).toBe('proof');
    expect(byPath.get('surfaces/surface-b.html')?.beat).toBe('proof');
    expect(byPath.get('worlds/w2.html')?.beat).toBe('worlds');
    expect(byPath.get('worlds/w1.png')).toMatchObject({
      media: 'image',
      beat: 'worlds',
      width: 1440,
      height: 900,
      bytes: png1440.length,
    });
    expect(byPath.get('verify/check-01.png')).toMatchObject({
      media: 'image',
      beat: 'verify',
      width: 1440,
      height: 900,
      bytes: png1440.length,
    });

    expect(study.plates?.map((p) => p.path)).toEqual([
      'plates/card-photo.webp',
      'plates/hero-cutout.png',
      'plates/icon-badge.svg',
      'plates/paper-grain.jpg',
    ]);
    expect(study.plates).toMatchObject([
      { path: 'plates/card-photo.webp', kind: 'plate', bgHint: 'light', width: 800, height: 600, bytes: webp800.length },
      { path: 'plates/hero-cutout.png', kind: 'cutout', bgHint: 'check', width: 640, height: 480, bytes: png640.length },
      { path: 'plates/icon-badge.svg', kind: 'cutout', bgHint: 'check', width: 120, height: 120, bytes: Buffer.byteLength(svg120) },
      { path: 'plates/paper-grain.jpg', kind: 'texture', bgHint: 'light', width: 512, height: 512, bytes: jpg512.length },
    ]);
  });

  it('includes unreferenced root rasters without forcing stage chrome on flat studies, and defaults beat when stage-aware', () => {
    const root = tempDir();
    const flatDir = join(root, '.scratch', 'design', 'root-raster-flat');
    mkdirSync(flatDir, { recursive: true });
    const img = pngBytes(1024, 768);
    writeFileSync(join(flatDir, 'index.html'), '<h1>Index</h1>');
    writeFileSync(join(flatDir, 'mood.png'), img);

    const stagedDir = join(root, '.scratch', 'design', 'root-raster-staged');
    mkdirSync(stagedDir, { recursive: true });
    writeFileSync(join(stagedDir, 'kit.html'), '<h1>Kit</h1>');
    writeFileSync(join(stagedDir, 'extra.html'), '<h1>Extra</h1>');
    writeFileSync(join(stagedDir, 'sketch.png'), img);

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    const flat = bySlug.get('root-raster-flat')!;
    expect('stage' in flat).toBe(false);
    expect('plates' in flat).toBe(false);
    expect(flat.files.find((f) => f.path === 'mood.png')).toMatchObject({
      media: 'image',
      width: 1024,
      height: 768,
      bytes: img.length,
    });
    expect('beat' in flat.files.find((f) => f.path === 'mood.png')!).toBe(false);

    const staged = bySlug.get('root-raster-staged')!;
    expect(staged.stage).toEqual({ active: 'proof', beats: [...DESIGN_BEATS], kit: 'kit.html' });
    expect(staged.files.find((f) => f.path === 'sketch.png')?.beat).toBe('worlds');
    expect(staged.files.find((f) => f.path === 'extra.html')?.beat).toBe('proof');
    expect(staged.files.find((f) => f.path === 'kit.html')?.beat).toBe('kit');
  });

  it('applies explicit study.json stage, kit, pages, and plates overrides and reports invalid or escaping entries', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'overrides');
    mkdirSync(join(dir, 'custom'), { recursive: true });
    mkdirSync(join(dir, 'art'), { recursive: true });
    mkdirSync(join(dir, 'verify'), { recursive: true });
    writeFileSync(join(dir, 'custom', 'primitives.html'), '<h1>Primitives</h1>');
    writeFileSync(join(dir, 'art', 'hero.png'), pngBytes(1200, 800));
    writeFileSync(join(dir, 'custom', 'grain.png'), pngBytes(256, 256));
    writeFileSync(join(dir, 'verify', 'shot.png'), pngBytes(1440, 900));
    writeFileSync(
      join(dir, 'study.json'),
      JSON.stringify({
        stage: 'kit',
        kit: 'custom/primitives.html',
        pages: {
          'art/hero.png': { label: 'Hero frame', beat: 'proof' },
        },
        plates: {
          'custom/grain.png': {
            label: 'Film grain',
            kind: 'texture',
            provenance: 'Captured 35mm scan',
            bgHint: 'dark',
          },
        },
      }),
    );

    const badDir = join(root, '.scratch', 'design', 'invalid-manifest');
    mkdirSync(join(badDir, 'worlds'), { recursive: true });
    writeFileSync(join(root, '.scratch', 'design', 'outside.html'), '<h1>Out</h1>');
    writeFileSync(join(root, '.scratch', 'design', 'outside.png'), pngBytes(10, 10));
    writeFileSync(join(badDir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(badDir, 'worlds', 'ok.png'), pngBytes(400, 300));
    writeFileSync(join(badDir, 'worlds', 'vector.svg'), '<svg width="100" height="100"></svg>');
    writeFileSync(
      join(badDir, 'study.json'),
      JSON.stringify({
        stage: 'bogus',
        kit: '../outside.html',
        pages: {
          'a.html': { beat: 'nope' },
          'worlds/vector.svg': { label: 'SVG page should fail' },
        },
        plates: {
          '../outside.png': { label: 'Escape' },
          'a.html': { label: 'Not an image' },
          'plates/missing.png': { label: 'Missing' },
          'worlds/ok.png': { kind: 'badkind', bgHint: 'neon', provenance: 'x'.repeat(241) },
        },
      }),
    );

    const res = listDesignStudies(root);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    const ok = bySlug.get('overrides')!;
    expect(ok.stage).toEqual({
      active: 'kit',
      beats: [...DESIGN_BEATS],
      kit: 'custom/primitives.html',
    });
    expect(ok.files.find((f) => f.path === 'art/hero.png')).toMatchObject({
      media: 'image',
      label: 'Hero frame',
      beat: 'proof',
      width: 1200,
      height: 800,
    });
    expect(ok.files.find((f) => f.path === 'custom/primitives.html')?.beat).toBe('kit');
    expect(ok.files.some((f) => f.path === 'custom/grain.png')).toBe(false);
    expect(ok.plates).toMatchObject([
      {
        path: 'custom/grain.png',
        label: 'Film grain',
        kind: 'texture',
        provenance: 'Captured 35mm scan',
        bgHint: 'dark',
        width: 256,
        height: 256,
      },
    ]);

    const bad = bySlug.get('invalid-manifest')!;
    expect(bad.files.some((f) => f.path === 'worlds/vector.svg')).toBe(false);
    expect(res.problems.some((p) => p.includes('invalid-manifest/study.json') && p.includes('stage'))).toBe(true);
    expect(res.problems.some((p) => p.includes('invalid-manifest/study.json') && p.includes('kit'))).toBe(true);
    expect(res.problems.some((p) => p.includes('worlds/vector.svg'))).toBe(true);
    expect(res.problems.some((p) => p.includes('a.html') && p.includes('beat'))).toBe(true);
    expect(res.problems.some((p) => p.includes('../outside.png'))).toBe(true);
    expect(res.problems.some((p) => p.includes('plates/missing.png'))).toBe(true);
    expect(res.problems.some((p) => p.includes('provenance'))).toBe(true);
    expect(res.problems.some((p) => p.includes('kind'))).toBe(true);
    expect(res.problems.some((p) => p.includes('bgHint'))).toBe(true);
  });

  it('allows .svg inside plates/, rejects .svg outside plates/, and enforces symlink containment', () => {
    const root = tempDir();
    const outside = tempDir();
    const dir = join(root, '.scratch', 'design', 'svg-and-links');
    mkdirSync(join(dir, 'plates'), { recursive: true });
    mkdirSync(join(dir, 'worlds'), { recursive: true });

    writeFileSync(join(dir, 'plates', 'mark.svg'), '<svg width="48" height="48"></svg>');
    writeFileSync(join(dir, 'worlds', 'diagram.svg'), '<svg width="300" height="200"></svg>');
    writeFileSync(join(dir, 'root.svg'), '<svg width="100" height="100"></svg>');
    writeFileSync(join(outside, 'secret.png'), pngBytes(99, 99));
    writeFileSync(join(outside, 'secret.html'), '<h1>Secret Kit</h1>');

    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'secret.png'), join(dir, 'plates', 'escape.png'), 'file');
      symlinkSync(join(outside, 'secret.png'), join(dir, 'worlds', 'escape.png'), 'file');
      symlinkSync(join(outside, 'secret.html'), join(dir, 'kit-escape.html'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }
    if (hasSymlink) {
      writeFileSync(
        join(dir, 'study.json'),
        JSON.stringify({
          kit: 'kit-escape.html',
          plates: { 'plates/escape.png': { label: 'Escaped' } },
        }),
      );
    }

    const res = listDesignStudies(root);
    const study = res.studies[0]!;
    expect(study.files).toEqual([]);
    expect(study.plates?.map((p) => p.path)).toEqual(['plates/mark.svg']);
    expect(study.plates?.[0]).toMatchObject({ kind: 'cutout', bgHint: 'check', width: 48, height: 48 });
    expect(study.stage).toEqual({ active: 'kit', beats: [...DESIGN_BEATS] });
    if (hasSymlink) {
      expect(res.problems.some((p) => p.includes('kit-escape.html'))).toBe(true);
      expect(res.problems.some((p) => p.includes('plates/escape.png'))).toBe(true);
    }
  });

  it('rejects dotfile segments in study.json thumb/kit/plates paths', () => {
    const root = tempDir();
    const dir = join(root, '.scratch', 'design', 'dot-study');
    mkdirSync(join(dir, '.hidden'), { recursive: true });
    writeFileSync(join(dir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(dir, '.secret.html'), '<h1>Secret</h1>');
    writeFileSync(join(dir, '.hidden', 'thumb.png'), pngBytes(100, 100));
    writeFileSync(
      join(dir, 'study.json'),
      JSON.stringify({
        kit: '.secret.html',
        pages: { 'a.html': { thumb: '.hidden/thumb.png' } },
      }),
    );
    const res = listDesignStudies(root);
    expect(res.studies[0]?.files[0]?.thumb).toBeUndefined();
    expect(res.studies[0]?.stage?.kit).toBeUndefined();
    expect(res.problems.some((p) => p.includes('.secret.html'))).toBe(true);
    expect(res.problems.some((p) => p.includes('.hidden/thumb.png'))).toBe(true);
  });
});

describe('designCanon repo config, docs/design discovery, and SSE watch', () => {
  it('validates designCanon in config.schema.json and drops unsafe fields while preserving valid siblings', () => {
    expect(
      validate('config', {
        designCanon: {
          kit: 'docs/design/kit/kit.html',
          tokens: 'docs/design/tokens.json',
          plates: 'docs/design/plates',
        },
      }),
    ).toEqual([]);
    expect(validate('config', { designCanon: { unknown: 'x' } })).not.toEqual([]);
    expect(validate('config', { designCanon: { kit: '' } })).not.toEqual([]);

    const root = tempDir();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        protect: ['secrets/**'],
        staticRules: ['DESIGN.md'],
        designCanon: {
          kit: 'custom/kit.html',
          tokens: '../outside.json',
          plates: '/etc/plates',
        },
      }),
    );
    const res = readConfig(root);
    expect(res.config).toEqual({
      protect: ['secrets/**'],
      staticRules: ['DESIGN.md'],
      designCanon: { kit: 'custom/kit.html' },
    });
    expect(res.problem).toMatch(/designCanon\.tokens/);
    expect(res.problem).toMatch(/designCanon\.plates/);
  });

  it('stays completely silent on legacy repos with no docs/design and hides empty docs/design/assets', () => {
    expect(PLATE_EXTS.has('.png')).toBe(true);
    expect(PLATE_EXTS.has('.svg')).toBe(true);
    expect(PLATE_EXTS.has('.html')).toBe(false);

    const empty = tempDir();
    const problems: string[] = [];
    expect(resolveDesignCanonPaths(empty, {}, problems)).toEqual({ tokens: null, kit: null, plates: null });
    expect(problems).toEqual([]);
    expect(readDesignCanon(empty)).toEqual({ canon: { product: null, design: null }, problems: [] });
    expect(existsSync(join(empty, 'docs', 'design'))).toBe(false);

    const onlyGitkeep = tempDir();
    mkdirSync(join(onlyGitkeep, 'docs', 'design', 'assets'), { recursive: true });
    writeFileSync(join(onlyGitkeep, 'docs', 'design', 'assets', '.gitkeep'), '');
    const p2: string[] = [];
    expect(resolveDesignCanonPaths(onlyGitkeep, {}, p2)).toEqual({ tokens: null, kit: null, plates: null });
    expect(p2).toEqual([]);
  });

  it('discovers docs/design tokens.json (DTCG + BOM), kit/kit.html, and plates/ with nested plates.json', () => {
    const root = tempDir();
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates', 'textures'), { recursive: true });

    const dtcg = {
      primitive: {
        stone: {
          $type: 'color',
          900: { $value: '#1c1917' },
          50: { $value: '#fafaf9' },
        },
      },
      color: {
        $type: 'color',
        light: { ground: { $value: '{primitive.stone.50}' } },
        dark: { ground: { $value: '{primitive.stone.900}' } },
      },
    };
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), `\uFEFF${JSON.stringify(dtcg)}`);
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<!doctype html><html><body>Kit</body></html>');
    const hero = pngBytes(640, 480);
    const grain = webpBytes(256, 256);
    writeFileSync(join(root, 'docs', 'design', 'plates', 'hero-cutout.png'), hero);
    writeFileSync(join(root, 'docs', 'design', 'plates', 'textures', 'paper-grain.webp'), grain);
    writeFileSync(
      join(root, 'docs', 'design', 'plates', 'plates.json'),
      JSON.stringify({
        plates: {
          'hero-cutout.png': { label: 'Hero silhouette', kind: 'cutout', provenance: 'Studio render', bgHint: 'check' },
          'textures/paper-grain.webp': { label: 'Paper grain', bgHint: 'dark' },
        },
      }),
    );

    const problems: string[] = [];
    const resolved = resolveDesignCanonPaths(root, {}, problems);
    expect(problems).toEqual([]);
    expect(resolved.tokens?.rel).toBe('docs/design/tokens.json');
    expect(resolved.kit).toMatchObject({
      rel: 'docs/design/kit/kit.html',
      entry: 'kit.html',
      singleFileOnly: false,
      inDocsDesign: false,
    });
    expect(resolved.plates?.rel).toBe('docs/design/plates');
    expect(resolved.plates?.manifestReal).toBeTruthy();

    const payload = readDesignPayload(root);
    expect(payload.problems).toEqual([]);
    expect(payload.canon.tokens?.path).toBe('docs/design/tokens.json');
    expect(payload.canon.tokens?.tokens.source).toBe('dtcg');
    expect(payload.canon.tokens?.tokens.sourcePath).toBe('docs/design/tokens.json');
    expect(payload.canon.tokens?.tokens.colors.some((c) => c.name === 'ground (light)' && c.aliasOf === 'primitive.stone.50')).toBe(true);
    expect(payload.canon.kit).toMatchObject({ path: 'docs/design/kit/kit.html', entry: 'kit.html' });
    expect(payload.canon.platesDir).toBe('docs/design/plates');
    expect(payload.canon.plates).toMatchObject([
      { path: 'hero-cutout.png', label: 'Hero silhouette', kind: 'cutout', provenance: 'Studio render', bgHint: 'check', width: 640, height: 480, bytes: hero.length },
      { path: 'textures/paper-grain.webp', label: 'Paper grain', kind: 'texture', bgHint: 'dark', width: 256, height: 256, bytes: grain.length },
    ]);
  });

  it('supports fallback docs/design/kit.html, docs/design/plates.json (flat), and docs/design/assets/ when populated', () => {
    const root = tempDir();
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'kit.html'), '<h1>Root Docs Kit</h1>');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'mark.svg'), '<svg viewBox="0 0 64 64"></svg>');
    writeFileSync(
      join(root, 'docs', 'design', 'plates.json'),
      JSON.stringify({ 'mark.svg': { label: 'Brand mark', kind: 'cutout', bgHint: 'light' } }),
    );

    const problems: string[] = [];
    const resolved = resolveDesignCanonPaths(root, {}, problems);
    expect(problems).toEqual([]);
    expect(resolved.kit).toMatchObject({
      rel: 'docs/design/kit.html',
      entry: 'kit.html',
      singleFileOnly: false,
      inDocsDesign: true,
    });
    expect(resolved.plates?.manifestReal).toBeTruthy();
    const { canon } = readDesignCanon(root);
    expect(canon.plates?.[0]).toMatchObject({ path: 'mark.svg', label: 'Brand mark', kind: 'cutout', bgHint: 'light', width: 64, height: 64 });

    const assetRoot = tempDir();
    mkdirSync(join(assetRoot, 'docs', 'design', 'assets'), { recursive: true });
    writeFileSync(join(assetRoot, 'docs', 'design', 'assets', 'photo.jpg'), jpegBytes(800, 600));
    const assetCanon = readDesignCanon(assetRoot);
    expect(assetCanon.problems).toEqual([]);
    expect(assetCanon.canon.platesDir).toBe('docs/design/assets');
    expect(assetCanon.canon.plates?.[0]).toMatchObject({ path: 'photo.jpg', kind: 'plate', bgHint: 'light', width: 800, height: 600 });
  });

  it('honours explicit designCanon overrides, never falls back silently on invalid override, and enforces singleFileOnly and symlink containment', () => {
    const root = tempDir();
    const outside = tempDir();
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#111111' } } }));
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<h1>Default Kit</h1>');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'default.png'), pngBytes(100, 100));
    writeFileSync(join(root, 'kit.html'), '<h1>Repo Root Kit</h1>');
    writeFileSync(join(outside, 'secret.json'), '{"color":{"$type":"color","x":{"$value":"#000000"}}}');

    // Explicit repo-root kit sets singleFileOnly: true; missing tokens and repo-root plates fail without falling back.
    const problems: string[] = [];
    const resolved = resolveDesignCanonPaths(
      root,
      {
        designCanon: {
          kit: 'kit.html',
          tokens: 'custom/missing-tokens.json',
          plates: '.',
        },
      },
      problems,
    );
    expect(resolved.kit).toMatchObject({
      rel: 'kit.html',
      entry: 'kit.html',
      singleFileOnly: true,
      inDocsDesign: false,
    });
    expect(resolved.tokens).toBeNull();
    expect(resolved.plates).toBeNull();
    expect(problems.some((p) => p.includes('missing-tokens.json'))).toBe(true);
    expect(problems.some((p) => p.includes('plates'))).toBe(true);

    // Symlink escape refusal on explicit tokens override
    let hasSymlink = true;
    try {
      symlinkSync(join(outside, 'secret.json'), join(root, 'escape-tokens.json'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') hasSymlink = false;
      else throw e;
    }
    if (hasSymlink) {
      const linkProblems: string[] = [];
      const linkResolved = resolveDesignCanonPaths(root, { designCanon: { tokens: 'escape-tokens.json' } }, linkProblems);
      expect(linkResolved.tokens).toBeNull();
      expect(linkProblems.some((p) => p.includes('escape-tokens.json'))).toBe(true);
    }
  });

  it('never falls back to docs/design when .nexus/config.json sets unsafe, whitespace, or schema-empty designCanon slots while keeping valid siblings', () => {
    const root = tempDir();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    mkdirSync(join(root, 'custom', 'plates'), { recursive: true });

    // Populate all three docs/design defaults on disk
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#111111' } } }));
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<h1>Default Docs Kit</h1>');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'default.png'), pngBytes(100, 100));
    writeFileSync(join(root, 'custom', 'plates', 'custom.png'), pngBytes(200, 150));

    // Unsafe tokens + empty kit + valid sibling plates
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        designCanon: {
          tokens: '../outside.json',
          kit: '',
          plates: 'custom/plates',
        },
      }),
    );

    const cfg = readConfig(root);
    expect(cfg.config.designCanon).toEqual({ plates: 'custom/plates' });
    expect(cfg.problem).toMatch(/designCanon\.tokens/);
    expect(cfg.problem).toMatch(/kit/);

    const payload = readDesignPayload(root);
    expect(payload.canon.tokens).toBeUndefined();
    expect(payload.canon.kit).toBeUndefined();
    expect(payload.canon.platesDir).toBe('custom/plates');
    expect(payload.canon.plates?.map((p) => p.path)).toEqual(['custom.png']);
    expect(payload.problems.some((p) => p.includes('designCanon.tokens'))).toBe(true);

    // Absolute kit + whitespace plates -> neither falls back to docs/design
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        designCanon: {
          kit: '/abs/kit.html',
          plates: '   ',
        },
      }),
    );
    const canon2 = readDesignCanon(root);
    expect(canon2.canon.kit).toBeUndefined();
    expect(canon2.canon.plates).toBeUndefined();
    expect(canon2.canon.platesDir).toBeUndefined();
    // Unconfigured tokens slot still uses docs/design default
    expect(canon2.canon.tokens?.path).toBe('docs/design/tokens.json');
    expect(canon2.problems.some((p) => p.includes('designCanon.kit'))).toBe(true);
    expect(canon2.problems.some((p) => p.includes('designCanon.plates'))).toBe(true);
  });

  it('rejects dot-segment designCanon overrides (.nexus/kit.html, .hidden.html, .hidden/tokens.json, .hidden/plates) without falling back to docs/design', () => {
    const root = tempDir();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, '.hidden', 'plates'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });

    // Valid defaults under docs/design/ that MUST NOT be fallen back to when dot-segment overrides are configured
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#111111' } } }));
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<h1>Default Kit</h1>');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'default.png'), pngBytes(100, 100));

    // Real files on disk at dot-prefixed paths
    writeFileSync(join(root, '.nexus', 'kit.html'), '<h1>Hidden Nexus Kit</h1>');
    writeFileSync(join(root, '.hidden.html'), '<h1>Hidden Root Kit</h1>');
    writeFileSync(join(root, '.hidden', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#222222' } } }));
    writeFileSync(join(root, '.hidden', 'plates', 'secret.png'), pngBytes(100, 100));
    writeFileSync(join(root, 'kit.html'), '<h1>Allowed Root Kit</h1>');

    // Direct resolveDesignCanonPaths checks
    const p1: string[] = [];
    const r1 = resolveDesignCanonPaths(
      root,
      {
        designCanon: {
          kit: '.nexus/kit.html',
          tokens: '.hidden/tokens.json',
          plates: '.hidden/plates',
        },
      },
      p1,
    );
    expect(r1).toEqual({ tokens: null, kit: null, plates: null });
    expect(p1.some((p) => p.includes('designCanon.kit') && p.includes('.nexus/kit.html'))).toBe(true);
    expect(p1.some((p) => p.includes('designCanon.tokens') && p.includes('.hidden/tokens.json'))).toBe(true);
    expect(p1.some((p) => p.includes('designCanon.plates') && p.includes('.hidden/plates'))).toBe(true);

    // Leading ./ dot-prefixed file (.hidden.html) is also rejected, while ./kit.html is accepted
    const p2: string[] = [];
    const r2 = resolveDesignCanonPaths(root, { designCanon: { kit: './.hidden.html' } }, p2);
    expect(r2.kit).toBeNull();
    expect(p2.some((p) => p.includes('designCanon.kit') && p.includes('.hidden.html'))).toBe(true);

    const p3: string[] = [];
    const r3 = resolveDesignCanonPaths(root, { designCanon: { kit: './kit.html' } }, p3);
    expect(p3).toEqual([]);
    expect(r3.kit?.rel).toBe('kit.html');

    // End-to-end via .nexus/config.json and readDesignPayload: zero fallback to docs/design/
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        designCanon: {
          kit: '.hidden.html',
          tokens: '.hidden/tokens.json',
          plates: '.hidden/plates',
        },
      }),
    );
    const payload = readDesignPayload(root);
    expect(payload.canon.kit).toBeUndefined();
    expect(payload.canon.tokens).toBeUndefined();
    expect(payload.canon.plates).toBeUndefined();
    expect(payload.canon.platesDir).toBeUndefined();
    expect(payload.problems.some((p) => p.includes('designCanon.kit'))).toBe(true);
    expect(payload.problems.some((p) => p.includes('designCanon.tokens'))).toBe(true);
    expect(payload.problems.some((p) => p.includes('designCanon.plates'))).toBe(true);
  });

  it('tracks docs/design changes in designSignature and watchDesign without creating docs/design', async () => {
    const root = tempDir();
    const sig0 = designSignature(root);
    expect(sig0).toBe('PRODUCT.md:-|DESIGN.md:-');
    expect(existsSync(join(root, 'docs', 'design'))).toBe(false);

    let fires = 0;
    const stop = watchDesign(root, () => {
      fires += 1;
    }, { pollMs: 40, debounceMs: 20, fsCoalesceMs: 10 });
    stops.push(stop);

    await new Promise((r) => setTimeout(r, 80));
    expect(fires).toBe(0);
    expect(existsSync(join(root, 'docs', 'design'))).toBe(false);

    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#111111' } } }));
    const sig1 = designSignature(root);
    expect(sig1).not.toBe(sig0);

    await new Promise((r) => setTimeout(r, 150));
    expect(fires).toBeGreaterThanOrEqual(1);
    const afterTokens = fires;

    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<h1>Kit v1</h1>');
    const sig2 = designSignature(root);
    expect(sig2).not.toBe(sig1);

    writeFileSync(join(root, 'docs', 'design', 'kit', 'style.css'), 'body { color: #111; }');
    const sig3 = designSignature(root);
    expect(sig3).not.toBe(sig2);

    writeFileSync(join(root, 'docs', 'design', 'plates', 'hero.png'), pngBytes(320, 240));
    const sig4 = designSignature(root);
    expect(sig4).not.toBe(sig3);

    await new Promise((r) => setTimeout(r, 150));
    expect(fires).toBeGreaterThan(afterTokens);
  });
});

describe('study verify config and read-only verification payload', () => {
  it('parses valid study.json verify config and rejects non-object, bad target, and non-loopback or credentialed liveUrl', () => {
    const root = tempDir();
    const okDir = join(root, '.scratch', 'design', 'verify-ok');
    mkdirSync(join(okDir, 'proofs'), { recursive: true });
    writeFileSync(join(okDir, 'proofs', 'hero.html'), '<h1>Hero</h1>');
    writeFileSync(
      join(okDir, 'study.json'),
      JSON.stringify({
        verify: {
          target: 'proofs/hero.html',
          liveUrl: 'http://127.0.0.1:5173/app',
        },
      }),
    );

    const badUrlDir = join(root, '.scratch', 'design', 'verify-bad-url');
    mkdirSync(join(badUrlDir, 'proofs'), { recursive: true });
    writeFileSync(join(badUrlDir, 'proofs', 'hero.html'), '<h1>Hero</h1>');
    writeFileSync(
      join(badUrlDir, 'study.json'),
      JSON.stringify({
        verify: {
          target: 'proofs/hero.html',
          liveUrl: 'https://example.com/app',
        },
      }),
    );

    const credUrlDir = join(root, '.scratch', 'design', 'verify-cred-url');
    mkdirSync(credUrlDir, { recursive: true });
    writeFileSync(join(credUrlDir, 'a.html'), '<h1>A</h1>');
    writeFileSync(
      join(credUrlDir, 'study.json'),
      JSON.stringify({
        verify: {
          liveUrl: 'http://user:pass@localhost:3000/app',
        },
      }),
    );

    const nonObjDir = join(root, '.scratch', 'design', 'verify-non-obj');
    mkdirSync(nonObjDir, { recursive: true });
    writeFileSync(join(nonObjDir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(nonObjDir, 'study.json'), JSON.stringify({ verify: ['not-an-object'] }));

    const badTargetDir = join(root, '.scratch', 'design', 'verify-bad-target');
    mkdirSync(join(badTargetDir, 'plates'), { recursive: true });
    writeFileSync(join(badTargetDir, 'plates', 'logo.svg'), '<svg/>');
    writeFileSync(
      join(badTargetDir, 'study.json'),
      JSON.stringify({
        verify: {
          target: 'plates/logo.svg',
          liveUrl: 'http://localhost:4173/preview',
        },
      }),
    );

    const res = listDesignStudies(root);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    expect(bySlug.get('verify-ok')?.verify).toEqual({
      target: 'proofs/hero.html',
      liveUrl: 'http://127.0.0.1:5173/app',
    });
    expect(bySlug.get('verify-ok')?.stage?.active).toBe('verify');

    expect(bySlug.get('verify-bad-url')?.verify).toEqual({ target: 'proofs/hero.html' });
    expect(res.problems.some((p) => p.includes('verify-bad-url/study.json') && p.includes('verify.liveUrl'))).toBe(true);

    const credStudy = bySlug.get('verify-cred-url')!;
    expect(credStudy.verify).toBeUndefined();
    expect('verify' in credStudy).toBe(false);
    expect(credStudy.stage).toBeUndefined();
    expect(res.problems.some((p) => p.includes('verify-cred-url/study.json') && p.includes('verify.liveUrl'))).toBe(true);

    const nonObjStudy = bySlug.get('verify-non-obj')!;
    expect(nonObjStudy.verify).toBeUndefined();
    expect('verify' in nonObjStudy).toBe(false);
    expect(res.problems.some((p) => p.includes('verify-non-obj/study.json') && p.includes('verify'))).toBe(true);

    expect(bySlug.get('verify-bad-target')?.verify).toEqual({ missingTarget: 'plates/logo.svg', liveUrl: 'http://localhost:4173/preview' });
    expect(res.problems.some((p) => p.includes('verify-bad-target/study.json') && p.includes('verify.target'))).toBe(true);
  });

  it('rejects study.json verify.target pointing to a missing file or path traversal without throwing', () => {
    const root = tempDir();
    const designRoot = join(root, '.scratch', 'design');
    mkdirSync(designRoot, { recursive: true });
    writeFileSync(join(designRoot, 'secret.png'), pngBytes(320, 240));

    const missingDir = join(designRoot, 'verify-missing-target');
    mkdirSync(missingDir, { recursive: true });
    writeFileSync(join(missingDir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(missingDir, 'study.json'), JSON.stringify({ verify: { target: 'proofs/missing.png' } }));

    const travDir = join(designRoot, 'verify-traversal-target');
    mkdirSync(travDir, { recursive: true });
    writeFileSync(join(travDir, 'a.html'), '<h1>A</h1>');
    writeFileSync(join(travDir, 'study.json'), JSON.stringify({ verify: { target: '../secret.png' } }));

    const res = listDesignStudies(root);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    const missingStudy = bySlug.get('verify-missing-target')!;
    expect(missingStudy.verify).toEqual({ missingTarget: 'proofs/missing.png' });
    expect(missingStudy.files.map((f) => f.path)).toEqual(['a.html']);
    expect(res.problems.some((p) => p.includes('verify-missing-target/study.json') && p.includes('verify.target'))).toBe(true);

    const travStudy = bySlug.get('verify-traversal-target')!;
    expect(travStudy.verify).toEqual({ missingTarget: '../secret.png' });
    expect(travStudy.files.map((f) => f.path)).toEqual(['a.html']);
    expect(res.problems.some((p) => p.includes('verify-traversal-target/study.json') && p.includes('verify.target'))).toBe(true);
  });

  it('includes declared raster targets under proofs/ and surfaces/ while ignoring undeclared sibling rasters', () => {
    const root = tempDir();
    const heroImg = pngBytes(1280, 720);
    const dashImg = pngBytes(1440, 900);
    const unusedImg = pngBytes(640, 480);
    const capImg = pngBytes(1440, 900);
    const srcBytes = Buffer.from('body { color: #111; }\n', 'utf8');

    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src', 'app.css'), srcBytes);

    // Study 1: declared via study.json verify.target under proofs/
    const s1Dir = join(root, '.scratch', 'design', 'raster-manifest-target');
    mkdirSync(join(s1Dir, 'proofs'), { recursive: true });
    writeFileSync(join(s1Dir, 'proofs', 'hero.png'), heroImg);
    writeFileSync(join(s1Dir, 'proofs', 'unused.png'), unusedImg);
    writeFileSync(
      join(s1Dir, 'study.json'),
      JSON.stringify({
        verify: { target: 'proofs/hero.png' },
      }),
    );

    // Study 2: declared via visual-evidence.json target.path under surfaces/
    const s2Dir = join(root, '.scratch', 'design', 'raster-evidence-target');
    mkdirSync(join(s2Dir, 'surfaces'), { recursive: true });
    mkdirSync(join(s2Dir, 'verify'), { recursive: true });
    writeFileSync(join(s2Dir, 'surfaces', 'dash.png'), dashImg);
    writeFileSync(join(s2Dir, 'surfaces', 'unused.png'), unusedImg);
    writeFileSync(join(s2Dir, 'verify', 'live.png'), capImg);
    writeFileSync(
      join(s2Dir, 'visual-evidence.json'),
      JSON.stringify({
        version: 1,
        capturedAt: NOW,
        target: {
          path: '.scratch/design/raster-evidence-target/surfaces/dash.png',
          sha256: sha256Buffer(dashImg),
        },
        sources: [{ path: 'src/app.css', sha256: sha256Buffer(srcBytes) }],
        captures: [{ path: '.scratch/design/raster-evidence-target/verify/live.png', sha256: sha256Buffer(capImg) }],
      }),
    );

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    const s1 = bySlug.get('raster-manifest-target')!;
    expect(s1.files.map((f) => f.path)).toEqual(['proofs/hero.png']);
    expect(s1.files[0]).toMatchObject({
      path: 'proofs/hero.png',
      media: 'image',
      beat: 'proof',
      width: 1280,
      height: 720,
      bytes: heroImg.length,
    });

    const s2 = bySlug.get('raster-evidence-target')!;
    expect(s2.files.map((f) => f.path)).toEqual(['surfaces/dash.png', 'verify/live.png']);
    expect(s2.files.find((f) => f.path === 'surfaces/dash.png')).toMatchObject({
      path: 'surfaces/dash.png',
      media: 'image',
      beat: 'proof',
      width: 1440,
      height: 900,
      bytes: dashImg.length,
    });
    expect(s2.files.some((f) => f.path === 'surfaces/unused.png')).toBe(false);
  });

  it('activates stage, attaches verification (evidence + critic), updates study.updated, and keeps legacy flat studies untouched', () => {
    const root = tempDir();
    mkdirSync(join(root, 'src'), { recursive: true });
    const srcBuf = Buffer.from('.app { display: grid; }\n', 'utf8');
    const capBuf = pngBytes(1440, 900);
    writeFileSync(join(root, 'src', 'layout.css'), srcBuf);

    // Study with visual-evidence.json + critic.json on a flat folder (no worlds/verify subdirs)
    const evDir = join(root, '.scratch', 'design', 'ev-and-critic');
    mkdirSync(evDir, { recursive: true });
    writeFileSync(join(evDir, 'index.html'), '<h1>Index</h1>');
    writeFileSync(join(evDir, 'capture.png'), capBuf);
    const receiptJson = JSON.stringify({
      version: 1,
      capturedAt: NOW,
      sources: [{ path: 'src/layout.css', sha256: sha256Buffer(srcBuf) }],
      captures: [{ path: '.scratch/design/ev-and-critic/capture.png', sha256: sha256Buffer(capBuf) }],
      checks: [{ id: 'desktop', kind: 'visual', status: 'pass' }],
    });
    const receiptPath = join(evDir, 'visual-evidence.json');
    writeFileSync(receiptPath, receiptJson);
    const criticPath = join(evDir, 'critic.json');
    writeFileSync(
      criticPath,
      JSON.stringify({
        version: 1,
        reviewedAt: NOW,
        disposition: 'fix',
        summary: 'Tighten header spacing.',
        evidenceSha256: sha256Buffer(Buffer.from(receiptJson, 'utf8')),
        axes: {
          type: { status: 'pass', note: 'Clear hierarchy' },
          material: { status: 'drift', note: 'Rule contrast soft' },
          ground: { status: 'pass', note: 'Crisp surface' },
        },
        findings: [
          { id: 'f1', severity: 2, category: 'layout', title: 'Header gap', detail: 'Reduce top gap by 4px' },
        ],
        keep: [{ title: 'Tabular numerals' }],
      }),
    );

    const criticFuture = new Date('2031-04-10T08:30:00.000Z');
    utimesSync(criticPath, criticFuture, criticFuture);

    // Study with only visual-evidence.json (future mtime)
    const evOnlyDir = join(root, '.scratch', 'design', 'ev-only');
    mkdirSync(evOnlyDir, { recursive: true });
    writeFileSync(join(evOnlyDir, 'a.html'), '<h1>A</h1>');
    const evOnlyPath = join(evOnlyDir, 'visual-evidence.json');
    writeFileSync(
      evOnlyPath,
      JSON.stringify({
        version: 1,
        capturedAt: NOW,
        sources: [{ path: 'src/layout.css', sha256: sha256Buffer(srcBuf) }],
        captures: [{ path: '.scratch/design/ev-only/a.html', sha256: sha256Buffer(Buffer.from('<h1>A</h1>', 'utf8')) }],
      }),
    );
    const evFuture = new Date('2032-06-15T12:00:00.000Z');
    utimesSync(evOnlyPath, evFuture, evFuture);

    // Legacy flat study without verify, visual-evidence.json, or critic.json
    const flatDir = join(root, '.scratch', 'design', 'plain-flat');
    mkdirSync(flatDir, { recursive: true });
    writeFileSync(join(flatDir, 'a.html'), '<h1>Flat</h1>');

    const res = listDesignStudies(root);
    expect(res.problems).toEqual([]);
    const bySlug = new Map(res.studies.map((s) => [s.slug, s]));

    const evStudy = bySlug.get('ev-and-critic')!;
    expect(evStudy.stage).toEqual({ active: 'verify', beats: [...DESIGN_BEATS] });
    expect(evStudy.verification?.evidence?.status).toBe('valid');
    expect(evStudy.verification?.critic?.valid).toBe(true);
    expect(evStudy.verification?.critic?.disposition).toBe('fix');
    expect(evStudy.verification?.critic?.staleAgainstEvidence).toBe(false);
    expect(evStudy.updated).toBe(criticFuture.toISOString());

    const evOnlyStudy = bySlug.get('ev-only')!;
    expect(evOnlyStudy.stage).toEqual({ active: 'verify', beats: [...DESIGN_BEATS] });
    expect(evOnlyStudy.verification?.evidence?.status).toBe('valid');
    expect(evOnlyStudy.verification?.critic).toBeUndefined();
    expect(evOnlyStudy.updated).toBe(evFuture.toISOString());

    const flat = bySlug.get('plain-flat')!;
    expect(flat.stage).toBeUndefined();
    expect(flat.verify).toBeUndefined();
    expect(flat.verification).toBeUndefined();
    expect('stage' in flat).toBe(false);
    expect('verify' in flat).toBe(false);
    expect('verification' in flat).toBe(false);
  });

  it('triggers watchDesign when an external hashed source file declared in visual-evidence.json changes', async () => {
    const root = tempDir();
    mkdirSync(join(root, 'src'), { recursive: true });
    const studyDir = join(root, '.scratch', 'design', 'watch-ev');
    mkdirSync(join(studyDir, 'verify'), { recursive: true });
    const srcFile = join(root, 'src', 'theme.css');
    const srcBuf = Buffer.from(':root { --gap: 8px; }\n', 'utf8');
    const capBuf = pngBytes(800, 600);
    writeFileSync(srcFile, srcBuf);
    writeFileSync(join(studyDir, 'verify', 'shot.png'), capBuf);
    writeFileSync(
      join(studyDir, 'visual-evidence.json'),
      JSON.stringify({
        version: 1,
        capturedAt: NOW,
        sources: [{ path: 'src/theme.css', sha256: sha256Buffer(srcBuf) }],
        captures: [{ path: '.scratch/design/watch-ev/verify/shot.png', sha256: sha256Buffer(capBuf) }],
      }),
    );

    let fires = 0;
    const stop = watchDesign(
      root,
      () => {
        fires += 1;
      },
      { pollMs: 40, debounceMs: 20, fsCoalesceMs: 10 },
    );
    stops.push(stop);

    await new Promise((r) => setTimeout(r, 90));
    const baseline = fires;
    writeFileSync(srcFile, ':root { --gap: 16px; --ink: #111; }\n');
    await new Promise((r) => setTimeout(r, 180));
    expect(fires).toBeGreaterThan(baseline);
  });
});
