import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from '../core/schemas.ts';
import {
  MAX_HASH_FILE_BYTES,
  MAX_RECEIPT_BYTES,
  collectEvidenceWatchPaths,
  hashRepoFile,
  readDesignCritic,
  readStudyVerification,
  runDesignVerify,
  sha256Buffer,
  validateLoopbackUrl,
  verifyVisualEvidence,
} from '../core/visual-evidence.ts';
import { INSTALL_USAGE, isInstallCommandAllowed, main, type CliIO } from '../scripts/cli.ts';
import { NOW, tempDir } from './helpers.ts';

const SHA_A = 'a'.repeat(64);
const SHA_B = '0123456789abcdef'.repeat(4);
const SHA_C = 'f'.repeat(64);
const TIME = '2026-12-21T15:30:00Z';

describe('visual-evidence schema', () => {
  const minimal = () => ({
    version: 1,
    capturedAt: TIME,
    sources: [{ path: 'src/app.tsx', sha256: SHA_A }],
    captures: [{ path: '.scratch/design/hero/verify/desktop.png', sha256: SHA_B }],
  });

  it('accepts valid minimal and full visual-evidence receipts', () => {
    expect(validate('visual-evidence', minimal())).toEqual([]);

    const full = {
      version: 1,
      capturedAt: TIME,
      summary: 'Desktop and mobile captures after token pass',
      target: { path: '.scratch/design/hero/proofs/hero.html', sha256: SHA_C, label: 'Locked hero proof' },
      sources: [
        { path: 'src/app.tsx', sha256: SHA_A, label: 'Main view' },
        { path: 'src/tokens.css', sha256: SHA_B },
      ],
      captures: [
        {
          path: '.scratch/design/hero/verify/desktop-light.png',
          sha256: SHA_B,
          label: 'Desktop 1440 Light',
          viewport: '1440x900',
          theme: 'light',
          route: '/dashboard',
        },
        {
          path: '.scratch/design/hero/verify/mobile-dark.png',
          sha256: SHA_C,
          viewport: '375x812',
          theme: 'dark',
        },
      ],
      checks: [
        { id: 'type-scale', kind: 'visual', status: 'pass', label: 'Display scale matches kit' },
        { id: 'drawer-focus', kind: 'interaction', status: 'skipped' },
        { id: 'card-hover', kind: 'motion', status: 'fail', note: 'Hover lift clipped by overflow container' },
        { id: 'print-css', kind: 'visual', status: 'blocked', label: 'Print sheet', note: 'Headless PDF printer unavailable in container' },
      ],
    };
    expect(validate('visual-evidence', full)).toEqual([]);
  });

  it('rejects invalid SHA-256 digests (uppercase, short, non-hex)', () => {
    for (const bad of ['A'.repeat(64), 'a'.repeat(63), 'a'.repeat(65), `${'g'.repeat(4)}${'a'.repeat(60)}`]) {
      const receipt = { ...minimal(), sources: [{ path: 'src/app.tsx', sha256: bad }] };
      const errs = validate('visual-evidence', receipt);
      expect(errs.length, bad).toBeGreaterThan(0);
      expect(errs.join(' '), bad).toMatch(/sha256|pattern/i);
    }
  });

  it('rejects empty sources or empty captures', () => {
    const emptySources = validate('visual-evidence', { ...minimal(), sources: [] });
    expect(emptySources.join(' ')).toMatch(/sources|fewer than 1/i);

    const emptyCaptures = validate('visual-evidence', { ...minimal(), captures: [] });
    expect(emptyCaptures.join(' ')).toMatch(/captures|fewer than 1/i);
  });

  it('requires note on fail or blocked checks, while allowing pass and skipped without note', () => {
    const blockedNoNote = validate('visual-evidence', {
      ...minimal(),
      checks: [{ id: 'c1', kind: 'visual', status: 'blocked' }],
    });
    expect(blockedNoNote.join(' ')).toMatch(/note/);

    const failNoNote = validate('visual-evidence', {
      ...minimal(),
      checks: [{ id: 'c2', kind: 'interaction', status: 'fail' }],
    });
    expect(failNoNote.join(' ')).toMatch(/note/);

    const failEmptyNote = validate('visual-evidence', {
      ...minimal(),
      checks: [{ id: 'c2e', kind: 'interaction', status: 'fail', note: '' }],
    });
    expect(failEmptyNote.length).toBeGreaterThan(0);

    const blockedEmptyNote = validate('visual-evidence', {
      ...minimal(),
      checks: [{ id: 'c1e', kind: 'visual', status: 'blocked', note: '' }],
    });
    expect(blockedEmptyNote.length).toBeGreaterThan(0);

    const passAndSkipped = validate('visual-evidence', {
      ...minimal(),
      checks: [
        { id: 'c3', kind: 'visual', status: 'pass' },
        { id: 'c4', kind: 'motion', status: 'skipped' },
      ],
    });
    expect(passAndSkipped).toEqual([]);
  });

  it('rejects unknown top-level and nested properties, bad version, and non-UTC/offsetless time', () => {
    expect(validate('visual-evidence', { ...minimal(), extra: true }).join(' ')).toMatch(/extra/);
    expect(
      validate('visual-evidence', {
        ...minimal(),
        target: { path: 'proofs/a.html', sha256: SHA_A, extraTarget: 1 },
      }).join(' '),
    ).toMatch(/extraTarget/);
    expect(
      validate('visual-evidence', {
        ...minimal(),
        sources: [{ path: 'src/a.ts', sha256: SHA_A, extraSrc: 1 }],
      }).join(' '),
    ).toMatch(/extraSrc/);
    expect(
      validate('visual-evidence', {
        ...minimal(),
        captures: [{ path: 'verify/a.png', sha256: SHA_A, extraCap: 1 }],
      }).join(' '),
    ).toMatch(/extraCap/);
    expect(
      validate('visual-evidence', {
        ...minimal(),
        checks: [{ id: 'c1', kind: 'visual', status: 'pass', extraChk: 1 }],
      }).join(' '),
    ).toMatch(/extraChk/);
    expect(validate('visual-evidence', { ...minimal(), version: 2 }).length).toBeGreaterThan(0);
    expect(validate('visual-evidence', { ...minimal(), capturedAt: '2026-12-21T15:30:00' }).length).toBeGreaterThan(0);
  });
});

describe('design-critic schema', () => {
  const baseAxes = () => ({
    type: { status: 'pass', note: 'Display and mono hierarchy match the locked kit.' },
    material: { status: 'drift', note: 'Card border contrast is lighter than target.' },
    ground: { status: 'pass', note: 'Paper and ink planes hold steady across viewports.' },
  });

  const shipMinimal = () => ({
    version: 1,
    reviewedAt: TIME,
    disposition: 'ship',
    summary: 'Live capture matches locked proof across all axes.',
    axes: baseAxes(),
    findings: [],
    keep: [],
  });

  it('accepts valid ship (empty findings) and full fix critic payloads', () => {
    expect(validate('design-critic', shipMinimal())).toEqual([]);

    const full = {
      version: 1,
      reviewedAt: TIME,
      disposition: 'fix',
      summary: 'Strong ground and type hierarchy; tighten hairline contrast and mobile header wrap.',
      evidenceSha256: SHA_A,
      axes: {
        type: { status: 'pass', note: 'Headings align with token scale.' },
        material: { status: 'fail', note: 'Badge fill lacks crisp edge separation.' },
        ground: { status: 'blocked', note: 'Dark theme capture missing.' },
      },
      findings: [
        {
          id: 'f-0',
          severity: 0,
          category: 'other',
          title: 'Optional copy tighten',
          detail: 'Subhead could drop two filler words.',
        },
        {
          id: 'f-1',
          severity: 1,
          category: 'type',
          title: 'Tracking slightly loose',
          detail: 'Eyebrow uppercase letter-spacing sits 0.02em wide.',
        },
        {
          id: 'f-2',
          severity: 2,
          category: 'material',
          title: 'Hairline contrast soft',
          detail: 'Rule between ledger rows blends into surface at 1x.',
          target: '.scratch/design/hero/verify/desktop.png',
        },
        {
          id: 'f-3',
          severity: 3,
          category: 'layout',
          title: 'Header wraps awkwardly at 375px',
          detail: 'Action button drops onto a third line overlapping rule.',
          target: 'src/Header.tsx',
        },
        {
          id: 'f-4',
          severity: 4,
          category: 'accessibility',
          title: 'Primary CTA unreadable in dark mode',
          detail: 'Ink and background invert to near-identical luminance.',
        },
      ],
      keep: [
        { title: 'Generous top margin rhythm', detail: 'Keeps the sheet calm despite dense tabular numbers.' },
        { title: 'Tabular mono figures' },
      ],
    };
    expect(validate('design-critic', full)).toEqual([]);
  });

  it('rejects invalid disposition, out-of-range or non-integer severity, missing axes.ground, invalid evidenceSha256, and extra properties', () => {
    expect(validate('design-critic', { ...shipMinimal(), disposition: 'approve' }).join(' ')).toMatch(
      /recapture, rebuild, fix, ship/,
    );

    for (const severity of [5, -1, 1.5]) {
      const errs = validate('design-critic', {
        ...shipMinimal(),
        findings: [{ id: 'f1', severity, category: 'layout', title: 'T', detail: 'D' }],
      });
      expect(errs.length, String(severity)).toBeGreaterThan(0);
    }

    const { ground: _ground, ...missingGround } = baseAxes();
    expect(validate('design-critic', { ...shipMinimal(), axes: missingGround }).join(' ')).toMatch(/ground/);

    for (const bad of ['A'.repeat(64), 'deadbeef', `${'z'.repeat(64)}`]) {
      expect(validate('design-critic', { ...shipMinimal(), evidenceSha256: bad }).length, bad).toBeGreaterThan(0);
    }

    expect(validate('design-critic', { ...shipMinimal(), extraTop: true }).join(' ')).toMatch(/extraTop/);
    expect(
      validate('design-critic', {
        ...shipMinimal(),
        axes: { ...baseAxes(), color: { status: 'pass', note: 'extra' } },
      }).join(' '),
    ).toMatch(/color/);
    expect(
      validate('design-critic', {
        ...shipMinimal(),
        axes: { ...baseAxes(), type: { status: 'pass', note: 'ok', extraAxis: 1 } },
      }).join(' '),
    ).toMatch(/extraAxis/);
    expect(
      validate('design-critic', {
        ...shipMinimal(),
        findings: [{ id: 'f1', severity: 2, category: 'type', title: 'T', detail: 'D', extraFind: 1 }],
      }).join(' '),
    ).toMatch(/extraFind/);
    expect(
      validate('design-critic', {
        ...shipMinimal(),
        keep: [{ title: 'Keep this', extraKeep: 1 }],
      }).join(' '),
    ).toMatch(/extraKeep/);
  });
});

function sha(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

function makeIo(cwd: string) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = {
    cwd,
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    now: () => NOW,
    readStdin: async () => '',
    env: {},
  };
  return { value, out, err };
}

function seedStudy(root: string, slug: string) {
  mkdirSync(join(root, '.git'), { recursive: true });
  const srcFile = join(root, 'src', 'hero.tsx');
  mkdirSync(join(root, 'src'), { recursive: true });
  const srcBytes = Buffer.from('export const Hero = () => "<section>hero</section>";\n', 'utf8');
  writeFileSync(srcFile, srcBytes);

  const studyDir = join(root, '.scratch', 'design', slug);
  mkdirSync(join(studyDir, 'proofs'), { recursive: true });
  mkdirSync(join(studyDir, 'verify'), { recursive: true });

  const targetRel = `.scratch/design/${slug}/proofs/hero.html`;
  const targetBytes = Buffer.from('<h1>Target</h1>\n', 'utf8');
  writeFileSync(join(root, targetRel), targetBytes);

  const captureRel = `.scratch/design/${slug}/verify/live-1440.png`;
  const captureBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
  writeFileSync(join(root, captureRel), captureBytes);

  const receipt = {
    version: 1,
    capturedAt: NOW,
    summary: 'Initial verification pass',
    target: { path: targetRel, sha256: sha(targetBytes), label: 'Locked Hero' },
    sources: [{ path: 'src/hero.tsx', sha256: sha(srcBytes), label: 'Hero component' }],
    captures: [
      {
        path: captureRel,
        sha256: sha(captureBytes),
        label: 'Desktop 1440 Light',
        viewport: '1440x900',
        theme: 'light' as const,
        route: '/hero',
      },
    ],
    checks: [
      { id: 'type-scale', kind: 'visual' as const, status: 'pass' as const, label: 'Type scale match' },
      { id: 'reduced-motion', kind: 'motion' as const, status: 'skipped' as const, note: 'Static page' },
    ],
  };
  const receiptPath = join(studyDir, 'visual-evidence.json');
  const receiptText = `${JSON.stringify(receipt, null, 2)}\n`;
  writeFileSync(receiptPath, receiptText, 'utf8');

  return {
    studyDir,
    receiptPath,
    receiptSha: sha(receiptText),
    receipt,
    srcFile,
    targetRel,
    captureRel,
  };
}

function validCritic(overrides: Record<string, unknown> = {}) {
  return {
    version: 1,
    reviewedAt: NOW,
    disposition: 'ship',
    summary: 'Matches target typography, surface contrast, and spacing.',
    axes: {
      type: { status: 'pass', note: 'Headline weight and measure match locked proof.' },
      material: { status: 'pass', note: 'Hairline borders and surface contrast hold.' },
      ground: { status: 'pass', note: 'Background tone matches canon paper token.' },
    },
    findings: [],
    keep: [{ title: 'Tabular metric alignment', detail: 'Keeps scanning crisp across viewports.' }],
    ...overrides,
  };
}

function tryFileSymlink(target: string, linkPath: string): boolean {
  try {
    symlinkSync(target, linkPath, 'file');
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EPERM') return false;
    throw e;
  }
}

function tryDirLink(target: string, linkPath: string): boolean {
  try {
    symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EPERM') return false;
    throw e;
  }
}

describe('validateLoopbackUrl', () => {
  it.each([
    'http://127.0.0.1:5173/dashboard',
    'http://localhost:3000',
    'http://[::1]:8080/',
    'https://localhost:8443/app?tab=1#top',
    'http://LOCALHOST:4410/preview',
  ])('accepts loopback URL: %s', (input) => {
    const res = validateLoopbackUrl(input);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.url).toMatch(/^https?:\/\//);
  });

  it.each([
    ['remote host', 'https://example.com/preview'],
    ['spoofed localhost subdomain', 'http://localhost.evil.com:3000'],
    ['private LAN IP', 'http://192.168.1.5:3000'],
    ['10.x LAN IP', 'http://10.0.0.1:3000'],
    ['wildcard bind', 'http://0.0.0.0:3000'],
    ['non-127.0.0.1 loopback', 'http://127.0.0.2:3000'],
    ['file protocol', 'file:///etc/passwd'],
    ['javascript protocol', 'javascript:alert(1)'],
    ['data protocol', 'data:text/html,<h1>hi</h1>'],
    ['blob protocol', 'blob:http://localhost:3000/abc'],
    ['ftp protocol', 'ftp://localhost/file'],
    ['user:pass credentials', 'http://user:pass@localhost:3000'],
    ['username only', 'http://admin@127.0.0.1:5173'],
    ['bare @ authority', 'http://@localhost:3000'],
    ['over 2048 chars', `http://localhost:3000/${'a'.repeat(2040)}`],
    ['empty string', ''],
    ['whitespace string', '   '],
    ['not a URL', 'not-a-url'],
    ['non-string null', null],
    ['non-string number', 1234],
    ['non-string object', { url: 'http://localhost:3000' }],
  ])('rejects %s', (_label, input) => {
    const res = validateLoopbackUrl(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason.length).toBeGreaterThan(0);
  });
});

describe('sha256Buffer & hashRepoFile', () => {
  it('computes lowercase 64-hex SHA-256 and normalizes safe repo-relative paths', () => {
    expect(MAX_RECEIPT_BYTES).toBe(512 * 1024);
    expect(MAX_HASH_FILE_BYTES).toBe(50 * 1024 * 1024);
    const bytes = Buffer.from('hello visual evidence\n', 'utf8');
    expect(sha256Buffer(bytes)).toBe(sha(bytes));
    expect(sha256Buffer(bytes)).toMatch(/^[0-9a-f]{64}$/);

    const root = tempDir('ve-hash-');
    mkdirSync(join(root, 'src', 'ui'), { recursive: true });
    writeFileSync(join(root, 'src', 'ui', 'card.tsx'), bytes);

    for (const p of ['src/ui/card.tsx', './src/ui/card.tsx', '././src//./ui/card.tsx', 'src\\ui\\card.tsx']) {
      const res = hashRepoFile(root, p);
      expect(res, p).toMatchObject({ status: 'ok', sha256: sha(bytes), relPath: 'src/ui/card.tsx' });
    }
  });

  it('refuses traversal, absolute, drive, .git, directory, and symlink/junction escapes', () => {
    const root = tempDir('ve-refuse-');
    const outside = tempDir('ve-outside-');
    mkdirSync(join(root, '.git'), { recursive: true });
    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    writeFileSync(join(outside, 'secret.txt'), 'secret\n');

    for (const bad of ['', '   ', '.', './', '../secret.txt', 'src/../../secret.txt', '/etc/passwd', 'C:\\Windows\\win.ini', '~/secret.txt', '.git/HEAD', '.GIT/HEAD', 'src']) {
      const res = hashRepoFile(root, bad);
      expect(res.status, bad).toBe('refused');
    }

    expect(hashRepoFile(root, 'src/missing.tsx').status).toBe('missing');

    // Directory junction (works unprivileged on Windows) escaping repo
    if (tryDirLink(outside, join(root, 'src', 'escape-dir'))) {
      expect(hashRepoFile(root, 'src/escape-dir/secret.txt').status).toBe('refused');
    }

    // Directory junction pointing into .git
    if (tryDirLink(join(root, '.git'), join(root, 'src', 'git-alias'))) {
      expect(hashRepoFile(root, 'src/git-alias/HEAD').status).toBe('refused');
    }

    // File symlink escaping repo (when supported)
    if (tryFileSymlink(join(outside, 'secret.txt'), join(root, 'src', 'escape.txt'))) {
      expect(hashRepoFile(root, 'src/escape.txt').status).toBe('refused');
    }
  });
});

describe('verifyVisualEvidence', () => {
  it('verifies a valid receipt (including UTF-8 BOM) and returns exact counts and receiptSha256', () => {
    const root = tempDir('ve-valid-');
    const s = seedStudy(root, 'hero-study');
    const summary = verifyVisualEvidence(root, s.receiptPath);
    expect(summary.status).toBe('valid');
    expect(summary.file).toBe('.scratch/design/hero-study/visual-evidence.json');
    expect(summary.receiptSha256).toBe(s.receiptSha);
    expect(summary.targetPath).toBe(s.targetRel);
    expect(summary.errors).toEqual([]);
    expect(summary.counts).toEqual({
      matched: 3,
      stale: 0,
      missing: 0,
      refused: 0,
      checksPass: 1,
      checksFail: 0,
      checksBlocked: 0,
      checksSkipped: 1,
    });

    // UTF-8 BOM support
    const bomText = `\uFEFF${JSON.stringify(s.receipt, null, 2)}\n`;
    writeFileSync(s.receiptPath, bomText, 'utf8');
    const bomSummary = verifyVisualEvidence(root, s.receiptPath);
    expect(bomSummary.status).toBe('valid');
    expect(bomSummary.receiptSha256).toBe(sha(bomText));
  });

  it('flags stale when a hashed source file is modified after capture', () => {
    const root = tempDir('ve-stale-');
    const s = seedStudy(root, 'hero-study');
    writeFileSync(s.srcFile, 'export const Hero = () => "<section>tampered</section>";\n', 'utf8');

    const summary = verifyVisualEvidence(root, s.receiptPath);
    expect(summary.status).toBe('stale');
    expect(summary.counts.matched).toBe(2);
    expect(summary.counts.stale).toBe(1);
    const src = summary.files.find((f) => f.role === 'source');
    expect(src?.status).toBe('stale');
    expect(src?.actualSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(src?.actualSha256).not.toBe(src?.expectedSha256);
  });

  it('flags missing when a file is missing or refused (.., .git/HEAD, symlink/junction escape)', () => {
    const root = tempDir('ve-missing-');
    const outside = tempDir('ve-out-');
    writeFileSync(join(outside, 'leak.txt'), 'leak');
    const s = seedStudy(root, 'hero-study');

    const escaped = {
      ...s.receipt,
      sources: [
        ...s.receipt.sources,
        { path: '../leak.txt', sha256: sha('leak') },
        { path: '.git/HEAD', sha256: sha('ref') },
        { path: 'src/does-not-exist.ts', sha256: sha('none') },
      ],
    };
    writeFileSync(join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    if (tryDirLink(outside, join(root, 'src', 'out-link'))) {
      escaped.sources.push({ path: 'src/out-link/leak.txt', sha256: sha('leak') });
    }
    writeFileSync(s.receiptPath, JSON.stringify(escaped, null, 2), 'utf8');

    const summary = verifyVisualEvidence(root, s.receiptPath);
    expect(summary.status).toBe('missing');
    expect(summary.counts.missing).toBe(1);
    expect(summary.counts.refused).toBeGreaterThanOrEqual(2);
    expect(summary.files.find((f) => f.path === '../leak.txt')?.status).toBe('refused');
    expect(summary.files.find((f) => f.path === '.git/HEAD')?.status).toBe('refused');
    expect(summary.files.find((f) => f.path === 'src/does-not-exist.ts')?.status).toBe('missing');
  });

  it('enforces status precedence: missing > stale > failed > blocked > valid', () => {
    const root = tempDir('ve-prec-');
    const s = seedStudy(root, 'hero-study');

    // Blocked check alone -> blocked (never coerced to valid)
    writeFileSync(
      s.receiptPath,
      JSON.stringify({
        ...s.receipt,
        checks: [{ id: 'hover', kind: 'interaction', status: 'blocked', note: 'Headless browser unavailable' }],
      }),
      'utf8',
    );
    expect(verifyVisualEvidence(root, s.receiptPath).status).toBe('blocked');

    // Failed beats blocked
    writeFileSync(
      s.receiptPath,
      JSON.stringify({
        ...s.receipt,
        checks: [
          { id: 'hover', kind: 'interaction', status: 'blocked', note: 'Headless browser unavailable' },
          { id: 'contrast', kind: 'visual', status: 'fail', note: 'Subtitle contrast 3.1:1 < 4.5:1' },
        ],
      }),
      'utf8',
    );
    expect(verifyVisualEvidence(root, s.receiptPath).status).toBe('failed');

    // Stale beats failed
    writeFileSync(s.srcFile, 'changed\n', 'utf8');
    expect(verifyVisualEvidence(root, s.receiptPath).status).toBe('stale');

    // Missing beats stale
    writeFileSync(
      s.receiptPath,
      JSON.stringify({
        ...s.receipt,
        sources: [...s.receipt.sources, { path: 'src/gone.tsx', sha256: sha('x') }],
        checks: [{ id: 'contrast', kind: 'visual', status: 'fail', note: 'Failed' }],
      }),
      'utf8',
    );
    expect(verifyVisualEvidence(root, s.receiptPath).status).toBe('missing');
  });

  it('flags invalid on missing, malformed, schema-invalid, oversized, or escaping receipts', () => {
    const root = tempDir('ve-invalid-');
    const outside = tempDir('ve-invalid-out-');
    mkdirSync(join(root, '.scratch', 'design', 'bad-study'), { recursive: true });
    writeFileSync(join(outside, 'visual-evidence.json'), '{}', 'utf8');

    // Missing
    expect(verifyVisualEvidence(root, join(root, '.scratch', 'design', 'bad-study', 'visual-evidence.json')).status).toBe('invalid');

    // Escaping repo
    expect(verifyVisualEvidence(root, join(outside, 'visual-evidence.json')).status).toBe('invalid');

    // Malformed JSON
    const receiptPath = join(root, '.scratch', 'design', 'bad-study', 'visual-evidence.json');
    writeFileSync(receiptPath, '{ broken', 'utf8');
    const malformed = verifyVisualEvidence(root, receiptPath);
    expect(malformed.status).toBe('invalid');
    expect(malformed.errors[0]).toMatch(/JSON/i);

    // Schema invalid (blocked check without required note)
    writeFileSync(
      receiptPath,
      JSON.stringify({
        version: 1,
        capturedAt: NOW,
        sources: [{ path: 'a.ts', sha256: sha('a') }],
        captures: [{ path: 'b.png', sha256: sha('b') }],
        checks: [{ id: 'c1', kind: 'visual', status: 'blocked' }],
      }),
      'utf8',
    );
    const schemaBad = verifyVisualEvidence(root, receiptPath);
    expect(schemaBad.status).toBe('invalid');
    expect(schemaBad.errors.length).toBeGreaterThan(0);

    // Oversized (> MAX_RECEIPT_BYTES)
    writeFileSync(receiptPath, ' '.repeat(MAX_RECEIPT_BYTES + 10), 'utf8');
    const huge = verifyVisualEvidence(root, receiptPath);
    expect(huge.status).toBe('invalid');
    expect(huge.errors[0]).toMatch(/limit/i);
  });
});

describe('readDesignCritic & readStudyVerification', () => {
  it('validates critic.json, detects staleAgainstEvidence and evidenceMissing, and handles invalid/refused files', () => {
    const root = tempDir('ve-critic-');
    const outside = tempDir('ve-critic-out-');
    const studyDir = join(root, '.scratch', 'design', 'critic-study');
    mkdirSync(studyDir, { recursive: true });
    const criticPath = join(studyDir, 'critic.json');
    const digestA = sha('receipt-a');
    const digestB = sha('receipt-b');

    writeFileSync(criticPath, `\uFEFF${JSON.stringify(validCritic({ evidenceSha256: digestA }), null, 2)}`, 'utf8');

    const fresh = readDesignCritic(root, criticPath, digestA);
    expect(fresh.valid).toBe(true);
    expect(fresh.disposition).toBe('ship');
    expect(fresh.staleAgainstEvidence).toBe(false);
    expect(fresh.evidenceMissing).toBe(false);

    const stale = readDesignCritic(root, criticPath, digestB);
    expect(stale.valid).toBe(true);
    expect(stale.staleAgainstEvidence).toBe(true);
    expect(stale.evidenceMissing).toBe(false);

    const noEvidence = readDesignCritic(root, criticPath, undefined);
    expect(noEvidence.valid).toBe(true);
    expect(noEvidence.staleAgainstEvidence).toBe(false);
    expect(noEvidence.evidenceMissing).toBe(true);

    // opts.evidenceInvalid: true marks evidenceInvalid without staleAgainstEvidence or evidenceMissing
    const invalidEvWithSha = readDesignCritic(root, criticPath, digestB, { evidenceInvalid: true });
    expect(invalidEvWithSha.valid).toBe(true);
    expect(invalidEvWithSha.evidenceInvalid).toBe(true);
    expect(invalidEvWithSha.staleAgainstEvidence).toBe(false);
    expect(invalidEvWithSha.evidenceMissing).toBe(false);

    const invalidEvNoDigest = readDesignCritic(root, criticPath, undefined, { evidenceInvalid: true });
    expect(invalidEvNoDigest.valid).toBe(true);
    expect(invalidEvNoDigest.evidenceInvalid).toBe(true);
    expect(invalidEvNoDigest.staleAgainstEvidence).toBe(false);
    expect(invalidEvNoDigest.evidenceMissing).toBe(false);

    // When critic.json omits evidenceSha256, evidenceInvalid stays falsy even with opts.evidenceInvalid: true
    const criticNoShaPath = join(studyDir, 'critic-no-sha.json');
    writeFileSync(criticNoShaPath, JSON.stringify(validCritic(), null, 2), 'utf8');
    const invalidEvCriticNoSha = readDesignCritic(root, criticNoShaPath, undefined, { evidenceInvalid: true });
    expect(invalidEvCriticNoSha.valid).toBe(true);
    expect(invalidEvCriticNoSha.evidenceInvalid).toBeFalsy();
    expect(invalidEvCriticNoSha.staleAgainstEvidence).toBe(false);
    expect(invalidEvCriticNoSha.evidenceMissing).toBe(false);

    // Invalid schema
    writeFileSync(criticPath, JSON.stringify({ version: 1, disposition: 'bogus' }), 'utf8');
    const bad = readDesignCritic(root, criticPath, digestA);
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);

    // Escaping path
    writeFileSync(join(outside, 'critic.json'), JSON.stringify(validCritic()), 'utf8');
    expect(readDesignCritic(root, join(outside, 'critic.json'), digestA).valid).toBe(false);
  });

  it('readStudyVerification returns undefined when absent, links evidence & critic when present, and reports slug escapes in problems[]', () => {
    const root = tempDir('ve-study-ver-');
    const studyDir = join(root, '.scratch', 'design', 'empty-study');
    mkdirSync(studyDir, { recursive: true });
    const problems: string[] = [];
    expect(readStudyVerification(root, 'empty-study', studyDir, realpathSync.native(studyDir), problems)).toBeUndefined();
    expect(problems).toEqual([]);

    const s = seedStudy(root, 'full-study');
    writeFileSync(join(s.studyDir, 'critic.json'), JSON.stringify(validCritic({ evidenceSha256: s.receiptSha })), 'utf8');
    const ver = readStudyVerification(root, 'full-study', s.studyDir, realpathSync.native(s.studyDir), problems);
    expect(problems).toEqual([]);
    expect(ver?.evidence?.status).toBe('valid');
    expect(ver?.critic?.valid).toBe(true);
    expect(ver?.critic?.staleAgainstEvidence).toBe(false);

    // Stale source does NOT flood top-level problems[]
    writeFileSync(s.srcFile, 'modified\n', 'utf8');
    const verStale = readStudyVerification(root, 'full-study', s.studyDir, realpathSync.native(s.studyDir), problems);
    expect(verStale?.evidence?.status).toBe('stale');
    expect(problems).toEqual([]);

    // Symlink escaping slug directory pushes to problems[]
    const outside = tempDir('ve-slug-esc-');
    writeFileSync(join(outside, 'critic.json'), JSON.stringify(validCritic()), 'utf8');
    const escDir = join(root, '.scratch', 'design', 'esc-study');
    mkdirSync(escDir, { recursive: true });
    if (tryFileSymlink(join(outside, 'critic.json'), join(escDir, 'critic.json'))) {
      const escProblems: string[] = [];
      const escVer = readStudyVerification(root, 'esc-study', escDir, realpathSync.native(escDir), escProblems);
      expect(escVer).toBeUndefined();
      expect(escProblems.some((p) => p.includes('critic.json'))).toBe(true);
    }
  });
});

describe('collectEvidenceWatchPaths', () => {
  it('collects external repo paths deterministically, skips .scratch/design/ and unsafe paths, and never creates .scratch/design/', () => {
    const empty = tempDir('ve-watch-empty-');
    expect(collectEvidenceWatchPaths(empty)).toEqual([]);
    expect(existsSync(join(empty, '.scratch', 'design'))).toBe(false);

    const root = tempDir('ve-watch-');
    const outside = tempDir('ve-watch-out-');
    writeFileSync(join(outside, 'ext.ts'), 'x');
    mkdirSync(join(root, 'docs', 'design'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), '{}');

    const s1 = seedStudy(root, 'beta-study');
    const s2 = seedStudy(root, 'alpha-study');

    const extended = {
      ...s1.receipt,
      target: { path: 'docs/design/tokens.json', sha256: sha('{}') },
      sources: [
        ...s1.receipt.sources,
        { path: '../ext.ts', sha256: sha('x') },
        { path: '.git/HEAD', sha256: sha('x') },
        { path: 'src/missing-but-safe.ts', sha256: sha('x') },
      ],
    };
    if (tryDirLink(outside, join(root, 'src', 'ext-link'))) {
      extended.sources.push({ path: 'src/ext-link/ext.ts', sha256: sha('x') });
    }
    writeFileSync(s1.receiptPath, JSON.stringify(extended, null, 2), 'utf8');
    void s2;

    const paths = collectEvidenceWatchPaths(root);
    expect(paths).toEqual(['docs/design/tokens.json', 'src/hero.tsx', 'src/missing-but-safe.ts']);
  });

  it('ignores >MAX_WATCH_STUDIES regular files in .scratch/design/ and produces a sorted union across multiple studies', () => {
    const root = tempDir('ve-watch-files-');
    const designRoot = join(root, '.scratch', 'design');
    mkdirSync(designRoot, { recursive: true });
    // 70 regular files that sort lexicographically before real study folders
    for (let i = 0; i < 70; i += 1) {
      writeFileSync(join(designRoot, `${String(i).padStart(2, '0')}-noise.txt`), 'ignore me\n', 'utf8');
    }

    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src', 'alpha-one.ts'), 'export const a1 = 1;\n', 'utf8');
    writeFileSync(join(root, 'src', 'alpha-two.ts'), 'export const a2 = 2;\n', 'utf8');
    writeFileSync(join(root, 'src', 'beta-one.ts'), 'export const b1 = 3;\n', 'utf8');

    const alpha = seedStudy(root, 'alpha-study');
    writeFileSync(
      alpha.receiptPath,
      JSON.stringify(
        {
          ...alpha.receipt,
          sources: [
            { path: 'src/alpha-two.ts', sha256: sha('export const a2 = 2;\n') },
            { path: 'src/alpha-one.ts', sha256: sha('export const a1 = 1;\n') },
          ],
        },
        null,
        2,
      ),
      'utf8',
    );

    const beta = seedStudy(root, 'beta-study');
    writeFileSync(
      beta.receiptPath,
      JSON.stringify(
        {
          ...beta.receipt,
          sources: [{ path: 'src/beta-one.ts', sha256: sha('export const b1 = 3;\n') }],
        },
        null,
        2,
      ),
      'utf8',
    );

    expect(collectEvidenceWatchPaths(root)).toEqual(['src/alpha-one.ts', 'src/alpha-two.ts', 'src/beta-one.ts']);
  });
});

describe('CLI nexus design verify & nexus-install exclusion', () => {
  it('resolves study slugs and explicit .build/... file paths, outputs --json shape, and enforces exit 0/1 contract', async () => {
    const root = tempDir('ve-cli-');
    const s = seedStudy(root, 'hero-study');

    // Valid slug -> exit 0, JSON shape { ok, root, evidence, critic: null }
    const slugJson = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study', '--json'], slugJson.value)).toBe(0);
    const parsed = JSON.parse(slugJson.out.join('\n')) as { ok: boolean; root: string; evidence: { status: string }; critic: unknown };
    expect(parsed.ok).toBe(true);
    expect(parsed.root).toBe(root);
    expect(parsed.evidence.status).toBe('valid');
    expect(parsed.critic).toBeNull();

    // Valid human text output
    const slugText = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study'], slugText.value)).toBe(0);
    expect(slugText.out.join('\n')).toContain('visual-evidence: VALID');
    expect(slugText.err).toEqual([]);

    // Explicit file path under .build/...
    const buildReceiptDir = join(root, '.build', 'my-build', 'concepts', 'hero');
    mkdirSync(buildReceiptDir, { recursive: true });
    const buildReceiptPath = join(buildReceiptDir, 'visual-evidence.json');
    writeFileSync(buildReceiptPath, JSON.stringify(s.receipt, null, 2), 'utf8');
    const buildRes = makeIo(root);
    expect(await main(['design', 'verify', '.build/my-build/concepts/hero/visual-evidence.json', '--json'], buildRes.value)).toBe(0);
    expect(JSON.parse(buildRes.out.join('\n')).ok).toBe(true);

    // Valid receipt + valid stale & non-ship sibling critic.json -> exit 0 + advisory stdout
    writeFileSync(
      join(s.studyDir, 'critic.json'),
      JSON.stringify(
        validCritic({
          disposition: 'fix',
          evidenceSha256: sha('older-receipt'),
          findings: [
            {
              id: 'f-1',
              severity: 3,
              category: 'type',
              title: 'Heading scale slightly tight',
              detail: 'Measured 28px vs 32px in proof.',
            },
          ],
        }),
      ),
      'utf8',
    );
    const advisory = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study'], advisory.value)).toBe(0);
    const advText = advisory.out.join('\n');
    expect(advText).toContain('critic: fix');
    expect(advText).toMatch(/advisory:/i);
    expect(advText).toMatch(/predates/i);
    expect(advisory.err).toEqual([]);

    const advJson = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study', '--json'], advJson.value)).toBe(0);
    const advParsed = JSON.parse(advJson.out.join('\n'));
    expect(advParsed.ok).toBe(true);
    expect(advParsed.critic.valid).toBe(true);
    expect(advParsed.critic.staleAgainstEvidence).toBe(true);
    expect(advParsed.critic.disposition).toBe('fix');

    // Valid receipt + malformed sibling critic.json -> exit 1 + stderr
    writeFileSync(join(s.studyDir, 'critic.json'), '{ malformed', 'utf8');
    const badCritic = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study'], badCritic.value)).toBe(1);
    expect(badCritic.err.join('\n')).toMatch(/critic/i);

    const badCriticJson = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study', '--json'], badCriticJson.value)).toBe(1);
    const badCriticParsed = JSON.parse(badCriticJson.out.join('\n'));
    expect(badCriticParsed.ok).toBe(false);
    expect(badCriticParsed.critic.valid).toBe(false);

    // Restore valid critic, then tamper with source -> exit 1
    writeFileSync(join(s.studyDir, 'critic.json'), JSON.stringify(validCritic({ evidenceSha256: s.receiptSha })), 'utf8');
    writeFileSync(s.srcFile, 'tampered\n', 'utf8');
    const staleCli = makeIo(root);
    expect(await main(['design', 'verify', 'hero-study'], staleCli.value)).toBe(1);
    expect(staleCli.out.join('\n')).toContain('visual-evidence: STALE');
    expect(staleCli.out.join('\n')).toContain('src/hero.tsx');

    // runDesignVerify direct check on missing study -> exit 1
    const missing = runDesignVerify(root, 'nonexistent-study');
    expect(missing.ok).toBe(false);
    expect(missing.exitCode).toBe(1);
    expect(missing.evidence.status).toBe('invalid');
    expect(missing.stderr).toMatch(/does not exist/i);

    // Symlink/junction-refused sibling critic.json -> exit 1 + stderr
    const escRoot = tempDir('ve-cli-esc-');
    const escOutside = tempDir('ve-cli-out-');
    writeFileSync(join(escOutside, 'critic.json'), JSON.stringify(validCritic()), 'utf8');
    const sEsc = seedStudy(escRoot, 'esc-study');
    if (tryDirLink(escOutside, join(sEsc.studyDir, 'critic.json'))) {
      const escIo = makeIo(escRoot);
      expect(await main(['design', 'verify', 'esc-study'], escIo.value)).toBe(1);
      expect(escIo.err.join('\n')).toMatch(/critic/i);
    }

    // Missing target argument -> exit 1
    const noArg = makeIo(root);
    expect(await main(['design', 'verify'], noArg.value)).toBe(1);
    expect(noArg.err.join('\n')).toMatch(/Missing/i);
  });

  it('never probes sibling critic.json outside repo root (.) or inside .git/', async () => {
    const outer = tempDir('ve-parent-probe-');
    const repo = join(outer, 'repo');
    mkdirSync(join(repo, '.git'), { recursive: true });
    // Place a critic.json in the parent directory outside the repo root AND inside .git/
    writeFileSync(join(outer, 'critic.json'), JSON.stringify(validCritic()), 'utf8');
    writeFileSync(join(repo, '.git', 'critic.json'), JSON.stringify(validCritic()), 'utf8');
    writeFileSync(join(repo, '.git', 'visual-evidence.json'), '{}', 'utf8');

    const dotJson = makeIo(repo);
    expect(await main(['design', 'verify', '.', '--json'], dotJson.value)).toBe(1);
    const dotParsed = JSON.parse(dotJson.out.join('\n')) as { ok: boolean; evidence: { status: string }; critic: unknown };
    expect(dotParsed.ok).toBe(false);
    expect(dotParsed.evidence.status).toBe('invalid');
    expect(dotParsed.critic).toBeNull();

    const dotText = makeIo(repo);
    expect(await main(['design', 'verify', '.'], dotText.value)).toBe(1);
    expect(dotText.err.join('\n')).not.toMatch(/critic/i);

    const gitJson = makeIo(repo);
    expect(await main(['design', 'verify', '.git/visual-evidence.json', '--json'], gitJson.value)).toBe(1);
    const gitParsed = JSON.parse(gitJson.out.join('\n')) as { ok: boolean; evidence: { status: string }; critic: unknown };
    expect(gitParsed.ok).toBe(false);
    expect(gitParsed.evidence.status).toBe('invalid');
    expect(gitParsed.critic).toBeNull();

    const gitText = makeIo(repo);
    expect(await main(['design', 'verify', '.git/visual-evidence.json'], gitText.value)).toBe(1);
    expect(gitText.err.join('\n')).not.toMatch(/critic/i);
  });

  it('distinguishes present-but-invalid visual-evidence.json from missing visual-evidence.json for sibling critic.json', () => {
    const root = tempDir('ve-critic-invalid-ev-');
    const s = seedStudy(root, 'invalid-ev-study');
    writeFileSync(join(s.studyDir, 'critic.json'), JSON.stringify(validCritic({ evidenceSha256: s.receiptSha })), 'utf8');

    // Present-but-invalid receipt -> evidenceInvalid: true, staleAgainstEvidence: false, evidenceMissing: false
    writeFileSync(s.receiptPath, '{ malformed json', 'utf8');
    const invalidRes = runDesignVerify(root, 'invalid-ev-study');
    expect(invalidRes.exitCode).toBe(1);
    expect(invalidRes.ok).toBe(false);
    expect(invalidRes.evidence.status).toBe('invalid');
    expect(invalidRes.critic?.valid).toBe(true);
    expect(invalidRes.critic?.evidenceInvalid).toBe(true);
    expect(invalidRes.critic?.staleAgainstEvidence).toBe(false);
    expect(invalidRes.critic?.evidenceMissing).toBe(false);
    expect(invalidRes.text).toContain('critic digest cannot be verified while visual-evidence.json is invalid');

    // Missing receipt -> evidenceMissing: true, evidenceInvalid !== true
    rmSync(s.receiptPath);
    const missingRes = runDesignVerify(root, 'invalid-ev-study');
    expect(missingRes.exitCode).toBe(1);
    expect(missingRes.ok).toBe(false);
    expect(missingRes.evidence.status).toBe('invalid');
    expect(missingRes.critic?.valid).toBe(true);
    expect(missingRes.critic?.evidenceMissing).toBe(true);
    expect(missingRes.critic?.evidenceInvalid).not.toBe(true);
    expect(missingRes.critic?.staleAgainstEvidence).toBe(false);
  });

  it('refuses probing sibling critic.json when receiptPath parent directory is a symlink pointing outside the repo', (ctx) => {
    const root = tempDir('ve-parent-symlink-');
    const outside = tempDir('ve-parent-symlink-out-');
    mkdirSync(join(root, '.git'), { recursive: true });
    mkdirSync(join(root, '.scratch', 'design'), { recursive: true });
    writeFileSync(join(outside, 'visual-evidence.json'), '{}', 'utf8');
    writeFileSync(join(outside, 'critic.json'), JSON.stringify(validCritic()), 'utf8');

    const linkedSlug = join(root, '.scratch', 'design', 'linked-parent');
    if (!tryDirLink(outside, linkedSlug)) return ctx.skip();

    const res = runDesignVerify(root, 'linked-parent');
    expect(res.exitCode).toBe(1);
    expect(res.evidence.status).toBe('invalid');
    expect(res.critic).toBeNull();
    expect(res.stderr).not.toMatch(/critic/i);
  });

  it('excludes design verify from nexus-install while keeping design cover', () => {
    expect(isInstallCommandAllowed('design', 'cover')).toBe(true);
    expect(isInstallCommandAllowed('design', 'verify')).toBe(false);
    expect(INSTALL_USAGE).toContain('design cover [root] [--check]');
    expect(INSTALL_USAGE).not.toContain('design verify');
  });
});
