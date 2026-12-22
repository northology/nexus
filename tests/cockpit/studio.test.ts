import { describe, expect, it } from 'vitest';
import {
  RUNTIME_ERROR_LIMIT,
  SYNC_LOCK_MS,
  acceptSyncScroll,
  appendRuntimeError,
  combineRuntimeErrors,
  defaultFilmstripMode,
  defaultSyncScroll,
  formatBytes,
  isImageItem,
  isImagePath,
  isPinnableMode,
  modeAllowedFor,
  resolveComparePair,
  scrollCommandFor,
  studioFrameMountKey,
  studioFrameScope,
  type StudioItem,
} from '../../cockpit/src/lib/studio.ts';
import type { BridgeRuntimeError } from '../../cockpit/src/lib/feedback.ts';

function item(id: string): StudioItem {
  return {
    id,
    label: id.toUpperCase(),
    path: `concepts/${id}.html`,
    src: `http://127.0.0.1:4411/b/concepts/${id}.html?nexus-bridge=1`,
    rawUrl: `http://127.0.0.1:4411/b/concepts/${id}.html`,
    thumbUrl: null,
  };
}

describe('StudioStage pure helpers', () => {
  it('defaults filmstrip presentation to strip for <=4 items and list for >4 items', () => {
    expect(defaultFilmstripMode(0)).toBe('strip');
    expect(defaultFilmstripMode(1)).toBe('strip');
    expect(defaultFilmstripMode(4)).toBe('strip');
    expect(defaultFilmstripMode(5)).toBe('list');
    expect(defaultFilmstripMode(12)).toBe('list');
  });

  it('defaults sync scroll on for light-dark split and off for side by side', () => {
    expect(defaultSyncScroll('light-dark')).toBe(true);
    expect(defaultSyncScroll('side')).toBe(false);
  });

  it('returns null when fewer than 2 items exist for compare pair resolution', () => {
    expect(resolveComparePair([], 'a')).toBeNull();
    expect(resolveComparePair([item('a')], 'a')).toBeNull();
  });

  it('uses the 2 ticked items in item order when exactly 2 valid items are ticked', () => {
    const items = [item('a'), item('b'), item('c'), item('d')];
    const pair = resolveComparePair(items, 'b', new Set(['d', 'a']));
    expect(pair?.map((p) => p.id)).toEqual(['a', 'd']);
  });

  it('falls back to selected + next (wrapping around) when ticked count is not 2', () => {
    const items = [item('a'), item('b'), item('c')];
    expect(resolveComparePair(items, 'b', new Set())?.map((p) => p.id)).toEqual(['b', 'c']);
    expect(resolveComparePair(items, 'c', new Set(['a']))?.map((p) => p.id)).toEqual(['c', 'a']);
    expect(resolveComparePair(items, 'a', new Set(['a', 'b', 'c']))?.map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('preserves a valid distinct manual pair over ticked or selected fallback', () => {
    const items = [item('a'), item('b'), item('c')];
    expect(resolveComparePair(items, 'a', new Set(['a', 'b']), ['c', 'b'])?.map((p) => p.id)).toEqual(['c', 'b']);
    // Invalid manual pair (same id or missing id) falls back cleanly.
    expect(resolveComparePair(items, 'a', new Set(['a', 'c']), ['b', 'b'])?.map((p) => p.id)).toEqual(['a', 'c']);
    expect(resolveComparePair(items, 'a', new Set(), ['z', 'b'])?.map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('enforces a rolling 120ms parent leader lock for sync scroll echo suppression', () => {
    const init = { leader: null, until: 0 } as const;
    const first = acceptSyncScroll(init, 'a', 100);
    expect(first.forward).toBe(true);
    expect(first.next).toEqual({ leader: 'a', until: 100 + SYNC_LOCK_MS });

    // Follower echo within the 120ms lock is suppressed.
    const echo = acceptSyncScroll(first.next, 'b', 180);
    expect(echo.forward).toBe(false);
    expect(echo.next).toEqual(first.next);

    // Same leader extends its rolling lock window.
    const extend = acceptSyncScroll(first.next, 'a', 190);
    expect(extend.forward).toBe(true);
    expect(extend.next).toEqual({ leader: 'a', until: 190 + SYNC_LOCK_MS });

    // Once the rolling window expires, the other pane can take leadership.
    const takeover = acceptSyncScroll(extend.next, 'b', 190 + SYNC_LOCK_MS);
    expect(takeover.forward).toBe(true);
    expect(takeover.next).toEqual({ leader: 'b', until: 190 + SYNC_LOCK_MS * 2 });
  });

  it('scopes scroll commands to exact frame configuration and item id so stale commands never replay', () => {
    const scope = studioFrameScope('side', 'split', 'fit', 'off', false);
    const scoped = { scope, itemId: 'b', cmd: { pct: 0.4, seq: 3 } };

    // Matches when both scope and itemId match.
    expect(scrollCommandFor(scoped, scope, 'b')).toEqual({ pct: 0.4, seq: 3 });
    expect(scrollCommandFor(null, scope, 'b')).toBeNull();

    // Suppresses replay on item switches.
    expect(scrollCommandFor(scoped, scope, 'a')).toBeNull();

    // Suppresses replay across mode, Light × Dark sub-mode, viewport preset, grid wrapper, and swap transitions.
    expect(scrollCommandFor(scoped, studioFrameScope('matrix', 'split', 'fit', 'off', false), 'b')).toBeNull();
    expect(scrollCommandFor(scoped, studioFrameScope('light-dark', 'swipe', 'fit', 'off', false), 'b')).toBeNull();
    expect(scrollCommandFor(scoped, studioFrameScope('side', 'split', '1440', 'off', false), 'b')).toBeNull();
    expect(scrollCommandFor(scoped, studioFrameScope('side', 'split', 'fit', 'columns', false), 'b')).toBeNull();
    expect(scrollCommandFor(scoped, studioFrameScope('side', 'split', 'fit', 'off', true), 'b')).toBeNull();

    // Switching between two non-off grid modes keeps the same wrapper class (no remount), while off <-> grid changes scope.
    expect(studioFrameScope('single', 'split', 'fit', 'columns', false)).toBe(
      studioFrameScope('single', 'split', 'fit', 'baseline', false),
    );
    expect(studioFrameScope('single', 'split', 'fit', 'off', false)).not.toBe(
      studioFrameScope('single', 'split', 'fit', 'columns', false),
    );
  });

  it('marks only single, side, and light-dark as pinnable stage modes', () => {
    expect(isPinnableMode('single')).toBe(true);
    expect(isPinnableMode('side')).toBe(true);
    expect(isPinnableMode('light-dark')).toBe(true);
    expect(isPinnableMode('swipe')).toBe(false);
    expect(isPinnableMode('matrix')).toBe(false);
    expect(isPinnableMode('sheet')).toBe(false);
  });

  it('detects raster image paths and items without matching svg or html', () => {
    expect(isImagePath('concepts/w1.png')).toBe(true);
    expect(isImagePath('concepts/w2.jpg')).toBe(true);
    expect(isImagePath('concepts/w3.jpeg')).toBe(true);
    expect(isImagePath('concepts/w4.webp')).toBe(true);
    expect(isImagePath('concepts/W5.PNG')).toBe(true);
    expect(isImagePath('concepts/icon.svg')).toBe(false);
    expect(isImagePath('concepts/page.html')).toBe(false);
    expect(isImagePath('')).toBe(false);

    expect(isImageItem({ media: 'image' })).toBe(true);
    expect(isImageItem({ media: 'html' })).toBe(false);
    expect(isImageItem({})).toBe(false);
    expect(isImageItem(null)).toBe(false);
    expect(isImageItem(undefined)).toBe(false);
  });

  it('gates stage modes by item count and media kind', () => {
    const htmlItem: Pick<StudioItem, 'media'> = { media: 'html' };
    const imgItem: Pick<StudioItem, 'media'> = { media: 'image' };

    expect(modeAllowedFor('single', null, 0)).toBe(true);
    expect(modeAllowedFor('single', imgItem, 1)).toBe(true);

    expect(modeAllowedFor('side', htmlItem, 1)).toBe(false);
    expect(modeAllowedFor('swipe', htmlItem, 1)).toBe(false);
    expect(modeAllowedFor('sheet', htmlItem, 1)).toBe(false);
    expect(modeAllowedFor('side', imgItem, 2)).toBe(true);
    expect(modeAllowedFor('swipe', imgItem, 2)).toBe(true);
    expect(modeAllowedFor('sheet', imgItem, 2)).toBe(true);

    expect(modeAllowedFor('light-dark', htmlItem, 1)).toBe(true);
    expect(modeAllowedFor('matrix', htmlItem, 1)).toBe(true);
    expect(modeAllowedFor('light-dark', null, 1)).toBe(true);
    expect(modeAllowedFor('matrix', null, 1)).toBe(true);
    expect(modeAllowedFor('light-dark', imgItem, 2)).toBe(false);
    expect(modeAllowedFor('matrix', imgItem, 2)).toBe(false);
  });

  it('formats byte sizes cleanly across B, KB, and MB ranges', () => {
    expect(formatBytes(-10)).toBe('0 B');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1024 * 1024 - 1)).toBe('1024 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.50 MB');
  });

  it('deduplicates identical runtime errors, keeps only one overflow entry, and enforces the cap', () => {
    const jsErr: BridgeRuntimeError = { kind: 'js', message: 'Boom', source: 'a.html', line: 10, col: 2 };
    const sameErr: BridgeRuntimeError = { kind: 'js', message: 'Boom', source: 'a.html', line: 10, col: 2 };
    const otherLoc: BridgeRuntimeError = { kind: 'js', message: 'Boom', source: 'a.html', line: 11, col: 2 };
    const overflow1: BridgeRuntimeError = { kind: 'overflow', message: 'Additional runtime errors suppressed (limit 25)' };
    const overflow2: BridgeRuntimeError = { kind: 'overflow', message: 'Suppressed again' };

    const first = appendRuntimeError([], jsErr);
    expect(first).toEqual([jsErr]);
    expect(appendRuntimeError(first, sameErr)).toBe(first);
    expect(appendRuntimeError(first, otherLoc)).toHaveLength(2);

    const withOverflow = appendRuntimeError(first, overflow1);
    expect(withOverflow).toHaveLength(2);
    expect(appendRuntimeError(withOverflow, overflow2)).toBe(withOverflow);

    let capped: BridgeRuntimeError[] = [];
    for (let i = 0; i < RUNTIME_ERROR_LIMIT + 5; i += 1) {
      capped = appendRuntimeError(capped, { kind: 'console', message: `err-${i}` });
    }
    expect(capped).toHaveLength(RUNTIME_ERROR_LIMIT);
    expect(capped[0]?.message).toBe('err-0');
    expect(capped[RUNTIME_ERROR_LIMIT - 1]?.message).toBe(`err-${RUNTIME_ERROR_LIMIT - 1}`);
  });

  it('combines pane A and pane B runtime errors without duplicating shared errors', () => {
    const shared: BridgeRuntimeError = { kind: 'console', message: 'Shared warn' };
    const onlyA: BridgeRuntimeError = { kind: 'js', message: 'Only A' };
    const onlyB: BridgeRuntimeError = { kind: 'rejection', message: 'Only B' };
    expect(combineRuntimeErrors([shared, onlyA], [shared, onlyB])).toEqual([shared, onlyA, onlyB]);
    expect(combineRuntimeErrors([], [])).toEqual([]);
  });

  it('appends a synthetic overflow sentinel when combined unique errors exceed limit - 1 without an existing overflow', () => {
    const a: BridgeRuntimeError[] = Array.from({ length: 3 }, (_, i) => ({ kind: 'js', message: `a-${i}` }));
    const b: BridgeRuntimeError[] = Array.from({ length: 3 }, (_, i) => ({ kind: 'console', message: `b-${i}` }));
    const combined = combineRuntimeErrors(a, b, 5);
    expect(combined).toHaveLength(5);
    expect(combined.slice(0, 4).map((e) => e.message)).toEqual(['a-0', 'a-1', 'a-2', 'b-0']);
    expect(combined[4]).toEqual({ kind: 'overflow', message: 'Additional runtime errors suppressed' });

    const manyA: BridgeRuntimeError[] = Array.from({ length: 15 }, (_, i) => ({ kind: 'js', message: `ma-${i}` }));
    const manyB: BridgeRuntimeError[] = Array.from({ length: 15 }, (_, i) => ({ kind: 'js', message: `mb-${i}` }));
    const defaultCombined = combineRuntimeErrors(manyA, manyB);
    expect(defaultCombined).toHaveLength(RUNTIME_ERROR_LIMIT);
    expect(defaultCombined[RUNTIME_ERROR_LIMIT - 1]).toEqual({
      kind: 'overflow',
      message: 'Additional runtime errors suppressed',
    });

    const paneOverflow: BridgeRuntimeError = { kind: 'overflow', message: 'Pane A overflow' };
    const existing = combineRuntimeErrors([...manyA, paneOverflow], manyB, 5);
    expect(existing).toHaveLength(5);
    expect(existing[4]).toEqual(paneOverflow);
  });

  it('keeps frame mount key stable across non-remounting preset and grid changes while changing on remounts and src changes', () => {
    const srcA = 'a\0http://127.0.0.1:4411/_design/s/a.html?nexus-bridge=1&v=1';
    const srcAReload = 'a\0http://127.0.0.1:4411/_design/s/a.html?nexus-bridge=1&v=2';

    // Switching between non-fit viewport presets never remounts ConceptFrame.
    expect(studioFrameMountKey('single', 'split', '1440', 'off', false, true, srcA)).toBe(
      studioFrameMountKey('single', 'split', '960', 'off', false, true, srcA),
    );
    expect(studioFrameMountKey('single', 'split', '960', 'off', false, false, srcA)).toBe(
      studioFrameMountKey('single', 'split', '375', 'off', false, false, srcA),
    );

    // Toggling grid never remounts when pinOverlay keeps .cframe-overlay-wrap mounted in fit mode, or in any preset mode.
    expect(studioFrameMountKey('single', 'split', 'fit', 'off', false, true, srcA)).toBe(
      studioFrameMountKey('single', 'split', 'fit', 'columns', false, true, srcA),
    );
    expect(studioFrameMountKey('single', 'split', '1440', 'off', false, false, srcA)).toBe(
      studioFrameMountKey('single', 'split', '1440', 'baseline', false, false, srcA),
    );

    // Toggling grid off <-> non-off in fit mode without pinOverlay DOES remount (.cframe <-> .cframe-overlay-wrap).
    expect(studioFrameMountKey('single', 'split', 'fit', 'off', false, false, srcA)).not.toBe(
      studioFrameMountKey('single', 'split', 'fit', 'columns', false, false, srcA),
    );

    // Switching fit <-> preset, mode, ldSub, swipe order, or src DOES change the mount key.
    expect(studioFrameMountKey('single', 'split', 'fit', 'off', false, true, srcA)).not.toBe(
      studioFrameMountKey('single', 'split', '1440', 'off', false, true, srcA),
    );
    expect(studioFrameMountKey('single', 'split', '1440', 'off', false, true, srcA)).not.toBe(
      studioFrameMountKey('side', 'split', '1440', 'off', false, true, srcA),
    );
    expect(studioFrameMountKey('light-dark', 'split', '1440', 'off', false, true, srcA)).not.toBe(
      studioFrameMountKey('light-dark', 'swipe', '1440', 'off', false, true, srcA),
    );
    expect(studioFrameMountKey('light-dark', 'swipe', '1440', 'off', true, true, srcA)).not.toBe(
      studioFrameMountKey('light-dark', 'swipe', '1440', 'off', false, true, srcA),
    );
    expect(studioFrameMountKey('single', 'split', '1440', 'off', false, true, srcA)).not.toBe(
      studioFrameMountKey('single', 'split', '1440', 'off', false, true, srcAReload),
    );

    // Swapped in side mode does not alter the mount key (side mode never flips panes via swapped).
    expect(studioFrameMountKey('side', 'split', '1440', 'off', false, true, srcA)).toBe(
      studioFrameMountKey('side', 'split', '1440', 'off', true, true, srcA),
    );
  });
});
