import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { openRounds, topicsOf } from '../../core/concept-text.ts';
import { createClient } from './api/client.ts';
import { pageToken } from './api/token.ts';
import { BuildPicker } from './components/BuildPicker.tsx';
import { Empty } from './components/Empty.tsx';
import { Problems } from './components/Problems.tsx';
import { Rail } from './components/Rail.tsx';
import { TopBar, type Mode } from './components/TopBar.tsx';
import { useCockpit } from './hooks/useCockpit.ts';
import { useDesign } from './hooks/useDesign.ts';
import { usePrefs } from './hooks/usePrefs.ts';
import { useQueue } from './hooks/useQueue.ts';
import { useRepo } from './hooks/useRepo.ts';
import { useReviews } from './hooks/useReviews.ts';
import { useRoute } from './hooks/useRoute.ts';
import { designRailItems, GUIDANCE_ITEM, railItems, type RailItem } from './lib/rail.ts';
import { repoName, repoRailItems } from './lib/repo.ts';
import { reviewPhase } from './lib/reviews.ts';
import { gateState } from './lib/gates.ts';
import { keepBuild, withParams, type Route } from './lib/route.ts';
import { DesignView } from './views/DesignView.tsx';
import { GuidanceView } from './views/GuidanceView.tsx';
import { VIEWS } from './views/index.ts';
import { RepoView } from './views/RepoView.tsx';

const IDLE_STEPS = ['Align', 'Ideate', 'Design', 'Plan'] as const;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
}

export function App() {
  const client = useMemo(() => createClient({ token: pageToken() }), []);
  const [route, navigate] = useRoute();
  const prefs = usePrefs();
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 768px)').matches : false,
  );
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => {
      setIsMobile(mq.matches);
      if (!mq.matches) setMobileRailOpen(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Close the mobile drawer whenever navigation lands on a route.
  useEffect(() => {
    setMobileRailOpen(false);
  }, [route]);

  const toggleNav = useCallback(() => {
    if (isMobile) setMobileRailOpen((v) => !v);
    else prefs.toggleRail();
  }, [isMobile, prefs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileRailOpen) {
        setMobileRailOpen(false);
        return;
      }
      if (e.key !== '[' || e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      e.preventDefault();
      toggleNav();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileRailOpen, toggleNav]);

  const closeMobileRail = useCallback(() => setMobileRailOpen(false), []);
  const railOpen = isMobile ? mobileRailOpen : !prefs.railCollapsed;
  const railCollapsed = !isMobile && prefs.railCollapsed;
  const appAttrs = {
    'data-rail-collapsed': railCollapsed ? 'true' : undefined,
    'data-mobile-rail': isMobile && mobileRailOpen ? 'open' : undefined,
  };
  const backdrop = isMobile && mobileRailOpen ? (
    <button type="button" className="rail-backdrop" aria-label="Close navigation" onClick={closeMobileRail} />
  ) : null;
  const { load, offline, failed, refresh } = useCockpit(client, route.params['build'] ?? null);
  const { repo, error: repoError } = useRepo(client);
  const reviewsState = useReviews(client);
  const queue = useQueue(client, route.params['build'] ?? null);
  const repoNeeds = reviewsState.reviews.some((r) => reviewPhase(r) === 'open');
  const { studies, canon: designCanon, problems: designProblems, error: designError, revision: designRevision } = useDesign(client);
  // Each space keeps its last route, so switching returns to where the viewer was. Guidance belongs to none.
  const lastBuild = useRef<Route | null>(null);
  const lastRepo = useRef<Route | null>(null);
  const lastDesign = useRef<Route | null>(null);
  const side = useRef<Mode>(route.category === 'repo' ? 'repo' : route.category === 'design' ? 'design' : 'build');
  useEffect(() => {
    if (route.category === 'repo') lastRepo.current = route;
    else if (route.category === 'design') lastDesign.current = route;
    else if (route.category !== 'guidance') lastBuild.current = route;
  }, [route]);
  // The open build travels with the switch, so Build comes back to it rather than to the picker.
  const onMode = (m: Mode) => {
    const build = route.params['build'] ?? null;
    if (m === 'repo') navigate(lastRepo.current ? withParams(lastRepo.current, { build }) : { category: 'repo', sub: 'overview', params: keepBuild(route) });
    else if (m === 'design') navigate(lastDesign.current ? withParams(lastDesign.current, { build }) : { category: 'design', sub: null, params: keepBuild(route) });
    else navigate(lastBuild.current ?? { category: 'gate', sub: null, params: keepBuild(route) });
  };
  // The landing, once per page load: a checkout with no build, opened with no route, opens on Repo › Overview.
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || load.state === 'loading') return;
    landed.current = true;
    if (load.state === 'empty' && window.location.hash.replace(/^#\/?/, '') === '') navigate({ category: 'repo', sub: 'overview', params: {} }, { replace: true });
  }, [load.state, navigate]);
  const repoTitle = repoName(repo);
  const designNeeds = load.state === 'ready' && openRounds(topicsOf(load.snapshot.gates)).length > 0;
  const openGatesCount = load.state === 'ready' ? load.snapshot.gates.filter((g) => gateState(g) === 'open').length : 0;
  const openReviewsCount = reviewsState.reviews.filter((r) => reviewPhase(r) === 'open').length;
  const waitingTotal = openGatesCount + openReviewsCount;
  const titleSubject =
    route.category === 'repo'
      ? `${repoTitle} · Repo`
      : route.category === 'design'
        ? `${repoTitle} · Design`
        : load.state === 'ready'
          ? load.build
          : repoTitle;
  useEffect(() => {
    document.title = waitingTotal > 0 ? `(${waitingTotal}) ${titleSubject} · nexus` : `${titleSubject} · nexus`;
  }, [waitingTotal, titleSubject]);
  // Guidance needs no build, so it opens whatever state the build is in. It is always main's first child, so it stays
  // mounted (scroll and drawn diagrams kept) when the build becomes ready under it.
  const guide = route.category === 'guidance' ? <GuidanceView route={route} navigate={navigate} client={client} theme={prefs.theme} /> : null;

  // Guidance belongs to no space, so it opens in the shell of the space it was opened from (a fresh page opens Build).
  if (route.category === 'repo') side.current = 'repo';
  else if (route.category === 'design') side.current = 'design';
  else if (route.category !== 'guidance') side.current = 'build';

  if (route.category === 'repo' || (route.category === 'guidance' && side.current === 'repo')) {
    return (
      <div className="app" {...appAttrs}>
        <TopBar build={null} mode="repo" onMode={onMode} repoTitle={repoTitle} repoNeeds={repoNeeds} designNeeds={designNeeds} theme={prefs.theme} onTheme={prefs.setTheme} railOpen={railOpen} onToggleRail={toggleNav} />
        {backdrop}
        <Rail items={repoRailItems(repo)} route={route} builds={[]} build="" zone={prefs.zone} onZone={prefs.setZone} onBuild={() => {}} collapsed={railCollapsed} onNavigate={closeMobileRail} />
        <main id="main">
          {guide}
          {!guide && repoError !== null && repo === null && (
            <Empty title="The repo could not be read">The server answered “{repoError}”. This page tries again whenever the server reports a change or reconnects.</Empty>
          )}
          {!guide && repo === null && repoError === null && (
            <p className="frame-msg" aria-busy="true">
              Reading the repo…
            </p>
          )}
          {!guide && repo !== null && <RepoView repo={repo} reviewsState={reviewsState} queueState={queue} route={route} navigate={navigate} client={client} zone={prefs.zone} theme={prefs.theme} />}
        </main>
      </div>
    );
  }

  if (route.category === 'design' || (route.category === 'guidance' && side.current === 'design')) {
    const activeSnapshot = load.state === 'ready' ? load.snapshot : null;
    const designBuild = load.state === 'ready' ? load.snapshot.build : null;
    const designBuildName = load.state === 'ready' ? load.build : '';
    const designBuilds = load.state === 'ready' || load.state === 'choose' ? load.builds : [];
    return (
      <div className="app" {...appAttrs}>
        <TopBar
          build={designBuild}
          mode="design"
          onMode={onMode}
          repoTitle={repoTitle}
          repoNeeds={repoNeeds}
          designNeeds={designNeeds}
          theme={prefs.theme}
          onTheme={prefs.setTheme}
          railOpen={railOpen}
          onToggleRail={toggleNav}
        />
        {backdrop}
        <Rail
          items={designRailItems(studies, activeSnapshot)}
          route={route}
          builds={designBuilds}
          build={designBuildName}
          zone={prefs.zone}
          onZone={prefs.setZone}
          onBuild={(b) => navigate({ category: 'design', sub: null, params: { build: b } })}
          collapsed={railCollapsed}
          onNavigate={closeMobileRail}
        />
        <main id="main">
          {guide}
          {!guide && (
            <DesignView
              studies={studies}
              canon={designCanon}
              problems={designProblems}
              error={designError}
              designRevision={designRevision}
              hasBuild={load.state === 'ready' || load.state === 'choose'}
              snapshot={activeSnapshot}
              build={designBuildName}
              refresh={refresh}
              route={route}
              navigate={navigate}
              client={client}
              zone={prefs.zone}
              theme={prefs.theme}
            />
          )}
        </main>
      </div>
    );
  }

  if (load.state !== 'ready') {
    // The rail holds Guidance, and a way back to the build's state: the picker, or why there's no build yet.
    const back: RailItem = { category: 'gate', label: load.state === 'choose' ? 'Builds' : 'Build', count: '', needs: false, cells: [] };
    return (
      <div className="app" {...appAttrs}>
        <TopBar build={null} mode="build" onMode={onMode} repoTitle={repoTitle} repoNeeds={repoNeeds} designNeeds={designNeeds} theme={prefs.theme} onTheme={prefs.setTheme} railOpen={railOpen} onToggleRail={toggleNav} />
        {backdrop}
        <Rail items={[back, GUIDANCE_ITEM]} route={route} builds={[]} build="" zone={prefs.zone} onZone={prefs.setZone} onBuild={() => {}} collapsed={railCollapsed} onNavigate={closeMobileRail} />
        <main id="main">
          {guide}
          {!guide && load.state === 'loading' && (
            <p className="frame-msg" aria-busy="true">
              Loading the build…
            </p>
          )}
          {!guide && load.state === 'offline' && (
            <Empty title="Can't reach the nexus server">
              Start it again with <code>nexus serve</code>, or ask the agent to. This page reconnects by itself.
            </Empty>
          )}
          {!guide && load.state === 'error' && (
            <Empty title="The build could not be loaded">
              The server answered “{load.message}”. This page tries again when the build changes; reloading it also retries.
            </Empty>
          )}
          {!guide && load.state === 'empty' && (
            <Empty title="No build in this checkout yet">
              Ask the agent to start one, or run <code>nexus new &lt;name&gt;</code> in the terminal. It shows up here as soon as it
              exists. New to nexus? <a href="#/guidance">Read the Guidance</a>.
              <ol className="idle-track" aria-label="Typical workflow">
                {IDLE_STEPS.map((label, i) => (
                  <li key={label}>
                    <i className="tick" aria-hidden="true" />
                    <span className="n mono">{i + 1}</span>
                    <span className="l">{label}</span>
                  </li>
                ))}
              </ol>
            </Empty>
          )}
          {!guide && load.state === 'choose' && <BuildPicker builds={load.builds} paused={load.paused} onPick={(b) => navigate(withParams(route, { build: b }))} />}
        </main>
      </div>
    );
  }

  const { snapshot, build, builds } = load;
  const View = VIEWS[route.category];
  return (
    <div className="app" {...appAttrs}>
      <TopBar build={snapshot.build} plannedPhases={snapshot.phases?.length} mode="build" onMode={onMode} repoTitle={repoTitle} repoNeeds={repoNeeds} designNeeds={designNeeds} theme={prefs.theme} onTheme={prefs.setTheme} railOpen={railOpen} onToggleRail={toggleNav} />
      {backdrop}
      <Rail
        items={railItems(snapshot)}
        route={route}
        builds={builds}
        build={build}
        zone={prefs.zone}
        onZone={prefs.setZone}
        onBuild={(b) => navigate({ category: 'gate', sub: null, params: { build: b } })}
        collapsed={railCollapsed}
        onNavigate={closeMobileRail}
      />
      <main id="main">
        {guide}
        {!guide && offline !== null && (
          <p className="offline" role="status">
            Lost the connection to the nexus server; showing the last state. Reconnecting…
          </p>
        )}
        {!guide && offline === null && failed !== null && (
          <p className="offline" role="status">
            Could not refresh the build: the server answered “{failed}”. Showing the last state; it tries again when the build changes.
          </p>
        )}
        {!guide && <Problems problems={snapshot.problems} />}
        {!guide && <View build={build} snapshot={snapshot} route={route} navigate={navigate} client={client} zone={prefs.zone} theme={prefs.theme} refresh={refresh} />}
      </main>
    </div>
  );
}
