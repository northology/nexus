import { useEffect, useRef, useState } from 'react';
import type { DesignPin } from '../../../core/types.ts';
import { PIN_KIND_META, formatFeedbackPrompt } from '../lib/feedback.ts';
import { Mark } from './Mark.tsx';

export interface FeedbackLedgerProps {
  pins: readonly DesignPin[];
  pinMode?: boolean | undefined;
  readOnly?: boolean | undefined;
  /** True for active-build concept-pick rounds (omits Resolve/Reopen, Clear resolved, and Stage direction). */
  isRound?: boolean | undefined;
  selectedPinId?: string | null | undefined;
  saving?: boolean | undefined;
  error?: string | null | undefined;
  title: string;
  target: string;
  stageDirectionText?: (() => string) | undefined;
  onJump: (pin: DesignPin) => void;
  onToggleResolve?: ((id: string) => void) | undefined;
  onDelete?: ((id: string) => void) | undefined;
  onClearResolved?: (() => void) | undefined;
  onClearAll?: (() => void) | undefined;
}

const STATUS_TIMEOUT_MS = 1800;

/**
 * Hairline-ruled visual feedback ledger beneath `StudioStage`: graphite and line-form marks only (zero Signal Red),
 * stable 1-based ordinals matching `<PinOverlay />`, clipboard-only prompt/direction exports, and inline two-step
 * `Clear all` confirmation when open pins exist.
 */
export function FeedbackLedger({
  pins,
  pinMode = false,
  readOnly = false,
  isRound = false,
  selectedPinId = null,
  saving = false,
  error = null,
  title,
  target,
  stageDirectionText,
  onJump,
  onToggleResolve,
  onDelete,
  onClearResolved,
  onClearAll,
}: FeedbackLedgerProps) {
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [confirmClear, setConfirmClear] = useState(false);
  const [status, setStatus] = useState('');
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openCount = pins.reduce((acc, p) => acc + (p.resolved ? 0 : 1), 0);
  const resolvedCount = pins.length - openCount;

  useEffect(() => {
    if (resolvedCount === 0 && filter !== 'open') setFilter('open');
  }, [resolvedCount, filter]);

  useEffect(() => {
    if ((openCount === 0 || readOnly) && confirmClear) setConfirmClear(false);
  }, [openCount, readOnly, confirmClear]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current);
    };
  }, []);

  if (pins.length === 0 && !pinMode) return null;

  const announce = (msg: string) => {
    setStatus(msg);
    if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setStatus('');
      statusTimerRef.current = null;
    }, STATUS_TIMEOUT_MS);
  };

  const copyText = async (text: string, doneLabel: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy(null);
      announce(doneLabel);
    } catch {
      setManualCopy(text);
      announce('Copy manually below');
    }
  };

  const handleClearAllClick = () => {
    if (!onClearAll) return;
    if (openCount > 0) {
      setConfirmClear(true);
      return;
    }
    onClearAll();
  };

  const confirmClearAll = () => {
    setConfirmClear(false);
    onClearAll?.();
  };

  const activeFilter: 'open' | 'all' = resolvedCount > 0 ? filter : 'open';
  const indexedPins = pins.map((pin, idx) => ({ pin, ordinal: idx + 1 }));
  const visibleRows = activeFilter === 'all' ? indexedPins : indexedPins.filter(({ pin }) => pin.resolved !== true);

  return (
    <section className="feedback-ledger" aria-label="Visual feedback ledger">
      <div className="feedback-head">
        <div className="feedback-head-title">
          <h2>Feedback</h2>
          <span className="feedback-counts mono">
            {openCount} open
            {resolvedCount > 0 ? ` · ${resolvedCount} resolved` : ''}
            {saving ? ' · saving…' : ''}
          </span>
          {/* Always here: a screen reader only announces text put into a live region it already knows. */}
          <span className="feedback-status mono" aria-live="polite">
            {status}
          </span>
        </div>

        <div className="feedback-actions">
          {resolvedCount > 0 && (
            <div className="cmodes feedback-filter" role="group" aria-label="Filter pins">
              <button type="button" aria-pressed={activeFilter === 'open'} onClick={() => setFilter('open')}>
                Open
              </button>
              <button type="button" aria-pressed={activeFilter === 'all'} onClick={() => setFilter('all')}>
                All
              </button>
            </div>
          )}

          <button
            type="button"
            className="btn ghost small"
            disabled={openCount === 0}
            onClick={() =>
              void copyText(
                formatFeedbackPrompt({ title, target, isRound, pins }),
                'Copied prompt',
              )
            }
          >
            Copy feedback as prompt
          </button>

          {!isRound && stageDirectionText && (
            <button
              type="button"
              className="btn ghost small"
              onClick={() => void copyText(stageDirectionText(), 'Copied direction')}
            >
              Stage direction
            </button>
          )}

          {!isRound && !readOnly && resolvedCount > 0 && onClearResolved && (
            <button type="button" className="btn ghost small" onClick={onClearResolved}>
              Clear resolved
            </button>
          )}

          {!readOnly && pins.length > 0 && onClearAll && (
            confirmClear ? (
              <span className="feedback-confirm" role="group" aria-label="Confirm clearing all pins">
                <button type="button" className="btn small" onClick={confirmClearAll}>
                  Confirm clear?
                </button>
                <button type="button" className="btn ghost small" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </span>
            ) : (
              <button type="button" className="btn ghost small" onClick={handleClearAllClick}>
                Clear all
              </button>
            )
          )}
        </div>
      </div>

      {error && (
        <p className="feedback-error" role="alert">
          {error}
        </p>
      )}

      {manualCopy !== null && (
        <div className="feedback-manual-copy">
          <textarea
            className="copy-manual mono"
            readOnly
            rows={4}
            value={manualCopy}
            aria-label="Feedback Markdown to copy manually"
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className="btn ghost small" onClick={() => setManualCopy(null)}>
            Dismiss
          </button>
        </div>
      )}

      {pins.length === 0 ? (
        <p className="feedback-empty">
          Pin mode active — click anywhere on the preview to drop a pin, or press P / Esc to return to Interact.
        </p>
      ) : visibleRows.length === 0 ? (
        <p className="feedback-empty">No open pins. Switch filter to All to view resolved pins.</p>
      ) : (
        <ul className="feedback-rows">
          {visibleRows.map(({ pin, ordinal }) => {
            const meta = PIN_KIND_META[pin.kind];
            const selected = pin.id === selectedPinId;
            return (
              <li
                key={pin.id}
                className="feedback-row"
                data-selected={selected ? 'true' : undefined}
                data-resolved={pin.resolved ? 'true' : undefined}
              >
                <span className="feedback-mark">
                  <Mark kind={pin.resolved ? 'faint' : meta.mark} />
                </span>
                <span className="feedback-ordinal mono">#{ordinal}</span>
                <div className="feedback-body">
                  <div className="feedback-meta mono">
                    <span className="feedback-kind">
                      {meta.glyph} {meta.label.toLowerCase()}
                    </span>
                    <span className="feedback-loc">
                      {pin.page} · {pin.viewport} · {pin.theme}
                      {pin.scrollY === undefined ? '' : ` · y=${pin.scrollY}`}
                    </span>
                    {pin.scrollY === undefined && <span className="feedback-tag">viewport-locked</span>}
                    {pin.resolved && <span className="feedback-tag">resolved</span>}
                  </div>
                  <p className="feedback-note">{pin.note}</p>
                </div>
                <div className="feedback-row-actions">
                  <button type="button" className="btn ghost small" onClick={() => onJump(pin)}>
                    Jump
                  </button>
                  {!isRound && !readOnly && onToggleResolve && (
                    <button type="button" className="btn ghost small" onClick={() => onToggleResolve(pin.id)}>
                      {pin.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  )}
                  {!readOnly && onDelete && (
                    <button type="button" className="btn ghost small" onClick={() => onDelete(pin.id)}>
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
