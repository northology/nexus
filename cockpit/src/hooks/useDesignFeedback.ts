import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { DesignPin, DesignPinInput } from '../../../core/types.ts';
import type { Client } from '../api/client.ts';

export interface FeedbackStoreState {
  pins: DesignPin[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export interface DesignFeedbackController extends FeedbackStoreState {
  addPin: (input: DesignPinInput) => Promise<boolean>;
  toggleResolve: (id: string) => Promise<boolean>;
  deletePin: (id: string) => Promise<boolean>;
  clearResolved: () => Promise<boolean>;
  clearAll: () => Promise<boolean>;
}

export interface FeedbackStore {
  getState: () => FeedbackStoreState;
  getSlug: () => string | null;
  subscribe: (listener: () => void) => () => void;
  load: (slug: string | null) => () => void;
  addPin: (slug: string | null, input: DesignPinInput) => Promise<boolean>;
  toggleResolve: (slug: string | null, id: string) => Promise<boolean>;
  deletePin: (slug: string | null, id: string) => Promise<boolean>;
  clearResolved: (slug: string | null) => Promise<boolean>;
  clearAll: (slug: string | null) => Promise<boolean>;
}

const EMPTY_IDLE_STATE: FeedbackStoreState = { pins: [], loading: false, saving: false, error: null };
const EMPTY_LOADING_STATE: FeedbackStoreState = { pins: [], loading: true, saving: false, error: null };

/**
 * Pure state/sequence store backing `useDesignFeedback`:
 * - Immediately clears pins, error, and saving state on slug changes (never leaking study A into study B,
 *   while preserving pins during revision-only SSE refreshes on the same slug).
 * - Guards against stale `GET` responses overwriting newer `POST` results (whether the `GET` began before
 *   or while a `POST` was in flight) and ignores prior-slug `POST` completions after switching studies.
 * - Serializes overlapping `POST` mutations per study epoch so each evaluates `buildNext` against the
 *   prior settled `state.pins`, and abandons queued saves when switching studies.
 */
export function createFeedbackStore(client: Client): FeedbackStore {
  let state: FeedbackStoreState = EMPTY_IDLE_STATE;
  let activeSlug: string | null = null;
  let slugEpoch = 0;
  let seq = 0;
  let saveSeq = 0;
  let inFlightSaves = 0;
  let saveTail: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const emit = (next: FeedbackStoreState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const resetToSlug = (nextSlug: string | null, loading: boolean) => {
    activeSlug = nextSlug;
    slugEpoch += 1;
    seq += 1;
    saveSeq = 0;
    inFlightSaves = 0;
    saveTail = null;
    emit(nextSlug === null ? EMPTY_IDLE_STATE : { pins: [], loading, saving: false, error: null });
  };

  const load = (slug: string | null): (() => void) => {
    if (slug === null) {
      if (activeSlug !== null || state !== EMPTY_IDLE_STATE) resetToSlug(null, false);
      return () => {};
    }
    if (slug !== activeSlug) {
      resetToSlug(slug, true);
    } else {
      emit({ ...state, loading: true });
    }
    let cancelled = false;
    const reqSlug = slug;
    const reqEpoch = slugEpoch;
    const reqSeq = ++seq;
    const startedWhileSaving = inFlightSaves > 0;

    client.getDesignFeedback(reqSlug).then(
      (res) => {
        if (cancelled || reqSlug !== activeSlug || reqEpoch !== slugEpoch) return;
        if (startedWhileSaving || inFlightSaves > 0 || reqSeq !== seq) {
          if (reqSeq === seq && state.loading) emit({ ...state, loading: false });
          return;
        }
        emit({ ...state, pins: res.pins, error: null, loading: false });
      },
      (e: unknown) => {
        if (cancelled || reqSlug !== activeSlug || reqEpoch !== slugEpoch) return;
        if (startedWhileSaving || inFlightSaves > 0 || reqSeq !== seq) {
          if (reqSeq === seq && state.loading) emit({ ...state, loading: false });
          return;
        }
        emit({ ...state, error: e instanceof Error ? e.message : String(e), loading: false });
      },
    );

    return () => {
      cancelled = true;
    };
  };

  const persist = (targetSlug: string | null, buildNext: (current: readonly DesignPin[]) => DesignPinInput[]): Promise<boolean> => {
    if (!targetSlug) return Promise.resolve(false);
    if (targetSlug !== activeSlug) resetToSlug(targetSlug, false);
    const targetEpoch = slugEpoch;
    seq += 1;
    const mySaveSeq = ++saveSeq;
    inFlightSaves += 1;
    const prevSave = saveTail;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    saveTail = gate;
    emit({ ...state, saving: true, error: null });

    const execute = async (): Promise<boolean> => {
      try {
        if (prevSave) await prevSave;
        if (targetSlug !== activeSlug || targetEpoch !== slugEpoch) return false;
        const next = buildNext(state.pins);
        const res = await client.saveDesignFeedback(targetSlug, next);
        if (targetSlug === activeSlug && targetEpoch === slugEpoch) {
          // The list now matches the server, so an error from a save queued before this one no longer describes it.
          emit({ ...state, pins: res.pins, error: null, loading: false });
        }
        return true;
      } catch (e) {
        if (targetSlug === activeSlug && targetEpoch === slugEpoch) {
          emit({
            ...state,
            error: e instanceof Error ? e.message : String(e),
            ...(mySaveSeq === saveSeq ? { loading: false } : {}),
          });
        }
        return false;
      } finally {
        if (targetSlug === activeSlug && targetEpoch === slugEpoch) {
          inFlightSaves = Math.max(0, inFlightSaves - 1);
          if (saveTail === gate) saveTail = null;
          emit({ ...state, saving: inFlightSaves > 0 });
        }
        release();
      }
    };

    return execute();
  };

  return {
    getState: () => state,
    getSlug: () => activeSlug,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load,
    addPin: (slug, input) => persist(slug, (pins) => [...pins, input]),
    toggleResolve: (slug, id) =>
      persist(slug, (pins) =>
        pins.map((pin) => {
          if (pin.id !== id) return pin;
          if (pin.resolved === true) {
            const { resolved: _, ...reopened } = pin;
            return reopened;
          }
          return { ...pin, resolved: true };
        }),
      ),
    deletePin: (slug, id) => persist(slug, (pins) => pins.filter((pin) => pin.id !== id)),
    clearResolved: (slug) => persist(slug, (pins) => pins.filter((pin) => pin.resolved !== true)),
    clearAll: (slug) => persist(slug, () => []),
  };
}

/**
 * Permit-free standalone study feedback controller: reads `GET /api/design/:slug/feedback`,
 * refreshes whenever `useDesign` increments `revision` (SSE updates), and persists via CSRF-checked POST.
 */
export function useDesignFeedback(client: Client, slug: string | null, revision: number): DesignFeedbackController {
  const store = useMemo(() => createFeedbackStore(client), [client]);
  const raw = useSyncExternalStore(store.subscribe, store.getState);
  const state = slug === null ? EMPTY_IDLE_STATE : store.getSlug() === slug ? raw : EMPTY_LOADING_STATE;

  useEffect(() => store.load(slug), [store, slug, revision]);

  const addPin = useCallback((input: DesignPinInput) => store.addPin(slug, input), [store, slug]);
  const toggleResolve = useCallback((id: string) => store.toggleResolve(slug, id), [store, slug]);
  const deletePin = useCallback((id: string) => store.deletePin(slug, id), [store, slug]);
  const clearResolved = useCallback(() => store.clearResolved(slug), [store, slug]);
  const clearAll = useCallback(() => store.clearAll(slug), [store, slug]);

  return { ...state, addPin, toggleResolve, deletePin, clearResolved, clearAll };
}
