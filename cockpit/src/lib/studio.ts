import type { DesignMeta } from '../../../core/types.ts';
import type { BridgeRuntimeError } from './feedback.ts';
import type { GridOverlayMode } from './frames.ts';

export interface ScrollCommand {
  y?: number | undefined;
  pct?: number | undefined;
  seq: number;
}

/** Normalized item passed into `<StudyFilmstrip />` and `<StudioStage />` for both build rounds and standalone studies. */
export interface StudioItem {
  id: string;
  label: string;
  path: string;
  src: string | null;
  rawUrl: string | null;
  thumbUrl: string | null;
  source?: string | undefined;
  meta?: DesignMeta | undefined;
  kept?: boolean | undefined;
  modified?: string | undefined;
}

export type FilmstripViewMode = 'strip' | 'list';

export type StudioStageMode = 'single' | 'side' | 'swipe' | 'light-dark' | 'matrix';
export type LightDarkSubMode = 'split' | 'swipe';
export type SyncPane = 'a' | 'b';

export interface ScopedScrollCommand {
  scope: string;
  itemId: string;
  cmd: ScrollCommand;
}

/**
 * Identifies the currently mounted frame configuration so stale scroll commands never replay onto
 * freshly mounted frames after mode, Light × Dark layout, viewport preset, grid wrapper, or swap changes.
 */
export function studioFrameScope(
  mode: StudioStageMode,
  ldSub: LightDarkSubMode,
  viewportId: string,
  grid: GridOverlayMode,
  swapped: boolean,
): string {
  return `${mode}:${ldSub}:${viewportId}:${grid === 'off' ? 'plain' : 'grid'}:${swapped ? 'swap' : 'std'}`;
}

/**
 * Identifies one pane's `<ConceptFrame />` mount lifecycle in `ViewportFrame` / `StudioStage`.
 * Unlike `studioFrameScope`, this stays stable across non-remounting preset switches (`1440` <-> `960` <-> `375`)
 * and `grid` toggles (in preset mode, or in `fit` mode when `hasPinOverlay` keeps `.cframe-overlay-wrap` mounted),
 * while changing whenever the frame remounts (`fit` <-> preset, mode/sub-mode, `swipe` swap, or `paneSig` / `src`).
 */
export function studioFrameMountKey(
  mode: StudioStageMode,
  ldSub: LightDarkSubMode,
  viewportId: string,
  grid: GridOverlayMode,
  swapped: boolean,
  hasPinOverlay: boolean,
  paneSig = '',
): string {
  const isFit = viewportId === 'fit';
  const vpKind = isFit ? 'fit' : 'preset';
  const fitWrapper = isFit && !hasPinOverlay ? (grid === 'off' ? 'plain' : 'grid') : 'stable';
  const swipeOrder = mode === 'swipe' || (mode === 'light-dark' && ldSub === 'swipe') ? (swapped ? 'swap' : 'std') : 'std';
  return `${mode}:${ldSub}:${vpKind}:${fitWrapper}:${swipeOrder}|${paneSig}`;
}

/** Returns the inner scroll command only when it targets both the active frame scope and item ID. */
export function scrollCommandFor(
  scoped: ScopedScrollCommand | null,
  scope: string,
  itemId: string,
): ScrollCommand | null {
  return scoped && scoped.scope === scope && scoped.itemId === itemId ? scoped.cmd : null;
}

export interface SyncScrollLock {
  leader: SyncPane | null;
  until: number;
}

export const SYNC_LOCK_MS = 120;

/** Filmstrip defaults to iframe-free list presentation when more than 4 items are present. */
export function defaultFilmstripMode(itemCount: number): FilmstripViewMode {
  return itemCount > 4 ? 'list' : 'strip';
}

/** Sync scroll defaults on for Light × Dark split (same page) and off for Side by side (different pages). */
export function defaultSyncScroll(mode: 'side' | 'light-dark'): boolean {
  return mode === 'light-dark';
}

/**
 * Resolves the two items shown in `Side by side` or `Swipe`:
 * 1. Returns `null` when fewer than 2 items exist.
 * 2. Preserves an explicit distinct manual pair while both IDs exist in `items`.
 * 3. Uses the 2 ticked items (in `items` order) when exactly 2 valid items are ticked.
 * 4. Otherwise pairs the selected item with the next item (wrapping to index 0).
 */
export function resolveComparePair(
  items: readonly StudioItem[],
  selectedId: string,
  ticked?: ReadonlySet<string>,
  manualPair?: readonly [string, string] | null,
): readonly [StudioItem, StudioItem] | null {
  if (items.length < 2) return null;
  if (manualPair && manualPair[0] !== manualPair[1]) {
    const first = items.find((item) => item.id === manualPair[0]);
    const second = items.find((item) => item.id === manualPair[1]);
    if (first && second) return [first, second];
  }
  if (ticked && ticked.size === 2) {
    const picked = items.filter((item) => ticked.has(item.id));
    const [a, b] = picked;
    if (picked.length === 2 && a && b) return [a, b];
  }
  const idx = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );
  const first = items[idx] ?? items[0];
  const second = items[(idx + 1) % items.length];
  return first && second && first.id !== second.id ? [first, second] : null;
}

/** Returns true for stage modes that support `<PinOverlay />` placement and scroll anchoring. */
export function isPinnableMode(mode: StudioStageMode): boolean {
  return mode === 'single' || mode === 'side' || mode === 'light-dark';
}

/** Matches `server/bridge.ts` cap: up to 25 captured errors plus 1 overflow notice. */
export const RUNTIME_ERROR_LIMIT = 26;

function runtimeErrorKey(err: BridgeRuntimeError): string {
  return `${err.kind}\0${err.message}\0${err.source ?? ''}\0${err.line ?? ''}\0${err.col ?? ''}`;
}

/** Appends a runtime error if not already present, deduplicating overflow notices and respecting `limit`. */
export function appendRuntimeError(
  list: readonly BridgeRuntimeError[],
  err: BridgeRuntimeError,
  limit = RUNTIME_ERROR_LIMIT,
): BridgeRuntimeError[] {
  if (list.length >= limit) return list as BridgeRuntimeError[];
  if (err.kind === 'overflow' && list.some((e) => e.kind === 'overflow')) {
    return list as BridgeRuntimeError[];
  }
  const key = runtimeErrorKey(err);
  if (list.some((e) => runtimeErrorKey(e) === key)) return list as BridgeRuntimeError[];
  return [...list, err];
}

/** Combines runtime errors across panes A and B without duplicating identical entries. */
export function combineRuntimeErrors(
  a: readonly BridgeRuntimeError[],
  b: readonly BridgeRuntimeError[],
  limit = RUNTIME_ERROR_LIMIT,
): BridgeRuntimeError[] {
  let out: BridgeRuntimeError[] = [];
  for (const err of a) out = appendRuntimeError(out, err, limit);
  for (const err of b) out = appendRuntimeError(out, err, limit);
  return out;
}

/**
 * Echo-loop guard for parent-side sync scroll: while one pane holds leadership inside the rolling
 * window (`lockMs`, default 120ms), scroll messages arriving from the follower pane are ignored.
 */
export function acceptSyncScroll(
  lock: SyncScrollLock,
  pane: SyncPane,
  now: number,
  lockMs = SYNC_LOCK_MS,
): { forward: boolean; next: SyncScrollLock } {
  if (lock.leader !== null && lock.leader !== pane && now < lock.until) {
    return { forward: false, next: lock };
  }
  return { forward: true, next: { leader: pane, until: now + lockMs } };
}
