import { Fragment } from 'react';
import type { RailItem } from '../lib/rail.ts';
import { DESIGN_SUBS, formatHash, keepBuild, type Route } from '../lib/route.ts';
import { zoneChoices } from '../lib/time.ts';

interface RailProps {
  items: RailItem[];
  route: Route;
  builds: string[];
  build: string;
  zone: string;
  onZone: (zone: string) => void;
  onBuild: (build: string) => void;
  collapsed?: boolean;
  onNavigate?: () => void;
}

function resolveDefaultDesignItem(items: RailItem[]): RailItem | undefined {
  return (
    items.find((i) => i.category === 'design' && i.sub === DESIGN_SUBS.round) ??
    items.find((i) => i.category === 'design' && i.group === 'Standalone') ??
    items.find((i) => i.category === 'design' && i.sub === DESIGN_SUBS.chosen) ??
    items.find((i) => i.category === 'design' && i.sub === DESIGN_SUBS.loose) ??
    items.find((i) => i.category === 'design')
  );
}

function isRailItemCurrent(
  item: RailItem,
  route: Route,
  defaultDesignItem: RailItem | undefined,
  firstRoundItem: RailItem | undefined,
): boolean {
  if (route.category !== item.category) return false;
  if (item.category === 'design' && route.sub === null) {
    return item === defaultDesignItem;
  }
  if (item.sub === undefined) {
    return item.category !== 'design';
  }
  const effectiveSub = route.sub ?? (route.category === 'repo' ? 'overview' : defaultDesignItem?.sub);
  if (item.sub !== effectiveSub) return false;
  if (!item.params) return true;
  const entries = Object.entries(item.params);
  if (entries.every(([k, v]) => route.params[k] === v)) return true;
  return (
    item === firstRoundItem &&
    item.sub === DESIGN_SUBS.round &&
    !route.params['round'] &&
    entries.every(([k, v]) => k === 'round' || route.params[k] === v)
  );
}

function railItemKey(item: RailItem): string {
  const paramKey = Object.entries(item.params ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  return `${item.category}/${item.sub ?? ''}${paramKey ? `?${paramKey}` : ''}`;
}

export function Rail({ items, route, builds, build, zone, onZone, onBuild, collapsed = false, onNavigate }: RailProps) {
  const defaultDesignItem = resolveDefaultDesignItem(items);
  const firstRoundItem = items.find((i) => i.category === 'design' && i.sub === DESIGN_SUBS.round);
  let prevGroup: string | undefined;

  return (
    <aside className="rail" aria-hidden={collapsed || undefined} inert={collapsed || undefined}>
      {builds.length > 1 && (
        <label className="picker">
          <span>Build</span>
          <select value={build} onChange={(e) => onBuild(e.target.value)}>
            {!build && (
              <option value="" disabled>
                Choose build…
              </option>
            )}
            {builds.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
      )}
      <nav aria-label="Sections">
        {items.map((item) => {
          const showGroup = Boolean(item.group && item.group !== prevGroup);
          prevGroup = item.group;
          const current = isRailItemCurrent(item, route, defaultDesignItem, firstRoundItem);
          const href = formatHash({
            category: item.category,
            sub: item.sub ?? null,
            params: { ...keepBuild(route), ...(item.params ?? {}) },
          });
          return (
            <Fragment key={railItemKey(item)}>
              {showGroup && <div className="rail-group-head">{item.group}</div>}
              <a href={href} aria-current={current ? 'page' : undefined} onClick={onNavigate}>
                <span className="lab">{item.label}</span>
                <span className={`cnt mono${item.needs ? ' needs' : ''}`} title={item.countTitle} aria-hidden={item.countTitle ? true : undefined}>
                  {item.countLabel ?? item.count}
                </span>
                {item.countTitle && <span className="visually-hidden"> ({item.countTitle})</span>}
                {item.needs && <span className="visually-hidden"> (needs you)</span>}
                {item.cells.length > 0 && (
                  <span className="extent" aria-hidden="true">
                    {item.cells.map((c, i) => (
                      <i key={i} className={c} />
                    ))}
                  </span>
                )}
              </a>
            </Fragment>
          );
        })}
      </nav>
      <div className="foot">
        <label className="zone">
          <span>Times in</span>
          <select value={zone} onChange={(e) => onZone(e.target.value)}>
            {zoneChoices(zone).map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </label>
      </div>
    </aside>
  );
}
