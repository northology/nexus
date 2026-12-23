import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import commands from '../../../reference/guide/commands.md?raw';
import flow from '../../../reference/guide/flow.md?raw';
import overview from '../../../reference/guide/overview.md?raw';
import reference from '../../../reference/guide/reference.md?raw';
import type { Client } from '../api/client.ts';
import { DiagramMap } from '../components/DiagramMap.tsx';
import { Markdown } from '../components/Markdown.tsx';
import { DiagramFailed, useDiagram } from '../components/Mermaid.tsx';
import { Runner } from '../components/Runner.tsx';
import { firstSentence, GUIDE_PAGES, guideActor, guideEntries, guidePlace, keepBuildInLinks, mapSize, searchEntries, splitMap, type GuideEntry, type GuidePage } from '../lib/guidance.ts';
import { holdInView } from '../lib/hold.ts';
import type { Theme } from '../lib/prefs.ts';
import { formatHash, keepBuild } from '../lib/route.ts';
import type { ViewProps } from './types.ts';

const START = guideEntries(overview, 2);
const PARTS = guideEntries(overview, 3);
const MAPS = guideEntries(flow, 2);
const COMMANDS = guideEntries(commands, 3);
const REFERENCE = guideEntries(reference, 3);
const IDS: Record<GuidePage, string[]> = {
  overview: [...START, ...PARTS].map((e) => e.id),
  flow: MAPS.map((e) => e.id),
  commands: COMMANDS.map((e) => e.id),
  reference: REFERENCE.map((e) => e.id),
};
/** The section of the first tab whose entries open and close. */
const PARTS_ID = 'the-parts';

interface PageProps {
  /** The heading the address names; null for none, or one that isn't here. */
  id: string | null;
  href: (page: GuidePage, id?: string) => string;
  words: (text: string) => ReactNode;
}

/** The guide for people using nexus, built into the cockpit. It reads no build, so it shows with or without one. */
export function GuidanceView({ route, navigate, client, theme }: Pick<ViewProps, 'route' | 'navigate' | 'client' | 'theme'>) {
  const { page, id } = guidePlace(route.sub, route.params['h'] ?? null, IDS);
  const build = route.params['build'] ?? null;
  const props: PageProps = {
    id,
    href: (p, h) => formatHash({ category: 'guidance', sub: p, params: { ...keepBuild(route), ...(h && { h }) } }),
    words: (text) => <Words text={text} build={build} client={client} theme={theme} />,
  };
  return (
    <>
      <Runner
        label="Guidance"
        tabs={GUIDE_PAGES.map((p) => ({ key: p.key, label: p.label, count: '' }))}
        current={page}
        onSelect={(k) => navigate({ category: 'guidance', sub: k, params: keepBuild(route) })}
      />
      {page === 'overview' && <StartPage {...props} />}
      {page === 'flow' && <MapsPage {...props} theme={theme} />}
      {page === 'commands' && <BrowsePage key="commands" {...props} page="commands" entries={COMMANDS} noun="commands" />}
      {page === 'reference' && <BrowsePage key="reference" {...props} page="reference" entries={REFERENCE} noun="topics" />}
    </>
  );
}

function Words({ text, build, client, theme }: { text: string; build: string | null; client: Client; theme: Theme }) {
  return <Markdown text={keepBuildInLinks(text, build)} path="guide/guide.md" build="" client={client} theme={theme} docs={[]} />;
}

/** What nexus is, a first build step by step, and the parts, each a line that opens. */
function StartPage({ id, href, words }: PageProps) {
  const pane = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = id ? document.getElementById(id) : null;
    if (!target || !body.current) {
      pane.current?.scrollTo({ top: 0 });
      return;
    }
    if (target instanceof HTMLDetailsElement) target.open = true;
    return holdInView(body.current, () => target, 'start');
  }, [id]);
  return (
    <div className="guide gp" ref={pane}>
      <div className="gp-start">
        <div ref={body}>
          {START.map((s) => (
            <section key={s.id}>
              <h2 id={s.id}>{s.title}</h2>
              {s.id === PARTS_ID ? (
                <div className="gp-parts">
                  {PARTS.map((p) => (
                    <details key={p.id} id={p.id}>
                      <summary>
                        <b>{p.title}</b>
                        <span>{firstSentence(p.text)}</span>
                      </summary>
                      {words(p.text)}
                    </details>
                  ))}
                </div>
              ) : (
                words(s.text)
              )}
            </section>
          ))}
        </div>
        <nav className="gp-toc" aria-label="On this page">
          {START.map((s) => (
            <a key={s.id} href={href('overview', s.id)}>
              {s.title}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** The maps: a list, the chosen one to move around in, and the same story in words beside it. */
function MapsPage({ id, href, words, theme }: PageProps & { theme: Theme }) {
  const map = MAPS.find((m) => m.id === id) ?? MAPS[0];
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [map?.id]);
  if (!map) return null;
  return (
    <div className="guide gm gm-listed">
      <nav className="gm-list" aria-label="Maps" ref={list}>
        <h2>Maps</h2>
        {MAPS.map((m) => (
          <a key={m.id} href={href('flow', m.id)} aria-current={m.id === map.id ? 'true' : undefined}>
            {m.title} <small>{mapSize(splitMap(m.text).code)}</small>
          </a>
        ))}
      </nav>
      <GuideMap entry={map} theme={theme} words={words} />
    </div>
  );
}

function GuideMap({ entry, theme, words }: { entry: GuideEntry; theme: Theme; words: PageProps['words'] }) {
  const { code, words: story } = splitMap(entry.text);
  const state = useDiagram(code, theme);
  const told = (
    <div className="gm-words">
      <h2>The same story in words</h2>
      {words(story)}
    </div>
  );
  // Until the new map is drawn, the last one drawn isn't shown under its name; without one, the words still read.
  if (state.kind === 'drawn' && state.code === code) {
    return (
      <DiagramMap svg={state.svg} name={entry.id} label={`Map: ${entry.title}`} actor={guideActor}>
        {told}
      </DiagramMap>
    );
  }
  return (
    <>
      <section className="gm-stage" aria-label={`Map: ${entry.title}`} aria-busy={state.kind !== 'failed'}>
        {state.kind === 'failed' ? <DiagramFailed message={state.message} code={code} /> : <p className="gm-tip">Drawing the map…</p>}
      </section>
      <aside className="gm-read" aria-label="Selected step">
        {told}
      </aside>
    </>
  );
}

/**
 * Commands and Reference: one searchable list, one entry open beside it. The address names the open entry. A phone has
 * room for one of the two: the entry when the address names one, otherwise the list.
 */
function BrowsePage({ id, href, words, page, entries, noun }: PageProps & { page: GuidePage; entries: GuideEntry[]; noun: string }) {
  const [query, setQuery] = useState('');
  const list = useRef<HTMLElement>(null);
  const doc = useRef<HTMLElement>(null);
  const last = useRef(id);
  const groups = useMemo(() => searchEntries(entries, query), [entries, query]);
  const found = groups.flatMap((g) => g.entries);
  const typed = query.trim() !== '';
  const named = entries.find((e) => e.id === id) ?? entries[0];
  // While searching, the first hit opens unless the entry already open is one of them.
  const open = typed && found.length > 0 && !found.some((e) => e.id === named?.id) ? found[0] : named;
  useEffect(() => {
    doc.current?.scrollTo({ top: 0 });
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [open?.id]);
  // Going between the two hides the link that was pressed, so the focus and the place in the list are handed on.
  useEffect(() => {
    const [from, side] = [last.current, list.current];
    last.current = id;
    if (from === id || !side || !doc.current) return;
    if (side.offsetParent === null) doc.current.focus({ preventScroll: true });
    else if (doc.current.offsetParent === null) {
      const link = Array.from(side.querySelectorAll('a')).find((a) => a.dataset['entry'] === from);
      link?.scrollIntoView({ block: 'center' });
      link?.focus({ preventScroll: true });
    }
  }, [id]);
  if (!open) return null;
  return (
    <div className="guide gp-split" data-reading={id !== null}>
      <div className="gp-side">
        <div className="gp-find">
          <input type="search" className="gp-search" aria-label={`Search ${noun}`} placeholder={`Search ${noun}`} value={query} onChange={(e) => setQuery(e.target.value)} />
          <span className="gp-count" role="status">
            {typed ? `${found.length} of ${entries.length} entries` : `${entries.length} entries`}
          </span>
        </div>
        <nav className="gp-nav" aria-label={page === 'commands' ? 'Commands' : 'Reference topics'} ref={list}>
          {groups.map((g) => (
            <div key={g.heading}>
              <h3>{g.heading}</h3>
              {g.entries.map((e) => (
                <a key={e.id} href={href(page, e.id)} data-entry={e.id} className={isCommand(page, e) ? 'mono' : undefined} aria-current={e.id === open.id ? 'true' : undefined}>
                  {e.title}
                </a>
              ))}
            </div>
          ))}
          {found.length === 0 && <p className="gp-none">Nothing matches. Try a shorter word.</p>}
        </nav>
      </div>
      <article className="gp-doc" tabIndex={0} aria-label={open.title} data-entry={open.id} ref={doc}>
        <a className="gp-back" href={href(page)}>
          All {noun}
        </a>
        <p className="group">{open.group}</p>
        <h2 className={isCommand(page, open) ? 'mono' : undefined}>{open.title}</h2>
        {words(open.text)}
      </article>
    </div>
  );
}

/** Every entry on the Commands tab is a command, in the command face, but for the note on how to run one. */
const isCommand = (page: GuidePage, e: GuideEntry) => page === 'commands' && e.group !== 'In general';
