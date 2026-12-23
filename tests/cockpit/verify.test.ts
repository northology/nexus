import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type {
  CriticFinding,
  DesignCanon,
  DesignCriticSummary,
  DesignStudy,
  VisualEvidenceSummary,
} from '../../core/types.ts';
import type { FileUrlOptions } from '../../cockpit/src/api/client.ts';
import { isItemPinnable, isPinnableMode, type StudioItem } from '../../cockpit/src/lib/studio.ts';

type EvidenceCriticLedgerProps = {
  title: string;
  slug: string;
  evidence?: VisualEvidenceSummary | undefined;
  critic?: DesignCriticSummary | undefined;
  zone: string;
};

async function loadEvidenceCriticLedger(): Promise<ComponentType<EvidenceCriticLedgerProps>> {
  const modPath = '../../cockpit/src/components/EvidenceCriticLedger.tsx';
  const mod = (await import(modPath)) as { EvidenceCriticLedger: ComponentType<EvidenceCriticLedgerProps> };
  return mod.EvidenceCriticLedger;
}
import {
  LIVE_SERVER_ITEM_ID,
  buildVerifyStageItems,
  formatVerificationSummaryPrompt,
  loopbackHostLabel,
  resolveVerifyTarget,
  sortCriticFindings,
} from '../../cockpit/src/lib/verify.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

function appendOpts(base: string, opts?: FileUrlOptions): string {
  if (!opts) return base;
  const parts: string[] = [];
  if (opts.bridge) parts.push('nexus-bridge=1');
  if (opts.v !== undefined) parts.push(`v=${encodeURIComponent(String(opts.v))}`);
  return parts.length > 0 ? `${base}?${parts.join('&')}` : base;
}

const mockClient = {
  canonKitUrl(file: string, opts?: FileUrlOptions) {
    return appendOpts(`http://127.0.0.1:4411/_canon/kit/${file}`, opts);
  },
  canonPlateUrl(file: string, opts?: FileUrlOptions) {
    return appendOpts(`http://127.0.0.1:4411/_canon/plates/${file}`, opts);
  },
};

function makeItem(overrides: Partial<StudioItem> & { id: string; path: string }): StudioItem {
  return {
    label: overrides.label ?? overrides.path,
    src: `http://127.0.0.1:4411/_design/demo/${overrides.path}`,
    rawUrl: `http://127.0.0.1:4411/_design/demo/${overrides.path}`,
    thumbUrl: null,
    media: 'html',
    ...overrides,
  };
}

function makeStudy(overrides: Partial<DesignStudy> = {}): DesignStudy {
  return {
    slug: 'demo',
    title: 'Demo Study',
    files: [],
    updated: '2026-12-21T12:00:00Z',
    ...overrides,
  };
}

const EMPTY_CANON: DesignCanon = { product: null, design: null };

describe('resolveVerifyTarget', () => {
  it('prefers study.verify.target over evidence.targetPath when both exist', () => {
    const hero = makeItem({ id: 'proofs/hero.html', path: 'proofs/hero.html', beat: 'proof' });
    const alt = makeItem({ id: 'worlds/alt.png', path: 'worlds/alt.png', beat: 'worlds', media: 'image' });
    const study = makeStudy({
      verify: { target: 'proofs/hero.html' },
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: '.scratch/design/demo/worlds/alt.png',
          files: [],
          checks: [],
          counts: { matched: 0, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });

    const resolved = resolveVerifyTarget({ study, allItems: [hero, alt], canon: EMPTY_CANON, client: mockClient });
    expect(resolved).toBe(hero);
  });

  it('names a declared target the study does not hold rather than showing the evidence’s page in its place', () => {
    const alt = makeItem({ id: 'worlds/alt.png', path: 'worlds/alt.png', beat: 'worlds', media: 'image' });
    const study = makeStudy({
      verify: { target: 'proofs/hero.html' },
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: '.scratch/design/demo/worlds/alt.png',
          files: [],
          checks: [],
          counts: { matched: 0, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });
    // As core sends it when the file isn't there, and when the file is there but isn't one of the study's pages.
    for (const verify of [{ missingTarget: 'proofs/hero.html' }, { target: 'proofs/hero.html' }]) {
      const opts = { study: { ...study, verify }, allItems: [alt], canon: EMPTY_CANON, client: mockClient };
      expect(resolveVerifyTarget(opts)).toBeNull();
      expect(buildVerifyStageItems({ ...opts, liveServerOn: false })).toMatchObject({ targetItem: null, missingTarget: 'proofs/hero.html', items: [] });
    }
  });

  it('strips leading ./ and .scratch/design/<slug>/ from evidence.targetPath (including backslashes)', () => {
    const hero = makeItem({ id: 'proofs/hero.html', path: 'proofs/hero.html', beat: 'proof' });
    const study = makeStudy({
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: '.\\.scratch\\design\\demo\\proofs\\hero.html',
          files: [],
          checks: [],
          counts: { matched: 1, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });

    const resolved = resolveVerifyTarget({ study, allItems: [hero], canon: EMPTY_CANON, client: mockClient });
    expect(resolved).toBe(hero);
  });

  it('synthesizes a non-pinnable HTML StudioItem when evidence.targetPath matches canon.kit.path', () => {
    const modified = '2026-12-21T10:30:00.000Z';
    const ts = Date.parse(modified);
    const canon: DesignCanon = {
      product: null,
      design: null,
      kit: { path: 'docs/design/kit/index.html', entry: 'index.html', modified },
    };
    const study = makeStudy({
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: './docs/design/kit/index.html',
          files: [],
          checks: [],
          counts: { matched: 1, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });

    const resolved = resolveVerifyTarget({ study, allItems: [], canon, client: mockClient });
    expect(resolved).toEqual({
      id: '~canon-target:docs/design/kit/index.html',
      label: 'index.html',
      path: 'docs/design/kit/index.html',
      src: `http://127.0.0.1:4411/_canon/kit/index.html?nexus-bridge=1&v=${ts}`,
      rawUrl: 'http://127.0.0.1:4411/_canon/kit/index.html',
      thumbUrl: null,
      source: 'Target · Canon',
      media: 'html',
      beat: 'verify',
      pinnable: false,
      pinDisabledReason: 'Canon targets are read-only — pin a study page or capture instead',
    });
  });

  it('synthesizes a non-pinnable image StudioItem when evidence.targetPath matches a canon plate', () => {
    const modified = '2026-12-21T11:00:00.000Z';
    const ts = Date.parse(modified);
    const canon: DesignCanon = {
      product: null,
      design: null,
      platesDir: 'docs/design/plates/',
      plates: [
        {
          path: 'hero-surface.png',
          modified,
          label: 'Hero Surface',
          kind: 'plate',
          width: 1440,
          height: 900,
          bytes: 42000,
        },
      ],
    };
    const study = makeStudy({
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: 'docs/design/plates/hero-surface.png',
          files: [],
          checks: [],
          counts: { matched: 1, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });

    const resolved = resolveVerifyTarget({ study, allItems: [], canon, client: mockClient });
    expect(resolved).toEqual({
      id: '~canon-target:docs/design/plates/hero-surface.png',
      label: 'Hero Surface',
      path: 'docs/design/plates/hero-surface.png',
      src: `http://127.0.0.1:4411/_canon/plates/hero-surface.png?v=${ts}`,
      rawUrl: 'http://127.0.0.1:4411/_canon/plates/hero-surface.png',
      thumbUrl: 'http://127.0.0.1:4411/_canon/plates/hero-surface.png',
      source: 'Target · Canon',
      media: 'image',
      beat: 'verify',
      width: 1440,
      height: 900,
      bytes: 42000,
      pinnable: false,
      pinDisabledReason: 'Canon targets are read-only — pin a study page or capture instead',
    });
  });

  it('returns null for repo-external non-canon targets and when no target is declared', () => {
    const studyExternal = makeStudy({
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: 'src/pages/dashboard.html',
          files: [],
          checks: [],
          counts: { matched: 1, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });
    expect(resolveVerifyTarget({ study: studyExternal, allItems: [], canon: EMPTY_CANON, client: mockClient })).toBeNull();
    expect(resolveVerifyTarget({ study: makeStudy(), allItems: [], canon: EMPTY_CANON, client: mockClient })).toBeNull();
  });
});

describe('buildVerifyStageItems', () => {
  it('places Target at [0], Live server at [1] when enabled (unbridged, non-pinnable), then verify captures', () => {
    const target = makeItem({ id: 'proofs/hero.html', path: 'proofs/hero.html', label: 'Hero', beat: 'proof' });
    const cap1 = makeItem({ id: 'verify/desktop.png', path: 'verify/desktop.png', label: 'Desktop 1440', beat: 'verify', media: 'image' });
    const cap2 = makeItem({ id: 'verify/mobile.png', path: 'verify/mobile.png', label: 'Mobile 375', beat: 'verify', media: 'image' });
    const world = makeItem({ id: 'worlds/w1.png', path: 'worlds/w1.png', beat: 'worlds', media: 'image' });
    const liveUrl = 'http://127.0.0.1:5173/dashboard';
    const study = makeStudy({ verify: { target: 'proofs/hero.html', liveUrl } });

    const withLive = buildVerifyStageItems({
      study,
      allItems: [world, target, cap1, cap2],
      canon: EMPTY_CANON,
      client: mockClient,
      liveServerOn: true,
    });

    expect(withLive.hasPair).toBe(true);
    expect(withLive.targetItem).toMatchObject({ id: 'proofs/hero.html', path: 'proofs/hero.html', source: 'Target' });
    expect(withLive.liveUrlItem).toEqual({
      id: LIVE_SERVER_ITEM_ID,
      label: 'Live server',
      path: liveUrl,
      src: liveUrl,
      rawUrl: liveUrl,
      thumbUrl: null,
      source: 'unhashed · live preview',
      media: 'html',
      beat: 'verify',
      pinnable: false,
      pinDisabledReason: 'Capture a render to pin live output',
    });
    expect(withLive.liveUrlItem?.src).not.toContain('nexus-bridge');
    expect(withLive.items.map((i) => i.id)).toEqual(['proofs/hero.html', '~live-url', 'verify/desktop.png', 'verify/mobile.png']);
    expect(withLive.items[2]?.source).toBe('Live capture');
    expect(withLive.items[3]?.source).toBe('Live capture');

    const capturesOnly = buildVerifyStageItems({
      study,
      allItems: [world, target, cap1, cap2],
      canon: EMPTY_CANON,
      client: mockClient,
      liveServerOn: false,
    });

    expect(capturesOnly.hasPair).toBe(true);
    expect(capturesOnly.liveUrlItem).toBeNull();
    expect(capturesOnly.items.map((i) => i.id)).toEqual(['proofs/hero.html', 'verify/desktop.png', 'verify/mobile.png']);
  });

  it('preserves Canon Target source label and does not duplicate a verify-beat target in captures', () => {
    const verifyTarget = makeItem({ id: 'verify/baseline.png', path: 'verify/baseline.png', beat: 'verify', media: 'image' });
    const study = makeStudy({ verify: { target: 'verify/baseline.png' } });

    const res = buildVerifyStageItems({
      study,
      allItems: [verifyTarget],
      canon: EMPTY_CANON,
      client: mockClient,
      liveServerOn: false,
    });

    expect(res.items).toHaveLength(1);
    expect(res.hasPair).toBe(false);
    expect(res.targetItem?.source).toBe('Target');
    expect(res.missingTarget).toBeNull();
  });

  it('preserves Target · Canon source label when pairing a Canon Kit target with a local capture', () => {
    const cap = makeItem({ id: 'verify/desktop.png', path: 'verify/desktop.png', beat: 'verify', media: 'image' });
    const canon: DesignCanon = {
      product: null,
      design: null,
      kit: { path: 'docs/design/kit/index.html', entry: 'index.html', modified: '2026-12-21T10:30:00.000Z' },
    };
    const study = makeStudy({
      verification: {
        evidence: {
          file: '.scratch/design/demo/visual-evidence.json',
          status: 'valid',
          targetPath: 'docs/design/kit/index.html',
          files: [],
          checks: [],
          counts: { matched: 1, stale: 0, missing: 0, refused: 0, checksPass: 0, checksFail: 0, checksBlocked: 0, checksSkipped: 0 },
          errors: [],
        },
      },
    });

    const res = buildVerifyStageItems({
      study,
      allItems: [cap],
      canon,
      client: mockClient,
      liveServerOn: false,
    });

    expect(res.hasPair).toBe(true);
    expect(res.targetItem?.source).toBe('Target · Canon');
    expect(res.targetItem?.pinDisabledReason).toBe('Canon targets are read-only — pin a study page or capture instead');
    expect(res.items.map((i) => i.source)).toEqual(['Target · Canon', 'Live capture']);
  });

  it('reports hasPair=false and leaves capture source untouched when no target is resolved', () => {
    const cap1 = makeItem({ id: 'verify/a.png', path: 'verify/a.png', beat: 'verify', media: 'image', source: 'custom' });
    const cap2 = makeItem({ id: 'verify/b.png', path: 'verify/b.png', beat: 'verify', media: 'image' });
    const study = makeStudy({ verify: { liveUrl: 'http://localhost:3000/' } });

    const res = buildVerifyStageItems({
      study,
      allItems: [cap1, cap2],
      canon: EMPTY_CANON,
      client: mockClient,
      liveServerOn: true,
    });

    expect(res.targetItem).toBeNull();
    expect(res.hasPair).toBe(false);
    expect(res.items.map((i) => i.id)).toEqual(['~live-url', 'verify/a.png', 'verify/b.png']);
    expect(res.items[1]?.source).toBe('custom');
    expect(res.items[2]?.source).toBeUndefined();
  });
});

describe('sortCriticFindings', () => {
  it('sorts descending from severity 4 to 0 while preserving relative order within identical severities', () => {
    const input: CriticFinding[] = [
      { id: 'f1', severity: 1, category: 'type', title: 'S1 first', detail: 'd1' },
      { id: 'f2', severity: 4, category: 'layout', title: 'S4 only', detail: 'd2' },
      { id: 'f3', severity: 2, category: 'material', title: 'S2 first', detail: 'd3' },
      { id: 'f4', severity: 0, category: 'other', title: 'S0 note', detail: 'd4' },
      { id: 'f5', severity: 2, category: 'ground', title: 'S2 second', detail: 'd5' },
      { id: 'f6', severity: 3, category: 'accessibility', title: 'S3 only', detail: 'd6' },
      { id: 'f7', severity: 1, category: 'plate', title: 'S1 second', detail: 'd7' },
    ];

    const sorted = sortCriticFindings(input);
    expect(sorted).not.toBe(input);
    expect(sorted.map((f) => f.id)).toEqual(['f2', 'f6', 'f3', 'f5', 'f1', 'f7', 'f4']);
    // Original array is untouched.
    expect(input.map((f) => f.id)).toEqual(['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7']);
  });
});

describe('loopbackHostLabel', () => {
  it('extracts host:port for IPv4, localhost, and IPv6 loopback URLs and falls back on invalid URL', () => {
    expect(loopbackHostLabel('http://127.0.0.1:5173/dashboard?tab=1')).toBe('127.0.0.1:5173');
    expect(loopbackHostLabel('http://localhost:3000/')).toBe('localhost:3000');
    expect(loopbackHostLabel('http://[::1]:8080/app')).toBe('[::1]:8080');
    expect(loopbackHostLabel('not-a-valid-url')).toBe('not-a-valid-url');
  });
});

describe('formatVerificationSummaryPrompt', () => {
  it('formats evidence issues, 12-char hashes, checks, stale critic notice, axes, sorted findings, and keep strengths', () => {
    const evidence: VisualEvidenceSummary = {
      file: '.scratch/design/demo/visual-evidence.json',
      status: 'stale',
      capturedAt: '2026-12-21T14:00:00Z',
      summary: 'Desktop pass after header update',
      files: [
        {
          role: 'target',
          path: '.scratch/design/demo/proofs/hero.html',
          expectedSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
          actualSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
          status: 'match',
        },
        {
          role: 'source',
          path: 'src/header.css',
          expectedSha256: '1234567890abcdef111111111111111111111111111111111111111111111111',
          actualSha256: 'fedcba0987654321222222222222222222222222222222222222222222222222',
          status: 'stale',
        },
        {
          role: 'capture',
          path: '.scratch/design/demo/verify/mobile.png',
          expectedSha256: 'abcdef1234569999999999999999999999999999999999999999999999999999',
          status: 'missing',
          error: 'file does not exist',
        },
        {
          role: 'source',
          path: '../outside.css',
          expectedSha256: '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff',
          status: 'refused',
          error: 'path leaves repo',
        },
      ],
      checks: [
        { id: 'c-ok', kind: 'visual', status: 'pass', label: 'Grid alignment' },
        { id: 'c-fail', kind: 'interaction', status: 'fail', label: 'Drawer focus', note: 'Escape does not return focus' },
        { id: 'c-blk', kind: 'motion', status: 'blocked', note: 'Reduced motion toggle unavailable in headless run' },
      ],
      counts: {
        matched: 1,
        stale: 1,
        missing: 1,
        refused: 1,
        checksPass: 1,
        checksFail: 1,
        checksBlocked: 1,
        checksSkipped: 0,
      },
      errors: [],
    };

    const critic: DesignCriticSummary = {
      file: '.scratch/design/demo/critic.json',
      valid: true,
      reviewedAt: '2026-12-21T13:50:00Z',
      disposition: 'fix',
      summary: 'Tighten headline tracking and restore card hairline rule.',
      staleAgainstEvidence: true,
      axes: {
        type: { status: 'drift', note: 'Display headline uses 600 instead of 500' },
        material: { status: 'pass', note: 'Hairline borders and matte sheet match canon' },
        ground: { status: 'fail', note: 'Card elevation dropped onto pure white' },
      },
      findings: [
        { id: 'low', severity: 1, category: 'type', title: 'Tighten caption tracking', detail: 'Track +0.02em on mono labels' },
        { id: 'hi', severity: 3, category: 'ground', title: 'Lost card separation', detail: 'Border token missing on panel', target: 'verify/desktop.png' },
      ],
      keep: [{ title: 'Swiss rail rhythm', detail: 'Left navigation cadence stays crisp at 1440px' }],
      errors: [],
    };

    const md = formatVerificationSummaryPrompt({ title: 'Demo Study', slug: 'demo', evidence, critic });

    expect(md).toContain('Demo Study');
    expect(md).toContain('.scratch/design/demo/');
    expect(md).toContain('stale');
    expect(md).toContain('1/4 matched');
    expect(md).toContain('src/header.css');
    expect(md).toContain('1234567890ab');
    expect(md).toContain('fedcba098765');
    expect(md).not.toContain('1234567890abcdef');
    expect(md).toContain('.scratch/design/demo/verify/mobile.png');
    expect(md).toContain('abcdef123456');
    expect(md).toContain('../outside.css');
    expect(md).toContain('c-fail');
    expect(md).toContain('Escape does not return focus');
    expect(md).toContain('c-blk');
    expect(md).toContain('Reduced motion toggle unavailable in headless run');
    expect(md).toContain('fix');
    expect(md).toContain('predates');
    expect(md).toContain('TYPE');
    expect(md).toContain('MATERIAL');
    expect(md).toContain('GROUND');
    // S3 must appear before S1.
    const idxS3 = md.indexOf('S3');
    const idxS1 = md.indexOf('S1');
    expect(idxS3).toBeGreaterThan(-1);
    expect(idxS1).toBeGreaterThan(idxS3);
    expect(md).toContain('Swiss rail rhythm');
  });

  it('formats invalid-evidence critic notice without stale or missing notices', () => {
    const critic: DesignCriticSummary = {
      file: '.scratch/design/demo/critic.json',
      valid: true,
      disposition: 'fix',
      evidenceInvalid: true,
      findings: [],
      keep: [],
      errors: [],
    };
    const md = formatVerificationSummaryPrompt({ title: 'Demo Study', slug: 'demo', critic });
    expect(md).toContain('Critic digest cannot be verified while `visual-evidence.json` is invalid.');
    expect(md).not.toContain('predates');
    expect(md).not.toContain('absent');
  });

  it('returns empty string when neither evidence nor critic is supplied', () => {
    expect(formatVerificationSummaryPrompt({ title: 'Empty', slug: 'empty' })).toBe('');
  });
});

describe('EvidenceCriticLedger markup', () => {
  const baseEvidence = (checkCount: number): VisualEvidenceSummary => ({
    file: '.scratch/design/demo/visual-evidence.json',
    status: 'valid',
    capturedAt: '2026-12-21T14:00:00Z',
    files: [
      {
        role: 'capture',
        path: '.scratch/design/demo/verify/desktop.png',
        expectedSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        actualSha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        status: 'match',
      },
    ],
    checks: Array.from({ length: checkCount }, (_, i) => ({
      id: `check-${i + 1}`,
      kind: 'visual' as const,
      status: 'pass' as const,
      label: `Check ${i + 1}`,
    })),
    counts: {
      matched: 1,
      stale: 0,
      missing: 0,
      refused: 0,
      checksPass: checkCount,
      checksFail: 0,
      checksBlocked: 0,
      checksSkipped: 0,
    },
    errors: [],
  });

  it('singularizes 1 check vs plural 2 checks and keeps .evidence-status mounted with aria-live="polite"', async () => {
    const EvidenceCriticLedger = await loadEvidenceCriticLedger();
    const singleHtml = renderToStaticMarkup(
      createElement(EvidenceCriticLedger, {
        title: 'Demo Study',
        slug: 'demo',
        evidence: baseEvidence(1),
        zone: 'UTC',
      }),
    );
    expect(singleHtml).toContain('1/1 files · 1 check');
    expect(singleHtml).not.toContain('1 checks');
    expect(singleHtml).toContain('<span class="evidence-status mono" aria-live="polite"></span>');

    const pluralHtml = renderToStaticMarkup(
      createElement(EvidenceCriticLedger, {
        title: 'Demo Study',
        slug: 'demo',
        evidence: baseEvidence(2),
        zone: 'UTC',
      }),
    );
    expect(pluralHtml).toContain('1/1 files · 2 checks');
  });

  it('renders invalid-evidence callout when critic.evidenceInvalid is true', async () => {
    const EvidenceCriticLedger = await loadEvidenceCriticLedger();
    const critic: DesignCriticSummary = {
      file: '.scratch/design/demo/critic.json',
      valid: true,
      disposition: 'fix',
      evidenceInvalid: true,
      findings: [],
      keep: [],
      errors: [],
    };
    const html = renderToStaticMarkup(
      createElement(EvidenceCriticLedger, {
        title: 'Demo Study',
        slug: 'demo',
        critic,
        zone: 'UTC',
      }),
    );
    expect(html).toContain('data-callout="invalid-evidence"');
    expect(html).toContain('Critic digest cannot be verified while visual-evidence.json is invalid.');
  });

  it('renders duplicate finding ids cleanly without key collisions', async () => {
    const EvidenceCriticLedger = await loadEvidenceCriticLedger();
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const critic: DesignCriticSummary = {
        file: '.scratch/design/demo/critic.json',
        valid: true,
        disposition: 'fix',
        findings: [
          { id: 'dup-1', severity: 3, category: 'type', title: 'First duplicate finding', detail: 'Detail one' },
          { id: 'dup-1', severity: 2, category: 'ground', title: 'Second duplicate finding', detail: 'Detail two' },
        ],
        keep: [],
        errors: [],
      };
      const html = renderToStaticMarkup(
        createElement(EvidenceCriticLedger, {
          title: 'Demo Study',
          slug: 'demo',
          critic,
          zone: 'UTC',
        }),
      );
      expect(html).toContain('First duplicate finding');
      expect(html).toContain('Second duplicate finding');
      const keyWarnings = errSpy.mock.calls.filter((args) => args.some((a) => String(a).includes('same key')));
      expect(keyWarnings).toEqual([]);
    } finally {
      errSpy.mockRestore();
    }
  });
});

describe('studio pin guards', () => {
  it('treats omitted or true pinnable as pinnable and explicit false as non-pinnable', () => {
    expect(isItemPinnable(undefined)).toBe(true);
    expect(isItemPinnable(null)).toBe(true);
    expect(isItemPinnable(makeItem({ id: 'a', path: 'a.html' }))).toBe(true);
    expect(isItemPinnable(makeItem({ id: 'a', path: 'a.html', pinnable: true }))).toBe(true);
    expect(isItemPinnable(makeItem({ id: 'a', path: 'a.html', pinnable: false }))).toBe(false);
  });

  it('disallows pinning in light-dark swipe while allowing light-dark split', () => {
    expect(isPinnableMode('light-dark')).toBe(true);
    expect(isPinnableMode('light-dark', 'split')).toBe(true);
    expect(isPinnableMode('light-dark', 'swipe')).toBe(false);
    expect(isPinnableMode('single')).toBe(true);
    expect(isPinnableMode('side')).toBe(true);
    expect(isPinnableMode('swipe')).toBe(false);
  });
});

describe('EvidenceCriticLedger and Beat 5 CSS contract (zero Signal Red)', () => {
  const RED_TOKEN_RE = /--signal(?:-text)?|#c43e2c|#e63b2e|#c2301f|#ff5a4b/i;

  it('ships EvidenceCriticLedger.tsx with required structure and zero Signal Red or needs marks', () => {
    const ledgerSrc = readFileSync(resolve(REPO_ROOT, 'cockpit/src/components/EvidenceCriticLedger.tsx'), 'utf8');
    expect(ledgerSrc).toContain('export function EvidenceCriticLedger');
    expect(ledgerSrc).toContain('Verification &amp; Critic');
    expect(ledgerSrc).toContain('Read-only · does not approve gates');
    expect(ledgerSrc).toContain('Copy verification summary');
    expect(ledgerSrc).toContain('evidence-ledger');
    expect(ledgerSrc).toContain('critic-axes');
    expect(ledgerSrc).toContain('critic-findings');
    expect(ledgerSrc).toContain('critic-keeps');
    expect(ledgerSrc).not.toMatch(RED_TOKEN_RE);
    expect(ledgerSrc).not.toMatch(/['"]needs['"]/);
  });

  it('defines .verify-bar, .evidence-*, and .critic-* CSS using only valid graphite tokens and zero Signal Red', () => {
    const tokensCss = readFileSync(resolve(REPO_ROOT, 'cockpit/src/styles/tokens.css'), 'utf8');
    const definedVars = new Set(Array.from(tokensCss.matchAll(/(--[a-z0-9-]+)\s*:/gi), (m) => m[1]));

    const conceptsCss = readFileSync(resolve(REPO_ROOT, 'cockpit/src/styles/concepts.css'), 'utf8');
    const ruleBlocks = conceptsCss.match(/[^{}]*\.(?:verify-bar|verify-|evidence-|critic-)[^{]*\{[^}]*\}/g) ?? [];
    expect(ruleBlocks.length).toBeGreaterThanOrEqual(15);

    const combined = ruleBlocks.join('\n');
    expect(combined).toContain('.verify-bar');
    expect(combined).toContain('.evidence-ledger');
    expect(combined).toContain('.critic-axes');
    expect(combined).toContain('.critic-sev');
    expect(combined).not.toMatch(RED_TOKEN_RE);

    for (const match of combined.matchAll(/var\((--[a-z0-9-]+)\)/gi)) {
      const varName = match[1];
      expect(definedVars.has(varName), `CSS variable ${varName} must be defined in tokens.css`).toBe(true);
    }
  });

  it('wires StageBar populated prop and DesignView Beat 5 verify integration', () => {
    const stageBarSrc = readFileSync(resolve(REPO_ROOT, 'cockpit/src/components/StageBar.tsx'), 'utf8');
    expect(stageBarSrc).toContain('populated?: Partial<Record<DesignBeat, boolean>>');

    const designViewSrc = readFileSync(resolve(REPO_ROOT, 'cockpit/src/views/DesignView.tsx'), 'utf8');
    expect(designViewSrc).toContain('EvidenceCriticLedger');
    expect(designViewSrc).toContain('buildVerifyStageItems');
    expect(designViewSrc).toContain('verify-bar');
    expect(designViewSrc).toContain('unhashed · live preview');
  });
});
