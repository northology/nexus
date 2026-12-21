import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { DesignMeta } from '../../../core/types.ts';
import type { Theme } from '../lib/prefs.ts';
import { ConceptFrame } from './ConceptFrame.tsx';

export type ViewportMode = 'fit' | '1440' | '960' | '375';
export type StudyThemeMode = 'auto' | Theme;

export const VIEWPORT_PRESETS: Record<Exclude<ViewportMode, 'fit'>, { w: number; h: number }> = {
  '1440': { w: 1440, h: 900 },
  '960': { w: 960, h: 800 },
  '375': { w: 375, h: 812 },
};

const MODES: readonly ViewportMode[] = ['fit', '1440', '960', '375'];

function useContainerWidth(ref: React.RefObject<HTMLDivElement | null>, active: boolean): number {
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

export function ViewportBar({
  viewport,
  onViewport,
  rawUrl,
  studyTheme,
  onStudyTheme,
}: {
  viewport: ViewportMode;
  onViewport: (v: ViewportMode) => void;
  rawUrl?: string | null;
  studyTheme?: StudyThemeMode | undefined;
  onStudyTheme?: ((t: StudyThemeMode) => void) | undefined;
}) {
  return (
    <div className="vbar-group">
      <div className="cmodes" role="group" aria-label="Viewport width">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={viewport === m} onClick={() => onViewport(m)}>
            {m === 'fit' ? 'Fit' : m}
          </button>
        ))}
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
 * Renders one preview frame: in `'fit'` mode, returns `<ConceptFrame className="cframe" />` directly with zero
 * wrapper DOM node so `.cview > .cframe` and `useFrameFit` (`--cframe-avail`) keep exact 16:10 behavior. In a preset
 * mode (`1440 | 960 | 375`), scales the true virtual viewport cleanly into the available container width.
 */
export function ViewportFrame({
  src,
  title,
  viewport,
  theme,
}: {
  src: string;
  title: string;
  viewport: ViewportMode;
  theme?: Theme | undefined;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const avail = useContainerWidth(wrapRef, viewport !== 'fit');

  if (viewport === 'fit') {
    return <ConceptFrame className="cframe" title={title} src={src} theme={theme} />;
  }

  const preset = VIEWPORT_PRESETS[viewport];
  const scale = avail > 0 ? Math.min(1, avail / preset.w) : 1;
  const scaledW = Math.round(preset.w * scale);
  const scaledH = Math.round(preset.h * scale);

  return (
    <div className="vstage-wrap" ref={wrapRef}>
      <div className="vstage" data-scaled="true" data-viewport={viewport} style={{ width: `${scaledW}px`, height: `${scaledH}px` }}>
        <ConceptFrame
          className="vframe"
          title={title}
          src={src}
          theme={theme}
          style={{ width: `${preset.w}px`, height: `${preset.h}px`, transform: `scale(${scale})` }}
        />
      </div>
      {scale < 1 && (
        <span className="vscale mono">
          {preset.w}×{preset.h} · {Math.round(scale * 100)}%
        </span>
      )}
    </div>
  );
}

export interface SwipeItem {
  label: string;
  src: string | null;
  rawUrl?: string | null;
  missing?: string;
}

/**
 * Shared Swipe comparator for both ConceptRound and DesignView. Supports Swap A/B and keeps the clip/divider aligned
 * pixel-exact to the scaled visible box when a Virtual Viewport preset (`1440 | 960 | 375`) is active.
 */
export function SwipeStage({
  first,
  second,
  viewport,
  theme,
  reveal,
  onReveal,
  swapped,
  onSwap,
}: {
  first: SwipeItem;
  second: SwipeItem;
  viewport: ViewportMode;
  theme?: Theme | undefined;
  reveal: number;
  onReveal: (n: number) => void;
  swapped: boolean;
  onSwap: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const avail = useContainerWidth(wrapRef, viewport !== 'fit');
  const top = swapped ? second : first;
  const bottom = swapped ? first : second;

  const scaled = viewport !== 'fit';
  const preset = scaled ? VIEWPORT_PRESETS[viewport] : null;
  const scale = preset && avail > 0 ? Math.min(1, avail / preset.w) : 1;
  const scaledW = preset ? Math.round(preset.w * scale) : null;
  const scaledH = preset ? Math.round(preset.h * scale) : null;

  const frameStyle: CSSProperties | undefined = preset
    ? { width: `${preset.w}px`, height: `${preset.h}px`, transform: `scale(${scale})` }
    : undefined;

  const renderLayer = (item: SwipeItem) =>
    item.src ? (
      <ConceptFrame className={scaled ? 'vframe' : 'cframe'} title={item.label} src={item.src} theme={theme} style={frameStyle} />
    ) : (
      <div className="cframe-missing">Page missing: {item.missing ?? item.label}</div>
    );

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
      <div className="cswipe" data-scaled={scaled ? 'true' : undefined} data-viewport={scaled ? viewport : undefined} style={swipeStyle}>
        {renderLayer(bottom)}
        <div className="cswipe-top">{renderLayer(top)}</div>
        <span className="cswipe-label" data-edge="start">
          {top.label}
        </span>
        <span className="cswipe-label" data-edge="end">
          {bottom.label}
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
