import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import type { Page, Route } from '@playwright/test';
import type { GateRequest, RepoSnapshot, Snapshot } from '../../core/types.ts';

export const PORTS = { live: 4490, empty: 4491, broken: 4492, visual: 4493, watch: 4494, two: 4495, planning: 4497, gates: 4498, plan: 4499, concepts: 4489, repo: 4488, reviews: 4487, finished: 4486, design: 4485 } as const;
export type Fixture = keyof typeof PORTS;

export function urlFor(fixture: Fixture, suffix = ''): string {
  return `http://127.0.0.1:${PORTS[fixture]}/${suffix}`;
}

const ROOTS = fileURLToPath(new URL('../../.e2e/roots.json', import.meta.url));

export function rootOf(fixture: Fixture): string {
  const roots = JSON.parse(readFileSync(ROOTS, 'utf8')) as Partial<Record<Fixture, string>>;
  const root = roots[fixture];
  if (!root) throw new Error(`No e2e root for "${fixture}"; is serve-example.mjs running?`);
  return root;
}

export function buildDir(fixture: Fixture): string {
  return join(rootOf(fixture), '.build', 'relay-rebuild');
}

/** The restart test starts, stops and restarts its own server here, so it can prove a tab survives a restart. */
export const RESTART_PORT = 4496;

/** What Playwright says when a route handler's fetch, read or fulfil is cut off by its test ending or timing out. */
const TEARDOWN = ['Response has been disposed', 'Test ended', 'Test timeout of', 'Target page, context or browser has been closed'];

/**
 * Wraps a route handler that fetches the real response. A change on the server (an earlier test's file put back) can
 * start a read just as the test ends; that read is let go. Any other error is the handler's own and still fails the
 * test.
 */
export function guarded(handler: (route: Route) => Promise<void>): (route: Route) => Promise<void> {
  return async (route) => {
    try {
      await handler(route);
    } catch (e) {
      if (!(e instanceof Error && TEARDOWN.some((t) => e.message.includes(t)))) throw e;
    }
  };
}

/** Serves one JSON read with a change. */
async function serveEdited<T>(page: Page, url: RegExp, edit: (body: T) => void): Promise<void> {
  await page.route(
    url,
    guarded(async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as T;
      edit(body);
      await route.fulfill({ response: res, json: body });
    }),
  );
}

/** Serves the build's snapshot with a change, for states a fixture doesn't hold. */
export async function serveSnapshot(page: Page, edit: (s: Snapshot) => void): Promise<void> {
  await serveEdited(page, /\/api\/builds\/relay-rebuild$/, edit);
}

/** Serves a fixture's repo read with a change, for states it doesn't hold (subfolder items, a setting). */
export async function serveRepo(page: Page, edit: (r: RepoSnapshot) => void, fixture: Fixture = 'repo'): Promise<void> {
  await serveEdited(page, new RegExp(`:${PORTS[fixture]}/api/repo$`), edit);
}

/** Elements (and their ::before and ::after) under the selector that paint in Signal Red, text or stroke. */
export async function signalUses(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluate((root) => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const resolve = (v: string) => {
      probe.style.color = `var(${v})`;
      return getComputedStyle(probe).color;
    };
    const reds = [resolve('--signal'), resolve('--signal-text')];
    probe.remove();
    const props = [
      'color',
      'background-color',
      'background-image',
      'border-top-color',
      'border-right-color',
      'border-bottom-color',
      'border-left-color',
      'outline-color',
      'box-shadow',
      'fill',
      'stroke',
      'text-decoration-color',
    ];
    const found: string[] = [];
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const pseudo of [null, '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo);
        for (const p of props) {
          const v = cs.getPropertyValue(p);
          if (reds.some((r) => v.includes(r))) found.push(`${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}${pseudo ?? ''} ${p}`);
        }
      }
    }
    return found;
  });
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const body = Buffer.concat([head.subarray(4), data]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([head, data, tail]);
}

export type Rgba = readonly [number, number, number, number];

export interface PngOptions {
  /** Base fill colour `[r, g, b, a]`. Defaults to warm paper `#EDEAE2`. */
  fill?: Rgba;
  /** Optional centred inset box colour `[r, g, b, a]` (useful for transparent cutouts or banded comps). */
  inset?: Rgba;
}

/**
 * Generates a deterministic, Chromium-decodable RGBA PNG buffer in pure Node (`node:zlib`)
 * with genuine pixel dimensions and optional alpha transparency.
 */
export function makePng(width: number, height: number, opts: PngOptions = {}): Buffer {
  const fill = opts.fill ?? ([237, 234, 226, 255] as const);
  const stride = 1 + width * 4;
  const fillRow = Buffer.alloc(stride);
  fillRow[0] = 0;
  for (let x = 0; x < width; x++) {
    const o = 1 + x * 4;
    fillRow[o] = fill[0];
    fillRow[o + 1] = fill[1];
    fillRow[o + 2] = fill[2];
    fillRow[o + 3] = fill[3];
  }

  let insetRow: Buffer | null = null;
  const x0 = Math.floor(width * 0.2);
  const x1 = Math.ceil(width * 0.8);
  const y0 = Math.floor(height * 0.2);
  const y1 = Math.ceil(height * 0.8);
  if (opts.inset) {
    insetRow = Buffer.from(fillRow);
    for (let x = x0; x < x1; x++) {
      const o = 1 + x * 4;
      insetRow[o] = opts.inset[0];
      insetRow[o + 1] = opts.inset[1];
      insetRow[o + 2] = opts.inset[2];
      insetRow[o + 3] = opts.inset[3];
    }
  }

  const raw = Buffer.allocUnsafe(stride * height);
  for (let y = 0; y < height; y++) {
    const src = insetRow && y >= y0 && y < y1 ? insetRow : fillRow;
    src.copy(raw, y * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const idat = deflateSync(raw, { level: 1 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

/**
 * Generates a deterministic, Chromium-decodable lossless WebP (`VP8L`) buffer in pure Node
 * using single-symbol prefix codes (0 bits per pixel) with genuine `width × height` dimensions.
 */
export function makeWebpLossless(width: number, height: number, rgba: Rgba = [232, 227, 216, 255]): Buffer {
  const stream: number[] = [];
  let acc = 0;
  let bits = 0;
  const writeBits = (val: number, count: number) => {
    acc |= (val & ((1 << count) - 1)) << bits;
    bits += count;
    while (bits >= 8) {
      stream.push(acc & 0xff);
      acc >>>= 8;
      bits -= 8;
    }
  };
  writeBits(0, 1); // transform_present = 0
  writeBits(0, 1); // color_cache_used = 0
  writeBits(0, 1); // use_meta_huffman = 0
  // Five single-symbol simple prefix codes: Green, Red, Blue, Alpha, Distance.
  for (const sym of [rgba[1], rgba[0], rgba[2], rgba[3], 0]) {
    writeBits(1, 1); // is_simple_code = 1
    writeBits(0, 1); // num_symbols - 1 = 0 (1 symbol)
    writeBits(1, 1); // is_first_8bits = 1
    writeBits(sym, 8);
  }
  if (bits > 0) stream.push(acc & 0xff);

  const payload = Buffer.alloc(5 + stream.length);
  payload[0] = 0x2f;
  const alphaUsed = rgba[3] < 255 ? 1 : 0;
  const packed = ((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14) | (alphaUsed << 28);
  payload.writeUInt32LE(packed >>> 0, 1);
  Buffer.from(stream).copy(payload, 5);

  const pad = payload.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0);
  const riff = Buffer.alloc(20);
  riff.write('RIFF', 0, 'ascii');
  riff.writeUInt32LE(4 + 8 + payload.length + pad.length, 4);
  riff.write('WEBP', 8, 'ascii');
  riff.write('VP8L', 12, 'ascii');
  riff.writeUInt32LE(payload.length, 16);
  return Buffer.concat([riff, payload, pad]);
}

function makeMinimalJpegHeader(width: number, height: number): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  const sof = Buffer.alloc(11);
  sof[0] = 0xff;
  sof[1] = 0xc0;
  sof.writeUInt16BE(9, 2);
  sof[4] = 8;
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  sof[9] = 3;
  sof[10] = 1;
  return Buffer.concat([soi, sof, Buffer.from([0xff, 0xd9])]);
}

function themeListenerHtml(title: string, heading: string, bg: string): string {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head><meta charset="utf-8"><title>${title}</title>
<style>
  html, body { margin: 0; height: 100%; font-family: sans-serif; background: ${bg}; color: #111; }
  html[data-theme="dark"], html[data-theme="dark"] body { background: #161616; color: #ededed; }
  main { padding: 32px; }
</style></head>
<body>
  <main><h1>${heading}</h1><p id="theme-readout">light</p></main>
  <script>
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'nexus-theme') {
        document.documentElement.dataset.theme = e.data.theme;
        const el = document.getElementById('theme-readout');
        if (el) el.textContent = e.data.theme;
      }
    });
    window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
  </script>
</body></html>
`;
}

/**
 * Seeds a legacy flat `.scratch/design/<slug>/` HTML study (`a.html`, `b.html`, plus helper `art/helper.jpg`).
 * Returns a cleanup callback that removes the seeded study cleanly.
 */
export function seedLegacyFlatStudy(root: string, slug = 'flat-study'): () => void {
  const dir = join(root, '.scratch', 'design', slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'art'), { recursive: true });
  writeFileSync(join(dir, 'a.html'), themeListenerHtml('Flat A', 'Flat A', '#f4f2ec'));
  writeFileSync(join(dir, 'b.html'), themeListenerHtml('Flat B', 'Flat B', '#e9eff4'));
  writeFileSync(join(dir, 'art', 'helper.jpg'), makeMinimalJpegHeader(320, 200));
  const t = new Date('2026-10-10T12:00:00Z');
  for (const rel of ['a.html', 'b.html', 'art/helper.jpg']) utimesSync(join(dir, rel), t, t);
  utimesSync(dir, t, t);
  return () => rmSync(dir, { recursive: true, force: true });
}

/**
 * Seeds the stage-aware mixed-media study (`folio-v3`) covering all 5 beats:
 * `brief.md`, 3 raster `worlds/` (including tall `800×1400`), 2 separated `plates/` (transparent PNG cutout + lossless
 * WebP grain tile), interactive `kit.html`, and coded `proofs/home.html`.
 */
export function seedMixedMediaStudy(root: string, slug = 'folio-v3'): () => void {
  const dir = join(root, '.scratch', 'design', slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'worlds'), { recursive: true });
  mkdirSync(join(dir, 'plates'), { recursive: true });
  mkdirSync(join(dir, 'proofs'), { recursive: true });

  writeFileSync(
    join(dir, 'brief.md'),
    '# Folio v3 — Anti-Rut & Direction Brief\n\nLead with editorial typography, ruled hairlines, and genuine separated plates.\n',
  );
  writeFileSync(join(dir, 'worlds', 'world-01.png'), makePng(1200, 750, { fill: [242, 238, 229, 255], inset: [38, 56, 72, 255] }));
  writeFileSync(join(dir, 'worlds', 'world-02.png'), makePng(1200, 750, { fill: [232, 236, 239, 255], inset: [145, 76, 52, 255] }));
  writeFileSync(join(dir, 'worlds', 'world-03-tall.png'), makePng(800, 1400, { fill: [240, 235, 224, 255], inset: [44, 78, 68, 255] }));
  writeFileSync(join(dir, 'plates', 'hero-cutout.png'), makePng(400, 300, { fill: [0, 0, 0, 0], inset: [184, 72, 48, 255] }));
  writeFileSync(join(dir, 'plates', 'paper-grain-tile.webp'), makeWebpLossless(64, 64, [235, 230, 218, 255]));
  writeFileSync(join(dir, 'kit.html'), themeListenerHtml('Folio Primitive Kit', 'Folio Primitive Kit', '#f5f4ef'));
  writeFileSync(join(dir, 'proofs', 'home.html'), themeListenerHtml('Folio Home Proof', 'Folio Home Proof', '#eef2f5'));
  writeFileSync(
    join(dir, 'study.json'),
    JSON.stringify(
      {
        title: 'Folio v3',
        stage: 'worlds',
        plates: {
          'plates/hero-cutout.png': {
            label: 'Hero cutout',
            kind: 'cutout',
            provenance: 'Separated from World 01 focal layer',
            bgHint: 'check',
          },
        },
      },
      null,
      2,
    ),
  );

  const t = new Date('2026-10-10T12:30:00Z');
  for (const rel of [
    'brief.md',
    'worlds/world-01.png',
    'worlds/world-02.png',
    'worlds/world-03-tall.png',
    'plates/hero-cutout.png',
    'plates/paper-grain-tile.webp',
    'kit.html',
    'proofs/home.html',
    'study.json',
  ]) {
    utimesSync(join(dir, rel), t, t);
  }
  utimesSync(dir, t, t);
  return () => rmSync(dir, { recursive: true, force: true });
}

/**
 * Seeds an active-build raster `concept-pick` round (`concepts/worlds/world-a.png` + `world-b.png`)
 * on a fixture repo and returns a cleanup callback that removes both the images and gate files.
 */
export function seedRasterConceptRound(root: string, build = 'relay-rebuild', gateName = 'worlds-1'): () => void {
  const bDir = join(root, '.build', build);
  const worldsDir = join(bDir, 'concepts', 'worlds');
  const gateFile = join(bDir, 'gates', `${gateName}.json`);
  const ansFile = join(bDir, 'gates', `${gateName}.answers.json`);
  rmSync(worldsDir, { recursive: true, force: true });
  rmSync(gateFile, { force: true });
  rmSync(ansFile, { force: true });

  mkdirSync(worldsDir, { recursive: true });
  writeFileSync(join(worldsDir, 'world-a.png'), makePng(1200, 750, { fill: [240, 236, 226, 255], inset: [42, 68, 92, 255] }));
  writeFileSync(join(worldsDir, 'world-b.png'), makePng(1200, 750, { fill: [232, 237, 233, 255], inset: [152, 82, 54, 255] }));
  const request: GateRequest = {
    name: gateName,
    type: 'concept-pick',
    topic: 'worlds',
    phase: 'dashboard',
    title: 'Pick a visual world',
    why: 'Two raster world explorations for the hero surface.',
    opened: '2026-10-02T20:35:00Z',
    options: [
      { name: 'world-a', label: 'World A', page: 'concepts/worlds/world-a.png', source: 'design' },
      { name: 'world-b', label: 'World B', page: 'concepts/worlds/world-b.png', source: 'design' },
    ],
  };
  writeFileSync(gateFile, `${JSON.stringify(request, null, 2)}\n`);

  return () => {
    rmSync(worldsDir, { recursive: true, force: true });
    rmSync(gateFile, { force: true });
    rmSync(ansFile, { force: true });
  };
}

/**
 * Seeds a deterministic Phase 2 Living Canon (`docs/design/tokens.json`, `docs/design/kit/kit.html` + `kit.css`,
 * `docs/design/plates/mark.png` + `grain.png` + `plates.json`, and root `DESIGN.md` with managed cover index).
 * Returns a cleanup callback that removes `docs/design/` (and `docs/` if newly created) and restores any prior `DESIGN.md`.
 */
export function seedLivingCanon(root: string): () => void {
  const docsDir = join(root, 'docs');
  const designDir = join(docsDir, 'design');
  const kitDir = join(designDir, 'kit');
  const platesDir = join(designDir, 'plates');
  const designMdPath = join(root, 'DESIGN.md');

  const docsExisted = existsSync(docsDir);
  const prevDesignMd = existsSync(designMdPath)
    ? { text: readFileSync(designMdPath, 'utf8'), stat: statSync(designMdPath) }
    : null;

  rmSync(designDir, { recursive: true, force: true });
  mkdirSync(kitDir, { recursive: true });
  mkdirSync(platesDir, { recursive: true });

  const tokensJson = {
    primitive: {
      $type: 'color',
      stone: {
        '50': { $value: '#F5F5F3' },
        '100': { $value: '#ECEAE3' },
        '200': { $value: '#E8E7E1' },
        '700': { $value: '#55544E' },
        '900': { $value: '#141414' },
        '950': { $value: '#111111' },
      },
      slate: {
        '600': { $value: '#2F5068' },
        '300': { $value: '#92B6CF' },
      },
    },
    semantic: {
      $type: 'color',
      light: {
        ground: { $value: '{primitive.stone.50}', $description: 'Primary light sheet ground' },
        ink: { $value: '{primitive.stone.950}', $description: 'Primary light body ink' },
        accent: { $value: '{primitive.slate.600}', $description: 'Interactive slate accent' },
      },
      dark: {
        ground: { $value: '{primitive.stone.900}', $description: 'Primary dark sheet ground' },
        ink: { $value: '{primitive.stone.200}', $description: 'Primary dark body ink' },
        accent: { $value: '{primitive.slate.300}', $description: 'Dark interactive slate accent' },
      },
    },
    typography: {
      $type: 'typography',
      body: {
        $value: {
          fontFamily: 'Schibsted Grotesk, sans-serif',
          fontSize: { value: 14, unit: 'px' },
          fontWeight: 400,
          lineHeight: 1.5,
        },
      },
      label: {
        $value: {
          fontFamily: 'Fragment Mono, monospace',
          fontSize: { value: 12, unit: 'px' },
          fontWeight: 400,
          lineHeight: 1.4,
        },
      },
    },
    spacing: {
      $type: 'dimension',
      sm: { $value: { value: 8, unit: 'px' } },
      md: { $value: { value: 16, unit: 'px' } },
      lg: { $value: { value: 24, unit: 'px' } },
    },
    radius: {
      $type: 'dimension',
      sm: { $value: { value: 2, unit: 'px' } },
      md: { $value: { value: 4, unit: 'px' } },
    },
  };
  writeFileSync(join(designDir, 'tokens.json'), `${JSON.stringify(tokensJson, null, 2)}\n`);

  const kitCss = `:root {
  --k-ground: #f5f5f3;
  --k-surface: #eceae3;
  --k-ink: #111111;
  --k-muted: #55544e;
  --k-rule: #d5d2c8;
  --k-accent: #2f5068;
  --k-accent-ink: #f5f5f3;
}
html[data-theme="dark"] {
  --k-ground: #141414;
  --k-surface: #1e1e1c;
  --k-ink: #e8e7e1;
  --k-muted: #a3a29a;
  --k-rule: #333330;
  --k-accent: #92b6cf;
  --k-accent-ink: #141414;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  min-height: 100%;
  background: var(--k-ground);
  color: var(--k-ink);
  font-family: sans-serif;
  font-size: 13px;
  line-height: 1.45;
}
main { padding: 20px; display: grid; gap: 16px; }
.kit-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px solid var(--k-rule);
  padding-bottom: 10px;
}
.kit-head h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.kit-mono { font-family: monospace; font-size: 11px; color: var(--k-muted); }
.kit-group { display: grid; gap: 8px; }
.kit-label { font-family: monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--k-muted); }
.kit-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.kit-btn {
  appearance: none;
  border: 1px solid var(--k-rule);
  border-radius: 2px;
  background: var(--k-surface);
  color: var(--k-ink);
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
}
.kit-btn-primary {
  background: var(--k-accent);
  border-color: var(--k-accent);
  color: var(--k-accent-ink);
}
.kit-btn-ghost { background: transparent; }
.kit-filter {
  display: inline-flex;
  border: 1px solid var(--k-rule);
  border-radius: 2px;
  overflow: hidden;
}
.kit-filter span {
  padding: 4px 9px;
  font-size: 11px;
  border-right: 1px solid var(--k-rule);
}
.kit-filter span:last-child { border-right: 0; }
.kit-filter .active { background: var(--k-ink); color: var(--k-ground); }
.kit-input {
  border: 1px solid var(--k-rule);
  border-radius: 2px;
  background: var(--k-ground);
  color: var(--k-ink);
  padding: 5px 8px;
  font-size: 12px;
  min-width: 140px;
}
.kit-dense-row {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 12px;
  align-items: center;
  padding: 8px 10px;
  border: 1px solid var(--k-rule);
  background: var(--k-surface);
}
.kit-chip {
  display: inline-block;
  padding: 2px 7px;
  border: 1px solid var(--k-rule);
  border-radius: 2px;
  font-family: monospace;
  font-size: 11px;
}
.kit-chip-accent { border-color: var(--k-accent); color: var(--k-accent); }
`;
  writeFileSync(join(kitDir, 'kit.css'), kitCss);

  const kitHtml = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <title>Living Primitive Kit</title>
  <link rel="stylesheet" href="kit.css">
</head>
<body>
  <main>
    <header class="kit-head">
      <h1>Living Primitive Kit</h1>
      <span id="theme-readout" class="kit-mono">light</span>
    </header>
    <section class="kit-group" aria-label="Buttons">
      <span class="kit-label">Buttons</span>
      <div class="kit-row">
        <button type="button" class="kit-btn kit-btn-primary">Promote</button>
        <button type="button" class="kit-btn">Inspect</button>
        <button type="button" class="kit-btn kit-btn-ghost">Reset</button>
      </div>
    </section>
    <section class="kit-group" aria-label="Filter bar and inputs">
      <span class="kit-label">Filter &amp; Inputs</span>
      <div class="kit-row">
        <div class="kit-filter" role="group" aria-label="Filter">
          <span class="active">All</span>
          <span>Tokens</span>
          <span>Plates</span>
        </div>
        <input class="kit-input" type="text" value="stone.900" aria-label="Token filter" readonly>
      </div>
    </section>
    <section class="kit-group" aria-label="Dense row and status chips">
      <span class="kit-label">Dense Row &amp; Chips</span>
      <div class="kit-dense-row">
        <strong>semantic.ground</strong>
        <span class="kit-mono">#F5F5F3 / #141414</span>
        <span class="kit-chip kit-chip-accent">AAA 17.3:1</span>
      </div>
      <div class="kit-row">
        <span class="kit-chip">Ready</span>
        <span class="kit-chip kit-chip-accent">Synced</span>
        <span class="kit-chip">Read-only</span>
      </div>
    </section>
  </main>
  <script>
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'nexus-theme') {
        document.documentElement.dataset.theme = e.data.theme;
        const el = document.getElementById('theme-readout');
        if (el) el.textContent = e.data.theme;
      }
    });
    window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
  </script>
</body>
</html>
`;
  writeFileSync(join(kitDir, 'kit.html'), kitHtml);

  writeFileSync(join(platesDir, 'mark.png'), makePng(320, 200, { fill: [0, 0, 0, 0], inset: [47, 80, 104, 255] }));
  writeFileSync(join(platesDir, 'grain.png'), makePng(128, 128, { fill: [236, 234, 227, 255], inset: [224, 221, 212, 255] }));
  writeFileSync(
    join(platesDir, 'plates.json'),
    `${JSON.stringify(
      {
        plates: {
          'mark.png': {
            label: 'Canon geometric mark',
            kind: 'cutout',
            provenance: 'Promoted from Folio v3 geometric study',
            bgHint: 'check',
          },
          'grain.png': {
            label: 'Warm paper grain tile',
            kind: 'texture',
            provenance: 'Promoted master surface tile (128px repeat)',
            bgHint: 'light',
          },
        },
      },
      null,
      2,
    )}\n`,
  );

  writeFileSync(
    designMdPath,
    [
      '# Design Canon',
      '',
      'Ruled Swiss sheet principles for the living design system.',
      '',
      '<!-- nexus:design:start -->',
      '## Living Design Canon (`docs/design/`)',
      '- **Tokens (DTCG):** `docs/design/tokens.json` (14 colors · 2 type styles · 3 spacing · 2 radii)',
      '- **Living Primitive Kit:** `docs/design/kit/kit.html`',
      '- **Permanent Plates:** `docs/design/plates/` (2 assets)',
      '<!-- nexus:design:end -->',
      '',
    ].join('\n'),
  );

  const t = new Date('2026-10-10T13:00:00Z');
  for (const rel of [
    'docs/design/tokens.json',
    'docs/design/kit/kit.html',
    'docs/design/kit/kit.css',
    'docs/design/plates/mark.png',
    'docs/design/plates/grain.png',
    'docs/design/plates/plates.json',
    'DESIGN.md',
  ]) {
    utimesSync(join(root, ...rel.split('/')), t, t);
  }
  utimesSync(kitDir, t, t);
  utimesSync(platesDir, t, t);
  utimesSync(designDir, t, t);

  return () => {
    rmSync(designDir, { recursive: true, force: true });
    if (!docsExisted) rmSync(docsDir, { recursive: true, force: true });
    if (prevDesignMd) {
      writeFileSync(designMdPath, prevDesignMd.text);
      utimesSync(designMdPath, prevDesignMd.stat.atime, prevDesignMd.stat.mtime);
    } else {
      rmSync(designMdPath, { force: true });
    }
  };
}

function sha256Hex(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

function verifyTargetHtml(): string {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <title>Verify Hero Target</title>
  <style>
    :root {
      --bg: #f5f4ef;
      --surface: #ebe8df;
      --ink: #121210;
      --muted: #5a5953;
      --rule: #c8c4b8;
      --accent: #2c4c64;
    }
    html[data-theme="dark"] {
      --bg: #151514;
      --surface: #1f1f1d;
      --ink: #eae8e1;
      --muted: #a1a098;
      --rule: #343430;
      --accent: #8fb4ce;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      min-height: 100%;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 14px;
      line-height: 1.5;
    }
    main {
      max-width: 720px;
      margin: 0 auto;
      padding: 44px 32px 28px;
      display: grid;
      gap: 20px;
    }
    header {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: baseline;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--ink);
    }
    .kicker {
      font-family: monospace;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    h1 {
      margin: 4px 0 0;
      font-size: 26px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1.15;
    }
    .band {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 16px;
      padding: 16px;
      background: var(--surface);
      border: 1px solid var(--rule);
    }
    .stat {
      border-left: 2px solid var(--accent);
      padding-left: 12px;
    }
    .stat strong {
      display: block;
      font-family: monospace;
      font-size: 22px;
      font-weight: 600;
    }
    .stat span {
      font-family: monospace;
      font-size: 11px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <div class="kicker">Locked Design Target · Beat 4 Proof</div>
        <h1>Editorial Telemetry Sheet</h1>
      </div>
      <span id="theme-readout" class="kicker">light</span>
    </header>
    <section class="band">
      <p style="margin:0">Asymmetric masthead rhythm and ruled surface bands hold steady across desktop widths.</p>
      <div class="stat">
        <strong>99.4%</strong>
        <span>Target parity</span>
      </div>
    </section>
  </main>
  <script>
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'nexus-theme') {
        document.documentElement.dataset.theme = e.data.theme;
        const el = document.getElementById('theme-readout');
        if (el) el.textContent = e.data.theme;
      }
    });
    window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
  </script>
</body>
</html>
`;
}

/**
 * Seeds a deterministic Beat 5 verification study under `.scratch/design/<slug>/` with a locked HTML target,
 * a raster capture under `verify/`, an external repo-root stylesheet source file (`verify-fixture-src.css`),
 * hash-locked `visual-evidence.json`, and an unanchored `critic.json` (with findings intentionally ordered S1 then S3).
 */
export function seedVerifyStudy(
  root: string,
  slug = 'verify-v3',
  opts?: { liveUrl?: string },
): { cleanup: () => void; sourceFile: string; studyDir: string } {
  const studyDir = join(root, '.scratch', 'design', slug);
  const proofsDir = join(studyDir, 'proofs');
  const verifyDir = join(studyDir, 'verify');
  const sourceRel = 'verify-fixture-src.css';
  const sourceFile = join(root, sourceRel);

  rmSync(studyDir, { recursive: true, force: true });
  rmSync(sourceFile, { force: true });
  mkdirSync(proofsDir, { recursive: true });
  mkdirSync(verifyDir, { recursive: true });

  const heroBuf = Buffer.from(verifyTargetHtml(), 'utf8');
  const captureBuf = makePng(960, 640, { fill: [242, 239, 232, 255], inset: [44, 76, 100, 255] });
  const sourceBuf = Buffer.from(':root { --hero-measure: 64ch; --hero-rule: #c8c4b8; }\n', 'utf8');

  writeFileSync(join(proofsDir, 'hero.html'), heroBuf);
  writeFileSync(join(verifyDir, 'live-1440.png'), captureBuf);
  writeFileSync(sourceFile, sourceBuf);

  const studyJson = {
    title: 'Verify Studio v3',
    stage: 'verify',
    verify: {
      target: 'proofs/hero.html',
      ...(opts?.liveUrl ? { liveUrl: opts.liveUrl } : {}),
    },
  };
  writeFileSync(join(studyDir, 'study.json'), `${JSON.stringify(studyJson, null, 2)}\n`);

  const evidenceObj = {
    version: 1,
    capturedAt: '2026-10-10T12:00:00Z',
    summary: 'Desktop 1440 live capture verified against locked hero target and stylesheet source.',
    target: {
      path: `.scratch/design/${slug}/proofs/hero.html`,
      sha256: sha256Hex(heroBuf),
      label: 'Locked hero target',
    },
    sources: [
      {
        path: sourceRel,
        sha256: sha256Hex(sourceBuf),
        label: 'Hero stylesheet',
      },
    ],
    captures: [
      {
        path: `.scratch/design/${slug}/verify/live-1440.png`,
        sha256: sha256Hex(captureBuf),
        label: 'Desktop 1440 Light',
        viewport: '1440x900',
        theme: 'light',
        route: '/hero',
      },
    ],
    checks: [
      { id: 'hero-contrast', kind: 'visual', status: 'pass', label: 'Hero contrast AA' },
      { id: 'nav-focus', kind: 'interaction', status: 'pass', label: 'Keyboard focus ring' },
    ],
  };
  const evidenceBuf = Buffer.from(`${JSON.stringify(evidenceObj, null, 2)}\n`, 'utf8');
  writeFileSync(join(studyDir, 'visual-evidence.json'), evidenceBuf);

  const criticObj = {
    version: 1,
    reviewedAt: '2026-10-10T12:05:00Z',
    disposition: 'fix',
    evidenceSha256: sha256Hex(evidenceBuf),
    summary: 'Masthead rhythm and paper ground hold cleanly; tighten secondary card hairline contrast before ship.',
    axes: {
      type: {
        status: 'pass',
        note: 'Display headline scale and 64ch body measure match the locked target.',
      },
      material: {
        status: 'drift',
        note: 'Secondary band border reads softer than canon hairline token.',
      },
      ground: {
        status: 'pass',
        note: 'Warm paper ground and graphite ink contrast stay steady.',
      },
    },
    findings: [
      {
        id: 'f-cosmetic',
        severity: 1,
        category: 'layout',
        title: 'Kicker optical margin offset',
        detail: 'Top kicker sits 2px inside the left hairline rule at 1440px.',
        target: 'verify/live-1440.png',
      },
      {
        id: 'f-major',
        severity: 3,
        category: 'material',
        title: 'Card divider hairline falls below target contrast',
        detail: 'Inner band border blends into the light surface fill.',
        target: 'verify/live-1440.png',
      },
    ],
    keep: [
      {
        title: 'Asymmetric masthead rhythm',
        detail: 'Grid measure holds cleanly across desktop widths.',
      },
    ],
  };
  writeFileSync(join(studyDir, 'critic.json'), `${JSON.stringify(criticObj, null, 2)}\n`);

  const t = new Date('2026-10-10T12:05:00Z');
  for (const p of [
    sourceFile,
    join(proofsDir, 'hero.html'),
    join(verifyDir, 'live-1440.png'),
    join(studyDir, 'study.json'),
    join(studyDir, 'visual-evidence.json'),
    join(studyDir, 'critic.json'),
    proofsDir,
    verifyDir,
    studyDir,
  ]) {
    utimesSync(p, t, t);
  }

  return {
    sourceFile,
    studyDir,
    cleanup: () => {
      rmSync(studyDir, { recursive: true, force: true });
      rmSync(sourceFile, { force: true });
    },
  };
}
