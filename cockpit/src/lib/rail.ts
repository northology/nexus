import { openRounds, topicsOf } from '../../../core/concept-text.ts';
import type { DesignStudy, Snapshot } from '../../../core/types.ts';
import { chosenTopics, unusedPages } from './concepts.ts';
import { gateState, orderGates } from './gates.ts';
import { planRail } from './plan.ts';
import { DESIGN_SUBS, type Category } from './route.ts';

export type Cell = 'on' | 'off' | 'need';

export interface RailItem {
  category: Category;
  /** A repo or design section; build sections have none. */
  sub?: string;
  label: string;
  count: string;
  /** Optional display text rendered in graphite mono inside `.cnt` without changing `count` / cell semantics. */
  countLabel?: string;
  /** Optional tooltip / screen-reader description accompanying `countLabel`. */
  countTitle?: string;
  needs: boolean;
  cells: Cell[];
  /** Optional ruled group header rendered when consecutive items switch group. */
  group?: string;
  /** Optional route parameters merged onto keepBuild(route) for link formatting and active matching. */
  params?: Record<string, string>;
}

export const MAX_CELLS = 12;
const cap = (cells: Cell[]): Cell[] => cells.slice(0, MAX_CELLS);

export function railItems(s: Snapshot): RailItem[] {
  const gates = orderGates(s.gates);
  const open = gates.filter((g) => gateState(g) === 'open');
  const openQuestions = s.logs.questions.filter((e) => e.status === 'exploring' || e.status === 'revise');
  const openIssues = s.logs.issues.filter((e) => e.status === 'open');
  const openEntries = new Set([...openQuestions, ...openIssues]);
  const entries = [...s.logs.decisions, ...s.logs.issues, ...s.logs.changes, ...s.logs.questions];
  const docs = [...s.files.documents, ...s.files.notes];
  const review = new Set(open.map((g) => g.request.document).filter((d): d is string => typeof d === 'string'));
  const plan = planRail(s);
  const attached = docs.filter((f) => review.has(f.path)).length;
  return [
    { category: 'gate', label: 'Gate', count: String(open.length), needs: open.length > 0, cells: cap(gates.map((g): Cell => (gateState(g) === 'open' ? 'need' : 'on'))) },
    { category: 'plan', label: 'Plan', count: plan.count, needs: false, cells: cap(plan.cells) },
    { category: 'phases', label: 'Phases', count: s.phases?.length ? String(s.phases.length) : '—', needs: false, cells: cap((s.phases ?? []).map((): Cell => 'on')) },
    { category: 'logs', label: 'Logs', count: String(openEntries.size), needs: false, cells: cap(entries.map((e): Cell => (openEntries.has(e) ? 'on' : 'off'))) },
    { category: 'documents', label: 'Documents', count: String(attached > 0 ? attached : docs.length), needs: attached > 0, cells: cap(docs.map((f): Cell => (review.has(f.path) ? 'need' : 'on'))) },
    GUIDANCE_ITEM,
  ];
}

/** Two-group Design rail combining active-build concept items (`This build`) and standalone studies (`Standalone`). */
export function designRailItems(studies: DesignStudy[], snapshot: Snapshot | null): RailItem[] {
  const items: RailItem[] = [];
  if (snapshot !== null) {
    const topics = topicsOf(snapshot.gates);
    const open = openRounds(topics);
    const chosen = chosenTopics(topics);
    const unused = unusedPages(snapshot.files.concepts, snapshot.gates);
    for (const r of open) {
      const options = r.gate.request.options ?? [];
      items.push({
        category: 'design',
        sub: DESIGN_SUBS.round,
        params: { round: r.gate.name },
        group: 'This build',
        label: r.gate.request.title,
        count: String(options.length),
        needs: true,
        cells: cap(options.map((): Cell => 'need')),
      });
    }
    if (chosen.length > 0) {
      items.push({
        category: 'design',
        sub: DESIGN_SUBS.chosen,
        group: 'This build',
        label: 'Chosen',
        count: String(chosen.length),
        needs: false,
        cells: cap(chosen.map((): Cell => 'on')),
      });
    }
    if (unused.length > 0) {
      items.push({
        category: 'design',
        sub: DESIGN_SUBS.loose,
        group: 'This build',
        label: 'Loose pages',
        count: String(unused.length),
        needs: false,
        cells: cap(unused.map((): Cell => 'on')),
      });
    }
  }
  if (studies.length > 0) {
    for (const s of studies) {
      const pins = s.unresolvedPins ?? 0;
      items.push({
        category: 'design',
        sub: s.slug,
        group: 'Standalone',
        label: s.slug,
        count: String(s.files.length),
        ...(pins > 0
          ? {
              countLabel: `${s.files.length} · ${pins}p`,
              countTitle: `${s.files.length} ${s.files.length === 1 ? 'page' : 'pages'}, ${pins} open ${pins === 1 ? 'pin' : 'pins'}`,
            }
          : {}),
        needs: false,
        cells: cap(s.files.map((): Cell => 'on')),
      });
    }
  } else if (items.length === 0) {
    items.push({ category: 'design', label: 'Studies', count: '0', needs: false, cells: [] });
  }
  items.push(GUIDANCE_ITEM);
  return items;
}

/** Guidance reads no build, so it has nothing to count; it is also the whole rail when no build is ready. */
export const GUIDANCE_ITEM: RailItem = { category: 'guidance', label: 'Guidance', count: '', needs: false, cells: [] };

/** The most recent time anything in the build was written: entries, gates, answers and files. */
export function lastWrite(s: Snapshot): string | null {
  const times = [
    s.build?.created,
    ...Object.values(s.logs).flat().map((e) => e.time),
    ...s.gates.flatMap((g) => [g.request.opened, g.answers?.submitted]),
    ...Object.values(s.files).flat().map((f) => f.modified),
  ].filter((t): t is string => typeof t === 'string' && !Number.isNaN(Date.parse(t)));
  return times.sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
}
