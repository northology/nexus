import type { Build, Stage } from '../../../core/types.ts';
import { phaseInfo, phaseLabel } from '../lib/phases.ts';
import type { Theme } from '../lib/prefs.ts';

const STAGES: { key: Stage; label: string }[] = [
  { key: 'planning', label: 'Planning' },
  { key: 'plan', label: 'Plan' },
  { key: 'build', label: 'Build' },
  { key: 'close-out', label: 'Close-out' },
];

const REPO_SUBTITLE = "the repo's standing record · opens with or without a build";
const DESIGN_SUBTITLE = 'standalone studies in .scratch/design/ · opens with or without a build';

export type Mode = 'build' | 'repo' | 'design';

const MODES: readonly { key: Mode; label: string }[] = [
  { key: 'build', label: 'Build' },
  { key: 'repo', label: 'Repo' },
  { key: 'design', label: 'Design' },
];

interface TopBarProps {
  build: Build | null;
  plannedPhases?: number | undefined;
  mode: Mode;
  onMode: (m: Mode) => void;
  repoTitle: string;
  repoNeeds?: boolean;
  designNeeds?: boolean;
  theme: Theme;
  onTheme: (t: Theme) => void;
  railOpen: boolean;
  onToggleRail: () => void;
}

export function TopBar({ build, plannedPhases, mode, onMode, repoTitle, repoNeeds = false, designNeeds = false, theme, onTheme, railOpen, onToggleRail }: TopBarProps) {
  const current = build ? STAGES.findIndex((s) => s.key === build.stage) : -1;
  const reach = (current + 1) * 100;
  const phase = build ? phaseLabel(phaseInfo(build), build.name, plannedPhases) : null;
  const designTitle = build ? build.name : repoTitle;
  const designSubtitle = build ? `${build.name} · concepts & standalone studies` : DESIGN_SUBTITLE;
  return (
    <header className="top">
      <div className="brand">
        <button
          type="button"
          className="rail-toggle"
          aria-label="Toggle navigation"
          aria-expanded={railOpen}
          title="Toggle navigation ([)"
          onClick={onToggleRail}
        >
          <svg viewBox="0 0 16 14" aria-hidden="true">
            <line x1="1" y1="2.5" x2="15" y2="2.5" />
            <line x1="1" y1="7" x2="15" y2="7" />
            <line x1="1" y1="11.5" x2="15" y2="11.5" />
          </svg>
        </button>
        <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
          <rect className="bm-frame" x="1.5" y="1.5" width="29" height="29" rx="2.5" />
          <rect className="bm-ink" x="8" y="14.5" width="8" height="3" />
          <rect className="bm-bar" x="16" y="14.5" width="8.5" height="3" />
          <rect className="bm-ink" x="6.5" y="6.5" width="2.6" height="19" />
          <rect className="bm-ink" x="22.9" y="6.5" width="2.6" height="19" />
          <polygon className="bm-ink" points="6.5,6.5 9.1,6.5 25.5,22.9 25.5,25.5 22.9,25.5 6.5,9.1" />
        </svg>
        <b>nexus</b>
      </div>
      <div className="build">
        {mode === 'repo' && (
          <div className="build-name">
            <strong><span className="build-title">{repoTitle}</span></strong>
            <span className="mono" title={REPO_SUBTITLE}>{REPO_SUBTITLE}</span>
          </div>
        )}
        {mode === 'design' && (
          <div className="build-name">
            <strong><span className="build-title">{designTitle}</span></strong>
            <span className="mono" title={designSubtitle}>{designSubtitle}</span>
          </div>
        )}
        {mode === 'build' && build && (
          <>
            <div className="build-name">
              <strong>
                <span className="build-title">{build.name}</span>
                {build.paused && <span className="paused-tag mono">paused</span>}
              </strong>
              <span className="mono" title={`${build.branch}${phase ? ` · ${phase}` : ''}`}>
                {build.branch}
                {phase ? ` · ${phase}` : ''}
              </span>
            </div>
            <div className="stages">
              <svg className="track" viewBox="0 0 400 2" preserveAspectRatio="none" aria-hidden="true">
                <line className="track-done" x1="0" y1="1" x2={reach} y2="1" />
                <line className="track-todo" x1={reach} y1="1" x2="400" y2="1" />
              </svg>
              <ol aria-label="Stage">
                {STAGES.map((s, i) => (
                  <li key={s.key} className={`stage${i < current ? ' done' : ''}${i === current ? ' now' : ''}`} aria-current={i === current ? 'step' : undefined}>
                    <i className="tick" aria-hidden="true" />
                    <span className="n mono">{i + 1}</span>
                    <span className="l">{s.label}</span>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </div>
      <div className="mode" role="group" aria-label="Mode">
        {MODES.map((m) => {
          const active = mode === m.key;
          const showRepoPip = m.key === 'repo' && repoNeeds && !active;
          const showDesignPip = m.key === 'design' && designNeeds && !active;
          const showPip = showRepoPip || showDesignPip;
          return (
            <button key={m.key} type="button" aria-pressed={active} onClick={() => onMode(m.key)}>
              {m.label}
              {showPip && (
                <>
                  <i className="mode-pip" aria-hidden="true" />
                  <span className="visually-hidden">
                    {showDesignPip ? ' (open concept round waiting)' : ' (open review waiting)'}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="theme" role="group" aria-label="Theme">
        {(['light', 'dark'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={theme === t} onClick={() => onTheme(t)}>
            {t === 'light' ? 'Light' : 'Dark'}
          </button>
        ))}
      </div>
    </header>
  );
}
