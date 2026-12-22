import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type JSX, type RefObject } from 'react';
import type { DesignMediaKind, DesignMeta, DesignViewportPreset } from '../../../core/types.ts';
import {
  BUILT_IN_PRESETS,
  CVD_LABELS,
  CVD_MATRICES,
  CVD_MODES,
  GRID_OVERLAY_LABELS,
  GRID_OVERLAY_MODES,
  MATRIX_VIEWPORTS,
  PRIMARY_VIEWPORTS,
  cvdFilterId,
  cvdFilterStyle,
  mergeViewportPresets,
  resolveViewportSpec,
  viewportKey,
  type CvdMode,
  type GridOverlayMode,
  type ResolvedViewportPreset,
  type ViewportSpec,
} from '../lib/frames.ts';
import type { BridgeRuntimeError, BridgeTelemetryInfo } from '../lib/feedback.ts';
import type { Theme } from '../lib/prefs.ts';
import { ConceptFrame, type BridgeReadyInfo, type BridgeScrollInfo, type ScrollCommand } from './ConceptFrame.tsx';
import { PinOverlay, type PinOverlayProps } from './PinOverlay.tsx';

export type ViewportPinOverlayProps = Omit<PinOverlayProps, 'scale'>;

export {
  BUILT_IN_PRESETS,
  CVD_LABELS,
  CVD_MODES,
  GRID_OVERLAY_LABELS,
  GRID_OVERLAY_MODES,
  MATRIX_VIEWPORTS,
  PRIMARY_VIEWPORTS,
  cvdFilterId,
  cvdFilterStyle,
  mergeViewportPresets,
  resolveViewportSpec,
  viewportKey,
  type CvdMode,
  type GridOverlayMode,
  type ResolvedViewportPreset,
  type ViewportSpec,
};

export type ViewportMode = 'fit' | '1440' | '960' | '375';
export type StudyThemeMode = 'auto' | Theme;

export const VIEWPORT_PRESETS: Record<Exclude<ViewportMode, 'fit'>, { w: number; h: number }> = {
  '1440': { w: 1440, h: 900 },
  '960': { w: 960, h: 800 },
  '375': { w: 375, h: 812 },
};

const MODES: readonly ViewportMode[] = ['fit', '1440', '960', '375'];

function useContainerWidth(ref: RefObject<HTMLElement | null>, active: boolean): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, active]);
  return width;
}

/**
 * Hidden zero-box SVG filter bank carrying Machado (2009) CVD matrices and ITU-R BT.709 greyscale.
 * Positioned off-flow at `0×0` (never `display: none`) so `filter: url(#nexus-cvd-...)` resolves reliably.
 */
export function CvdFilterDefs() {
  return (
    <svg className="cvd-defs" aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(CVD_MATRICES) as Exclude<CvdMode, 'normal'>[]).map((mode) => (
          <filter key={mode} id={cvdFilterId(mode)} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={CVD_MATRICES[mode]} />
          </filter>
        ))}
      </defs>
    </svg>
  );
}

/**
 * Pure-CSS pointer-events-none alignment overlay. When virtual `width`/`height` are passed, renders a twin virtual box
 * scaled 1:1 with `<ConceptFrame>` inside `.vstage` or `.cswipe`; in `fit` mode covers the container directly.
 */
export function AlignmentOverlay({
  mode,
  width,
  height,
  scale = 1,
}: {
  mode: GridOverlayMode;
  width?: number | undefined;
  height?: number | undefined;
  scale?: number | undefined;
}) {
  if (mode === 'off') return null;
  const virtual = width !== undefined && height !== undefined;
  const cols = virtual && width <= 640 ? 4 : 12;
  const style: CSSProperties | undefined = virtual
    ? { width: `${width}px`, height: `${height}px`, transform: `scale(${scale})` }
    : undefined;

  return (
    <div
      className="align-overlay"
      data-grid={mode}
      data-virtual={virtual ? 'true' : undefined}
      data-cols={mode === 'columns' ? String(cols) : undefined}
      style={style}
      aria-hidden="true"
    >
      {mode === 'columns' && Array.from({ length: cols }, (_, i) => <span key={i} className="align-col" />)}
      {mode === 'safe' && (
        <>
          <span className="align-safe-box" />
          <span className="align-safe-cross" />
        </>
      )}
    </div>
  );
}

interface CommonViewportBarProps {
  presets?: readonly DesignViewportPreset[] | undefined;
  rawUrl?: string | null;
  studyTheme?: StudyThemeMode | undefined;
  onStudyTheme?: ((t: StudyThemeMode) => void) | undefined;
}

export function ViewportBar(
  props: CommonViewportBarProps & {
    viewport: ViewportMode;
    onViewport: (v: ViewportMode) => void;
    onPreset?: ((preset: ResolvedViewportPreset) => void) | undefined;
  },
): JSX.Element;
export function ViewportBar(
  props: CommonViewportBarProps & {
    viewport: ViewportSpec;
    onViewport: (v: ViewportSpec) => void;
  },
): JSX.Element;
export function ViewportBar({
  viewport,
  onViewport,
  onPreset,
  presets,
  rawUrl,
  studyTheme,
  onStudyTheme,
}: CommonViewportBarProps & {
  viewport: ViewportMode | ViewportSpec;
  onViewport: ((v: ViewportMode) => void) | ((v: ViewportSpec) => void);
  onPreset?: ((preset: ResolvedViewportPreset) => void) | undefined;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const extraPresets = mergeViewportPresets(presets);
  const builtInCount = BUILT_IN_PRESETS.length;
  const activeKey = viewportKey(viewport);
  const activeExtra = extraPresets.find((p) => p.id === activeKey) ?? null;
  const activeExtraIdxRef = useRef(0);
  activeExtraIdxRef.current = Math.max(0, extraPresets.findIndex((p) => p.id === activeKey));

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onWindowBlur = () => {
      setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    itemRefs.current[activeExtraIdxRef.current]?.focus();
  }, [menuOpen]);

  const pickMode = (mode: ViewportMode) => {
    (onViewport as (v: ViewportMode) => void)(mode);
    setMenuOpen(false);
  };

  const pickExtra = (preset: ResolvedViewportPreset) => {
    if (onPreset) onPreset(preset);
    else (onViewport as (v: ViewportSpec) => void)(preset);
    setMenuOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    if (items.length === 0) return;
    const cur = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(cur + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(cur - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div className="vbar-group">
      <div className="cmodes vbar-modes" role="group" aria-label="Viewport width">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={activeKey === m} onClick={() => pickMode(m)}>
            {m === 'fit' ? 'Fit' : m}
          </button>
        ))}
        <div
          className="preset-menu-wrap"
          ref={menuWrapRef}
          onBlur={(e) => {
            if (!menuWrapRef.current?.contains(e.relatedTarget as Node | null)) {
              setMenuOpen(false);
            }
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            className="preset-trigger"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            data-active={activeExtra !== null || undefined}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {activeExtra ? `${activeExtra.label} ▾` : 'More ▾'}
          </button>
          {menuOpen && (
            <div
              className="preset-menu"
              role="menu"
              aria-label="More viewport presets"
              onMouseDown={(e) => e.preventDefault()}
              onKeyDown={onMenuKeyDown}
            >
              {extraPresets.map((p, i) => (
                <Fragment key={p.id}>
                  {i === builtInCount && <div className="preset-sep" role="separator" />}
                  <button
                    ref={(el) => {
                      itemRefs.current[i] = el;
                    }}
                    type="button"
                    role="menuitemradio"
                    aria-checked={activeKey === p.id}
                    className="preset-item"
                    onClick={() => pickExtra(p)}
                  >
                    <span className="preset-label">{p.label}</span>
                    <span className="preset-dims mono">
                      {p.w}×{p.h}
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
      {studyTheme && onStudyTheme && (
        <div className="cmodes" role="group" aria-label="Study theme">
          {(['auto', 'light', 'dark'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={studyTheme === t} onClick={() => onStudyTheme(t)}>
              {t === 'auto' ? 'Auto' : t === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      )}
      {rawUrl && (
        <a className="btn ghost small" href={rawUrl} target="_blank" rel="noopener noreferrer">
          Open raw ↗
        </a>
      )}
    </div>
  );
}

/**
 * Renders one preview frame:
 * - For HTML (`media === 'html'` or omitted): in `'fit'` mode with no overlay, returns `<ConceptFrame className="cframe" />`
 *   directly with zero wrapper DOM node so `.cview > .cframe` and `useFrameFit` (`--cframe-avail`) keep exact 16:10 behavior.
 *   In a preset mode (`1440 | 960 | 375`, built-in, or custom), scales the true virtual viewport and optional alignment
 *   overlay cleanly into the available container width, hosting `<PinOverlay />` at unscaled visual pixels.
 * - For raster images (`media === 'image'`): never mounts `<ConceptFrame>`; wraps tightly at natural aspect in `'fit'` mode
 *   (`.cframe-img-wrap`) and renders a top-aligned full-width scrollable `.vframe-img-scroll` frame in virtual presets.
 */
export function ViewportFrame({
  src,
  title,
  viewport,
  presets,
  media = 'html',
  theme,
  grid = 'off',
  onBridgeReady,
  onScroll,
  onEscape,
  onTelemetry,
  onRuntimeError,
  onThemeReady,
  scrollCommand,
  pinOverlay,
}: {
  src: string;
  title: string;
  viewport: ViewportMode | ViewportSpec;
  presets?: readonly DesignViewportPreset[] | undefined;
  media?: DesignMediaKind | undefined;
  theme?: Theme | undefined;
  grid?: GridOverlayMode | undefined;
  onBridgeReady?: ((info: BridgeReadyInfo) => void) | undefined;
  onScroll?: ((info: BridgeScrollInfo) => void) | undefined;
  onEscape?: (() => void) | undefined;
  onTelemetry?: ((info: BridgeTelemetryInfo) => void) | undefined;
  onRuntimeError?: ((err: BridgeRuntimeError) => void) | undefined;
  onThemeReady?: (() => void) | undefined;
  scrollCommand?: ScrollCommand | null | undefined;
  pinOverlay?: ViewportPinOverlayProps | undefined;
}) {
  const spec = resolveViewportSpec(viewport, presets);
  const isImage = media === 'image';
  const isPreset = spec !== 'fit';
  const wrapRef = useRef<HTMLDivElement>(null);
  const imgScrollRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const lastScrollSeqRef = useRef<number | null>(null);
  const scrollCallbacksRef = useRef({ onBridgeReady, onScroll });
  scrollCallbacksRef.current = { onBridgeReady, onScroll };
  const avail = useContainerWidth(wrapRef, isPreset);

  const reportImgScroll = (el: HTMLDivElement, ready: boolean) => {
    const scrollY = Math.round(el.scrollTop);
    const docH = Math.round(el.scrollHeight);
    const viewH = Math.round(el.clientHeight);
    const maxScroll = Math.max(0, docH - viewH);
    if (ready) {
      scrollCallbacksRef.current.onBridgeReady?.({ scrollY, maxScroll, docH });
      return;
    }
    const pct = maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
    scrollCallbacksRef.current.onScroll?.({ scrollY, maxScroll, pct });
  };

  useEffect(() => {
    lastScrollSeqRef.current = null;
  }, [src, isImage, isPreset]);

  const presetW = spec === 'fit' ? 0 : spec.w;
  const presetH = spec === 'fit' ? 0 : spec.h;

  useEffect(() => {
    if (!isImage || !isPreset) return;
    const img = imgRef.current;
    const scroller = imgScrollRef.current;
    if (img && img.complete && img.naturalWidth > 0 && scroller) {
      reportImgScroll(scroller, true);
    }
  }, [isImage, isPreset, presetW, presetH, src]);

  useEffect(() => {
    if (!isImage || !isPreset || !scrollCommand) return;
    if (lastScrollSeqRef.current === scrollCommand.seq) return;
    const el = imgScrollRef.current;
    if (!el) return;
    lastScrollSeqRef.current = scrollCommand.seq;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    let top: number | undefined;
    if (scrollCommand.y !== undefined && Number.isFinite(scrollCommand.y)) {
      top = Math.max(0, Math.min(maxScroll, scrollCommand.y));
    } else if (scrollCommand.pct !== undefined && Number.isFinite(scrollCommand.pct)) {
      top = Math.max(0, Math.min(1, scrollCommand.pct)) * maxScroll;
    }
    if (top === undefined) return;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ top });
    } else {
      el.scrollTop = top;
    }
  }, [isImage, isPreset, scrollCommand]);

  if (isImage) {
    if (spec === 'fit') {
      return (
        <div className="cframe-overlay-wrap cframe-img-wrap">
          <img className="cframe-img" src={src} alt={title} draggable={false} />
          <AlignmentOverlay mode={grid} />
          {pinOverlay && <PinOverlay {...pinOverlay} media="image" scale={1} />}
        </div>
      );
    }

    const scale = avail > 0 ? Math.min(1, avail / spec.w) : 1;
    const scaledW = Math.round(spec.w * scale);
    const scaledH = Math.round(spec.h * scale);

    return (
      <div className="vstage-wrap" ref={wrapRef}>
        <div
          className="vstage"
          data-scaled="true"
          data-viewport={spec.id}
          style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        >
          <div
            ref={imgScrollRef}
            className="vframe vframe-img-scroll"
            style={{ width: `${spec.w}px`, height: `${spec.h}px`, transform: `scale(${scale})` }}
            onScroll={(e) => reportImgScroll(e.currentTarget, false)}
          >
            <img
              ref={imgRef}
              className="vframe-img"
              src={src}
              alt={title}
              draggable={false}
              onLoad={() => {
                if (imgScrollRef.current) reportImgScroll(imgScrollRef.current, true);
              }}
            />
          </div>
          <AlignmentOverlay mode={grid} width={spec.w} height={spec.h} scale={scale} />
          {pinOverlay && <PinOverlay {...pinOverlay} media="image" scale={scale} />}
        </div>
        {scale < 1 && (
          <span className="vscale mono">
            {spec.w}×{spec.h} · {Math.round(scale * 100)}%
          </span>
        )}
      </div>
    );
  }

  if (spec === 'fit') {
    const frame = (
      <ConceptFrame
        className="cframe"
        title={title}
        src={src}
        theme={theme}
        onBridgeReady={onBridgeReady}
        onScroll={onScroll}
        onEscape={onEscape}
        onTelemetry={onTelemetry}
        onRuntimeError={onRuntimeError}
        onThemeReady={onThemeReady}
        scrollCommand={scrollCommand}
      />
    );
    if (grid === 'off' && !pinOverlay) return frame;
    return (
      <div className="cframe-overlay-wrap">
        {frame}
        <AlignmentOverlay mode={grid} />
        {pinOverlay && <PinOverlay {...pinOverlay} scale={1} />}
      </div>
    );
  }

  const scale = avail > 0 ? Math.min(1, avail / spec.w) : 1;
  const scaledW = Math.round(spec.w * scale);
  const scaledH = Math.round(spec.h * scale);

  return (
    <div className="vstage-wrap" ref={wrapRef}>
      <div className="vstage" data-scaled="true" data-viewport={spec.id} style={{ width: `${scaledW}px`, height: `${scaledH}px` }}>
        <ConceptFrame
          className="vframe"
          title={title}
          src={src}
          theme={theme}
          style={{ width: `${spec.w}px`, height: `${spec.h}px`, transform: `scale(${scale})` }}
          onBridgeReady={onBridgeReady}
          onScroll={onScroll}
          onEscape={onEscape}
          onTelemetry={onTelemetry}
          onRuntimeError={onRuntimeError}
          onThemeReady={onThemeReady}
          scrollCommand={scrollCommand}
        />
        <AlignmentOverlay mode={grid} width={spec.w} height={spec.h} scale={scale} />
        {pinOverlay && <PinOverlay {...pinOverlay} scale={scale} />}
      </div>
      {scale < 1 && (
        <span className="vscale mono">
          {spec.w}×{spec.h} · {Math.round(scale * 100)}%
        </span>
      )}
    </div>
  );
}

function MatrixTile({
  preset,
  src,
  title,
  theme,
  grid,
  onBridgeReady,
  onEscape,
  scrollCommand,
}: {
  preset: ResolvedViewportPreset;
  src: string;
  title: string;
  theme?: Theme | undefined;
  grid: GridOverlayMode;
  onBridgeReady?: ((info: BridgeReadyInfo) => void) | undefined;
  onEscape?: (() => void) | undefined;
  scrollCommand?: ScrollCommand | null | undefined;
}) {
  const tileRef = useRef<HTMLElement>(null);
  const avail = useContainerWidth(tileRef, true);
  const scale = avail > 0 ? Math.min(1, avail / preset.w) : 1;
  const scaledW = avail > 0 ? Math.max(1, Math.min(Math.floor(avail), Math.round(preset.w * scale))) : preset.w;
  const scaledH = Math.max(1, Math.round(preset.h * scale));

  return (
    <figure className="matrix-tile" data-viewport={preset.id} ref={tileRef}>
      <div className="vstage" data-scaled="true" data-viewport={preset.id} style={{ width: `${scaledW}px`, height: `${scaledH}px` }}>
        <ConceptFrame
          className="vframe"
          title={`${title} (${preset.w}×${preset.h})`}
          src={src}
          theme={theme}
          style={{ width: `${preset.w}px`, height: `${preset.h}px`, transform: `scale(${scale})` }}
          onBridgeReady={onBridgeReady}
          onEscape={onEscape}
          scrollCommand={scrollCommand}
        />
        <AlignmentOverlay mode={grid} width={preset.w} height={preset.h} scale={scale} />
      </div>
      <figcaption className="matrix-cap mono">
        {preset.w}×{preset.h} · {Math.round(scale * 100)}%
      </figcaption>
    </figure>
  );
}

/**
 * Proportionally weighted Responsive Matrix (`1440`, `960`, `375`): 3 columns (`1.44fr 0.96fr 0.375fr`) at >=1600px
 * or in Full view, `1440` spanning row 1 over `960 + 375` below 1600px, and stacked cleanly at <=768px.
 */
export function ResponsiveMatrix({
  src,
  title,
  theme,
  grid = 'off',
  full,
  onBridgeReady,
  onEscape,
  scrollCommand,
}: {
  src: string;
  title: string;
  theme?: Theme | undefined;
  grid?: GridOverlayMode | undefined;
  full?: boolean | undefined;
  onBridgeReady?: ((info: BridgeReadyInfo) => void) | undefined;
  onEscape?: (() => void) | undefined;
  scrollCommand?: ScrollCommand | null | undefined;
}) {
  return (
    <div className="matrix-grid" data-full={full ? 'true' : undefined}>
      {MATRIX_VIEWPORTS.map((preset, i) => (
        <MatrixTile
          key={preset.id}
          preset={preset}
          src={src}
          title={title}
          theme={theme}
          grid={grid}
          onBridgeReady={i === 0 ? onBridgeReady : undefined}
          onEscape={onEscape}
          scrollCommand={scrollCommand}
        />
      ))}
    </div>
  );
}

export interface SwipeItem {
  label: string;
  source?: string | undefined;
  src: string | null;
  rawUrl?: string | null;
  missing?: string;
  theme?: Theme | undefined;
  media?: DesignMediaKind | undefined;
}

/**
 * Shared Swipe comparator for both standalone studies and active-build rounds. Supports per-layer `theme`
 * (for Light × Dark swipe), Swap A/B, optional alignment overlays, and exact virtual viewport scaling.
 */
export function SwipeStage({
  first,
  second,
  viewport,
  presets,
  theme,
  grid = 'off',
  reveal,
  onReveal,
  swapped,
  onSwap,
  onBridgeReady,
  onScroll,
  onEscape,
  scrollCommand,
}: {
  first: SwipeItem;
  second: SwipeItem;
  viewport: ViewportMode | ViewportSpec;
  presets?: readonly DesignViewportPreset[] | undefined;
  theme?: Theme | undefined;
  grid?: GridOverlayMode | undefined;
  reveal: number;
  onReveal: (n: number) => void;
  swapped: boolean;
  onSwap: () => void;
  onBridgeReady?: ((info: BridgeReadyInfo) => void) | undefined;
  onScroll?: ((info: BridgeScrollInfo) => void) | undefined;
  onEscape?: (() => void) | undefined;
  scrollCommand?: ScrollCommand | null | undefined;
}) {
  const spec = resolveViewportSpec(viewport, presets);
  const wrapRef = useRef<HTMLDivElement>(null);
  const avail = useContainerWidth(wrapRef, spec !== 'fit');
  const top = swapped ? second : first;
  const bottom = swapped ? first : second;

  const preset = spec === 'fit' ? null : spec;
  const scaled = preset !== null;
  const scale = preset && avail > 0 ? Math.min(1, avail / preset.w) : 1;
  const scaledW = preset ? Math.round(preset.w * scale) : null;
  const scaledH = preset ? Math.round(preset.h * scale) : null;

  const frameStyle: CSSProperties | undefined = preset
    ? { width: `${preset.w}px`, height: `${preset.h}px`, transform: `scale(${scale})` }
    : undefined;

  const renderLayer = (item: SwipeItem, primary: boolean) => {
    if (!item.src) {
      return <div className="cframe-missing">Page missing: {item.missing ?? item.label}</div>;
    }
    if (item.media === 'image') {
      if (scaled) {
        return (
          <div className="vframe vframe-img-scroll" style={frameStyle}>
            <img className="vframe-img" src={item.src} alt={item.label} draggable={false} />
          </div>
        );
      }
      return <img className="cframe cswipe-img" src={item.src} alt={item.label} draggable={false} />;
    }
    return (
      <ConceptFrame
        className={scaled ? 'vframe' : 'cframe'}
        title={item.label}
        src={item.src}
        theme={item.theme ?? theme}
        style={frameStyle}
        onBridgeReady={primary ? onBridgeReady : undefined}
        onScroll={primary ? onScroll : undefined}
        onEscape={onEscape}
        scrollCommand={scrollCommand}
      />
    );
  };

  const swipeStyle: CSSProperties = {
    '--reveal': `${reveal}%`,
    ...(scaledW !== null && scaledH !== null ? { width: `${scaledW}px`, height: `${scaledH}px` } : {}),
  } as CSSProperties;

  const revealControls = (
    <div className="creveal-row">
      <label className="creveal">
        Reveal
        <input
          type="range"
          min={0}
          max={100}
          value={reveal}
          aria-valuetext={`${reveal}% ${top.label}`}
          onChange={(e) => onReveal(Number(e.target.value))}
        />
      </label>
      <button type="button" className="btn ghost small" onClick={onSwap}>
        Swap A/B
      </button>
      {top.rawUrl && (
        <a className="btn ghost small" href={top.rawUrl} target="_blank" rel="noopener noreferrer">
          Open A ↗
        </a>
      )}
      {bottom.rawUrl && (
        <a className="btn ghost small" href={bottom.rawUrl} target="_blank" rel="noopener noreferrer">
          Open B ↗
        </a>
      )}
    </div>
  );

  return (
    <div className="vstage-wrap" ref={wrapRef}>
      {scaled && revealControls}
      <div className="cswipe" data-scaled={scaled ? 'true' : undefined} data-viewport={preset ? preset.id : undefined} style={swipeStyle}>
        {renderLayer(bottom, false)}
        <div className="cswipe-top">{renderLayer(top, true)}</div>
        <AlignmentOverlay mode={grid} width={preset?.w} height={preset?.h} scale={scale} />
        <span className="cswipe-label" data-edge="start">
          <span className="cswipe-label-text">{top.label}</span>
          {top.source && <span className="src mono">{top.source}</span>}
        </span>
        <span className="cswipe-label" data-edge="end">
          <span className="cswipe-label-text">{bottom.label}</span>
          {bottom.source && <span className="src mono">{bottom.source}</span>}
        </span>
      </div>
      {!scaled && revealControls}
    </div>
  );
}

/** Optional Track B metadata strip (`Idiom · Task · n · Source`). Omitted cleanly when empty. */
export function StudyMetaStrip({ meta }: { meta?: DesignMeta | undefined }) {
  if (!meta) return null;
  const parts: { label: string; value: string }[] = [];
  if (meta.idiom) parts.push({ label: 'Idiom', value: meta.idiom });
  if (meta.task) parts.push({ label: 'Task', value: meta.task });
  if (meta.n !== undefined) parts.push({ label: 'n', value: String(meta.n) });
  if (meta.source) parts.push({ label: 'Source', value: meta.source });
  if (parts.length === 0) return null;
  return (
    <dl className="cmeta-strip" aria-label="Study metadata">
      {parts.map((p) => (
        <div key={p.label} className="cmeta-item">
          <dt>{p.label}</dt>
          <dd className="mono">{p.value}</dd>
        </div>
      ))}
    </dl>
  );
}
