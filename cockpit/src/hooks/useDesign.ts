import { useCallback, useEffect, useRef, useState } from 'react';
import type { DesignCanon, DesignStudy } from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import { isDesignChange, subscribeEvents } from '../api/events.ts';

const EMPTY_CANON: DesignCanon = { product: null, design: null };

/** Standalone design studies under `.scratch/design/` and read-only repo canon, refreshed on design SSE events. */
export function useDesign(client: Client): {
  studies: DesignStudy[];
  canon: DesignCanon;
  problems: string[];
  error: string | null;
  revision: number;
  refresh: () => void;
} {
  const [studies, setStudies] = useState<DesignStudy[]>([]);
  const [canon, setCanon] = useState<DesignCanon>(EMPTY_CANON);
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [revision, setRevision] = useState(0);
  const failing = useRef(false);
  // `revision` tells the pin feedback to load again. A change event or a reconnect asks for that outright; the page's
  // first load doesn't, and the read that follows the stream's first connection does only if it found something new.
  const changed = useRef(false);
  const connected = useRef(false);
  const last = useRef<string | null>(null);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const refresh = useCallback(() => {
    changed.current = true;
    reload();
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    client.design().then(
      (res) => {
        if (cancelled) return;
        failing.current = false;
        setStudies(res.studies);
        setCanon(res.canon);
        setProblems(res.problems);
        setError(null);
        const text = JSON.stringify(res);
        if (changed.current || (last.current !== null && last.current !== text)) setRevision((r) => r + 1);
        changed.current = false;
        last.current = text;
      },
      (e: unknown) => {
        if (cancelled) return;
        failing.current = true;
        setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [client, tick]);

  useEffect(
    () =>
      subscribeEvents(client, {
        change: (data) => {
          if (isDesignChange(data) || failing.current) refresh();
        },
        open: () => {
          if (connected.current) refresh();
          else reload();
          connected.current = true;
        },
      }),
    [client, refresh, reload],
  );

  return { studies, canon, problems, error, revision, refresh };
}
