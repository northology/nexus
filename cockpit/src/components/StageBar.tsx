import type { DesignBeat } from '../../../core/types.ts';

export type StageTab = DesignBeat | 'all';

export interface StageBarProps {
  active: StageTab;
  counts: Record<DesignBeat, number>;
  populated?: Partial<Record<DesignBeat, boolean>> | undefined;
  totalFiles: number;
  onSelect: (tab: StageTab) => void;
}

const ORDERED_BEATS: readonly { id: DesignBeat; label: string }[] = [
  { id: 'brief', label: '1 Brief & Anti-Rut' },
  { id: 'worlds', label: '2 Worlds' },
  { id: 'kit', label: '3 Plates & Kit' },
  { id: 'proof', label: '4 Structural Proof' },
  { id: 'verify', label: '5 Verify' },
];

/**
 * Quiet hairline 5-beat stage bar for stage-aware Design Studio studies (`brief | worlds | kit | proof | verify | all`).
 * Uses strictly ink and graphite tokens with zero Signal Red; empty beats stay muted (`data-empty="true"`) and clickable.
 */
export function StageBar({ active, counts, populated, totalFiles, onSelect }: StageBarProps) {
  return (
    <nav className="stage-bar" aria-label="Study beats">
      {ORDERED_BEATS.map((beat) => {
        const count = counts[beat.id] ?? 0;
        const isActive = active === beat.id;
        return (
          <button
            key={beat.id}
            type="button"
            className="stage-tab"
            aria-current={isActive ? 'step' : undefined}
            data-empty={count === 0 && !populated?.[beat.id] ? 'true' : undefined}
            onClick={() => onSelect(beat.id)}
          >
            <span>{beat.label}</span>
            {count > 0 && <span className="stage-tab-count mono">({count})</span>}
          </button>
        );
      })}
      <span className="stage-bar-sep" aria-hidden="true" />
      <button
        type="button"
        className="stage-tab stage-tab-all"
        aria-current={active === 'all' ? 'step' : undefined}
        data-empty={totalFiles === 0 ? 'true' : undefined}
        onClick={() => onSelect('all')}
      >
        <span>All</span>
        <span className="stage-tab-count mono">({totalFiles})</span>
      </button>
    </nav>
  );
}
