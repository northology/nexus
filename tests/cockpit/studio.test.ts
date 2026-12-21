import { describe, expect, it } from 'vitest';
import {
  RUNTIME_ERROR_LIMIT,
  SYNC_LOCK_MS,
  acceptSyncScroll,
  appendRuntimeError,
  combineRuntimeErrors,
  defaultFilmstripMode,
  defaultSyncScroll,
  isPinnableMode,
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
