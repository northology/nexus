import { useRef, useState } from 'react';
import type { FilmstripViewMode, StudioItem } from '../lib/studio.ts';
import { ConceptFrame } from './ConceptFrame.tsx';

export type { FilmstripViewMode, StudioItem };

export interface StudyFilmstripProps {
  items: readonly StudioItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  ticked?: ReadonlySet<string> | undefined;
  onTick?: ((id: string, checked: boolean) => void) | undefined;
  tickLabel?: string | undefined;
  showTicks?: boolean | undefined;
  viewMode?: FilmstripViewMode | undefined;
  onViewMode?: ((mode: FilmstripViewMode) => void) | undefined;
  showViewToggle?: boolean | undefined;
  disabled?: boolean | undefined;
  ariaLabel?: string | undefined;
}

/**
 * Shared filmstrip for standalone studies and active-build rounds. Uses static `<img>` posters when `thumbUrl` is
 * present or for raster items (`media === 'image'`), unbridged `thumb` `<ConceptFrame>` previews for HTML items in
 * `Strip` mode, and zero iframes in `List` mode. Tick checkboxes render strictly as siblings outside `<button>` so
 * ticking never selects or hijacks stage mode.
 */
export function StudyFilmstrip({
  items,
  selectedId,
  onSelect,
  ticked,
  onTick,
  tickLabel = 'Compare',
  showTicks = false,
  viewMode,
  onViewMode,
  showViewToggle,
  disabled = false,
  ariaLabel = 'Options',
}: StudyFilmstripProps) {
  const [localMode, setLocalMode] = useState<FilmstripViewMode>(() => (items.length > 4 ? 'list' : 'strip'));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  if (items.length === 0) return null;

  const activeMode: FilmstripViewMode = viewMode ?? localMode;
  const displayToggle = showViewToggle ?? items.length > 4;
  const at = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );

  const setMode = (next: FilmstripViewMode) => {
    setLocalMode(next);
    onViewMode?.(next);
  };

  const go = (index: number) => {
    const next = Math.max(0, Math.min(items.length - 1, index));
    const item = items[next];
    if (!item) return;
    onSelect(item.id);
    buttons.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
    e.preventDefault();
    go(at + (e.key === 'ArrowRight' ? 1 : -1));
  };

  return (
    <div className="cstrip-row" data-view={activeMode}>
      {activeMode === 'strip' ? (
        <ul className="cstrip" aria-label={ariaLabel} onKeyDown={onKeyDown}>
          {items.map((item, i) => {
            const selected = item.id === items[at]?.id;
            const imgThumbSrc = item.thumbUrl ?? (item.media === 'image' ? item.rawUrl : null);
            return (
              <li key={item.id} className="cstrip-li">
                <div className="copt">
                  <span className="cthumb-box" aria-hidden="true" inert>
                    {imgThumbSrc ? (
                      <img className="cthumb-img" src={imgThumbSrc} alt="" loading="lazy" />
                    ) : item.rawUrl ? (
                      <ConceptFrame src={item.rawUrl} className="cthumb" thumb />
                    ) : (
                      <span className="cthumb-missing">Page missing</span>
                    )}
                  </span>
                  <button
                    type="button"
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    aria-pressed={selected}
                    data-kept={item.kept !== undefined ? String(item.kept) : undefined}
                    onClick={() => onSelect(item.id)}
                  >
                    <span className="clabel">{item.label}</span>
                  </button>
                </div>
                {showTicks && onTick && (
                  <label className="ctick cstrip-tick">
                    <input
                      type="checkbox"
                      checked={ticked?.has(item.id) ?? false}
                      disabled={disabled}
                      onChange={(e) => onTick(item.id, e.target.checked)}
                    />
                    <span>{tickLabel}</span>
                    <span className="visually-hidden"> {item.label}</span>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="cstrip-list" aria-label={ariaLabel} onKeyDown={onKeyDown}>
          {items.map((item, i) => {
            const selected = item.id === items[at]?.id;
            return (
              <li key={item.id} className="cstrip-list-item" data-selected={selected ? 'true' : undefined}>
                <button
                  type="button"
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  aria-pressed={selected}
                  data-kept={item.kept !== undefined ? String(item.kept) : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  <span className="cstrip-list-label">{item.label}</span>
                  <span className="cstrip-list-meta mono">
                    {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                    {item.source ?? item.path}
                  </span>
                </button>
                {showTicks && onTick && (
                  <label className="ctick cstrip-list-tick">
                    <input
                      type="checkbox"
                      checked={ticked?.has(item.id) ?? false}
                      disabled={disabled}
                      onChange={(e) => onTick(item.id, e.target.checked)}
                    />
                    <span aria-hidden="true">{tickLabel}</span>
                    <span className="visually-hidden">
                      {tickLabel} {item.label}
                    </span>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="cstrip-meta">
        {displayToggle && (
          <div className="cmodes" role="group" aria-label="Filmstrip presentation">
            <button type="button" aria-pressed={activeMode === 'strip'} onClick={() => setMode('strip')}>
              Strip
            </button>
            <button type="button" aria-pressed={activeMode === 'list'} onClick={() => setMode('list')}>
              List
            </button>
          </div>
        )}
        <span className="ccount mono">
          {at + 1} of {items.length}
        </span>
      </div>
    </div>
  );
}
