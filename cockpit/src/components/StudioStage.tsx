import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { DesignCanon, DesignPin, DesignPinInput, DesignPinKind, DesignStudy, DesignViewportPreset } from '../../../core/types.ts';
import {
  formatRuntimeErrorsPrompt,
  formatStageDirection,
  primaryFontName,
  type BridgeRuntimeError,
  type BridgeTelemetryInfo,
} from '../lib/feedback.ts';
import type { Theme } from '../lib/prefs.ts';
import { resolveStudioShortcut } from '../lib/shortcuts.ts';
import {
  acceptSyncScroll,
  appendRuntimeError,
  combineRuntimeErrors,
  defaultFilmstripMode,
  defaultSyncScroll,
  isImageItem,
  isItemPinnable,
  isPinnableMode,
  modeAllowedFor,
  resolveComparePair,
  scrollCommandFor,
  studioFrameMountKey,
  studioFrameScope,
  type LightDarkSubMode,
  type ScopedScrollCommand,
  type StudioStageMode,
  type SyncPane,
  type SyncScrollLock,
} from '../lib/studio.ts';
import type { BridgeReadyInfo, BridgeScrollInfo } from './ConceptFrame.tsx';
import { ContactSheet } from './ContactSheet.tsx';
import { FeedbackLedger } from './FeedbackLedger.tsx';
import type { DraftPin } from './PinOverlay.tsx';
import { ShortcutLegend } from './ShortcutLegend.tsx';
import { StudyFilmstrip, type FilmstripViewMode, type StudioItem } from './StudyFilmstrip.tsx';
import {
  CVD_LABELS,
  CVD_MODES,
  GRID_OVERLAY_LABELS,
  GRID_OVERLAY_MODES,
  ResponsiveMatrix,
  StudyMetaStrip,
  SwipeStage,
  ViewportBar,
  ViewportFrame,
  cvdFilterStyle,
  viewportKey,
  type CvdMode,
  type GridOverlayMode,
  type StudyThemeMode,
  type ViewportPinOverlayProps,
  type ViewportSpec,
} from './ViewportStage.tsx';

export type { LightDarkSubMode, StudioStageMode };

export interface StudioPinFeedbackProps {
  pins: readonly DesignPin[];
  readOnly?: boolean | undefined;
  isRound?: boolean | undefined;
  saving?: boolean | undefined;
  error?: string | null | undefined;
  title: string;
  target: string;
  onAddPin: (input: DesignPinInput) => boolean | void | Promise<boolean>;
  onToggleResolve?: ((id: string) => void | Promise<boolean>) | undefined;
  onDelete?: ((id: string) => void | Promise<boolean>) | undefined;
  onClearResolved?: (() => void | Promise<boolean>) | undefined;
  onClearAll?: (() => void | Promise<boolean>) | undefined;
  onJumpExternal?: ((pin: DesignPin) => void) | undefined;
}

export interface StageDirectionContext {
  study: DesignStudy;
  canon: DesignCanon;
}

export interface StudioStageProps {
  items: readonly StudioItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  ticked?: ReadonlySet<string> | undefined;
  onTick?: ((id: string, checked: boolean) => void) | undefined;
  tickLabel?: string | undefined;
  showTicks?: boolean | undefined;
  tickDisabled?: boolean | undefined;
  showSwipeSource?: boolean | undefined;
  customPresets?: readonly DesignViewportPreset[] | undefined;
  theme: Theme;
  full: boolean;
  onFull: (next: boolean) => void;
  singlePort?: boolean | undefined;
  headerSlot?: ReactNode | undefined;
  canonToggle?: ReactNode | undefined;
  canonAvailable?: boolean | undefined;
  onToggleCanon?: (() => void) | undefined;
  sidePanel?: ReactNode | undefined;
  footerSlot?: ReactNode | undefined;
  onStageModeChange?: ((mode: StudioStageMode) => void) | undefined;
  defaultMode?: StudioStageMode | undefined;
  pendingExternalJump?: DesignPin | null | undefined;
  onExternalJumpConsumed?: (() => void) | undefined;
  studyKey?: string | undefined;
  filmstripLabel?: string | undefined;
  pinFeedback?: StudioPinFeedbackProps | undefined;
  stageDirectionContext?: StageDirectionContext | undefined;
}

const STUDY_THEMES: readonly StudyThemeMode[] = ['auto', 'light', 'dark'];
const COPY_STATUS_MS = 1800;

const STAGE_MODE_ITEMS: readonly { id: StudioStageMode; label: string; pairOnly?: boolean }[] = [
  { id: 'single', label: 'Single' },
  { id: 'side', label: 'Side by side', pairOnly: true },
  { id: 'swipe', label: 'Swipe', pairOnly: true },
  { id: 'light-dark', label: 'Light × Dark' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'sheet', label: 'Sheet', pairOnly: true },
];

function resolveInitialMode(
  defaultMode: StudioStageMode | undefined,
  items: readonly StudioItem[],
  selectedId: string,
  pendingExternalJump?: DesignPin | null | undefined,
): StudioStageMode {
  if (pendingExternalJump && items.some((item) => item.path === pendingExternalJump.page)) return 'single';
  if (!defaultMode) return 'single';
  const activeItem = items.find((item) => item.id === selectedId) ?? items[0] ?? null;
  return modeAllowedFor(defaultMode, activeItem, items.length) ? defaultMode : 'single';
}

/** The shortest frame a cap may leave before dropping `--cframe-avail` so the frame keeps full width. */
const MIN_FRAME = 360;
/** Margin kept between the preview frame and the bottom of the viewport. */
const FOLD_MARGIN = 24;

interface PendingRestore {
  y: number;
  emitsLeft: number;
}

interface PendingJump {
  pane: SyncPane;
  itemId: string;
  y: number;
}

function sameTelemetry(
  a: BridgeTelemetryInfo,
  themeReadyA: boolean,
  b: BridgeTelemetryInfo,
  themeReadyB: boolean,
): boolean {
  return (
    a.fontFamily === b.fontFamily &&
    a.fontSize === b.fontSize &&
    a.bgHex === b.bgHex &&
    themeReadyA === themeReadyB
  );
}

function TelemetrySegment({
  prefix,
  info,
  themeReady,
}: {
  prefix?: string | undefined;
  info: BridgeTelemetryInfo;
  themeReady: boolean;
}) {
  const fontName = primaryFontName(info.fontFamily) || info.fontFamily;
  return (
    <span className="telemetry-seg">
      {prefix && <span>{prefix}:</span>}
      <span>
        {fontName} · {info.fontSize}
      </span>
      <span aria-hidden="true">·</span>
      {info.bgHex !== null ? (
        <>
          <span className="telemetry-swatch" style={{ backgroundColor: info.bgHex }} aria-hidden="true" />
          <span>{info.bgHex}</span>
        </>
      ) : (
        <span>bg: transparent</span>
      )}
      <span aria-hidden="true">·</span>
      <span>{themeReady ? 'theme: listener' : 'theme: data-attr'}</span>
    </span>
  );
}

function CraftTelemetryStrip({
  mode,
  ldSub,
  telemetryA,
  telemetryB,
  themeReadyA,
  themeReadyB,
  errors,
  page,
  expanded,
  onToggleExpanded,
}: {
  mode: StudioStageMode;
  ldSub: LightDarkSubMode;
  telemetryA: BridgeTelemetryInfo | null;
  telemetryB: BridgeTelemetryInfo | null;
  themeReadyA: boolean;
  themeReadyB: boolean;
  errors: readonly BridgeRuntimeError[];
  page: string;
  expanded: boolean;
  onToggleExpanded: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (errors.length === 0 || !expanded) {
      setManualCopy(null);
      setCopyStatus('');
    }
  }, [errors.length, expanded]);

  const showBothPanes =
    (mode === 'side' || (mode === 'light-dark' && ldSub === 'split')) &&
    telemetryA !== null &&
    telemetryB !== null &&
    !sameTelemetry(telemetryA, themeReadyA, telemetryB, themeReadyB);
  const primary = telemetryA ?? telemetryB;
  const primaryReady = telemetryA !== null ? themeReadyA : themeReadyB;
  const hasTelemetry = primary !== null;
  const hasErrors = errors.length > 0;

  if (!hasTelemetry && !hasErrors) return null;

  const copyErrors = async () => {
    const text = formatRuntimeErrorsPrompt(page, errors);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy(null);
      setCopyStatus('Copied errors');
    } catch {
      setManualCopy(text);
      setCopyStatus('Copy manually below');
    }
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCopyStatus('');
      timerRef.current = null;
    }, COPY_STATUS_MS);
  };

  return (
    <>
      <div className="telemetry-strip mono" aria-label="Live craft telemetry">
        {showBothPanes && telemetryA && telemetryB ? (
          <>
            <TelemetrySegment
              prefix={mode === 'light-dark' ? 'Light' : 'A'}
              info={telemetryA}
              themeReady={themeReadyA}
            />
            <TelemetrySegment
              prefix={mode === 'light-dark' ? 'Dark' : 'B'}
              info={telemetryB}
              themeReady={themeReadyB}
            />
          </>
        ) : (
          primary && <TelemetrySegment info={primary} themeReady={primaryReady} />
        )}
        {hasErrors && (
          <button
            type="button"
            className="runtime-err-badge mono"
            aria-expanded={expanded}
            onClick={onToggleExpanded}
          >
            ! {errors.length} runtime {errors.length === 1 ? 'error' : 'errors'}
          </button>
        )}
      </div>

      {hasErrors && expanded && (
        <section className="runtime-err-panel" aria-label="Captured runtime errors">
          <div className="runtime-err-head">
            <span className="mono">
              Runtime errors ({errors.length})
            </span>
            <div className="runtime-err-actions">
              {copyStatus && (
                <span className="telemetry-copy-status mono" aria-live="polite">
                  {copyStatus}
                </span>
              )}
              <button type="button" className="btn ghost small" onClick={() => void copyErrors()}>
                Copy errors for agent
              </button>
            </div>
          </div>
          {manualCopy !== null && (
            <div className="feedback-manual-copy">
              <textarea
                className="copy-manual mono"
                readOnly
                rows={4}
                value={manualCopy}
                aria-label="Runtime errors Markdown to copy manually"
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" className="btn ghost small" onClick={() => setManualCopy(null)}>
                Dismiss
              </button>
            </div>
          )}
          <ul className="runtime-err-list">
            {errors.map((err, i) => {
              const loc = err.source
                ? `${err.source}${err.line !== undefined ? `:${err.line}${err.col !== undefined ? `:${err.col}` : ''}` : ''}`
                : '';
              return (
                <li key={`${err.kind}:${i}:${err.message}`} className="runtime-err-item">
                  <span className="runtime-err-kind mono">[{err.kind}]</span>
                  <span>
                    {err.message}
                    {loc && <span className="runtime-err-loc mono">{loc}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

/**
 * Caps Fit-mode frames via `--cframe-avail` so the toolbar, 16:10 frame, and optional beside-stage
 * vote panel sit cleanly above the fold at 1920×1080. Re-measures on resize or main child changes.
 */
function useFrameFit(stage: RefObject<HTMLDivElement | null>, bar: RefObject<HTMLDivElement | null>, full: boolean) {
  useLayoutEffect(() => {
    const s = stage.current;
    const b = bar.current;
    if (full || !s || !b) return;
    const main = b.closest('main');
    const fit = () => {
      // The fold is where the sheet ends, above the gutter of ground, not where the window does.
      const fold = main?.getBoundingClientRect().bottom ?? window.innerHeight;
      const room = fold - (b.getBoundingClientRect().bottom + (main?.scrollTop ?? 0)) - FOLD_MARGIN;
      if (room >= MIN_FRAME) s.style.setProperty('--cframe-avail', `${room}px`);
      else s.style.removeProperty('--cframe-avail');
    };
    fit();
    let next = 0;
    const later = () => {
      cancelAnimationFrame(next);
      next = requestAnimationFrame(fit);
    };
    const sizes = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    const watchChildren = () => {
      if (!sizes) return;
      for (const child of Array.from(main?.children ?? [s])) sizes.observe(child);
    };
    watchChildren();
    const children =
      main && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            watchChildren();
            later();
          })
        : null;
    if (main) children?.observe(main, { childList: true });
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(next);
      sizes?.disconnect();
      children?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [stage, bar, full]);
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * Unified Design Studio stage shared by standalone studies (`.scratch/design/<slug>/`), active-build
 * `concept-pick` rounds (`~round`), and loose build concept pages (`~loose`).
 *
 * Pure browser + SVG + opt-in `?nexus-bridge=1` postMessage only:
 * - Zero Signal Red inside stage chrome or overlays.
 * - `Open raw ↗` always points to untouched `item.rawUrl` (never bridged).
 * - CVD filters apply to `.studio-canvas`, never onto a scaled `<iframe>`.
 */
export function StudioStage({
  items,
  selectedId,
  onSelect,
  ticked,
  onTick,
  tickLabel = 'Compare',
  showTicks = false,
  tickDisabled = false,
  showSwipeSource = false,
  customPresets,
  theme,
  full,
  onFull,
  singlePort = false,
  headerSlot,
  canonToggle,
  canonAvailable = false,
  onToggleCanon,
  sidePanel,
  footerSlot,
  onStageModeChange,
  defaultMode,
  pendingExternalJump,
  onExternalJumpConsumed,
  studyKey,
  filmstripLabel = 'Options',
  pinFeedback,
  stageDirectionContext,
}: StudioStageProps) {
  const effectiveStudyKey = studyKey ?? items.map((item) => item.id).join('\0');
  const [mode, setMode] = useState<StudioStageMode>(() =>
    resolveInitialMode(defaultMode, items, selectedId, pendingExternalJump),
  );
  const [ldSub, setLdSub] = useState<LightDarkSubMode>('split');
  const [viewport, setViewport] = useState<ViewportSpec>('fit');
  const [studyTheme, setStudyTheme] = useState<StudyThemeMode>('auto');
  const [cvd, setCvd] = useState<CvdMode>('normal');
  const [grid, setGrid] = useState<GridOverlayMode>('off');
  const [filmstripMode, setFilmstripMode] = useState<FilmstripViewMode>(() => defaultFilmstripMode(items.length));
  const [syncPrefs, setSyncPrefs] = useState<{ side: boolean; 'light-dark': boolean }>({
    side: defaultSyncScroll('side'),
    'light-dark': defaultSyncScroll('light-dark'),
  });
  const [pairIds, setPairIds] = useState<readonly [string, string] | null>(null);
  const [reveal, setReveal] = useState(50);
  const [swapped, setSwapped] = useState(false);
  const [scrollCmdA, setScrollCmdA] = useState<ScopedScrollCommand | null>(null);
  const [scrollCmdB, setScrollCmdB] = useState<ScopedScrollCommand | null>(null);

  const [pinMode, setPinMode] = useState(false);
  const [draftPin, setDraftPin] = useState<DraftPin | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [errorsExpanded, setErrorsExpanded] = useState(false);

  const [liveScrollA, setLiveScrollA] = useState(0);
  const [liveScrollB, setLiveScrollB] = useState(0);
  const [liveDocHA, setLiveDocHA] = useState<number | undefined>(undefined);
  const [liveDocHB, setLiveDocHB] = useState<number | undefined>(undefined);
  const [bridgeReadyA, setBridgeReadyA] = useState(false);
  const [bridgeReadyB, setBridgeReadyB] = useState(false);
  const [telemetryA, setTelemetryA] = useState<BridgeTelemetryInfo | null>(null);
  const [telemetryB, setTelemetryB] = useState<BridgeTelemetryInfo | null>(null);
  const [themeReadyA, setThemeReadyA] = useState(false);
  const [themeReadyB, setThemeReadyB] = useState(false);
  const [errorsA, setErrorsA] = useState<BridgeRuntimeError[]>([]);
  const [errorsB, setErrorsB] = useState<BridgeRuntimeError[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const backBtnRef = useRef<HTMLButtonElement>(null);
  const legendTriggerRef = useRef<HTMLButtonElement>(null);
  const wasFullRef = useRef(full);
  const prevStudyKeyRef = useRef<string>(effectiveStudyKey);
  const prevItemsRef = useRef<Map<string, { src: string | null; modified?: string | undefined }>>(new Map());
  const lastScrollYRef = useRef<Map<string, number>>(new Map());
  const pendingRestoreRef = useRef<Map<string, PendingRestore>>(new Map());
  const pendingJumpRef = useRef<PendingJump | null>(null);
  const syncLockRef = useRef<SyncScrollLock>({ leader: null, until: 0 });
  const scrollSeqRef = useRef(0);
  const onStageModeChangeRef = useRef(onStageModeChange);
  onStageModeChangeRef.current = onStageModeChange;
  const defaultModeRef = useRef(defaultMode);
  defaultModeRef.current = defaultMode;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const pendingExternalJumpRef = useRef(pendingExternalJump);
  pendingExternalJumpRef.current = pendingExternalJump;
  const onExternalJumpConsumedRef = useRef(onExternalJumpConsumed);
  onExternalJumpConsumedRef.current = onExternalJumpConsumed;

  const current = items.find((item) => item.id === selectedId) ?? items[0] ?? null;
  const currentIsImage = isImageItem(current);
  const activeMode: StudioStageMode = modeAllowedFor(mode, current, items.length) ? mode : 'single';
  const compared = activeMode === 'side' || activeMode === 'swipe' ? resolveComparePair(items, selectedId, ticked, pairIds) : null;
  const effectiveTheme: Theme = studyTheme === 'auto' ? theme : studyTheme;
  const syncMode: 'side' | 'light-dark' | null =
    activeMode === 'side' ? 'side' : activeMode === 'light-dark' && ldSub === 'split' ? 'light-dark' : null;
  const allVisibleImages =
    activeMode === 'single'
      ? currentIsImage
      : (activeMode === 'side' || activeMode === 'swipe') && compared
        ? isImageItem(compared[0]) && isImageItem(compared[1])
        : activeMode === 'sheet'
          ? items.length > 0 && items.every(isImageItem)
          : false;
  const syncEnabled = syncMode !== null && !allVisibleImages ? syncPrefs[syncMode] : false;
  const modeSupportsPin = isPinnableMode(activeMode, ldSub);
  const itemSupportsPin =
    activeMode === 'side'
      ? Boolean(compared && (isItemPinnable(compared[0]) || isItemPinnable(compared[1])))
      : isItemPinnable(current);
  const canPinHere = Boolean(pinFeedback && !pinFeedback.readOnly && modeSupportsPin && itemSupportsPin);
  const disabledPinTooltip = (() => {
    if (activeMode === 'side' && !itemSupportsPin && compared) {
      const reasons = Array.from(
        new Set(
          compared
            .map((item) => item.pinDisabledReason)
            .filter((r): r is string => Boolean(r)),
        ),
      );
      if (reasons.length >= 2) {
        return 'Capture a render to pin live output; Canon targets are read-only';
      }
      return reasons[0] ?? 'Capture a render to pin live output';
    }
    return current?.pinDisabledReason ?? 'Capture a render to pin live output';
  })();
  const effectivePinMode = pinMode && canPinHere;

  const paneAItem =
    activeMode === 'side' && compared
      ? compared[0]
      : activeMode === 'swipe' && compared
        ? swapped
          ? compared[1]
          : compared[0]
        : current;
  const paneBItem =
    activeMode === 'side' && compared
      ? compared[1]
      : activeMode === 'light-dark' && ldSub === 'split'
        ? current
        : null;
  const paneASig = paneAItem ? `${paneAItem.id}\0${paneAItem.src ?? ''}` : '';
  const paneBSig = paneBItem ? `${paneBItem.id}\0${paneBItem.src ?? ''}` : '';

  const ordinalMap = useMemo(() => {
    const map = new Map<string, number>();
    pinFeedback?.pins.forEach((pin, idx) => map.set(pin.id, idx + 1));
    return map;
  }, [pinFeedback?.pins]);

  useFrameFit(stageRef, barRef, full);

  // Reset transient view state when switching studies or rounds (never on live-edit `modified` updates).
  useLayoutEffect(() => {
    if (prevStudyKeyRef.current === effectiveStudyKey) return;
    prevStudyKeyRef.current = effectiveStudyKey;
    prevItemsRef.current = new Map(items.map((item) => [item.id, { src: item.src, modified: item.modified }]));
    lastScrollYRef.current = new Map();
    pendingRestoreRef.current = new Map();
    pendingJumpRef.current = null;
    syncLockRef.current = { leader: null, until: 0 };
    const nextMode = resolveInitialMode(
      defaultModeRef.current,
      items,
      selectedIdRef.current,
      pendingExternalJumpRef.current,
    );
    setMode(nextMode);
    setLdSub('split');
    setPairIds(null);
    setSwapped(false);
    setReveal(50);
    setScrollCmdA(null);
    setScrollCmdB(null);
    setPinMode(false);
    setDraftPin(null);
    setSelectedPinId(null);
    setLegendOpen(false);
    setErrorsExpanded(false);
    setLiveScrollA(0);
    setLiveScrollB(0);
    setLiveDocHA(undefined);
    setLiveDocHB(undefined);
    setBridgeReadyA(false);
    setBridgeReadyB(false);
    setTelemetryA(null);
    setTelemetryB(null);
    setThemeReadyA(false);
    setThemeReadyB(false);
    setErrorsA([]);
    setErrorsB([]);
    setFilmstripMode(defaultFilmstripMode(items.length));
    onStageModeChangeRef.current?.(nextMode);
  }, [effectiveStudyKey, items]);

  // Keep internal mode state aligned when media kind or item count disqualifies the active mode.
  useLayoutEffect(() => {
    if (mode !== activeMode) {
      setMode(activeMode);
      onStageModeChangeRef.current?.(activeMode);
    }
  }, [activeMode, mode]);

  // Collapse the runtime errors drawer whenever the active item or study changes.
  useEffect(() => {
    setErrorsExpanded(false);
  }, [selectedId, effectiveStudyKey]);

  const pairAId = compared?.[0].id;
  const pairBId = compared?.[1].id;
  const currentId = current?.id;
  const activeViewportKey = viewportKey(viewport);
  const hasPinOverlayA = Boolean(pinFeedback && isItemPinnable(paneAItem));
  const hasPinOverlayB = Boolean(pinFeedback && isItemPinnable(paneBItem));
  const frameScope = studioFrameScope(activeMode, ldSub, activeViewportKey, grid, swapped);
  const viewSignature = `${frameScope}|${currentId ?? ''}|${pairAId ?? ''}|${pairBId ?? ''}`;
  const paneAMountKey = studioFrameMountKey(activeMode, ldSub, activeViewportKey, grid, swapped, hasPinOverlayA, paneASig);
  const paneBMountKey = studioFrameMountKey(activeMode, ldSub, activeViewportKey, grid, swapped, hasPinOverlayB, paneBSig);
  const prevViewSigRef = useRef<string>(viewSignature);
  const prevViewportKeyRef = useRef<string>(activeViewportKey);
  const prevPaneAMountKeyRef = useRef<string>(paneAMountKey);
  const prevPaneBMountKeyRef = useRef<string>(paneBMountKey);

  const clearScrollState = useCallback(() => {
    syncLockRef.current = { leader: null, until: 0 };
    pendingRestoreRef.current.clear();
    setScrollCmdA(null);
    setScrollCmdB(null);
  }, []);

  const resetPaneAState = useCallback(() => {
    setLiveScrollA(0);
    setLiveDocHA(undefined);
    setBridgeReadyA(false);
    setTelemetryA(null);
    setThemeReadyA(false);
    setErrorsA([]);
  }, []);

  const resetPaneBState = useCallback(() => {
    setLiveScrollB(0);
    setLiveDocHB(undefined);
    setBridgeReadyB(false);
    setTelemetryB(null);
    setThemeReadyB(false);
    setErrorsB([]);
  }, []);

  // Clear pending restores and scroll commands on any view layout change, keeping live bridge state intact
  // across non-remounting preset switches and grid toggles.
  useLayoutEffect(() => {
    if (prevViewSigRef.current === viewSignature) return;
    prevViewSigRef.current = viewSignature;
    clearScrollState();
    if (prevViewportKeyRef.current !== activeViewportKey) {
      prevViewportKeyRef.current = activeViewportKey;
      setDraftPin(null);
    }
    if (!canPinHere) setPinMode(false);
  }, [activeViewportKey, canPinHere, clearScrollState, viewSignature]);

  // Auto-exit pin mode whenever pinning becomes unavailable on the active item or mode.
  useEffect(() => {
    if (!canPinHere) {
      setPinMode(false);
      setDraftPin(null);
    }
  }, [canPinHere]);

  // Reset pane A bridge, telemetry, runtime errors, and draft pin only when pane A actually remounts or navigates.
  useLayoutEffect(() => {
    if (prevPaneAMountKeyRef.current === paneAMountKey) return;
    prevPaneAMountKeyRef.current = paneAMountKey;
    setDraftPin(null);
    resetPaneAState();
  }, [paneAMountKey, resetPaneAState]);

  // Reset pane B bridge, telemetry, runtime errors, and draft pin only when pane B actually remounts or navigates.
  useLayoutEffect(() => {
    if (prevPaneBMountKeyRef.current === paneBMountKey) return;
    prevPaneBMountKeyRef.current = paneBMountKey;
    setDraftPin(null);
    resetPaneBState();
  }, [paneBMountKey, resetPaneBState]);

  // Clear stale selection if the selected pin was deleted or cleared.
  useEffect(() => {
    if (!selectedPinId) return;
    if (!pinFeedback?.pins.some((p) => p.id === selectedPinId)) {
      setSelectedPinId(null);
    }
  }, [pinFeedback?.pins, selectedPinId]);

  // Queue scroll restoration whenever an item's `modified` or `src` updates in place (e.g. `?v=<mtimeMs>` reload).
  useLayoutEffect(() => {
    const prevMap = prevItemsRef.current;
    for (const item of items) {
      const prev = prevMap.get(item.id);
      if (prev && prev.src !== null && item.src !== null && (prev.src !== item.src || prev.modified !== item.modified)) {
        const savedY = lastScrollYRef.current.get(item.id) ?? 0;
        if (savedY > 0) {
          const isCurrent = currentId === item.id;
          const swipeTopId = swapped ? pairBId : pairAId;
          const onPaneA =
            activeMode === 'side' ? pairAId === item.id : activeMode === 'swipe' ? swipeTopId === item.id : isCurrent;
          const onPaneB = activeMode === 'side' ? pairBId === item.id : activeMode === 'light-dark' && ldSub === 'split' && isCurrent;
          if (onPaneA) pendingRestoreRef.current.set(`a:${item.id}`, { y: savedY, emitsLeft: 2 });
          if (onPaneB) pendingRestoreRef.current.set(`b:${item.id}`, { y: savedY, emitsLeft: 2 });
        }
      }
      prevMap.set(item.id, { src: item.src, modified: item.modified });
    }
  }, [activeMode, currentId, items, ldSub, pairAId, pairBId, swapped]);

  // Focus Back when entering Full view, and restore focus to the Full view trigger when leaving (including iframe Escape).
  useEffect(() => {
    if (full || wasFullRef.current) backBtnRef.current?.focus();
    wasFullRef.current = full;
  }, [full]);

  const changeMode = useCallback(
    (next: StudioStageMode) => {
      if (!modeAllowedFor(next, current, items.length)) return;
      pendingJumpRef.current = null;
      const enteringPair = (next === 'side' || next === 'swipe') && activeMode !== 'side' && activeMode !== 'swipe';
      if (enteringPair) {
        const resolved = resolveComparePair(items, selectedId, ticked, null);
        setPairIds(resolved ? [resolved[0].id, resolved[1].id] : null);
        setSwapped(false);
      } else if (next !== 'side' && next !== 'swipe') {
        setPairIds(null);
        setSwapped(false);
      }
      clearScrollState();
      setDraftPin(null);
      if (!isPinnableMode(next)) setPinMode(false);
      setMode(next);
      onStageModeChangeRef.current?.(next);
    },
    [activeMode, clearScrollState, current, items, selectedId, ticked],
  );

  const changeGrid = useCallback(
    (next: GridOverlayMode) => {
      if (next === grid) return;
      clearScrollState();
      setGrid(next);
    },
    [clearScrollState, grid],
  );

  // Layered Escape precedence matching resolveStudioShortcut (shared by window Escape and iframe Escape).
  const handleEscape = useCallback(() => {
    if (legendOpen) setLegendOpen(false);
    else if (draftPin !== null) setDraftPin(null);
    else if (effectivePinMode) setPinMode(false);
    else if (full) onFull(false);
    else if (activeMode !== 'single') changeMode('single');
  }, [activeMode, changeMode, draftPin, effectivePinMode, full, legendOpen, onFull]);

  const escapeRef = useRef(handleEscape);
  escapeRef.current = handleEscape;
  const stableEscape = useCallback(() => escapeRef.current(), []);

  // Assigned to shortcutRef every render so single-mount keydown listener always sees fresh closures (e.g. handleSelect).
  const handleShortcut = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const action = resolveStudioShortcut(e, {
      itemCount: items.length,
      mode: activeMode,
      pinnable: canPinHere,
      readOnly: Boolean(pinFeedback?.readOnly),
      hasCanon: Boolean(canonAvailable && onToggleCanon),
      legendOpen,
      hasDraftPin: draftPin !== null,
      pinMode: effectivePinMode,
      full,
      isImage: currentIsImage,
    });
    if (!action) return;
    e.preventDefault();
    switch (action.type) {
      case 'select-item': {
        const target = items[action.index];
        if (target) handleSelect(target.id);
        break;
      }
      case 'mode':
        changeMode(action.mode);
        break;
      case 'cycle-theme':
        setStudyTheme((cur) => STUDY_THEMES[(STUDY_THEMES.indexOf(cur) + 1) % STUDY_THEMES.length] ?? 'auto');
        break;
      case 'toggle-pin':
        setDraftPin(null);
        setPinMode((v) => !v);
        break;
      case 'cycle-grid':
        changeGrid(GRID_OVERLAY_MODES[(GRID_OVERLAY_MODES.indexOf(grid) + 1) % GRID_OVERLAY_MODES.length] ?? 'off');
        break;
      case 'cycle-cvd':
        setCvd((cur) => CVD_MODES[(CVD_MODES.indexOf(cur) + 1) % CVD_MODES.length] ?? 'normal');
        break;
      case 'toggle-canon':
        onToggleCanon?.();
        break;
      case 'toggle-full':
        onFull(!full);
        break;
      case 'toggle-legend':
        setLegendOpen((v) => !v);
        break;
      case 'close-legend':
        setLegendOpen(false);
        break;
      case 'cancel-draft':
        setDraftPin(null);
        break;
      case 'exit-pin':
        setPinMode(false);
        break;
      case 'exit-full':
        onFull(false);
        break;
      case 'exit-compare':
        changeMode('single');
        break;
    }
  };

  const shortcutRef = useRef(handleShortcut);
  shortcutRef.current = handleShortcut;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => shortcutRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const changeLdSub = (next: LightDarkSubMode) => {
    if (next === ldSub) return;
    clearScrollState();
    setDraftPin(null);
    if (next === 'swipe') setPinMode(false);
    setLdSub(next);
  };

  const handleViewportChange = (next: ViewportSpec) => {
    if (viewportKey(next) === viewportKey(viewport)) return;
    clearScrollState();
    setViewport(next);
  };

  const handleGridChange = (next: GridOverlayMode) => {
    changeGrid(next);
  };

  const handleSwap = () => {
    clearScrollState();
    setSwapped((v) => !v);
  };

  const handleSelect = (id: string) => {
    pendingJumpRef.current = null;
    if ((activeMode === 'side' || activeMode === 'swipe') && compared) {
      if (id === compared[0].id && id === currentId) return;
      onSelect(id);
      clearScrollState();
      if (id !== compared[0].id) {
        const otherId = compared[1].id === id ? compared[0].id : compared[1].id;
        setPairIds([id, otherId]);
        setSwapped(false);
      }
      return;
    }
    if (id === currentId) return;
    clearScrollState();
    onSelect(id);
  };

  const setPaneA = (id: string) => {
    if (!compared || id === compared[0].id) return;
    clearScrollState();
    const otherId = compared[1].id === id ? compared[0].id : compared[1].id;
    setPairIds([id, otherId]);
    setSwapped(false);
    onSelect(id);
  };

  const setPaneB = (id: string) => {
    if (!compared || id === compared[1].id) return;
    clearScrollState();
    const otherId = compared[0].id === id ? compared[1].id : compared[0].id;
    setPairIds([otherId, id]);
    setSwapped(false);
  };

  const sendScrollCommand = useCallback(
    (pane: SyncPane, itemId: string, payload: { y?: number; pct?: number }) => {
      scrollSeqRef.current += 1;
      const scoped: ScopedScrollCommand = { scope: frameScope, itemId, cmd: { ...payload, seq: scrollSeqRef.current } };
      if (pane === 'a') setScrollCmdA(scoped);
      else setScrollCmdB(scoped);
    },
    [frameScope],
  );

  const handleBridgeReady = useCallback(
    (pane: SyncPane, itemId: string, info: BridgeReadyInfo) => {
      if (pane === 'a') {
        setBridgeReadyA(true);
        setLiveScrollA(info.scrollY);
        setLiveDocHA(info.docH);
      } else {
        setBridgeReadyB(true);
        setLiveScrollB(info.scrollY);
        setLiveDocHB(info.docH);
      }
      const jump = pendingJumpRef.current;
      if (jump && jump.pane === pane && jump.itemId === itemId) {
        pendingJumpRef.current = null;
        sendScrollCommand(pane, itemId, { y: jump.y });
        return;
      }
      const key = `${pane}:${itemId}`;
      const pending = pendingRestoreRef.current.get(key);
      if (!pending) return;
      sendScrollCommand(pane, itemId, { y: pending.y });
      if (pending.emitsLeft <= 1) pendingRestoreRef.current.delete(key);
      else pendingRestoreRef.current.set(key, { y: pending.y, emitsLeft: pending.emitsLeft - 1 });
    },
    [sendScrollCommand],
  );

  const handlePaneScroll = useCallback(
    (pane: SyncPane, itemId: string, syncTargetItemId: string | null, info: BridgeScrollInfo) => {
      if (pane === 'a') setLiveScrollA(info.scrollY);
      else setLiveScrollB(info.scrollY);
      const key = `${pane}:${itemId}`;
      if (info.scrollY > 0 || !pendingRestoreRef.current.has(key)) {
        pendingRestoreRef.current.delete(key);
        lastScrollYRef.current.set(itemId, info.scrollY);
      }
      if (!syncEnabled || !syncTargetItemId) return;
      const { forward, next } = acceptSyncScroll(syncLockRef.current, pane, nowMs());
      syncLockRef.current = next;
      if (!forward) return;
      sendScrollCommand(pane === 'a' ? 'b' : 'a', syncTargetItemId, { pct: info.pct });
    },
    [sendScrollCommand, syncEnabled],
  );

  const handleTelemetry = useCallback((pane: SyncPane, info: BridgeTelemetryInfo) => {
    if (pane === 'a') setTelemetryA(info);
    else setTelemetryB(info);
  }, []);

  const handleThemeReady = useCallback((pane: SyncPane) => {
    if (pane === 'a') setThemeReadyA(true);
    else setThemeReadyB(true);
  }, []);

  const handleRuntimeError = useCallback((pane: SyncPane, err: BridgeRuntimeError) => {
    if (pane === 'a') setErrorsA((prev) => appendRuntimeError(prev, err));
    else setErrorsB((prev) => appendRuntimeError(prev, err));
  }, []);

  const handleSaveDraft = useCallback(
    (kind: DesignPinKind, note: string) => {
      if (!draftPin || !pinFeedback) return;
      const originKey = prevStudyKeyRef.current;
      const input: DesignPinInput = {
        page: draftPin.page,
        viewport: draftPin.viewport,
        theme: draftPin.theme,
        xPct: draftPin.xPct,
        yPct: draftPin.yPct,
        ...(draftPin.scrollY !== undefined ? { scrollY: draftPin.scrollY } : {}),
        ...(draftPin.docH !== undefined ? { docH: draftPin.docH } : {}),
        kind,
        note,
      };
      const result = pinFeedback.onAddPin(input);
      if (result && typeof (result as Promise<boolean>).then === 'function') {
        void (result as Promise<boolean>).then((ok) => {
          if (ok && prevStudyKeyRef.current === originKey) setDraftPin(null);
        });
      } else if (result !== false) {
        setDraftPin(null);
      }
    },
    [draftPin, pinFeedback],
  );

  const handleJump = (pin: DesignPin) => {
    const target = items.find((item) => item.path === pin.page) ?? null;
    if (!target) {
      pinFeedback?.onJumpExternal?.(pin);
      return;
    }
    setSelectedPinId(pin.id);
    if (!current) return;
    const targetId = target.id;
    const targetIsImage = isImageItem(target);

    if (activeMode === 'light-dark' && !targetIsImage) {
      const targetPane: SyncPane = pin.theme === 'dark' ? 'b' : 'a';
      const switchingSub = ldSub === 'swipe';
      const switchingItem = target.id !== current.id;
      if (switchingSub) setLdSub('split');
      if (switchingItem) handleSelect(target.id);
      if (pin.scrollY !== undefined) {
        const ready = targetPane === 'a' ? bridgeReadyA : bridgeReadyB;
        if (!switchingSub && !switchingItem && ready) sendScrollCommand(targetPane, targetId, { y: pin.scrollY });
        else pendingJumpRef.current = { pane: targetPane, itemId: targetId, y: pin.scrollY };
      }
    } else if (activeMode === 'side' && compared) {
      if (!targetIsImage && effectiveTheme !== pin.theme) setStudyTheme(pin.theme);
      if (target.id === compared[0].id) {
        if (pin.scrollY !== undefined) {
          if (bridgeReadyA) sendScrollCommand('a', compared[0].id, { y: pin.scrollY });
          else pendingJumpRef.current = { pane: 'a', itemId: compared[0].id, y: pin.scrollY };
        }
      } else if (target.id === compared[1].id) {
        if (pin.scrollY !== undefined) {
          if (bridgeReadyB) sendScrollCommand('b', compared[1].id, { y: pin.scrollY });
          else pendingJumpRef.current = { pane: 'b', itemId: compared[1].id, y: pin.scrollY };
        }
      } else {
        handleSelect(target.id);
        if (pin.scrollY !== undefined) pendingJumpRef.current = { pane: 'a', itemId: target.id, y: pin.scrollY };
      }
    } else {
      const leavingMode = activeMode !== 'single';
      const switchingItem = target.id !== current.id;
      if (leavingMode) changeMode('single');
      if (!targetIsImage && effectiveTheme !== pin.theme) setStudyTheme(pin.theme);
      if (switchingItem) handleSelect(target.id);
      if (pin.scrollY !== undefined) {
        if (!leavingMode && !switchingItem && bridgeReadyA) sendScrollCommand('a', targetId, { y: pin.scrollY });
        else pendingJumpRef.current = { pane: 'a', itemId: targetId, y: pin.scrollY };
      }
    }
    stageRef.current?.scrollIntoView?.({ block: 'nearest' });
  };

  // Apply a cross-beat external jump once the target beat's items mount in this stage.
  useEffect(() => {
    if (!pendingExternalJump) return;
    const target = items.find((item) => item.path === pendingExternalJump.page) ?? null;
    if (!target) return;
    const pin = pendingExternalJump;
    const targetIsImage = isImageItem(target);
    setSelectedPinId(pin.id);
    const leavingMode = activeMode !== 'single';
    const switchingItem = currentId !== target.id;
    if (leavingMode) changeMode('single');
    if (!targetIsImage && effectiveTheme !== pin.theme) setStudyTheme(pin.theme);
    if (switchingItem) onSelect(target.id);
    if (pin.scrollY !== undefined) {
      if (!leavingMode && !switchingItem && bridgeReadyA) {
        sendScrollCommand('a', target.id, { y: pin.scrollY });
      } else {
        pendingJumpRef.current = { pane: 'a', itemId: target.id, y: pin.scrollY };
      }
    }
    stageRef.current?.scrollIntoView?.({ block: 'nearest' });
    onExternalJumpConsumedRef.current?.();
  }, [
    activeMode,
    bridgeReadyA,
    changeMode,
    currentId,
    effectiveTheme,
    items,
    onSelect,
    pendingExternalJump,
    sendScrollCommand,
  ]);

  if (!current) return null;

  const cvdValue = cvdFilterStyle(cvd);
  const canvasStyle: CSSProperties | undefined = cvdValue ? { filter: cvdValue } : undefined;
  const sideActive = Boolean(sidePanel && activeMode === 'single' && !full);
  const toolbarRawUrl =
    activeMode === 'single' || activeMode === 'light-dark' || activeMode === 'matrix' ? current.rawUrl : null;
  const showPairSelectors = (activeMode === 'side' || activeMode === 'swipe') && compared !== null;
  const combinedErrors =
    activeMode === 'side' || (activeMode === 'light-dark' && ldSub === 'split')
      ? combineRuntimeErrors(errorsA, errorsB)
      : errorsA;
  const buildPinOverlay = (
    pane: SyncPane,
    item: StudioItem,
    frameTheme: Theme,
    themeFilter: Theme | null = null,
  ): ViewportPinOverlayProps | undefined => {
    if (!pinFeedback || !isItemPinnable(item)) return undefined;
    return {
      pins: pinFeedback.pins,
      ordinalMap,
      pinMode: effectivePinMode,
      readOnly: pinFeedback.readOnly,
      selectedPinId,
      liveScrollY: pane === 'a' ? liveScrollA : liveScrollB,
      liveDocH: pane === 'a' ? liveDocHA : liveDocHB,
      bridgeReady: pane === 'a' ? bridgeReadyA : bridgeReadyB,
      page: item.path,
      viewportKey: viewportKey(viewport),
      theme: frameTheme,
      themeFilter,
      onSelectPin: setSelectedPinId,
      onDropPin: setDraftPin,
      draftPin,
      onSaveDraft: handleSaveDraft,
      onCancelDraft: () => setDraftPin(null),
    };
  };

  return (
    <div
      className="studio-stage"
      data-mode={activeMode}
      data-full={full ? 'true' : undefined}
      data-side={sideActive ? 'true' : undefined}
      ref={stageRef}
    >
      {!full && (
        <StudyFilmstrip
          items={items}
          selectedId={current.id}
          onSelect={handleSelect}
          ticked={ticked}
          onTick={onTick}
          tickLabel={tickLabel}
          showTicks={showTicks}
          viewMode={filmstripMode}
          onViewMode={setFilmstripMode}
          disabled={tickDisabled}
          ariaLabel={filmstripLabel}
        />
      )}

      {!full && headerSlot}

      {!full && singlePort && (
        <p className="single-port-note mono" role="status">
          Single-port mode: previews sandboxed on cockpit origin
        </p>
      )}

      <div className="studio-body" data-side={sideActive ? 'true' : undefined}>
        <div className="cview studio-view">
          <div className="studio-toolbar" ref={barRef}>
            <div className="studio-toolbar-row">
              {full && <span className="cview-label">{current.label}</span>}
              <div className="cmodes studio-modes" role="group" aria-label="Stage view mode">
                {STAGE_MODE_ITEMS.map((m) => {
                  const allowed = modeAllowedFor(m.id, current, items.length);
                  const disabledTitle = !allowed
                    ? m.pairOnly && items.length < 2
                      ? 'Needs at least 2 items'
                      : 'Available for HTML pages only'
                    : undefined;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={activeMode === m.id}
                      disabled={!allowed}
                      title={disabledTitle}
                      onClick={() => changeMode(m.id)}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              {activeMode === 'light-dark' && (
                <div className="cmodes" role="group" aria-label="Light and dark layout">
                  <button type="button" aria-pressed={ldSub === 'split'} onClick={() => changeLdSub('split')}>
                    Split
                  </button>
                  <button type="button" aria-pressed={ldSub === 'swipe'} onClick={() => changeLdSub('swipe')}>
                    Swipe
                  </button>
                </div>
              )}
              <div className="studio-toolbar-actions">
                {pinFeedback && !pinFeedback.readOnly && (
                  <button
                    type="button"
                    className="btn ghost small studio-pin-toggle"
                    aria-pressed={effectivePinMode}
                    disabled={!canPinHere}
                    title={
                      canPinHere
                        ? 'Toggle Pin mode (P)'
                        : modeSupportsPin && !itemSupportsPin
                          ? disabledPinTooltip
                          : 'Pin mode is available in Single, Side by side, and Light × Dark split'
                    }
                    onClick={() => {
                      setDraftPin(null);
                      setPinMode((v) => !v);
                    }}
                  >
                    Pin
                  </button>
                )}
                {!full && canonToggle}
                <button
                  ref={legendTriggerRef}
                  type="button"
                  className="btn ghost small studio-shortcut-trigger"
                  aria-haspopup="dialog"
                  aria-expanded={legendOpen}
                  aria-label="Keyboard shortcuts"
                  title="Keyboard shortcuts (?)"
                  onClick={() => setLegendOpen((v) => !v)}
                >
                  ?
                </button>
                {full && <span className="chint">Back or Esc to return</span>}
                <button
                  ref={backBtnRef}
                  type="button"
                  className="btn ghost small"
                  onClick={() => onFull(!full)}
                >
                  {full ? 'Back' : 'Full view'}
                </button>
              </div>
            </div>

            <div className="studio-toolbar-row studio-qa-row">
              {activeMode === 'sheet' ? (
                <div className="vbar-group" />
              ) : activeMode !== 'matrix' ? (
                <ViewportBar
                  viewport={viewport}
                  onViewport={handleViewportChange}
                  presets={customPresets}
                  studyTheme={activeMode === 'light-dark' || allVisibleImages ? undefined : studyTheme}
                  onStudyTheme={activeMode === 'light-dark' || allVisibleImages ? undefined : setStudyTheme}
                  rawUrl={toolbarRawUrl}
                />
              ) : (
                <div className="vbar-group">
                  {!allVisibleImages && (
                    <div className="cmodes" role="group" aria-label="Study theme">
                      {(['auto', 'light', 'dark'] as const).map((t) => (
                        <button key={t} type="button" aria-pressed={studyTheme === t} onClick={() => setStudyTheme(t)}>
                          {t === 'auto' ? 'Auto' : t === 'light' ? 'Light' : 'Dark'}
                        </button>
                      ))}
                    </div>
                  )}
                  {toolbarRawUrl && (
                    <a className="btn ghost small" href={toolbarRawUrl} target="_blank" rel="noopener noreferrer">
                      Open raw ↗
                    </a>
                  )}
                </div>
              )}

              <div className="studio-qa-controls">
                <label className="studio-select">
                  <span>CVD</span>
                  <select
                    aria-label="Color vision deficiency simulation"
                    value={cvd}
                    onChange={(e) => setCvd(e.target.value as CvdMode)}
                  >
                    {CVD_MODES.map((m) => (
                      <option key={m} value={m}>
                        {CVD_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </label>
                {activeMode !== 'sheet' && (
                  <label className="studio-select">
                    <span>Grid</span>
                    <select
                      aria-label="Alignment grid overlay"
                      value={grid}
                      onChange={(e) => handleGridChange(e.target.value as GridOverlayMode)}
                    >
                      {GRID_OVERLAY_MODES.map((g) => (
                        <option key={g} value={g}>
                          {GRID_OVERLAY_LABELS[g]}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {syncMode !== null && !allVisibleImages && (
                  <button
                    type="button"
                    className="btn ghost small studio-sync"
                    aria-pressed={syncEnabled}
                    onClick={() => {
                      syncLockRef.current = { leader: null, until: 0 };
                      setSyncPrefs((prev) => ({ ...prev, [syncMode]: !prev[syncMode] }));
                    }}
                  >
                    Sync scroll
                  </button>
                )}
              </div>
            </div>

            {showPairSelectors && compared && (
              <div className="studio-toolbar-row studio-pair-row">
                <label className="studio-select">
                  <span>Page A</span>
                  <select aria-label="Compare page A" value={compared[0].id} onChange={(e) => setPaneA(e.target.value)}>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="studio-select">
                  <span>Page B</span>
                  <select aria-label="Compare page B" value={compared[1].id} onChange={(e) => setPaneB(e.target.value)}>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {activeMode !== 'side' && activeMode !== 'sheet' && <StudyMetaStrip meta={current.meta} />}

          <div className="studio-canvas" data-cvd={cvd} style={canvasStyle}>
            {activeMode === 'sheet' ? (
              <ContactSheet
                items={items}
                selectedId={current.id}
                pins={pinFeedback?.pins}
                onOpen={(id) => {
                  pendingJumpRef.current = null;
                  onSelect(id);
                  changeMode('single');
                }}
                ticked={ticked}
                onTick={onTick}
                tickLabel={tickLabel}
                showTicks={showTicks}
                tickDisabled={tickDisabled}
              />
            ) : activeMode === 'single' ? (
              current.src ? (
                <ViewportFrame
                  key={current.id}
                  title={current.label}
                  src={current.src}
                  viewport={viewport}
                  presets={customPresets}
                  media={current.media}
                  theme={effectiveTheme}
                  grid={grid}
                  onBridgeReady={(info) => handleBridgeReady('a', current.id, info)}
                  onScroll={(info) => handlePaneScroll('a', current.id, null, info)}
                  onEscape={stableEscape}
                  onTelemetry={(info) => handleTelemetry('a', info)}
                  onRuntimeError={(err) => handleRuntimeError('a', err)}
                  onThemeReady={() => handleThemeReady('a')}
                  scrollCommand={scrollCommandFor(scrollCmdA, frameScope, current.id)}
                  pinOverlay={buildPinOverlay('a', current, effectiveTheme)}
                />
              ) : (
                <div className="cframe-missing">Page missing: {current.path}</div>
              )
            ) : activeMode === 'side' && compared ? (
              <div className="cpair">
                {compared.map((item, idx) => {
                  const pane: SyncPane = idx === 0 ? 'a' : 'b';
                  const other = compared[idx === 0 ? 1 : 0];
                  return (
                    <figure key={`${pane}:${item.id}`}>
                      {item.src ? (
                        <ViewportFrame
                          title={item.label}
                          src={item.src}
                          viewport={viewport}
                          presets={customPresets}
                          media={item.media}
                          theme={effectiveTheme}
                          grid={grid}
                          onBridgeReady={(info) => handleBridgeReady(pane, item.id, info)}
                          onScroll={(info) => handlePaneScroll(pane, item.id, other.id, info)}
                          onEscape={stableEscape}
                          onTelemetry={(info) => handleTelemetry(pane, info)}
                          onRuntimeError={(err) => handleRuntimeError(pane, err)}
                          onThemeReady={() => handleThemeReady(pane)}
                          scrollCommand={scrollCommandFor(pane === 'a' ? scrollCmdA : scrollCmdB, frameScope, item.id)}
                          pinOverlay={buildPinOverlay(pane, item, effectiveTheme)}
                        />
                      ) : (
                        <div className="cframe-missing">Page missing: {item.path}</div>
                      )}
                      <figcaption>
                        <span className="cpair-label">{item.label}</span>
                        {item.source && <span className="src mono">{item.source}</span>}
                        {item.rawUrl && (
                          <a className="btn ghost small" href={item.rawUrl} target="_blank" rel="noopener noreferrer">
                            Open raw ↗
                          </a>
                        )}
                        <StudyMetaStrip meta={item.meta} />
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            ) : activeMode === 'swipe' && compared ? (
              <SwipeStage
                first={{
                  label: compared[0].label,
                  source: showSwipeSource ? compared[0].source : undefined,
                  src: compared[0].src,
                  rawUrl: compared[0].rawUrl,
                  missing: compared[0].path,
                  media: compared[0].media,
                }}
                second={{
                  label: compared[1].label,
                  source: showSwipeSource ? compared[1].source : undefined,
                  src: compared[1].src,
                  rawUrl: compared[1].rawUrl,
                  missing: compared[1].path,
                  media: compared[1].media,
                }}
                viewport={viewport}
                presets={customPresets}
                theme={effectiveTheme}
                grid={grid}
                reveal={reveal}
                onReveal={setReveal}
                swapped={swapped}
                onSwap={handleSwap}
                onBridgeReady={(info) => handleBridgeReady('a', (swapped ? compared[1] : compared[0]).id, info)}
                onScroll={(info) => handlePaneScroll('a', (swapped ? compared[1] : compared[0]).id, null, info)}
                onEscape={stableEscape}
                scrollCommand={scrollCommandFor(scrollCmdA, frameScope, (swapped ? compared[1] : compared[0]).id)}
              />
            ) : activeMode === 'light-dark' ? (
              ldSub === 'split' ? (
                <div className="cpair">
                  {(['light', 'dark'] as const).map((layerTheme, idx) => {
                    const pane: SyncPane = idx === 0 ? 'a' : 'b';
                    const layerLabel = `${current.label} · ${layerTheme === 'light' ? 'Light' : 'Dark'}`;
                    return (
                      <figure key={`${pane}:${layerTheme}:${current.id}`}>
                        {current.src ? (
                          <ViewportFrame
                            title={layerLabel}
                            src={current.src}
                            viewport={viewport}
                            presets={customPresets}
                            theme={layerTheme}
                            grid={grid}
                            onBridgeReady={(info) => handleBridgeReady(pane, current.id, info)}
                            onScroll={(info) => handlePaneScroll(pane, current.id, current.id, info)}
                            onEscape={stableEscape}
                            onTelemetry={(info) => handleTelemetry(pane, info)}
                            onRuntimeError={(err) => handleRuntimeError(pane, err)}
                            onThemeReady={() => handleThemeReady(pane)}
                            scrollCommand={scrollCommandFor(pane === 'a' ? scrollCmdA : scrollCmdB, frameScope, current.id)}
                            pinOverlay={buildPinOverlay(pane, current, layerTheme, layerTheme)}
                          />
                        ) : (
                          <div className="cframe-missing">Page missing: {current.path}</div>
                        )}
                        <figcaption>
                          <span className="cpair-label">{layerLabel}</span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              ) : (
                <SwipeStage
                  first={{
                    label: `${current.label} · Light`,
                    src: current.src,
                    missing: current.path,
                    theme: 'light',
                  }}
                  second={{
                    label: `${current.label} · Dark`,
                    src: current.src,
                    missing: current.path,
                    theme: 'dark',
                  }}
                  viewport={viewport}
                  presets={customPresets}
                  grid={grid}
                  reveal={reveal}
                  onReveal={setReveal}
                  swapped={swapped}
                  onSwap={handleSwap}
                  onBridgeReady={(info) => handleBridgeReady('a', current.id, info)}
                  onScroll={(info) => handlePaneScroll('a', current.id, null, info)}
                  onEscape={stableEscape}
                  scrollCommand={scrollCommandFor(scrollCmdA, frameScope, current.id)}
                />
              )
            ) : current.src ? (
              <ResponsiveMatrix
                key={current.id}
                src={current.src}
                title={current.label}
                theme={effectiveTheme}
                grid={grid}
                full={full}
                onBridgeReady={(info) => handleBridgeReady('a', current.id, info)}
                onEscape={stableEscape}
                scrollCommand={scrollCommandFor(scrollCmdA, frameScope, current.id)}
              />
            ) : (
              <div className="cframe-missing">Page missing: {current.path}</div>
            )}
          </div>

          {!full && !allVisibleImages && activeMode !== 'sheet' && (
            <CraftTelemetryStrip
              mode={activeMode}
              ldSub={ldSub}
              telemetryA={telemetryA}
              telemetryB={telemetryB}
              themeReadyA={themeReadyA}
              themeReadyB={themeReadyB}
              errors={combinedErrors}
              page={current.path}
              expanded={errorsExpanded}
              onToggleExpanded={() => setErrorsExpanded((v) => !v)}
            />
          )}
        </div>

        {sidePanel && (
          <div className="studio-side" data-hidden={full ? 'true' : undefined} hidden={full || undefined}>
            {sidePanel}
          </div>
        )}
      </div>

      {!full && pinFeedback && (pinFeedback.pins.length > 0 || effectivePinMode) && (
        <FeedbackLedger
          pins={pinFeedback.pins}
          pinMode={effectivePinMode}
          readOnly={pinFeedback.readOnly}
          isRound={pinFeedback.isRound}
          selectedPinId={selectedPinId}
          saving={pinFeedback.saving}
          error={pinFeedback.error}
          title={pinFeedback.title}
          target={pinFeedback.target}
          stageDirectionText={
            stageDirectionContext && !pinFeedback.isRound
              ? () =>
                  formatStageDirection({
                    study: stageDirectionContext.study,
                    page: current.path,
                    viewport: viewportKey(viewport),
                    theme: effectiveTheme,
                    pins: pinFeedback.pins,
                    canon: stageDirectionContext.canon,
                  })
              : undefined
          }
          onJump={handleJump}
          onToggleResolve={
            pinFeedback.onToggleResolve
              ? (id) => {
                  void pinFeedback.onToggleResolve?.(id);
                }
              : undefined
          }
          onDelete={
            pinFeedback.onDelete
              ? (id) => {
                  void pinFeedback.onDelete?.(id);
                }
              : undefined
          }
          onClearResolved={
            pinFeedback.onClearResolved
              ? () => {
                  void pinFeedback.onClearResolved?.();
                }
              : undefined
          }
          onClearAll={
            pinFeedback.onClearAll
              ? () => {
                  void pinFeedback.onClearAll?.();
                }
              : undefined
          }
        />
      )}

      {!full && footerSlot && <div className="studio-footer">{footerSlot}</div>}

      <ShortcutLegend open={legendOpen} onClose={() => setLegendOpen(false)} returnFocusRef={legendTriggerRef} />
    </div>
  );
}
