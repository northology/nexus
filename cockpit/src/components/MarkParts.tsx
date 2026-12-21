import { useState, type ReactNode } from 'react';
import type { GateItem, Mark } from '../../../core/types.ts';

export const TALLY_LABELS: Record<Mark, string> = { accepted: 'Accepted', revise: 'Revise', declined: 'Declined' };

/** Counts per mark, then the unmarked rows. A gate keeps its words; a review passes Keep, Revise and Remove. */
export function Tally({ items, marks, labels = TALLY_LABELS }: { items: GateItem[]; marks: Record<string, Mark>; labels?: Record<Mark, string> }) {
  const c: Record<Mark, number> = { accepted: 0, revise: 0, declined: 0 };
  // A retire row counts in its own words: accepted retires the guardrail, declined keeps it.
  let retired = 0;
  let kept = 0;
  for (const item of items) {
    const m = marks[item.name];
    if (m === 'accepted' && item.retire) retired += 1;
    else if (m === 'declined' && item.retire) kept += 1;
    else if (m) c[m] += 1;
  }
  const unmarked = items.length - c.accepted - c.revise - c.declined - retired - kept;
  return (
    <div className="tally">
      <span>
        {labels.accepted} <b className="mono">{c.accepted}</b>
      </span>
      {items.some((i) => i.retire) && (
        <>
          <span>
            Retire <b className="mono">{retired}</b>
          </span>
          <span>
            Keep <b className="mono">{kept}</b>
          </span>
        </>
      )}
      <span>
        {labels.revise} <b className="mono">{c.revise}</b>
      </span>
      <span>
        {labels.declined} <b className="mono">{c.declined}</b>
      </span>
      <span>
        Unmarked <b className="mono">{unmarked}</b>
      </span>
    </div>
  );
}

/** `disabled` locks the note while an answer is on its way; a gate passes none, and its markup is unchanged. */
export function SubmitBar({ left, hint, note, onNote, disabled, children }: { left?: ReactNode; hint: string; note: string; onNote: (v: string) => void; disabled?: boolean; children: ReactNode }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const showNote = noteOpen || note.length > 0;
  return (
    <div className="submit">
      <div className="submit-left">
        {left}
        <button type="button" className="note-toggle" aria-expanded={showNote} onClick={() => setNoteOpen((v) => !v)}>
          {showNote ? 'Hide gate note' : 'Add gate note'}
        </button>
        <label className="note-field" data-mobile-collapsed={showNote ? undefined : 'true'}>
          <span>Note to the agent (optional)</span>
          <textarea rows={2} maxLength={2000} value={note} disabled={disabled} onChange={(e) => onNote(e.target.value)} />
        </label>
      </div>
      <div className="send">
        <span className="hint">{hint}</span>
        <div className="send-actions">{children}</div>
      </div>
    </div>
  );
}
