import { describe, it, expect } from 'vitest';
import type { DesignCanon, DesignPin, DesignStudy } from '../../core/types.ts';
import {
  PIN_KIND_META,
  computePinCoords,
  formatFeedbackPrompt,
  formatRuntimeErrorsPrompt,
  formatStageDirection,
  pinRenderTop,
  pinsForFrame,
  primaryFontName,
  type BridgeRuntimeError,
} from '../../cockpit/src/lib/feedback.ts';

function makePin(overrides: Partial<DesignPin> = {}): DesignPin {
  return {
    id: 'p-1',
    page: 'index.html',
    viewport: '1440',
    theme: 'light',
    xPct: 25.5,
    yPct: 40,
    scrollY: 100,
    docH: 1800,
    kind: 'tweak',
    note: 'Tighten heading tracking.',
    created: '2026-12-21T08:00:00Z',
    ...overrides,
  };
}

describe('PIN_KIND_META', () => {
  it('maps each pin kind to graphite line-form marks and glyphs', () => {
    expect(PIN_KIND_META).toEqual({
      keep: { glyph: '+', label: 'Keep', mark: 'solid' },
      tweak: { glyph: '~', label: 'Tweak', mark: 'half' },
      fix: { glyph: '!', label: 'Fix', mark: 'dashed' },
      question: { glyph: '?', label: 'Question', mark: 'dashed' },
    });
  });
});

describe('primaryFontName', () => {
  it('extracts and unquotes the first CSS font family token', () => {
    expect(primaryFontName('"Schibsted Grotesk", system-ui, sans-serif')).toBe('Schibsted Grotesk');
    expect(primaryFontName(" 'Fragment Mono' , monospace")).toBe('Fragment Mono');
    expect(primaryFontName('Inter')).toBe('Inter');
    expect(primaryFontName('')).toBe('');
  });
});

describe('computePinCoords', () => {
  const rect = { left: 100, top: 50, width: 800, height: 500 };

  it('clamps to [0, 100] and rounds coordinates to two decimals', () => {
    expect(computePinCoords(300, 175, rect)).toEqual({ xPct: 25, yPct: 25 });
    expect(computePinCoords(333, 217, rect)).toEqual({ xPct: 29.13, yPct: 33.4 });
    expect(computePinCoords(0, 0, rect)).toEqual({ xPct: 0, yPct: 0 });
    expect(computePinCoords(1500, 900, rect)).toEqual({ xPct: 100, yPct: 100 });
  });

  it('handles zero-size rects cleanly', () => {
    expect(computePinCoords(10, 20, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ xPct: 0, yPct: 0 });
  });

  it('includes rounded non-negative scrollY and docH only when provided and finite', () => {
    expect(computePinCoords(300, 175, rect, 240.6, 1800.2)).toEqual({
      xPct: 25,
      yPct: 25,
      scrollY: 241,
      docH: 1800,
    });
    expect(computePinCoords(300, 175, rect, -10, Number.NaN)).toEqual({
      xPct: 25,
      yPct: 25,
      scrollY: 0,
    });
    const omitted = computePinCoords(300, 175, rect, undefined, undefined);
    expect('scrollY' in omitted).toBe(false);
    expect('docH' in omitted).toBe(false);
  });
});

describe('pinRenderTop', () => {
  it('returns calc(yPct% - (liveScrollY - pin.scrollY) * scale px) when bridged with scrollY', () => {
    const pin = makePin({ yPct: 40, scrollY: 100 });
    expect(pinRenderTop(pin, 200, 1, true)).toBe('calc(40% - 100px)');
    expect(pinRenderTop(pin, 200, 0.5, true)).toBe('calc(40% - 50px)');
    expect(pinRenderTop(pin, 100, 0.5, true)).toBe('calc(40% - 0px)');
    expect(pinRenderTop(pin, 60, 0.5, true)).toBe('calc(40% + 20px)');
  });

  it('returns plain percentage when unbridged or when pin has no scrollY', () => {
    expect(pinRenderTop(makePin({ yPct: 40, scrollY: 100 }), 250, 1, false)).toBe('40%');
    const locked = makePin({ yPct: 32.5 });
    delete locked.scrollY;
    expect(pinRenderTop(locked, 250, 0.5, true)).toBe('32.5%');
  });
});

describe('pinsForFrame', () => {
  const pins: DesignPin[] = [
    makePin({ id: 'a', page: 'index.html', theme: 'light' }),
    makePin({ id: 'b', page: 'index.html', theme: 'dark' }),
    makePin({ id: 'c', page: 'index.html', theme: 'light', resolved: true }),
    makePin({ id: 'd', page: 'detail.html', theme: 'light' }),
  ];

  it('filters by page and hides resolved pins unless selected', () => {
    expect(pinsForFrame(pins, 'index.html', {}).map((p) => p.id)).toEqual(['a', 'b']);
    expect(pinsForFrame(pins, 'index.html', { selectedPinId: 'c' }).map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(pinsForFrame(pins, 'detail.html', {}).map((p) => p.id)).toEqual(['d']);
  });

  it('filters by themeFilter in Light x Dark split mode', () => {
    expect(pinsForFrame(pins, 'index.html', { themeFilter: 'light' }).map((p) => p.id)).toEqual(['a']);
    expect(pinsForFrame(pins, 'index.html', { themeFilter: 'dark' }).map((p) => p.id)).toEqual(['b']);
    expect(pinsForFrame(pins, 'index.html', { selectedPinId: 'c', themeFilter: 'light' }).map((p) => p.id)).toEqual(['a', 'c']);
  });
});

describe('Markdown prompt formatters', () => {
  const openFix = makePin({ id: 'p-1', kind: 'fix', page: 'a.html', viewport: '375', theme: 'dark', xPct: 12.5, yPct: 80, scrollY: 420, note: 'Clipped label on mobile.' });
  const lockedKeep = makePin({ id: 'p-2', kind: 'keep', page: 'a.html', viewport: '1440', theme: 'light', xPct: 50, yPct: 20, note: 'Keep hairline rule.' });
  delete lockedKeep.scrollY;
  const resolved = makePin({ id: 'p-3', kind: 'question', note: 'Already answered.', resolved: true });

  it('formatFeedbackPrompt emits only unresolved pins and clean neutral Markdown', () => {
    expect(formatFeedbackPrompt({ title: 'Card study', target: '.scratch/design/card-study/feedback.json', isRound: false, pins: [resolved] })).toBe('');

    const out = formatFeedbackPrompt({
      title: 'Card study',
      target: '.scratch/design/card-study/feedback.json',
      isRound: false,
      pins: [openFix, lockedKeep, resolved],
    });
    expect(out).toContain('# Design feedback — Card study');
    expect(out).toContain('.scratch/design/card-study/feedback.json');
    expect(out).toContain('[! Fix]');
    expect(out).toContain('`a.html` · 375 · dark');
    expect(out).toContain('y=420');
    expect(out).toContain('Clipped label on mobile.');
    expect(out).toContain('[+ Keep]');
    expect(out).toContain('viewport-locked');
    expect(out).not.toContain('Already answered.');
    expect(out).not.toMatch(/claude/i);
    expect(out).not.toMatch(/[a-z]:\\/i);
  });

  it('formatFeedbackPrompt adapts footer for active-build concept-pick rounds', () => {
    const out = formatFeedbackPrompt({
      title: 'Header look',
      target: 'gate look',
      isRound: true,
      pins: [openFix],
    });
    expect(out).toContain('concept-pick');
    expect(out).not.toMatch(/claude/i);
  });

  it('formatStageDirection builds a clipboard-ready /nexus:plan direction brief', () => {
    const study: DesignStudy = {
      slug: 'card-study',
      title: 'Card layout study',
      track: 'ui',
      files: [{ path: 'a.html', modified: '2026-12-21T08:00:00Z' }],
      briefs: [{ path: 'brief.md', label: 'brief', text: '# Brief', modified: '2026-12-21T08:00:00Z' }],
      updated: '2026-12-21T08:00:00Z',
    };
    const canon: DesignCanon = {
      product: { name: 'PRODUCT.md', text: '# Product' },
      design: { name: 'DESIGN.md', text: '# Design' },
      references: [{ path: 'ref/grid.md', label: 'grid', text: '# Grid' }],
    };
    const out = formatStageDirection({
      study,
      page: 'a.html',
      viewport: '1440',
      theme: 'light',
      pins: [openFix, resolved],
      canon,
    });
    expect(out).toContain('# Direction — Card layout study');
    expect(out).toContain('.scratch/design/card-study/');
    expect(out).toContain('a.html');
    expect(out).toContain('1440');
    expect(out).toContain('light');
    expect(out).toContain('Clipped label on mobile.');
    expect(out).toContain('1 resolved');
    expect(out).toContain('DESIGN.md');
    expect(out).toContain('PRODUCT.md');
    expect(out).toContain('/nexus:plan');
    expect(out).not.toMatch(/claude/i);
    expect(out).not.toMatch(/[a-z]:\\/i);
  });

  it('formatRuntimeErrorsPrompt formats captured runtime errors cleanly', () => {
    expect(formatRuntimeErrorsPrompt('a.html', [])).toBe('');
    const errors: BridgeRuntimeError[] = [
      { kind: 'js', message: 'ReferenceError: x is not defined', source: 'a.html', line: 42, col: 7 },
      { kind: 'console', message: 'Chart failed to bind' },
      { kind: 'overflow', message: 'Additional runtime errors suppressed (limit 25)' },
    ];
    const out = formatRuntimeErrorsPrompt('a.html', errors);
    expect(out).toContain('Runtime errors captured in `a.html` (3):');
    expect(out).toContain('`[js]` ReferenceError: x is not defined (a.html:42:7)');
    expect(out).toContain('`[console]` Chart failed to bind');
    expect(out).toContain('`[overflow]` Additional runtime errors suppressed (limit 25)');
    expect(out).not.toMatch(/claude/i);
  });
});
