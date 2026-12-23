import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';
import type { DesignMediaKind, DesignPin, DesignPinKind } from '../../../core/types.ts';
import {
  PIN_KIND_META,
  clampComposerAnchor,
  composerPositionStyle,
  computePinCoords,
  pinRenderTop,
  pinsForFrame,
} from '../lib/feedback.ts';

const PIN_KINDS: readonly DesignPinKind[] = ['keep', 'tweak', 'fix', 'question'];

export interface DraftPin {
  page: string;
  viewport: string;
  theme: 'light' | 'dark';
  xPct: number;
  yPct: number;
  scrollY?: number | undefined;
  docH?: number | undefined;
}

export interface PinOverlayProps {
  pins: readonly DesignPin[];
  /** Optional 1-based ordinal lookup matching the full `<FeedbackLedger />` order. */
  ordinalMap?: ReadonlyMap<string, number> | undefined;
  media?: DesignMediaKind | undefined;
  pinMode: boolean;
  readOnly?: boolean | undefined;
  selectedPinId?: string | null | undefined;
  liveScrollY: number;
  liveDocH?: number | undefined;
  bridgeReady: boolean;
  scale: number;
  page: string;
  viewportKey: string;
  theme: 'light' | 'dark';
  themeFilter?: 'light' | 'dark' | null | undefined;
  onSelectPin: (id: string) => void;
  onDropPin: (draft: DraftPin) => void;
  draftPin: DraftPin | null;
  onSaveDraft: (kind: DesignPinKind, note: string) => void;
  onCancelDraft: () => void;
}

function DraftPinComposer({
  draft,
  liveScrollY,
  scrollAnchored,
  media,
  scale,
  onSave,
  onCancel,
}: {
  draft: DraftPin;
  liveScrollY: number;
  scrollAnchored: boolean;
  media: DesignMediaKind;
  scale: number;
  onSave: (kind: DesignPinKind, note: string) => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<DesignPinKind>('tweak');
  const [note, setNote] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const trimmed = note.trim();
  const anchor = clampComposerAnchor(draft.xPct, draft.yPct);
  const markerTop =
    draft.scrollY !== undefined && scrollAnchored
      ? pinRenderTop(
          {
            id: 'draft',
            page: draft.page,
            viewport: draft.viewport,
            theme: draft.theme,
            xPct: draft.xPct,
            yPct: draft.yPct,
            scrollY: draft.scrollY,
            kind,
            note: '',
            created: '',
          },
          liveScrollY,
          scale,
          scrollAnchored,
        )
      : `${draft.yPct}%`;

  const composerStyle: CSSProperties = composerPositionStyle(draft.xPct, draft.yPct);

  const submit = () => {
    if (!trimmed) return;
    onSave(kind, trimmed);
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  // Arrows move and choose at once, as a native radio group does, and Tab goes on to the note.
  const onKindKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const by = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (by === 0) return;
    const to = (PIN_KINDS.indexOf(kind) + by + PIN_KINDS.length) % PIN_KINDS.length;
    const next = PIN_KINDS[to];
    if (next === undefined) return;
    e.preventDefault();
    setKind(next);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      e.nativeEvent.stopPropagation();
      submit();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.nativeEvent.stopPropagation();
      onCancel();
    }
  };

  return (
    <>
      <span
        className="pin-marker pin-marker-draft mono"
        style={{ left: `${draft.xPct}%`, top: markerTop }}
        aria-hidden="true"
      >
        {PIN_KIND_META[kind].glyph}
      </span>
      <form
        className="pin-composer"
        style={composerStyle}
        data-flip-x={anchor.flipX ? 'true' : undefined}
        data-flip-y={anchor.flipY ? 'true' : undefined}
        aria-label="New visual pin"
        onClick={(e) => e.stopPropagation()}
        onSubmit={onFormSubmit}
        onKeyDown={onKeyDown}
      >
        <div className="pin-composer-head">
          <span className="pin-composer-title">New pin</span>
          <span className="pin-composer-meta mono">
            {draft.viewport} · {draft.theme}
            {draft.scrollY !== undefined
              ? ` · y=${draft.scrollY}`
              : media === 'image'
                ? null
                : ' · viewport-locked'}
          </span>
        </div>
        <div className="pin-kind-group" role="radiogroup" aria-label="Pin kind" onKeyDown={onKindKey}>
          {PIN_KINDS.map((k) => {
            const meta = PIN_KIND_META[k];
            const checked = kind === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                className="pin-kind-btn mono"
                onClick={() => setKind(k)}
              >
                {meta.glyph} {meta.label}
              </button>
            );
          })}
        </div>
        <textarea
          ref={textareaRef}
          className="pin-composer-input"
          rows={2}
          maxLength={2000}
          placeholder="Note for the agent…"
          aria-label="Pin note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="pin-composer-actions">
          <span className="pin-composer-hint mono">Ctrl/Cmd+Enter save · Esc cancel</span>
          <button type="button" className="btn ghost small" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn small" disabled={!trimmed}>
            Save pin
          </button>
        </div>
      </form>
    </>
  );
}

/**
 * Unscaled visual pin overlay hosted inside `ViewportFrame` (`.vstage` or `.cframe-overlay-wrap`).
 * In Interact mode (`pointer-events: none`), iframe scrolling and hover tooltips work untouched while markers remain
 * clickable; in Pin mode (`pointer-events: auto; cursor: crosshair`), clicking drops an inline draft composer.
 */
export function PinOverlay({
  pins,
  ordinalMap,
  media = 'html',
  pinMode,
  readOnly = false,
  selectedPinId = null,
  liveScrollY,
  liveDocH,
  bridgeReady,
  scale,
  page,
  viewportKey,
  theme,
  themeFilter = null,
  onSelectPin,
  onDropPin,
  draftPin,
  onSaveDraft,
  onCancelDraft,
}: PinOverlayProps) {
  const activePinMode = pinMode && !readOnly;
  const scrollAnchored = media === 'image' ? viewportKey !== 'fit' : bridgeReady;
  const visiblePins = pinsForFrame(pins, page, { selectedPinId, themeFilter });
  const fallbackOrdinals = new Map<string, number>();
  pins.forEach((pin, idx) => fallbackOrdinals.set(pin.id, idx + 1));

  const onOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!activePinMode || e.target !== e.currentTarget) return;
    const coords = computePinCoords(
      e.clientX,
      e.clientY,
      e.currentTarget.getBoundingClientRect(),
      scrollAnchored ? liveScrollY : undefined,
      scrollAnchored ? liveDocH : undefined,
    );
    onDropPin({
      page,
      viewport: viewportKey,
      theme,
      ...coords,
    });
  };

  const showDraft =
    draftPin !== null &&
    !readOnly &&
    draftPin.page === page &&
    (!themeFilter || draftPin.theme === themeFilter);

  const draftKey = draftPin
    ? `${draftPin.page}:${draftPin.viewport}:${draftPin.theme}:${draftPin.xPct}:${draftPin.yPct}:${draftPin.scrollY ?? 'locked'}`
    : '';

  return (
    <div
      className="pin-overlay"
      data-mode={activePinMode ? 'pin' : 'interact'}
      onClick={onOverlayClick}
    >
      {visiblePins.map((pin) => {
        const ordinal = ordinalMap?.get(pin.id) ?? fallbackOrdinals.get(pin.id) ?? 0;
        const selected = pin.id === selectedPinId;
        const meta = PIN_KIND_META[pin.kind];
        return (
          <button
            key={pin.id}
            type="button"
            className="pin-marker mono"
            style={{
              left: `${pin.xPct}%`,
              top: pinRenderTop(pin, liveScrollY, scale, scrollAnchored),
            }}
            data-selected={selected ? 'true' : undefined}
            data-resolved={pin.resolved ? 'true' : undefined}
            data-kind={pin.kind}
            aria-pressed={selected}
            aria-label={`Pin ${ordinal} (${meta.label}): ${pin.note}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPin(pin.id);
            }}
          >
            {ordinal}
          </button>
        );
      })}
      {showDraft && draftPin && (
        <DraftPinComposer
          key={draftKey}
          draft={draftPin}
          liveScrollY={liveScrollY}
          scrollAnchored={scrollAnchored}
          media={media}
          scale={scale}
          onSave={onSaveDraft}
          onCancel={onCancelDraft}
        />
      )}
    </div>
  );
}
