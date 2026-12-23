import { useEffect, useRef, type KeyboardEvent } from 'react';

export interface Tab {
  key: string;
  label: string;
  count: string;
  needs?: boolean;
}

/**
 * The sub-menu along the top of a section; the active tab is underlined with a drawn rule. One Tab press reaches the
 * row, the arrow keys, Home and End move along it, and Enter opens: moving alone opens nothing, so Back doesn't have
 * to walk through every tab passed on the way.
 */
export function Runner({ label, tabs, current, onSelect }: { label: string; tabs: Tab[]; current: string; onSelect: (key: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  // On a phone the tabs scroll sideways: the open one is brought into sight, without moving the page.
  useEffect(() => {
    const bring = () => {
      const el = row.current;
      const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!el || !tab || el.scrollWidth <= el.clientWidth) return;
      const [r, t] = [el.getBoundingClientRect(), tab.getBoundingClientRect()];
      if (t.left < r.left || t.right > r.right) el.scrollLeft += t.left - r.left - (r.width - t.width) / 2;
    };
    bring();
    // The cockpit's fonts are wider than the ones shown while they load.
    void document.fonts.ready.then(bring);
  }, [current]);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const all = Array.from(row.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);
    const at = all.indexOf(e.target as HTMLElement);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1 + all.length, Home: 0, End: all.length - 1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    all[to % all.length]?.focus();
  };
  const entry = tabs.some((t) => t.key === current) ? current : tabs[0]?.key;
  return (
    <div className="runner" role="tablist" aria-label={label} ref={row} onKeyDown={onKey}>
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={t.key === current} tabIndex={t.key === entry ? 0 : -1} onClick={() => onSelect(t.key)}>
          {t.label} {t.count && <span className={`c mono${t.needs ? ' needs' : ''}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
