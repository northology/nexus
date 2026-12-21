import { useCallback, useEffect, useState } from 'react';
import { formatHash, parseHash, type Route } from '../lib/route.ts';

export type Navigate = (route: Route, opts?: { replace?: boolean }) => void;

const LEGACY_CONCEPTS_RE = /^#\/?concepts(?:\/|\?|$)/;

function readNormalizedRoute(): Route {
  const raw = window.location.hash;
  const parsed = parseHash(raw);
  if (LEGACY_CONCEPTS_RE.test(raw)) {
    const normalized = formatHash(parsed);
    if (normalized !== raw) window.history.replaceState(null, '', normalized);
  }
  return parsed;
}

export function useRoute(): [Route, Navigate] {
  const [route, setRoute] = useState<Route>(readNormalizedRoute);
  useEffect(() => {
    const onChange = () => setRoute(readNormalizedRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback<Navigate>((next, opts) => {
    const hash = formatHash(next);
    if (opts?.replace) {
      window.history.replaceState(null, '', hash);
      setRoute(parseHash(hash));
    } else if (hash !== window.location.hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
  }, []);
  return [route, navigate];
}
