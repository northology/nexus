import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import type { BridgeRuntimeError, BridgeTelemetryInfo } from '../lib/feedback.ts';
import { frameSandbox } from '../lib/frames.ts';
import type { Theme } from '../lib/prefs.ts';
import type { ScrollCommand } from '../lib/studio.ts';

export type { BridgeRuntimeError, BridgeTelemetryInfo, ScrollCommand };

/** Thumbnails are previews only: they load late and take no focus, and screen readers skip them. */
const THUMB = { loading: 'lazy', tabIndex: -1, 'aria-hidden': 'true' } as const;

const RUNTIME_ERROR_KINDS = new Set<BridgeRuntimeError['kind']>(['js', 'resource', 'rejection', 'console', 'overflow']);

export interface BridgeReadyInfo {
  scrollY: number;
  maxScroll: number;
  docH: number;
}

export interface BridgeScrollInfo {
  scrollY: number;
  maxScroll: number;
  pct: number;
}

export interface ConceptFrameProps {
  src: string;
  title?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  thumb?: boolean | undefined;
  theme?: Theme | undefined;
  onBridgeReady?: ((info: BridgeReadyInfo) => void) | undefined;
  onScroll?: ((info: BridgeScrollInfo) => void) | undefined;
  onEscape?: (() => void) | undefined;
  onTelemetry?: ((info: BridgeTelemetryInfo) => void) | undefined;
  onRuntimeError?: ((err: BridgeRuntimeError) => void) | undefined;
  onThemeReady?: (() => void) | undefined;
  scrollCommand?: ScrollCommand | null | undefined;
}

function finiteNum(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isRuntimeErrorKind(value: unknown): value is BridgeRuntimeError['kind'] {
  return typeof value === 'string' && RUNTIME_ERROR_KINDS.has(value as BridgeRuntimeError['kind']);
}

/**
 * Every concept page the cockpit shows renders through this frame, which picks its sandbox from the page's origin
 * (see frameSandbox), syncs the cockpit's light/dark theme via postMessage, and forwards opt-in studio bridge events
 * strictly from this iframe's own contentWindow without leaking tokens or secrets.
 */
export function ConceptFrame({
  src,
  title,
  className,
  style,
  thumb,
  theme,
  onBridgeReady,
  onScroll,
  onEscape,
  onTelemetry,
  onRuntimeError,
  onThemeReady,
  scrollCommand,
}: ConceptFrameProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const callbacksRef = useRef({ onBridgeReady, onScroll, onEscape, onTelemetry, onRuntimeError, onThemeReady });
  callbacksRef.current = { onBridgeReady, onScroll, onEscape, onTelemetry, onRuntimeError, onThemeReady };
  const lastSeqRef = useRef<number | null>(null);

  useEffect(() => {
    lastSeqRef.current = null;
  }, [src]);

  const sendTheme = useCallback(() => {
    if (thumb || !theme) return;
    // Target origin '*' is required so single-port opaque-origin frames (`origin: "null"`) receive theme updates;
    // payload carries solely the public `'light' | 'dark'` theme string.
    ref.current?.contentWindow?.postMessage({ type: 'nexus-theme', theme }, '*');
  }, [thumb, theme]);

  useEffect(() => {
    sendTheme();
  }, [sendTheme]);

  const listen =
    !thumb && Boolean(theme || onBridgeReady || onScroll || onEscape || onTelemetry || onRuntimeError || onThemeReady);

  useEffect(() => {
    if (!listen) return;
    const onMessage = (e: MessageEvent<unknown>) => {
      const win = ref.current?.contentWindow;
      if (!win || e.source !== win) return;
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      const msg = d as Record<string, unknown>;
      const type = msg['type'];
      if (type === 'nexus-theme-ready') {
        sendTheme();
        callbacksRef.current.onThemeReady?.();
      } else if (type === 'nexus-bridge-ready') {
        sendTheme();
        callbacksRef.current.onBridgeReady?.({
          scrollY: finiteNum(msg['scrollY']),
          maxScroll: finiteNum(msg['maxScroll']),
          docH: finiteNum(msg['docH']),
        });
      } else if (type === 'nexus-scroll') {
        const scrollY = finiteNum(msg['scrollY']);
        const maxScroll = finiteNum(msg['maxScroll']);
        const pct = typeof msg['pct'] === 'number' && Number.isFinite(msg['pct']) ? msg['pct'] : maxScroll > 0 ? scrollY / maxScroll : 0;
        callbacksRef.current.onScroll?.({ scrollY, maxScroll, pct });
      } else if (type === 'nexus-escape') {
        callbacksRef.current.onEscape?.();
      } else if (type === 'nexus-telemetry') {
        const fontFamily = msg['fontFamily'];
        const fontSize = msg['fontSize'];
        const bg = msg['bg'];
        const bgHex = msg['bgHex'];
        if (
          typeof fontFamily === 'string' &&
          typeof fontSize === 'string' &&
          typeof bg === 'string' &&
          (bgHex === null || bgHex === undefined || typeof bgHex === 'string')
        ) {
          callbacksRef.current.onTelemetry?.({
            fontFamily,
            fontSize,
            bg,
            bgHex: typeof bgHex === 'string' ? bgHex : null,
          });
        }
      } else if (type === 'nexus-runtime-error') {
        const kind = msg['kind'];
        const message = msg['message'];
        if (isRuntimeErrorKind(kind) && typeof message === 'string') {
          const err: BridgeRuntimeError = { kind, message };
          if (typeof msg['source'] === 'string' && msg['source']) err.source = msg['source'];
          if (typeof msg['line'] === 'number' && Number.isFinite(msg['line'])) err.line = msg['line'];
          if (typeof msg['col'] === 'number' && Number.isFinite(msg['col'])) err.col = msg['col'];
          callbacksRef.current.onRuntimeError?.(err);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [listen, sendTheme]);

  useEffect(() => {
    if (thumb || !scrollCommand) return;
    if (lastSeqRef.current === scrollCommand.seq) return;
    const win = ref.current?.contentWindow;
    if (!win) return;
    lastSeqRef.current = scrollCommand.seq;
    const payload: { type: 'nexus-scroll-to'; y?: number; pct?: number } = { type: 'nexus-scroll-to' };
    if (scrollCommand.y !== undefined && Number.isFinite(scrollCommand.y)) payload.y = scrollCommand.y;
    if (scrollCommand.pct !== undefined && Number.isFinite(scrollCommand.pct)) payload.pct = scrollCommand.pct;
    if (payload.y === undefined && payload.pct === undefined) return;
    win.postMessage(payload, '*');
  }, [thumb, scrollCommand]);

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
