import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DesignCanon, DesignMeta, DesignStudy, DesignStudyFile, DesignSwatch } from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import { Empty } from '../components/Empty.tsx';
import { Markdown } from '../components/Markdown.tsx';
import { StudyMetaStrip, SwipeStage, ViewportBar, ViewportFrame, type StudyThemeMode, type ViewportMode } from '../components/ViewportStage.tsx';
import type { Navigate } from '../hooks/useRoute.ts';
import type { Theme } from '../lib/prefs.ts';
import { GUIDANCE_ITEM, MAX_CELLS, type Cell, type RailItem } from '../lib/rail.ts';
import { formatHash, keepBuild, withParams, type Route } from '../lib/route.ts';
import { formatTime } from '../lib/time.ts';

export function designRailItems(studies: DesignStudy[]): RailItem[] {
  if (studies.length === 0) {
    return [{ category: 'design', label: 'Studies', count: '0', needs: false, cells: [] }, GUIDANCE_ITEM];
  }
  return [
    ...studies.map((s): RailItem => ({
      category: 'design',
      sub: s.slug,
      label: s.slug,
      count: String(s.files.length),
      needs: false,
      cells: s.files.slice(0, MAX_CELLS).map((): Cell => 'on'),
    })),
    GUIDANCE_ITEM,
  ];
}

type StudyMode = 'single' | 'side' | 'swipe';
type CanonTab = 'design' | 'product';

interface DesignViewProps {
  studies: DesignStudy[];
  canon: DesignCanon;
  problems: string[];
  error: string | null;
  hasBuild: boolean;
  route: Route;
  navigate: Navigate;
  client: Client;
  zone: string;
  theme: Theme;
}

function mergeMeta(study: DesignStudy, file: DesignStudyFile): DesignMeta | undefined {
  if (!study.meta && !file.meta) return undefined;
  return { ...study.meta, ...file.meta };
}

function fileLabel(file: DesignStudyFile): string {
  return file.label ?? file.path;
}

function isWideViewport(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1600px)').matches : false;
}

/** Pairs duplicate light/dark token names cleanly while preserving single-value tokens. */
function groupSwatches(swatches: DesignSwatch[]): { name: string; hexes: string[] }[] {
  const byName = new Map<string, string[]>();
  for (const s of swatches) {
    const key = s.name.replace(/\s*\((?:light|dark)\)\s*$/i, '').trim() || s.name;
    const list = byName.get(key) ?? [];
    if (!list.includes(s.hex)) list.push(s.hex);
    byName.set(key, list);
  }
  return [...byName.entries()].map(([name, hexes]) => ({ name, hexes }));
}

/**
 * Standalone design studies under `.scratch/design/<slug>/` alongside the read-only Canon split pane
 * (`PRODUCT.md` | `DESIGN.md`). Renders pages through shared ViewportStage / SwipeStage (backed by ConceptFrame).
 */
export function DesignView({ studies, canon, problems, error, hasBuild, route, navigate, client, zone, theme }: DesignViewProps) {
  const [full, setFull] = useState(false);
  const [mode, setMode] = useState<StudyMode>('single');
  const [viewport, setViewport] = useState<ViewportMode>('fit');
  const [studyTheme, setStudyTheme] = useState<StudyThemeMode>('auto');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [comparePath, setComparePath] = useState<string | null>(null);
  const [reveal, setReveal] = useState(50);
  const [swapped, setSwapped] = useState(false);
  const hasCanon = canon.design !== null || canon.product !== null;
  const [canonOpen, setCanonOpen] = useState<boolean>(() => isWideViewport());
  const [canonTab, setCanonTab] = useState<CanonTab>('design');
  const backBtn = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const effectiveTheme: Theme = studyTheme === 'auto' ? theme : studyTheme;

  // Keep Fit-mode frames (Single and Side by side) capped to the remaining viewport height.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const bar = barRef.current;
    if (full || !stage || !bar) return;
    const main = bar.closest('main');
    const fit = () => {
      const room = window.innerHeight - (bar.getBoundingClientRect().bottom + (main?.scrollTop ?? 0)) - 24;
      if (room >= 320) stage.style.setProperty('--cframe-avail', `${room}px`);
      else stage.style.removeProperty('--cframe-avail');
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [full, mode, route.sub, canonOpen]);

  useEffect(() => {
    if (canonTab === 'design' && !canon.design && canon.product) setCanonTab('product');
    else if (canonTab === 'product' && !canon.product && canon.design) setCanonTab('design');
  }, [canon.design, canon.product, canonTab]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1600px)');
    const onChange = () => setCanonOpen(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const selected = (route.sub ? studies.find((s) => s.slug === route.sub) : null) ?? studies[0] ?? null;
  const chosenFile = selected ? (selected.files.find((f) => f.path === route.params['file']) ?? selected.files[0] ?? null) : null;
  const isFull = full && chosenFile !== null;

  useEffect(() => {
    if (isFull) backBtn.current?.focus();
  }, [isFull]);

  useEffect(() => {
    if (!isFull) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFull]);

  const canCompare = Boolean(selected && selected.files.length >= 2);
  const activeMode: StudyMode = canCompare ? mode : 'single';
  const secondFile =
    selected && chosenFile && selected.files.length >= 2
      ? (selected.files.find((f) => f.path === comparePath && f.path !== chosenFile.path) ??
        selected.files.find((f) => f.path !== chosenFile.path) ??
        null)
      : null;

  useEffect(() => {
    setSwapped(false);
    setComparePath(null);
  }, [selected?.slug]);

  const conceptsHref = formatHash({ category: 'concepts', sub: null, params: keepBuild(route) });
  const showCanon = hasCanon && canonOpen && !isFull;
  const activeCanonDoc = canonTab === 'design' ? (canon.design ?? canon.product) : (canon.product ?? canon.design);

  const canonToggle = hasCanon ? (
    <button type="button" className="btn ghost small" aria-expanded={canonOpen} onClick={() => setCanonOpen((v) => !v)}>
      {canonOpen ? 'Hide canon' : 'Canon'}
    </button>
  ) : null;

  return (
    <section className="view design-view" data-canon={showCanon ? 'open' : undefined} aria-labelledby="design-title">
      {error && (
        <section className="problems" aria-label="Design studies could not be read">
          <h2>Design studies couldn't be read</h2>
          <p>{error}</p>
        </section>
      )}
      {problems.length > 0 && (
        <section className="problems" aria-label="Design study problems">
          <h2>{problems.length === 1 ? 'One design issue was reported' : `${problems.length} design issues were reported`}</h2>
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      )}
      {client.singlePort() && (
        <p className="single-port-note mono" role="status">
          Single-port mode: previews sandboxed on cockpit origin
        </p>
      )}
      <div className="design-shell" data-canon={showCanon ? 'open' : undefined}>
        <div className="design-main">
          {selected === null ? (
            <>
              <header className="design-empty-head">
                <h1 id="design-title" className="visually-hidden">
                  Design
                </h1>
                {canonToggle}
              </header>
              <Empty title="No standalone design studies yet">
                Place interactive HTML studies under <code>.scratch/design/&lt;slug&gt;/</code> to inspect them here with or without an active build.
                {hasBuild && (
                  <>
                    {' '}
                    Active-build concept rounds live under <a href={conceptsHref}>Build › Concepts</a>.
                  </>
                )}
              </Empty>
            </>
          ) : (
            <div className={isFull ? 'design-study cfull' : 'design-study'}>
              <header className="chead">
                <h1 id="design-title">{selected.title ?? selected.slug}</h1>
                <span className="cnum mono" data-volatile>
                  updated {formatTime(selected.updated, zone)}
                </span>
                <div className="design-bar">
                  {selected.files.length > 1 && chosenFile && (
                    <label className="phase-select">
                      <span>{activeMode === 'single' ? 'Page' : 'Page A'}</span>
                      <select
                        value={chosenFile.path}
                        onChange={(e) => navigate(withParams({ ...route, category: 'design', sub: selected.slug }, { file: e.target.value }))}
                      >
                        {selected.files.map((f) => (
                          <option key={f.path} value={f.path}>
                            {fileLabel(f)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {activeMode !== 'single' && chosenFile && secondFile && (
                    <label className="phase-select">
                      <span>Page B</span>
                      <select value={secondFile.path} onChange={(e) => setComparePath(e.target.value)}>
                        {selected.files
                          .filter((f) => f.path !== chosenFile.path)
                          .map((f) => (
                            <option key={f.path} value={f.path}>
                              {fileLabel(f)}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {canCompare && (
                    <div className="cmodes" role="group" aria-label="Study compare mode">
                      <button type="button" aria-pressed={activeMode === 'single'} onClick={() => setMode('single')}>
                        Single
                      </button>
                      <button type="button" aria-pressed={activeMode === 'side'} onClick={() => setMode('side')}>
                        Side by side
                      </button>
                      <button type="button" aria-pressed={activeMode === 'swipe'} onClick={() => setMode('swipe')}>
                        Swipe
                      </button>
                    </div>
                  )}
                  {!isFull && canonToggle}
                  {isFull && <span className="hint mono">Back to return</span>}
                  {chosenFile && (
                    <button ref={backBtn} type="button" className="btn ghost small" onClick={() => setFull((v) => !v)}>
                      {isFull ? 'Back' : 'Full view'}
                    </button>
                  )}
                </div>
              </header>
              {chosenFile ? (
                <div className="design-stage" ref={stageRef}>
                  <div className="cview-bar" ref={barRef}>
                    <ViewportBar
                      viewport={viewport}
                      onViewport={setViewport}
                      studyTheme={studyTheme}
                      onStudyTheme={setStudyTheme}
                      rawUrl={activeMode === 'single' ? client.designFileUrl(selected.slug, chosenFile.path) : null}
                    />
                  </div>
                  {activeMode === 'single' ? (
                    <>
                      <StudyMetaStrip meta={mergeMeta(selected, chosenFile)} />
                      <ViewportFrame
                        title={`${selected.slug}: ${fileLabel(chosenFile)}`}
                        src={client.designFileUrl(selected.slug, chosenFile.path)}
                        viewport={viewport}
                        theme={effectiveTheme}
                      />
                    </>
                  ) : activeMode === 'side' && secondFile ? (
                    <div className="cpair">
                      {[chosenFile, secondFile].map((f) => (
                        <figure key={f.path}>
                          <ViewportFrame
                            title={`${selected.slug}: ${fileLabel(f)}`}
                            src={client.designFileUrl(selected.slug, f.path)}
                            viewport={viewport}
                            theme={effectiveTheme}
                          />
                          <figcaption>
                            <span className="cpair-label">{fileLabel(f)}</span>
                            <a className="btn ghost small" href={client.designFileUrl(selected.slug, f.path)} target="_blank" rel="noopener noreferrer">
                              Open raw ↗
                            </a>
                            <StudyMetaStrip meta={mergeMeta(selected, f)} />
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : secondFile ? (
                    <SwipeStage
                      first={{
                        label: fileLabel(chosenFile),
                        src: client.designFileUrl(selected.slug, chosenFile.path),
                        rawUrl: client.designFileUrl(selected.slug, chosenFile.path),
                      }}
                      second={{
                        label: fileLabel(secondFile),
                        src: client.designFileUrl(selected.slug, secondFile.path),
                        rawUrl: client.designFileUrl(selected.slug, secondFile.path),
                      }}
                      viewport={viewport}
                      theme={effectiveTheme}
                      reveal={reveal}
                      onReveal={setReveal}
                      swapped={swapped}
                      onSwap={() => setSwapped((v) => !v)}
                    />
                  ) : null}
                </div>
              ) : (
                <Empty title={`No HTML pages in ${selected.slug}`}>
                  Add an <code>.html</code> file under <code>.scratch/design/{selected.slug}/</code> to preview it here.
                </Empty>
              )}
            </div>
          )}
        </div>

        {showCanon && activeCanonDoc && (
          <aside className="design-canon" aria-label="Design canon">
            <header className="canon-head">
              <h2>Canon</h2>
              <div className="cmodes" role="group" aria-label="Canon document">
                {canon.design && (
                  <button type="button" aria-pressed={activeCanonDoc.name === 'DESIGN.md'} onClick={() => setCanonTab('design')}>
                    DESIGN.md
                  </button>
                )}
                {canon.product && (
                  <button type="button" aria-pressed={activeCanonDoc.name === 'PRODUCT.md'} onClick={() => setCanonTab('product')}>
                    PRODUCT.md
                  </button>
                )}
              </div>
            </header>
            {activeCanonDoc.name === 'DESIGN.md' && activeCanonDoc.swatches && activeCanonDoc.swatches.length > 0 && (
              <ul className="canon-swatches" aria-label="Color tokens">
                {groupSwatches(activeCanonDoc.swatches).map((g) => (
                  <li key={g.name} className="canon-swatch">
                    <span className="canon-swatch-chips">
                      {g.hexes.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className="canon-swatch-chip"
                          style={{ backgroundColor: hex }}
                          title={`Copy ${hex}`}
                          aria-label={`Copy ${g.name} ${hex}`}
                          onClick={() => {
                            void navigator.clipboard?.writeText(hex).catch(() => {});
                            setCopiedHex(`${g.name}:${hex}`);
                            setTimeout(() => setCopiedHex((cur) => (cur === `${g.name}:${hex}` ? null : cur)), 1400);
                          }}
                        />
                      ))}
                    </span>
                    <span className="canon-swatch-name">{g.name}</span>
                    <span className="canon-swatch-hex mono">
                      {g.hexes.some((h) => copiedHex === `${g.name}:${h}`) ? 'copied' : g.hexes.join(' / ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="canon-md">
              <Markdown text={activeCanonDoc.text} path={activeCanonDoc.name} build={null} client={client} theme={theme} docs={[]} />
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
