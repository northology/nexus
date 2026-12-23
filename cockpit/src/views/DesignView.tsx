import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { openRounds, outcomeText, roundOf, topicOf, topicsOf, type Round, type Topic } from '../../../core/concept-text.ts';
import type {
  DesignBeat,
  DesignCanon,
  DesignMeta,
  DesignPin,
  DesignPinInput,
  DesignStudy,
  DesignStudyFile,
  EvidenceReceiptStatus,
  FileEntry,
  GateOption,
  Snapshot,
} from '../../../core/types.ts';
import type { AnswerBody, Client, FileUrlOptions } from '../api/client.ts';
import { CanonPane, hasCanonContent } from '../components/CanonPane.tsx';
import { ConceptFrame } from '../components/ConceptFrame.tsx';
import { ConceptThumb } from '../components/ConceptGateCard.tsx';
import { Empty } from '../components/Empty.tsx';
import { EvidenceCriticLedger } from '../components/EvidenceCriticLedger.tsx';
import { FeedbackLedger } from '../components/FeedbackLedger.tsx';
import { Markdown } from '../components/Markdown.tsx';
import { PhaseSelect } from '../components/PhaseSelect.tsx';
import { PlatesTray } from '../components/PlatesTray.tsx';
import { RoundVotePanel } from '../components/RoundVotePanel.tsx';
import { StageBar, type StageTab } from '../components/StageBar.tsx';
import { StudioStage, type StudioStageMode } from '../components/StudioStage.tsx';
import type { StudioItem } from '../components/StudyFilmstrip.tsx';
import { CvdFilterDefs } from '../components/ViewportStage.tsx';
import { useAnswer } from '../hooks/useAnswer.ts';
import { useDesignFeedback } from '../hooks/useDesignFeedback.ts';
import type { Navigate } from '../hooks/useRoute.ts';
import { chosenInPhase, chosenTopics, refinementsOf, roundsInPhase, unusedPages } from '../lib/concepts.ts';
import { formatStageDirection } from '../lib/feedback.ts';
import { titleFromPath } from '../lib/markdown.ts';
import { ALL_PHASES, phaseInfo, selectedPhase } from '../lib/phases.ts';
import type { Theme } from '../lib/prefs.ts';
import { DESIGN_SUBS, formatHash, keepBuild, withParams, type Route } from '../lib/route.ts';
import { isImagePath } from '../lib/studio.ts';
import { formatTime } from '../lib/time.ts';
import { LIVE_SERVER_ITEM_ID, buildVerifyStageItems, loopbackHostLabel } from '../lib/verify.ts';

function evidenceStatusChip(status: EvidenceReceiptStatus): string {
  return status === 'valid' ? 'verified' : status;
}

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

function imageVersionOpts(modified?: string): FileUrlOptions | undefined {
  if (!modified) return undefined;
  const ts = Date.parse(modified);
  return Number.isFinite(ts) ? { v: ts } : undefined;
}

const STAGE_TABS: readonly StageTab[] = ['brief', 'worlds', 'kit', 'proof', 'verify', 'all'];

function parseStageTab(raw: string | undefined, fallback: DesignBeat): StageTab {
  if (raw && (STAGE_TABS as readonly string[]).includes(raw)) return raw as StageTab;
  return fallback;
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
      <CvdFilterDefs />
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
              <Empty title={hasBuild && !snapshot ? 'No build open' : 'Nothing to choose right now'}>
                {hasBuild && !snapshot
                  ? 'This checkout has several builds. Choose one in the rail to see its concept rounds.'
                  : 'Open concept rounds appear here when the agent has options to show you.'}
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
              hasBuild={hasBuild}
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
        const media = isImagePath(o.page) ? 'image' : 'html';
        const rawUrl = exists ? client.fileUrl(build, o.page) : null;
        const src = exists
          ? media === 'image'
            ? client.fileUrl(build, o.page, imageVersionOpts(entry.modified))
            : client.fileUrl(build, o.page, bridgeOpts(entry.modified))
          : null;
        return {
          id: o.name,
          label: o.label,
          path: o.page,
          src,
          rawUrl,
          thumbUrl: media === 'image' ? rawUrl : null,
          source: o.source,
          meta: o.meta,
          kept: decided ? roundObj.kept.includes(o.name) : undefined,
          modified: entry?.modified,
          media,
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
  hasBuild: boolean;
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
  hasBuild,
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
        {hasBuild && !snapshot ? (
          <Empty title="No build open">This checkout has several builds. Choose one in the rail to see what was chosen in it.</Empty>
        ) : (
          <Empty title="Nothing chosen yet">A topic shows here once you answer its first round.</Empty>
        )}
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
            isImagePath(overlay.page) ? (
              <img className="cframe-img" src={client.fileUrl(build, overlay.page)} alt={overlay.label} />
            ) : (
              <ConceptFrame
                className="cframe"
                title={overlay.label}
                src={client.fileUrl(build, overlay.page, bridgeOpts(conceptsByPath.get(overlay.page)?.modified))}
                theme={theme}
                onEscape={() => setOverlay(null)}
              />
            )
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
  onOpenOverlay: (page: FullPage | null) => void;
}) {
  // The full page belongs to the topic shown, so it closes when another takes its place, by Back, a link or a new answer.
  useEffect(() => () => onOpenOverlay(null), [build, phase, topic.name, onOpenOverlay]);
  const shown = roundsInPhase(topic, phase);
  const refinements = refinementsOf(snapshot.logs, topic.name, phase);
  const hiddenRefinements = refinements.length < refinementsOf(snapshot.logs, topic.name, null).length;
  const open = topic.rounds.find((r) => r.outcome.kind === 'open');
  const pick = topic.pick;
  // Keyed by page: a frame that changes its address adds a step to the browser's history, and Back would undo that alone.
  const thumb = (o: GateOption) => <ConceptThumb key={o.page} build={build} page={o.page} pages={pages} client={client} />;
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
      loose.map((f) => {
        const media = isImagePath(f.path) ? 'image' : 'html';
        const rawUrl = client.fileUrl(build, f.path);
        const src =
          media === 'image'
            ? client.fileUrl(build, f.path, imageVersionOpts(f.modified))
            : client.fileUrl(build, f.path, bridgeOpts(f.modified));
        return {
          id: f.path,
          label: titleFromPath(f.path),
          path: f.path,
          src,
          rawUrl,
          thumbUrl: media === 'image' ? rawUrl : null,
          modified: f.modified,
          media,
        };
      }),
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
  const [activeBeat, setActiveBeat] = useState<StageTab>(() =>
    study.stage ? parseStageTab(route.params['beat'], study.stage.active) : 'all',
  );
  const [selectedFile, setSelectedFile] = useState<string | null>(() => route.params['file'] ?? null);
  const [liveServerOn, setLiveServerOn] = useState(false);
  const [pendingExternalJump, setPendingExternalJump] = useState<DesignPin | null>(null);
  const feedback = useDesignFeedback(client, study.slug, designRevision);
  const openPinCount = feedback.pins.reduce((acc, p) => acc + (p.resolved ? 0 : 1), 0);

  const stageActive = study.stage?.active;
  const routeBeat = route.params['beat'];
  const routeFile = route.params['file'];
  const liveUrl = study.verify?.liveUrl;
  useEffect(() => {
    if (!stageActive) return;
    setActiveBeat(parseStageTab(routeBeat, stageActive));
  }, [routeBeat, stageActive]);

  useEffect(() => {
    setSelectedFile(routeFile ?? null);
  }, [routeFile]);

  useEffect(() => {
    setLiveServerOn(false);
  }, [study.slug]);

  useEffect(() => {
    if (!liveUrl) setLiveServerOn(false);
  }, [liveUrl]);

  const allItems: StudioItem[] = useMemo(
    () =>
      study.files.map((f) => {
        const isImg = f.media === 'image';
        const rawUrl = client.designFileUrl(study.slug, f.path);
        const src = isImg
          ? client.designFileUrl(study.slug, f.path, imageVersionOpts(f.modified))
          : client.designFileUrl(study.slug, f.path, bridgeOpts(f.modified));
        return {
          id: f.path,
          label: fileLabel(f),
          path: f.path,
          src,
          rawUrl,
          thumbUrl: isImg ? src : f.thumb ? client.designFileUrl(study.slug, f.thumb) : null,
          meta: mergeMeta(study, f),
          modified: f.modified,
          media: f.media,
          beat: f.beat,
          width: f.width,
          height: f.height,
          bytes: f.bytes,
        };
      }),
    [client, study],
  );

  const beatCounts = useMemo<Record<DesignBeat, number>>(() => {
    const counts: Record<DesignBeat, number> = {
      brief: study.briefs?.length ?? 0,
      worlds: 0,
      kit: study.plates?.length ?? 0,
      proof: 0,
      verify: 0,
    };
    for (const item of allItems) {
      if (item.beat && item.beat !== 'brief') counts[item.beat] += 1;
    }
    return counts;
  }, [allItems, study.briefs, study.plates]);

  const verifyStage = useMemo(
    () => buildVerifyStageItems({ study, allItems, canon, client, liveServerOn }),
    [study, allItems, canon, client, liveServerOn],
  );

  const visibleItems = useMemo(() => {
    if (!study.stage || activeBeat === 'all') return allItems;
    if (activeBeat === 'brief') return [];
    return allItems.filter((item) => item.beat === activeBeat);
  }, [activeBeat, allItems, study.stage]);

  const stageRendered = study.stage
    ? activeBeat === 'verify'
      ? verifyStage.items.length > 0
      : activeBeat !== 'brief' && visibleItems.length > 0
    : allItems.length > 0;

  useEffect(() => {
    if (!stageRendered && full) onFull(false);
  }, [stageRendered, full, onFull]);

  const handleTick = (id: string, checked: boolean) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  // Legacy flat study (no study.stage): preserve exact 2.1.0 layout with zero StageBar or extra wrappers.
  if (!study.stage) {
    const selectedId = study.files.find((f) => f.path === selectedFile)?.path ?? study.files[0]?.path ?? '';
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
          {allItems.length === 0 && canonToggle && <div className="design-bar">{canonToggle}</div>}
        </header>
        {allItems.length > 0 ? (
          <StudioStage
            studyKey={`study:${study.slug}`}
            items={allItems}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedFile(id);
              navigate(withParams({ ...route, category: 'design', sub: study.slug }, { file: id }));
            }}
            ticked={ticked}
            onTick={handleTick}
            tickLabel="Compare"
            showTicks={allItems.length >= 2}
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

  const selectBeat = (next: StageTab) => {
    setPendingExternalJump(null);
    setActiveBeat(next);
    setSelectedFile(null);
    navigate(withParams({ ...route, category: 'design', sub: study.slug }, { beat: next, file: null }));
  };

  const handleCrossBeatJump = (pin: DesignPin) => {
    const targetFile = allItems.find((item) => item.path === pin.page);
    if (!targetFile) return;
    const targetBeat: StageTab = targetFile.beat && targetFile.beat !== 'brief' ? targetFile.beat : 'all';
    setPendingExternalJump(pin);
    setActiveBeat(targetBeat);
    setSelectedFile(targetFile.id);
    navigate(withParams({ ...route, category: 'design', sub: study.slug }, { beat: targetBeat, file: targetFile.id }));
  };

  const selectedId =
    visibleItems.find((item) => item.id === selectedFile)?.id ??
    visibleItems[0]?.id ??
    '';

  const verifySelectedId =
    verifyStage.items.find((item) => item.id === selectedFile)?.id ??
    verifyStage.items[0]?.id ??
    '';

  const captureCount = verifyStage.items.filter(
    (item) => item.id !== verifyStage.targetItem?.id && item.id !== LIVE_SERVER_ITEM_ID,
  ).length;

  const toggleLiveServer = () => {
    const next = !liveServerOn;
    setLiveServerOn(next);
    setTicked(new Set());
    setSelectedFile(verifyStage.targetItem?.id ?? (next ? LIVE_SERVER_ITEM_ID : null));
    if (route.params['file']) {
      navigate(withParams({ ...route, category: 'design', sub: study.slug }, { beat: 'verify', file: null }), {
        replace: true,
      });
    }
  };

  const plates = study.plates ?? [];
  const briefs = study.briefs ?? [];
  const beatDefaultMode: StudioStageMode | undefined =
    activeBeat === 'worlds'
      ? visibleItems.length >= 2
        ? 'sheet'
        : 'single'
      : activeBeat === 'verify'
        ? verifyStage.hasPair
          ? 'swipe'
          : 'single'
        : undefined;

  const verificationLedger = study.verification ? (
    <EvidenceCriticLedger
      title={study.title ?? study.slug}
      slug={study.slug}
      evidence={study.verification.evidence}
      critic={study.verification.critic}
      zone={zone}
    />
  ) : undefined;

  const renderBeatStage = (
    beatKey: StageTab,
    filmstripLabel: string,
    opts?: {
      items?: readonly StudioItem[];
      selectedId?: string;
      studyKey?: string;
      footerSlot?: ReactNode;
    },
  ) => {
    const stageItems = opts?.items ?? visibleItems;
    const stageSelectedId = opts?.selectedId ?? selectedId;
    const stageStudyKey = opts?.studyKey ?? `study:${study.slug}:${beatKey}`;
    return (
      <StudioStage
        studyKey={stageStudyKey}
        items={stageItems}
        selectedId={stageSelectedId}
        onSelect={(id) => {
          setSelectedFile(id);
          if (!id.startsWith('~')) {
            navigate(withParams({ ...route, category: 'design', sub: study.slug }, { beat: activeBeat, file: id }));
          }
        }}
        ticked={ticked}
        onTick={handleTick}
        tickLabel="Compare"
        showTicks={stageItems.length >= 2}
        showSwipeSource={beatKey === 'verify'}
        customPresets={study.presets}
        theme={theme}
        full={full}
        onFull={onFull}
        singlePort={client.singlePort()}
        canonToggle={canonToggle}
        canonAvailable={canonAvailable}
        onToggleCanon={onToggleCanon}
        onStageModeChange={onStageModeChange}
        defaultMode={beatDefaultMode}
        pendingExternalJump={pendingExternalJump}
        onExternalJumpConsumed={() => setPendingExternalJump(null)}
        filmstripLabel={filmstripLabel}
        stageDirectionContext={{ study, canon }}
        footerSlot={opts?.footerSlot}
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
          onJumpExternal: handleCrossBeatJump,
        }}
      />
    );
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
        {study.verification?.evidence && (
          <span className="cnum mono">
            · evidence: {evidenceStatusChip(study.verification.evidence.status)}
          </span>
        )}
        {study.verification?.critic?.valid && study.verification.critic.disposition && (
          <span className="cnum mono">· critic: {study.verification.critic.disposition}</span>
        )}
        {!stageRendered && canonToggle && <div className="design-bar">{canonToggle}</div>}
      </header>

      {!full && (
        <StageBar
          active={activeBeat}
          counts={beatCounts}
          populated={{ verify: Boolean(study.verification || study.verify?.liveUrl || verifyStage.targetItem) }}
          totalFiles={allItems.length}
          onSelect={selectBeat}
        />
      )}

      {activeBeat === 'brief' && (
        briefs.length > 0 ? (
          <section className="brief-reader" aria-label="Study brief">
            {briefs.map((b) => (
              <article key={b.path} className="brief-card">
                <header className="brief-card-head">
                  <h2>{b.label}</h2>
                  <span className="mono">{b.path}</span>
                </header>
                <div className="brief-md">
                  <Markdown text={b.text} path={b.path} build={null} client={client} theme={theme} docs={[]} />
                </div>
              </article>
            ))}
          </section>
        ) : (
          <Empty title="No brief yet">
            Add a Markdown brief (such as <code>brief.md</code>) under <code>.scratch/design/{study.slug}/</code> to
            define Beat 1 goals and anti-rut constraints.
          </Empty>
        )
      )}

      {activeBeat === 'worlds' && (
        visibleItems.length > 0 ? (
          renderBeatStage('worlds', 'World explorations')
        ) : (
          <Empty title="No world explorations yet">
            Add world images or coded sketches under <code>.scratch/design/{study.slug}/worlds/</code> to inspect them
            on a contact sheet.
          </Empty>
        )
      )}

      {activeBeat === 'kit' && (
        plates.length === 0 && visibleItems.length === 0 ? (
          <Empty title="No plates or primitive kit yet">
            Place separated assets under <code>.scratch/design/{study.slug}/plates/</code> or add{' '}
            <code>kit.html</code> for Beat 3.
          </Empty>
        ) : (
          <>
            {plates.length > 0 && <PlatesTray slug={study.slug} plates={plates} client={client} />}
            {visibleItems.length > 0 && renderBeatStage('kit', 'Primitive kit')}
          </>
        )
      )}

      {activeBeat === 'proof' && (
        visibleItems.length > 0 ? (
          renderBeatStage('proof', 'Structural proof')
        ) : (
          <Empty title="No structural proofs yet">
            Add HTML proofs under <code>.scratch/design/{study.slug}/proofs/</code> or <code>surfaces/</code> for Beat
            4.
          </Empty>
        )
      )}

      {activeBeat === 'verify' && (
        <>
          {!full && (verifyStage.targetItem || verifyStage.missingTarget || liveUrl || study.verification) && (
            <div className="verify-bar">
              <div className="verify-bar-meta mono">
                <span className="verify-target">
                  {verifyStage.targetItem
                    ? `Target: ${verifyStage.targetItem.path}`
                    : verifyStage.missingTarget
                      ? `Target can’t be shown: ${verifyStage.missingTarget}`
                      : 'No target declared'}
                </span>
                <span className="verify-count">
                  {captureCount} {captureCount === 1 ? 'capture' : 'captures'}
                </span>
              </div>
              {liveUrl && (
                <div className="verify-bar-actions">
                  <button
                    type="button"
                    className="btn ghost small verify-live-btn"
                    aria-pressed={liveServerOn}
                    onClick={toggleLiveServer}
                  >
                    Live server ({loopbackHostLabel(liveUrl)})
                  </button>
                  {liveServerOn && (
                    <span className="verify-live-badge mono">unhashed · live preview</span>
                  )}
                </div>
              )}
              {liveUrl && liveServerOn && (
                <p className="verify-hint">
                  If blank, the local server&apos;s X-Frame-Options/CSP may block framing — use Open raw ↗ or captured renders.
                </p>
              )}
            </div>
          )}

          {verifyStage.items.length > 0 ? (
            renderBeatStage('verify', 'Verification', {
              items: verifyStage.items,
              selectedId: verifySelectedId,
              studyKey: `study:${study.slug}:verify:${liveServerOn ? 'live' : 'cap'}`,
              footerSlot: verificationLedger,
            })
          ) : study.verification ? (
            verificationLedger
          ) : !liveUrl ? (
            <Empty title="No verification artifacts yet">
              Add Beat 5 verification captures or coded checks under <code>.scratch/design/{study.slug}/verify/</code> to
              compare target vs live output.
            </Empty>
          ) : !liveServerOn ? (
            <Empty title="Live preview is off">
              Toggle Live server above to preview <code>{loopbackHostLabel(liveUrl)}</code>, or add captures under{' '}
              <code>.scratch/design/{study.slug}/verify/</code>.
            </Empty>
          ) : null}
        </>
      )}

      {activeBeat === 'all' && (
        allItems.length > 0 ? (
          renderBeatStage('all', 'All study files', { footerSlot: verificationLedger })
        ) : study.verification ? (
          verificationLedger
        ) : (
          <Empty title={`No files in ${study.slug}`}>
            Add HTML pages or images under <code>.scratch/design/{study.slug}/</code> to inspect them here.
          </Empty>
        )
      )}

      {!stageRendered && feedback.pins.length > 0 && (
        <FeedbackLedger
          pins={feedback.pins}
          saving={feedback.saving}
          error={feedback.error}
          title={study.title ?? study.slug}
          target={`.scratch/design/${study.slug}/feedback.json`}
          stageDirectionText={() =>
            formatStageDirection({
              study,
              page: allItems[0]?.path ?? briefs[0]?.path ?? study.slug,
              viewport: 'fit',
              theme,
              pins: feedback.pins,
              canon,
            })
          }
          onJump={handleCrossBeatJump}
          onToggleResolve={(id) => {
            void feedback.toggleResolve(id);
          }}
          onDelete={(id) => {
            void feedback.deletePin(id);
          }}
          onClearResolved={() => {
            void feedback.clearResolved();
          }}
          onClearAll={() => {
            void feedback.clearAll();
          }}
        />
      )}
    </div>
  );
}
