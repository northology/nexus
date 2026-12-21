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
  const refresh = useCallback(() => setTick((t) => t + 1), []);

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
        setRevision((r) => r + 1);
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
        open: refresh,
      }),
    [client, refresh],
  );

  return { studies, canon, problems, error, revision, refresh };
}
