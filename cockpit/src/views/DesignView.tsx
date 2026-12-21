import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { openRounds, outcomeText, roundOf, topicOf, topicsOf, type Round, type Topic } from '../../../core/concept-text.ts';
import type {
  DesignCanon,
  DesignMeta,
  DesignPin,
  DesignPinInput,
  DesignStudy,
  DesignStudyFile,
  FileEntry,
  GateOption,
  Snapshot,
} from '../../../core/types.ts';
import type { AnswerBody, Client, FileUrlOptions } from '../api/client.ts';
import { CanonPane, hasCanonContent } from '../components/CanonPane.tsx';
import { ConceptFrame } from '../components/ConceptFrame.tsx';
import { ConceptThumb } from '../components/ConceptGateCard.tsx';
import { Empty } from '../components/Empty.tsx';
import { PhaseSelect } from '../components/PhaseSelect.tsx';
import { RoundVotePanel } from '../components/RoundVotePanel.tsx';
import { StudioStage, type StudioStageMode } from '../components/StudioStage.tsx';
import type { StudioItem } from '../components/StudyFilmstrip.tsx';
import { useAnswer } from '../hooks/useAnswer.ts';
import { useDesignFeedback } from '../hooks/useDesignFeedback.ts';
import type { Navigate } from '../hooks/useRoute.ts';
import { chosenInPhase, chosenTopics, refinementsOf, roundsInPhase, unusedPages } from '../lib/concepts.ts';
import { titleFromPath } from '../lib/markdown.ts';
import { ALL_PHASES, phaseInfo, selectedPhase } from '../lib/phases.ts';
import type { Theme } from '../lib/prefs.ts';
import { DESIGN_SUBS, formatHash, keepBuild, withParams, type Route } from '../lib/route.ts';
import { formatTime } from '../lib/time.ts';

const MAX_ROUND_PINS = 50;

function makeDraftRoundPin(input: DesignPinInput): DesignPin {
  let suffix = '';
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(4);
    globalThis.crypto.getRandomValues(bytes);
    suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    suffix = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
  }
  const pin: DesignPin = {
    id: input.id?.trim() || `p-${suffix}`,
    page: input.page.trim(),
    viewport: input.viewport.trim(),
    theme: input.theme,
    xPct: input.xPct,
    yPct: input.yPct,
    kind: input.kind,
    note: input.note.trim(),
    created: input.created ?? new Date().toISOString(),
  };
  if (input.scrollY !== undefined) pin.scrollY = input.scrollY;
  if (input.docH !== undefined) pin.docH = input.docH;
  return pin;
}

interface DesignViewProps {
  studies: DesignStudy[];
  canon: DesignCanon;
  problems: string[];
  error: string | null;
  designRevision: number;
  hasBuild: boolean;
  snapshot: Snapshot | null;
  build: string;
  refresh: () => void;
  route: Route;
  navigate: Navigate;
  client: Client;
  zone: string;
  theme: Theme;
}

/** A page shown full size over the section, from the Chosen lineage or pick. */
interface FullPage { label: string; page: string }

type DesignTarget =
  | { kind: 'round'; round: Round }
  | { kind: 'round-empty' }
  | { kind: 'chosen' }
  | { kind: 'loose' }
  | { kind: 'study'; study: DesignStudy }
  | { kind: 'empty' };

function mergeMeta(study: DesignStudy, file: DesignStudyFile): DesignMeta | undefined {
  if (!study.meta && !file.meta) return undefined;
  return { ...study.meta, ...file.meta };
}

function fileLabel(file: DesignStudyFile): string {
  return file.label ?? file.path;
}

function bridgeOpts(modified?: string): FileUrlOptions {
  if (!modified) return { bridge: true };
  const ts = Date.parse(modified);
  return Number.isFinite(ts) ? { bridge: true, v: ts } : { bridge: true };
}

function isWideViewport(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1600px)').matches : false;
}

function isNarrowViewport(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 1200px)').matches : false;
}

function isRoundKind(kind: DesignTarget['kind']): boolean {
  return kind === 'round' || kind === 'round-empty';
}

function resolveTarget(
  route: Route,
  studies: DesignStudy[],
  allTopics: Topic[],
  allOpenRounds: Round[],
  allChosen: Topic[],
  allLoose: FileEntry[],
): DesignTarget {
  if (route.sub === DESIGN_SUBS.round) {
    const asked = route.params['round'];
    const named = asked ? allTopics.flatMap((t) => t.rounds).find((r) => r.gate.name === asked) : undefined;
    const round = named ?? allOpenRounds[0] ?? null;
    return round ? { kind: 'round', round } : { kind: 'round-empty' };
  }
  if (route.sub === DESIGN_SUBS.chosen) return { kind: 'chosen' };
  if (route.sub === DESIGN_SUBS.loose) return { kind: 'loose' };
  if (route.sub !== null) {
    const study = studies.find((s) => s.slug === route.sub) ?? studies[0] ?? null;
    return study ? { kind: 'study', study } : { kind: 'empty' };
  }
  // Default order when #/design opens with no sub: open round -> standalone study -> chosen -> loose -> empty.
  if (allOpenRounds[0]) return { kind: 'round', round: allOpenRounds[0] };
  if (studies[0]) return { kind: 'study', study: studies[0] };
  if (allChosen.length > 0) return { kind: 'chosen' };
  if (allLoose.length > 0) return { kind: 'loose' };
  return { kind: 'empty' };
}

function targetKeyOf(target: DesignTarget, build: string): string {
  switch (target.kind) {
    case 'round':
      return `round:${build}:${target.round.gate.name}`;
    case 'round-empty':
      return `round-empty:${build}`;
    case 'chosen':
      return `chosen:${build}`;
    case 'loose':
      return `loose:${build}`;
    case 'study':
      return `study:${target.study.slug}`;
    case 'empty':
      return 'empty';
  }
}

/**
 * Unified Design Studio housing active-build concept review (`~round`, `~chosen`, `~loose`)
 * alongside standalone `.scratch/design/<slug>/` studies and the read-only Canon workbench.
 */
export function DesignView({
  studies,
  canon,
  problems,
  error,
  designRevision,
  hasBuild,
  snapshot,
  build,
  refresh,
  route,
  navigate,
  client,
  zone,
  theme,
}: DesignViewProps) {
  const allTopics = useMemo(() => (snapshot ? topicsOf(snapshot.gates) : []), [snapshot]);
  const allOpenRounds = useMemo(() => openRounds(allTopics), [allTopics]);
  const allChosen = useMemo(() => chosenTopics(allTopics), [allTopics]);
  const allLoose = useMemo(() => (snapshot ? unusedPages(snapshot.files.concepts, snapshot.gates) : []), [snapshot]);
  const conceptsByPath = useMemo(() => new Map((snapshot?.files.concepts ?? []).map((f) => [f.path, f])), [snapshot]);

  const target = resolveTarget(route, studies, allTopics, allOpenRounds, allChosen, allLoose);
  const targetKey = targetKeyOf(target, build);
  const activeBriefs = target.kind === 'study' ? target.study.briefs : undefined;
  const hasCanon = hasCanonContent(canon, activeBriefs);

  const [full, setFull] = useState(false);
  const [stageMode, setStageMode] = useState<StudioStageMode>('single');
  const [stagedPinsByGate, setStagedPinsByGate] = useState<Record<string, DesignPin[]>>({});
  const [canonOpen, setCanonOpen] = useState<boolean>(() => (isRoundKind(target.kind) ? false : isWideViewport()));
  const [isNarrow, setIsNarrow] = useState<boolean>(() => isNarrowViewport());
  const prevKindRef = useRef<DesignTarget['kind']>(target.kind);
  const prevRouteTargetRef = useRef<string>(targetKey);

  // Re-evaluate default Canon visibility whenever route kind switches: closed on ~round, wide-docked elsewhere.
  useEffect(() => {
    if (prevKindRef.current === target.kind) return;
    prevKindRef.current = target.kind;
    setCanonOpen(isRoundKind(target.kind) ? false : isWideViewport());
  }, [target.kind]);

  // Leave Full view and reset stage mode only when the resolved target actually changes
  // (e.g., #/design -> #/design/~round?round=<same-gate> keeps state in sync with StudioStage).
  useEffect(() => {
    if (prevRouteTargetRef.current === targetKey) return;
    prevRouteTargetRef.current = targetKey;
    setFull(false);
    setStageMode('single');
  }, [targetKey]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const wideMq = window.matchMedia('(min-width: 1600px)');
    const narrowMq = window.matchMedia('(max-width: 1200px)');
    const onWide = () => {
      if (!isRoundKind(target.kind)) setCanonOpen(wideMq.matches);
    };
    const onNarrow = () => setIsNarrow(narrowMq.matches);
    onNarrow();
    wideMq.addEventListener('change', onWide);
    narrowMq.addEventListener('change', onNarrow);
    return () => {
      wideMq.removeEventListener('change', onWide);
      narrowMq.removeEventListener('change', onNarrow);
    };
  }, [target.kind]);

  const toggleCanon = () => setCanonOpen((v) => !v);
  const showCanon = hasCanon && canonOpen && !full;
  const canonToggle = hasCanon ? (
    <button type="button" className="btn ghost small" aria-expanded={canonOpen} onClick={toggleCanon}>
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
      <div className="design-shell" data-canon={showCanon ? 'open' : undefined}>
        <div className="design-main">
          {target.kind === 'round' && snapshot && (() => {
            const roundKey = `${build}:${target.round.gate.name}`;
            const stagedPins = stagedPinsByGate[roundKey] ?? [];
            return (
              <RoundSubView
                key={roundKey}
                round={target.round}
                build={build}
                conceptsByPath={conceptsByPath}
                client={client}
                theme={theme}
                refresh={refresh}
                route={route}
                navigate={navigate}
                full={full}
                onFull={setFull}
                canonToggle={canonToggle}
                canonAvailable={hasCanon}
                onToggleCanon={toggleCanon}
                panelLayout={!showCanon && stageMode === 'single' && !isNarrow ? 'side' : 'below'}
                onStageModeChange={setStageMode}
                stagedPins={stagedPins}
                onSetStagedPins={(updater) =>
                  setStagedPinsByGate((prev) => {
                    const current = prev[roundKey] ?? [];
                    const next = updater(current);
                    if (next.length === 0) {
                      if (!(roundKey in prev)) return prev;
                      const copy = { ...prev };
                      delete copy[roundKey];
                      return copy;
                    }
                    return { ...prev, [roundKey]: next };
                  })
                }
              />
            );
          })()}

          {target.kind === 'round-empty' && (
            <>
              <header className="design-empty-head">
                <h1 id="design-title" className="visually-hidden">
                  Design
                </h1>
                {canonToggle}
              </header>
              <Empty title="Nothing to choose right now">
                Open concept rounds appear here when the agent has options to show you.
                {studies[0] && (
                  <>
                    {' '}
                    Standalone studies live in the rail under <strong>Standalone</strong>.
                  </>
                )}
              </Empty>
            </>
          )}

          {target.kind === 'chosen' && (
            <ChosenSubView
              snapshot={snapshot}
              build={build}
              allTopics={allTopics}
              allChosen={allChosen}
              conceptsByPath={conceptsByPath}
              client={client}
              theme={theme}
              zone={zone}
              route={route}
              navigate={navigate}
              canonToggle={canonToggle}
            />
          )}

          {target.kind === 'loose' && (
            <LooseSubView
              loose={allLoose}
              build={build}
              client={client}
              theme={theme}
              route={route}
              navigate={navigate}
              full={full}
              onFull={setFull}
              canonToggle={canonToggle}
              canonAvailable={hasCanon}
              onToggleCanon={toggleCanon}
              onStageModeChange={setStageMode}
            />
          )}

          {target.kind === 'study' && (
            <StudySubView
              key={target.study.slug}
              study={target.study}
              canon={canon}
              designRevision={designRevision}
              client={client}
              theme={theme}
              zone={zone}
              route={route}
              navigate={navigate}
              full={full}
              onFull={setFull}
              canonToggle={canonToggle}
              canonAvailable={hasCanon}
              onToggleCanon={toggleCanon}
              onStageModeChange={setStageMode}
            />
          )}

          {target.kind === 'empty' && (
            <>
              <header className="design-empty-head">
                <h1 id="design-title" className="visually-hidden">
                  Design
                </h1>
                {canonToggle}
              </header>
              <Empty title="No standalone design studies yet">
                Place interactive HTML studies under <code>.scratch/design/&lt;slug&gt;/</code> to inspect them here with or without an active build.
                {hasBuild && !snapshot && ' Choose a build in the rail to check its concept rounds.'}
                {snapshot && ' Open concept rounds, chosen picks, and loose pages from the active build appear here automatically.'}
              </Empty>
            </>
          )}
        </div>

        {showCanon && <CanonPane canon={canon} briefs={activeBriefs} client={client} theme={theme} />}
      </div>
    </section>
  );
}

interface RoundSubViewProps {
  round: Round;
  build: string;
  conceptsByPath: ReadonlyMap<string, FileEntry>;
  client: Client;
  theme: Theme;
  refresh: () => void;
  route: Route;
  navigate: Navigate;
  full: boolean;
  onFull: (next: boolean) => void;
  canonToggle: ReactNode;
  canonAvailable: boolean;
  onToggleCanon: () => void;
  panelLayout: 'side' | 'below';
  onStageModeChange: (mode: StudioStageMode) => void;
  stagedPins: readonly DesignPin[];
  onSetStagedPins: (updater: (prev: readonly DesignPin[]) => DesignPin[]) => void;
}

/**
 * Active-build `concept-pick` round inside Design Studio (`~round`):
 * `RoundVotePanel` stays mounted in `sidePanel` across `Canon` / compare / resize transitions so typed notes persist,
 * while CSS and `panelLayout` fold it cleanly below the stage when `Canon` opens, comparing, or `<=1200px`.
 */
function RoundSubView({
  round,
  build,
  conceptsByPath,
  client,
  theme,
  refresh,
  route,
  navigate,
  full,
  onFull,
  canonToggle,
  canonAvailable,
  onToggleCanon,
  panelLayout,
  onStageModeChange,
  stagedPins,
  onSetStagedPins,
}: RoundSubViewProps) {
  const gate = round.gate;
  const options = gate.request.options ?? [];
  const [selectedId, setSelectedId] = useState<string>(() => options[0]?.name ?? '');
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [pinLimitError, setPinLimitError] = useState<string | null>(null);
  const { submit, sending, error, sent } = useAnswer(client, build, gate.name, refresh);

  const shown = gate.answers || !sent ? gate : { ...gate, answers: sent };
  const readOnly = shown.answers !== null;
  const roundObj = roundOf(shown, round.number);
  const decided = roundObj.outcome.kind !== 'open';
  const currentOption = options.find((o) => o.name === selectedId) ?? options[0] ?? null;
  const chosenHref = formatHash({
    category: 'design',
    sub: DESIGN_SUBS.chosen,
    params: { ...keepBuild(route), ...(build ? { build } : {}), topic: topicOf(gate.request) },
  });

  const setStagedPinsRef = useRef(onSetStagedPins);
  setStagedPinsRef.current = onSetStagedPins;

  // Clear staged pins for this round once submission succeeds.
  useEffect(() => {
    if (sent) {
      setPinLimitError(null);
      setStagedPinsRef.current(() => []);
    }
  }, [sent]);

  const studioItems: StudioItem[] = useMemo(
    () =>
      options.map((o) => {
        const entry = conceptsByPath.get(o.page);
        const exists = entry !== undefined;
        return {
          id: o.name,
          label: o.label,
          path: o.page,
          src: exists ? client.fileUrl(build, o.page, bridgeOpts(entry.modified)) : null,
          rawUrl: exists ? client.fileUrl(build, o.page) : null,
          thumbUrl: null,
          source: o.source,
          meta: o.meta,
          kept: decided ? roundObj.kept.includes(o.name) : undefined,
          modified: entry?.modified,
        };
      }),
    [build, client, conceptsByPath, decided, options, roundObj.kept],
  );

  const handleTick = (name: string, checked: boolean) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });
  };

  const send = (body: AnswerBody) => {
    // Keep the round named in the URL so it remains visible read-only once the reload closes it.
    navigate(withParams({ ...route, category: 'design', sub: DESIGN_SUBS.round }, { round: gate.name }), { replace: true });
    void submit(body);
  };

  return (
    <div className="design-study cproposed">
      <header className="chead">
        <h1 id="design-title">{gate.request.title}</h1>
        <span className="cnum mono">round {round.number}</span>
        <p>{gate.request.why}</p>
      </header>
      {error && (
        <p className="gate-error" role="alert">
          {error}
        </p>
      )}
      {studioItems.length > 0 && currentOption ? (
        <StudioStage
          studyKey={`round:${build}:${gate.name}`}
          items={studioItems}
          selectedId={currentOption.name}
          onSelect={setSelectedId}
          ticked={ticked}
          onTick={handleTick}
          tickLabel={readOnly ? 'Compare' : 'Combine'}
          showTicks
          tickDisabled={sending}
          theme={theme}
          full={full}
          onFull={onFull}
          singlePort={client.singlePort()}
          canonToggle={canonToggle}
          canonAvailable={canonAvailable}
          onToggleCanon={onToggleCanon}
          onStageModeChange={onStageModeChange}
          filmstripLabel="Round options"
          pinFeedback={{
            pins: readOnly ? (shown.answers?.pins ?? []) : stagedPins,
            readOnly,
            isRound: true,
            error: readOnly ? null : pinLimitError,
            title: gate.request.title,
            target: `gate ${gate.name}`,
            onAddPin: (input) => {
              if (stagedPins.length >= MAX_ROUND_PINS) {
                setPinLimitError(`Maximum ${MAX_ROUND_PINS} pins can be attached to a concept-pick vote.`);
                return false;
              }
              setPinLimitError(null);
              const created = makeDraftRoundPin(input);
              onSetStagedPins((prev) => (prev.length >= MAX_ROUND_PINS ? [...prev] : [...prev, created]));
              return true;
            },
            onDelete: readOnly
              ? undefined
              : (id) => {
                  setPinLimitError(null);
                  onSetStagedPins((prev) => prev.filter((p) => p.id !== id));
                },
            onClearAll: readOnly
              ? undefined
              : () => {
                  setPinLimitError(null);
                  onSetStagedPins(() => []);
                },
          }}
          sidePanel={
            <RoundVotePanel
              key={gate.name}
              gate={shown}
              current={currentOption}
              tickedNames={[...ticked]}
              readOnly={readOnly}
              sending={sending}
              onSubmit={send}
              chosenHref={chosenHref}
              layout={panelLayout}
              onTick={handleTick}
              stagedPins={readOnly ? undefined : stagedPins}
            />
          }
        />
      ) : (
        <Empty title="No options in this round">This concept-pick gate has no options attached.</Empty>
      )}
    </div>
  );
}

interface ChosenSubViewProps {
  snapshot: Snapshot | null;
  build: string;
  allTopics: Topic[];
  allChosen: Topic[];
  conceptsByPath: ReadonlyMap<string, FileEntry>;
  client: Client;
  theme: Theme;
  zone: string;
  route: Route;
  navigate: Navigate;
  canonToggle: ReactNode;
}

/**
 * Settled and waiting active-build concept topics (`~chosen`): winning pick preview, round lineage
 * with kept/dropped thumbnails, live refinements, and a lightweight `<ConceptFrame />` full-view overlay.
 */
function ChosenSubView({
  snapshot,
  build,
  allTopics,
  allChosen,
  conceptsByPath,
  client,
  theme,
  zone,
  route,
  navigate,
  canonToggle,
}: ChosenSubViewProps) {
  const [overlay, setOverlay] = useState<FullPage | null>(null);

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverlay(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay]);

  if (!snapshot || allChosen.length === 0) {
    return (
      <>
        <header className="chead">
          <h1 id="design-title">Chosen</h1>
          {canonToggle && <div className="design-bar">{canonToggle}</div>}
        </header>
        <Empty title="Nothing chosen yet">A topic shows here once you answer its first round.</Empty>
      </>
    );
  }

  const info = phaseInfo(snapshot.build);
  const phase = selectedPhase(route, info);
  const topics = chosenInPhase(allTopics, snapshot.logs, phase);
  const pages: ReadonlySet<string> = new Set(conceptsByPath.keys());
  const topic = topics.find((t) => t.name === route.params['topic']) ?? topics[0] ?? null;

  return (
    <div className="design-study">
      <header className="chead">
        <h1 id="design-title">Chosen</h1>
        <span className="cnum mono">
          {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
        </span>
        <div className="design-bar">
          {info.names.length > 1 && <PhaseSelect info={info} selected={phase} onSelect={(p) => navigate(withParams(route, { phase: p }))} />}
          {canonToggle}
        </div>
      </header>

      {client.singlePort() && (
        <p className="single-port-note mono" role="status">
          Single-port mode: previews sandboxed on cockpit origin
        </p>
      )}

      {!topic ? (
        <Empty title="Nothing chosen in this phase">
          <a href={formatHash(withParams(route, { phase: ALL_PHASES }))}>Show all phases</a>
        </Empty>
      ) : (
        <ChosenTopicDetail
          topic={topic}
          topics={topics}
          phase={phase}
          pages={pages}
          snapshot={snapshot}
          build={build}
          client={client}
          zone={zone}
          route={route}
          navigate={navigate}
          onOpenOverlay={setOverlay}
        />
      )}

      {overlay && (
        <div className="cfull">
          <div className="cview-bar">
            <span className="cview-label">{overlay.label}</span>
            <span className="chint">Back or Esc to return</span>
            <button type="button" className="btn ghost small" autoFocus onClick={() => setOverlay(null)}>
              Back
            </button>
          </div>
          {pages.has(overlay.page) ? (
            <ConceptFrame
              className="cframe"
              title={overlay.label}
              src={client.fileUrl(build, overlay.page, bridgeOpts(conceptsByPath.get(overlay.page)?.modified))}
              theme={theme}
              onEscape={() => setOverlay(null)}
            />
          ) : (
            <div className="cframe-missing">Page missing: {overlay.page}</div>
          )}
        </div>
      )}
    </div>
  );
}

function ChosenTopicDetail({
  topic,
  topics,
  phase,
  pages,
  snapshot,
  build,
  client,
  zone,
  route,
  navigate,
  onOpenOverlay,
}: {
  topic: Topic;
  topics: Topic[];
  phase: string | null;
  pages: ReadonlySet<string>;
  snapshot: Snapshot;
  build: string;
  client: Client;
  zone: string;
  route: Route;
  navigate: Navigate;
  onOpenOverlay: (page: FullPage) => void;
}) {
  const shown = roundsInPhase(topic, phase);
  const refinements = refinementsOf(snapshot.logs, topic.name, phase);
  const hiddenRefinements = refinements.length < refinementsOf(snapshot.logs, topic.name, null).length;
  const open = topic.rounds.find((r) => r.outcome.kind === 'open');
  const pick = topic.pick;
  const thumb = (o: GateOption) => <ConceptThumb build={build} page={o.page} pages={pages} client={client} />;
  const buildParams = { ...keepBuild(route), ...(build ? { build } : {}) };

  return (
    <>
      <nav className="ctopics" aria-label="Topics">
        <ul>
          {topics.map((t) => {
            const n = roundsInPhase(t, phase).length;
            return (
              <li key={t.name}>
                <button type="button" aria-current={t === topic ? 'true' : undefined} onClick={() => navigate(withParams(route, { topic: t.name }))}>
                  <span className="ctitle">{t.title}</span>
                  <span className="cnum mono">
                    {n} {n === 1 ? 'round' : 'rounds'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="chosen">
        <h2 className="ctopic">{topic.title}</h2>
        <div className="cpick-col">
          {open ? (
            <a className="cnext" href={formatHash({ category: 'design', sub: DESIGN_SUBS.round, params: { ...buildParams, round: open.gate.name } })}>
              Round {open.number} is waiting for you
            </a>
          ) : pick ? (
            <figure className="cpick">
              <div className="copt">
                {thumb(pick)}
                <button type="button" aria-label={`${pick.label}, full view`} onClick={() => onOpenOverlay({ label: pick.label, page: pick.page })} />
              </div>
              <figcaption>
                <span className="cpick-label">{pick.label}</span>
                {pick.source && <span className="src mono">{pick.source}</span>}
                <span className="cpick-meta">
                  {topic.answered && (
                    <>
                      Chosen{' '}
                      <time className="mono" dateTime={topic.answered} data-volatile>
                        {formatTime(topic.answered, zone)}
                      </time>
                      {' · '}
                    </>
                  )}
                  <a href={formatHash({ category: 'gate', sub: topic.latest.gate.name, params: keepBuild(route) })}>Open its gate</a>
                </span>
              </figcaption>
            </figure>
          ) : (
            <p className="cwait">Waiting for the agent's next round</p>
          )}
        </div>

        <div className="clineage">
          <ol className="lineage">
            {shown.map((r) => {
              const decided = r.outcome.kind !== 'open';
              const note = r.gate.answers?.note;
              const roundHref = formatHash({ category: 'design', sub: DESIGN_SUBS.round, params: { ...buildParams, round: r.gate.name } });
              return (
                <li key={r.gate.name} data-outcome={r.outcome.kind}>
                  <div className="lhead">
                    <h3 className="lout">
                      Round {r.number} · {outcomeText(r)}
                    </h3>
                    <a className="lround-link" href={roundHref}>
                      Inspect round
                    </a>
                  </div>
                  <p className="ltitle">{r.gate.request.title}</p>
                  {note && <q>{note}</q>}
                  <ul className="lthumbs" aria-label={`Round ${r.number} options`}>
                    {(r.gate.request.options ?? []).map((o) => (
                      <li key={o.name} className="copt">
                        {thumb(o)}
                        <button type="button" data-kept={decided ? r.kept.includes(o.name) : undefined} onClick={() => onOpenOverlay({ label: o.label, page: o.page })}>
                          <span className="clabel">{o.label}</span>
                          {decided && <span className="visually-hidden">{r.kept.includes(o.name) ? ', kept' : ', dropped'}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
          {refinements.length > 0 && (
            <section className="crefine">
              <h3>Refinements</h3>
              <ol>
                {refinements.map(({ log, entry }) => (
                  <li key={`${log}/${entry.name}`}>
                    <p>{entry.text}</p>
                    <span className="cmeta">
                      <time className="mono" dateTime={entry.time} data-volatile>
                        {formatTime(entry.time, zone)}
                      </time>
                      {' · '}
                      {entry.source}
                      {' · '}
                      {log}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {(shown.length < topic.rounds.length || hiddenRefinements) && (
            <a className="call" href={formatHash(withParams(route, { phase: ALL_PHASES }))}>
              Show all phases
            </a>
          )}
        </div>
      </div>
    </>
  );
}

interface LooseSubViewProps {
  loose: FileEntry[];
  build: string;
  client: Client;
  theme: Theme;
  route: Route;
  navigate: Navigate;
  full: boolean;
  onFull: (next: boolean) => void;
  canonToggle: ReactNode;
  canonAvailable: boolean;
  onToggleCanon: () => void;
  onStageModeChange: (mode: StudioStageMode) => void;
}

/** Loose build concept HTML pages under `.build/<build>/concepts/` not attached to any gate, rendered through StudioStage. */
function LooseSubView({
  loose,
  build,
  client,
  theme,
  route,
  navigate,
  full,
  onFull,
  canonToggle,
  canonAvailable,
  onToggleCanon,
  onStageModeChange,
}: LooseSubViewProps) {
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const selectedId = loose.find((f) => f.path === route.params['page'])?.path ?? loose[0]?.path ?? '';

  const looseItems: StudioItem[] = useMemo(
    () =>
      loose.map((f) => ({
        id: f.path,
        label: titleFromPath(f.path),
        path: f.path,
        src: client.fileUrl(build, f.path, bridgeOpts(f.modified)),
        rawUrl: client.fileUrl(build, f.path),
        thumbUrl: null,
        modified: f.modified,
      })),
    [build, client, loose],
  );

  const handleTick = (id: string, checked: boolean) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  if (looseItems.length === 0) {
    return (
      <>
        <header className="chead">
          <h1 id="design-title">Loose pages</h1>
          {canonToggle && <div className="design-bar">{canonToggle}</div>}
        </header>
        <Empty title="No loose concept pages">Every concept page in this build is attached to a gate.</Empty>
      </>
    );
  }

  return (
    <div className="design-study">
      <header className="chead">
        <h1 id="design-title">Loose pages</h1>
        <span className="cnum mono">
          {looseItems.length} {looseItems.length === 1 ? 'page' : 'pages'}
        </span>
        <p>Concept pages in this build not attached to any gate.</p>
      </header>
      <StudioStage
        studyKey={`loose:${build}`}
        items={looseItems}
        selectedId={selectedId}
        onSelect={(id) => navigate(withParams({ ...route, category: 'design', sub: DESIGN_SUBS.loose }, { page: id }))}
        ticked={ticked}
        onTick={handleTick}
        tickLabel="Compare"
        showTicks={looseItems.length >= 2}
        theme={theme}
        full={full}
        onFull={onFull}
        singlePort={client.singlePort()}
        canonToggle={canonToggle}
        canonAvailable={canonAvailable}
        onToggleCanon={onToggleCanon}
        onStageModeChange={onStageModeChange}
        filmstripLabel="Loose concept pages"
      />
    </div>
  );
}

interface StudySubViewProps {
  study: DesignStudy;
  canon: DesignCanon;
  designRevision: number;
  client: Client;
  theme: Theme;
  zone: string;
  route: Route;
  navigate: Navigate;
  full: boolean;
  onFull: (next: boolean) => void;
  canonToggle: ReactNode;
  canonAvailable: boolean;
  onToggleCanon: () => void;
  onStageModeChange: (mode: StudioStageMode) => void;
}

/** Standalone design study under `.scratch/design/<slug>/` rendered through shared StudioStage. */
function StudySubView({
  study,
  canon,
  designRevision,
  client,
  theme,
  zone,
  route,
  navigate,
  full,
  onFull,
  canonToggle,
  canonAvailable,
  onToggleCanon,
  onStageModeChange,
}: StudySubViewProps) {
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const selectedId = study.files.find((f) => f.path === route.params['file'])?.path ?? study.files[0]?.path ?? '';
  const feedback = useDesignFeedback(client, study.slug, designRevision);
  const openPinCount = feedback.pins.reduce((acc, p) => acc + (p.resolved ? 0 : 1), 0);

  const studyItems: StudioItem[] = useMemo(
    () =>
      study.files.map((f) => ({
        id: f.path,
        label: fileLabel(f),
        path: f.path,
        src: client.designFileUrl(study.slug, f.path, bridgeOpts(f.modified)),
        rawUrl: client.designFileUrl(study.slug, f.path),
        thumbUrl: f.thumb ? client.designFileUrl(study.slug, f.thumb) : null,
        meta: mergeMeta(study, f),
        modified: f.modified,
      })),
    [client, study],
  );

  const handleTick = (id: string, checked: boolean) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <div className="design-study">
      <header className="chead">
        <h1 id="design-title">{study.title ?? study.slug}</h1>
        <span className="cnum mono" data-volatile>
          updated {formatTime(study.updated, zone)}
        </span>
        {openPinCount > 0 && (
          <span className="cnum mono">
            · {openPinCount} open {openPinCount === 1 ? 'pin' : 'pins'}
          </span>
        )}
        {studyItems.length === 0 && canonToggle && <div className="design-bar">{canonToggle}</div>}
      </header>
      {studyItems.length > 0 ? (
        <StudioStage
          studyKey={`study:${study.slug}`}
          items={studyItems}
          selectedId={selectedId}
          onSelect={(id) => navigate(withParams({ ...route, category: 'design', sub: study.slug }, { file: id }))}
          ticked={ticked}
          onTick={handleTick}
          tickLabel="Compare"
          showTicks={studyItems.length >= 2}
          customPresets={study.presets}
          theme={theme}
          full={full}
          onFull={onFull}
          singlePort={client.singlePort()}
          canonToggle={canonToggle}
          canonAvailable={canonAvailable}
          onToggleCanon={onToggleCanon}
          onStageModeChange={onStageModeChange}
          filmstripLabel="Study pages"
          stageDirectionContext={{ study, canon }}
          pinFeedback={{
            pins: feedback.pins,
            saving: feedback.saving,
            error: feedback.error,
            title: study.title ?? study.slug,
            target: `.scratch/design/${study.slug}/feedback.json`,
            onAddPin: feedback.addPin,
            onToggleResolve: feedback.toggleResolve,
            onDelete: feedback.deletePin,
            onClearResolved: feedback.clearResolved,
            onClearAll: feedback.clearAll,
          }}
        />
      ) : (
        <Empty title={`No HTML pages in ${study.slug}`}>
          Add an <code>.html</code> file under <code>.scratch/design/{study.slug}/</code> to preview it here.
        </Empty>
      )}
    </div>
  );
}
