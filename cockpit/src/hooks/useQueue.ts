import { useCallback, useEffect, useRef, useState } from 'react';
import type { QueueItemInput, QueueState } from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import { isRepoChange, subscribeEvents } from '../api/events.ts';
import { queuesEqual, stageItem, unstageItem } from '../lib/queue.ts';

export interface QueueController {
  state: QueueState | null;
  draft: QueueItemInput[];
  dirty: boolean;
  saving: boolean;
  error: string | null;
  stage: (item: QueueItemInput) => void;
  unstage: (idOrTarget: string) => void;
  save: () => Promise<QueueState | null>;
  clear: () => Promise<void>;
}

/**
 * Permit-free Repo Change Queue state: fetches from GET /api/queue, tracks unsaved local staging, and saves via
 * token-checked POST /api/queue. Refreshes on SSE repo events whenever local edits are clean.
 */
export function useQueue(client: Client | null, build: string | null): QueueController {
  const [state, setState] = useState<QueueState | null>(null);
  const [draft, setDraft] = useState<QueueItemInput[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const dirtyRef = useRef(false);
  const lastBuildRef = useRef<string | null>(build);

  const savedItems: QueueItemInput[] = state?.queue.items ?? [];
  const dirty = !queuesEqual(draft, savedItems);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    const buildChanged = lastBuildRef.current !== build;
    lastBuildRef.current = build;
    client.getQueue(build).then(
      (res) => {
        if (cancelled) return;
        setState(res);
        setError(null);
        if (buildChanged || !dirtyRef.current) setDraft(res.queue.items);
      },
      (e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [client, build, tick]);

  useEffect(
    () =>
      client
        ? subscribeEvents(client, {
            change: (data) => {
              if (isRepoChange(data)) refresh();
            },
            open: refresh,
          })
        : () => {},
    [client, refresh],
  );

  const stage = useCallback((item: QueueItemInput) => {
    setDraft((prev) => stageItem(prev, item));
    setError(null);
  }, []);

  const unstage = useCallback((idOrTarget: string) => {
    setDraft((prev) => unstageItem(prev, idOrTarget));
    setError(null);
  }, []);

  const save = useCallback(async (): Promise<QueueState | null> => {
    if (!client) return null;
    setSaving(true);
    setError(null);
    try {
      const res = await client.saveQueue(draft, build);
      setState(res);
      setDraft(res.queue.items);
      return res;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setSaving(false);
    }
  }, [client, draft, build]);

  const clear = useCallback(async () => {
    if (!client) return;
    setSaving(true);
    setError(null);
    try {
      const res = await client.saveQueue([], build);
      setState(res);
      setDraft(res.queue.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }, [client, build]);

  return { state, draft, dirty, saving, error, stage, unstage, save, clear };
}
