import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { frameSandbox } from '../lib/frames.ts';
import type { Theme } from '../lib/prefs.ts';

/** Thumbnails are previews only: they load late and take no focus, and screen readers skip them. */
const THUMB = { loading: 'lazy', tabIndex: -1, 'aria-hidden': 'true' } as const;

interface ConceptFrameProps {
  src: string;
  title?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  thumb?: boolean | undefined;
  theme?: Theme | undefined;
}

/**
 * Every concept page the cockpit shows renders through this frame, which picks its sandbox from the page's origin
 * (see frameSandbox) and syncs the cockpit's light/dark theme via postMessage without leaking tokens or secrets.
 */
export function ConceptFrame({ src, title, className, style, thumb, theme }: ConceptFrameProps) {
  const ref = useRef<HTMLIFrameElement>(null);

  const sendTheme = useCallback(() => {
    if (thumb || !theme) return;
    // Target origin '*' is required so single-port opaque-origin frames (`origin: "null"`) receive theme updates;
    // payload carries solely the public `'light' | 'dark'` theme string.
    ref.current?.contentWindow?.postMessage({ type: 'nexus-theme', theme }, '*');
  }, [thumb, theme]);

  useEffect(() => {
    sendTheme();
  }, [sendTheme]);

  useEffect(() => {
    if (thumb || !theme) return;
    const onMessage = (e: MessageEvent<unknown>) => {
      if (e.source !== ref.current?.contentWindow) return;
      if (e.data && typeof e.data === 'object' && (e.data as { type?: unknown }).type === 'nexus-theme-ready') {
        sendTheme();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [thumb, theme, sendTheme]);

  return (
    <iframe
      ref={ref}
      src={src}
      title={title}
      className={className}
      style={style}
      sandbox={frameSandbox(src)}
      onLoad={sendTheme}
      {...(thumb ? THUMB : {})}
    />
  );
}
