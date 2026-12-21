import { useState } from 'react';
import { outcomeText, roundOf } from '../../../core/concept-text.ts';
import type { DesignPin, GateOption, GateView as Gate } from '../../../core/types.ts';
import type { AnswerBody } from '../api/client.ts';

export interface RoundVotePanelProps {
  gate: Gate;
  current: GateOption;
  tickedNames: readonly string[];
  readOnly: boolean;
  sending: boolean;
  onSubmit: (body: AnswerBody) => void;
  chosenHref?: string | undefined;
  layout: 'side' | 'below';
  onTick?: ((name: string, checked: boolean) => void) | undefined;
  stagedPins?: readonly DesignPin[] | undefined;
}

/**
 * Voting panel for an active-build `concept-pick` round rendered inside Design Studio (`~round`):
 * sits beside `<StudioStage />` in `Single` mode when `Canon` is closed, or folds cleanly below.
 */
export function RoundVotePanel({
  gate,
  current,
  tickedNames,
  readOnly,
  sending,
  onSubmit,
  chosenHref,
  layout,
  onTick,
  stagedPins,
}: RoundVotePanelProps) {
  const [note, setNote] = useState('');
  const options = gate.request.options ?? [];
  const tickedSet = new Set(tickedNames);
  const picks = options.map((o) => o.name).filter((name) => tickedSet.has(name));
  const text = note.trim();
  const noted = text ? { note: text } : {};
  const pinCount = stagedPins?.length ?? 0;
  const attached = pinCount > 0 && stagedPins ? { pins: [...stagedPins] } : {};
  const round = roundOf(gate, 1);

  return (
    <section className="cpanel round-layout" data-layout={layout} aria-label="Round decision">
      {layout === 'side' ? (
        <>
          <h3>{current.label}</h3>
          {current.source && <span className="src mono">{current.source}</span>}
          <span className="cpath mono">{current.page}</span>
        </>
      ) : (
        <div className="round-meta-row">
          <span className="round-meta-label">
            Selected: <b>{current.label}</b>
          </span>
          {current.source && <span className="src mono">{current.source}</span>}
          <span className="cpath mono">{current.page}</span>
        </div>
      )}

      {onTick && (
        <label className="ccombine">
          <input
            type="checkbox"
            checked={tickedSet.has(current.name)}
            disabled={sending}
            onChange={(e) => onTick(current.name, e.target.checked)}
          />
          {readOnly ? 'Compare' : 'Combine'}
        </label>
      )}

      {gate.answers && (
        <div className="round-answered">
          <p className="coutcome" role="status">
            {outcomeText(round)}
          </p>
          {chosenHref && (
            <p className="cseen">
              <a href={chosenHref}>See it in Chosen</a>
            </p>
          )}
        </div>
      )}

      {!readOnly && (
        <>
          {pinCount > 0 && (
            <p className="round-pins-summary mono" role="status">
              {pinCount} visual {pinCount === 1 ? 'pin' : 'pins'} will be attached to this vote
            </p>
          )}
          <div className="cacts">
            <button
              type="button"
              className="btn"
              disabled={sending}
              onClick={() => onSubmit({ choice: current.name, ...noted, ...attached })}
            >
              Pick this
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={sending || picks.length < 2}
              onClick={() => onSubmit({ choices: picks, ...noted, ...attached })}
            >
              Combine {picks.length}
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={sending || !text}
              onClick={() => onSubmit({ none: true, note: text, ...attached })}
            >
              None of these
            </button>
          </div>
          <label className="note-field">
            <span>Note to the agent (needed for none of these)</span>
            <textarea rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {!text && <span className="chint">Write a note to send none of these</span>}
        </>
      )}
    </section>
  );
}
