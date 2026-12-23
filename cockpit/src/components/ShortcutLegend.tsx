import { useEffect, useRef, type RefObject } from 'react';
import { STUDIO_SHORTCUT_ROWS } from '../lib/shortcuts.ts';

export interface ShortcutLegendProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null> | undefined;
}

/**
 * Hairline flat `role="dialog"` legend for Design Studio keyboard shortcuts, toggled by `?`.
 * Closes on `Esc`, backdrop click, or `Close`, and restores focus to the opener.
 */
export function ShortcutLegend({ open, onClose, returnFocusRef }: ShortcutLegendProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.key === 'Tab') {
        // Close is the only control in the dialog, so Tab in either direction stays on it.
        e.preventDefault();
        closeBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      const target = returnFocusRef?.current ?? prevFocusRef.current;
      if (target && target.isConnected) target.focus();
    };
  }, [open, returnFocusRef]);

  if (!open) return null;

  return (
    <div
      className="shortcut-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="shortcut-legend"
        role="dialog"
        aria-modal="true"
        aria-label="Design Studio keyboard shortcuts"
      >
        <div className="shortcut-legend-head">
          <h2>Keyboard shortcuts</h2>
          <button ref={closeBtnRef} type="button" className="btn ghost small" onClick={onClose}>
            Close
          </button>
        </div>
        <table className="shortcut-table">
          <tbody>
            {STUDIO_SHORTCUT_ROWS.map((row) => (
              <tr key={row.key}>
                <th scope="row">
                  <kbd className="mono">{row.key}</kbd>
                </th>
                <td>{row.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="shortcut-legend-note">
          Ignored while typing in inputs or using Ctrl / Meta / Alt combos. Rail toggle ([) remains global.
        </p>
      </div>
    </div>
  );
}
