import type { DecommissionGroup, GateItem, GateRequest, GateView, GuardrailBucket, GuardrailView, Mark } from '../../../core/types.ts';
import { inPhase } from './phases.ts';
import { raisedByLabel } from './raised-by.ts';

/** open: waiting for the user; answered: sent, waiting for the agent to apply; applied: the agent has read it. */
export type GateState = 'open' | 'answered' | 'applied';

export function gateState(gate: GateView): GateState {
  if (!gate.answers) return 'open';
  return gate.read !== null && Date.parse(gate.answers.submitted) <= Date.parse(gate.read) ? 'applied' : 'answered';
}

const RANK: Record<GateState, number> = { open: 0, answered: 1, applied: 2 };

export function orderGates(gates: GateView[]): GateView[] {
  return [...gates].sort(
    (a, b) =>
      RANK[gateState(a)] - RANK[gateState(b)] ||
      Date.parse(b.request.opened) - Date.parse(a.request.opened) ||
      a.name.localeCompare(b.name),
  );
}

/** How many things still need the user before the gate can be submitted (the big red figure): each unmarked row of a
 * mark-list, else 1. A concept round shows its own state, so an open round counts 1. */
export function awaiting(req: GateRequest, marks: Record<string, Mark>): number {
  if (req.type === 'mark-list') return (req.items ?? []).filter((i) => !marks[i.name]).length;
  return 1;
}

export const GATE_TABS = ['guardrails', 'scope', 'spec', 'plan', 'finish', 'decommission', 'permits', 'other'] as const;
export type GateTab = (typeof GATE_TABS)[number];
export const GATE_TAB_LABEL: Record<GateTab, string> = {
  guardrails: 'Guardrails',
  scope: 'Scope',
  spec: 'Spec',
  plan: 'Plan',
  finish: 'Finish',
  decommission: 'Decommission',
  permits: 'Permits',
  other: 'Other',
};

/** The runner's tabs: all of them, except Decommission until the build has a gate filed there (once, at its end). */
export function visibleTabs(gates: GateView[]): GateTab[] {
  return GATE_TABS.filter((t) => t !== 'decommission' || gates.some((g) => gateTab(g.request) === 'decommission'));
}

export function isGateTab(value: string | undefined): value is GateTab {
  return value !== undefined && (GATE_TABS as readonly string[]).includes(value);
}

/** The tab a gate lives under: its step, else what it carries. Names are never read: the agent chooses them. */
export function gateTab(req: GateRequest): GateTab {
  if (req.step) return req.step;
  if (req.permit) return 'permits';
  if (req.log === 'guardrails') return 'guardrails';
  return 'other';
}

/**
 * A tab's gates for the selected phase (null: every phase), in gate order. Its open gates are listed whatever the phase
 * (needs-you is never filtered), and the gate on screen always stays listed.
 */
export function tabGates(gates: GateView[], tab: GateTab, phase: string | null, keep: GateView | null): GateView[] {
  return orderGates(gates).filter(
    (g) => gateTab(g.request) === tab && (g.name === keep?.name || inPhase(g.request.phase, phase) || gateState(g) === 'open'),
  );
}

/** A tab's count: its open gates while any wait on the user (then it's red), otherwise what the tab lists. */
export function tabCount(gates: GateView[], tab: GateTab, phase: string | null): { count: number; needs: boolean } {
  const listed = tabGates(gates, tab, phase, null);
  const open = listed.filter((g) => gateState(g) === 'open').length;
  return { count: open || listed.length, needs: open > 0 };
}

export const DECOMMISSION_GROUPS: readonly DecommissionGroup[] = [
  'guardrail',
  'retire-guardrail',
  'close-issue',
  'supersede-decision',
  'repo-change',
  'canon-update',
];

export const DECOMMISSION_GROUP_TITLE: Record<DecommissionGroup, string> = {
  guardrail: 'Guardrails to promote',
  'retire-guardrail': 'Existing rules to retire',
  'close-issue': 'Earlier-build issues to close',
  'supersede-decision': 'Earlier-build decisions to supersede',
  'repo-change': 'Queued repo changes',
  'canon-update': 'Design canon updates',
};

export interface RowActionSpec {
  labels: Record<Mark, string>;
  /** Keyboard shortcut per mark; null disables keyboard marking (click-only closure/destructive safety). */
  keys: Record<Mark, string | null>;
  /** Render worded buttons instead of icon buttons for accept/decline. */
  worded: boolean;
  /** Strikethrough on accepted (retire/close/supersede semantics). */
  strikeOnAccept: boolean;
}

const DEFAULT_ACTIONS: RowActionSpec = {
  labels: { accepted: 'Accept', revise: 'Revise / Research', declined: 'Decline' },
  keys: { accepted: 'A', revise: 'R', declined: 'D' },
  worded: false,
  strikeOnAccept: false,
};

const RETIRE_GUARDRAIL_ROW_ACTIONS: RowActionSpec = {
  labels: { accepted: 'Retire', revise: 'Revise / Research', declined: 'Keep' },
  keys: { accepted: 'X', revise: 'R', declined: 'K' },
  worded: true,
  strikeOnAccept: true,
};

const GROUP_ACTIONS: Record<DecommissionGroup, RowActionSpec> = {
  guardrail: {
    labels: { accepted: 'Promote', revise: 'Revise / Research', declined: 'Leave' },
    keys: { accepted: 'A', revise: 'R', declined: 'D' },
    worded: true,
    strikeOnAccept: false,
  },
  'retire-guardrail': {
    labels: { accepted: 'Retire', revise: 'Revise / Research', declined: 'Keep' },
    keys: { accepted: null, revise: 'R', declined: null },
    worded: true,
    strikeOnAccept: true,
  },
  'close-issue': {
    labels: { accepted: 'Close', revise: 'Revise / Research', declined: 'Leave open' },
    keys: { accepted: null, revise: 'R', declined: null },
    worded: true,
    strikeOnAccept: true,
  },
  'supersede-decision': {
    labels: { accepted: 'Supersede', revise: 'Revise / Research', declined: 'Keep active' },
    keys: { accepted: null, revise: 'R', declined: null },
    worded: true,
    strikeOnAccept: true,
  },
  'repo-change': {
    labels: { accepted: 'Apply', revise: 'Revise / Research', declined: 'Skip' },
    keys: { accepted: null, revise: 'R', declined: null },
    worded: true,
    strikeOnAccept: false,
  },
  'canon-update': {
    labels: { accepted: 'Promote', revise: 'Revise / Research', declined: 'Skip' },
    keys: { accepted: null, revise: 'R', declined: null },
    worded: true,
    strikeOnAccept: false,
  },
};

export const GUARDRAIL_BUCKET_META: Record<GuardrailBucket, { title: string; hint: string }> = {
  retain: {
    title: 'Guardrails — recommended for retention',
    hint: 'Lasting operational, architectural, or workflow invariants worth promoting to repo rules.',
  },
  'point-in-time': {
    title: 'Guardrails — build-scoped / point-in-time',
    hint: 'Temporary sprint or blast-radius guards from this build; skim to confirm leaving with the build record.',
  },
};

export function rowActionSpec(item: GateItem): RowActionSpec {
  if (item.group) return GROUP_ACTIONS[item.group];
  if (item.bucket) return GROUP_ACTIONS.guardrail;
  if (item.retire) return RETIRE_GUARDRAIL_ROW_ACTIONS;
  return DEFAULT_ACTIONS;
}

export function isGroupedMarkList(items: GateItem[]): boolean {
  return items.some((i) => i.group !== undefined || i.bucket !== undefined);
}

export interface GroupedSection { group: DecommissionGroup; bucket?: GuardrailBucket; title: string; hint?: string; items: GateItem[] }

export function groupRows(items: GateItem[]): GroupedSection[] {
  const buckets = new Map<DecommissionGroup, GateItem[]>();
  for (const g of DECOMMISSION_GROUPS) buckets.set(g, []);
  for (const item of items) {
    const g = item.group ?? 'guardrail';
    buckets.get(g)?.push(item);
  }
  return DECOMMISSION_GROUPS.flatMap((group) => {
    const list = buckets.get(group) ?? [];
    if (!list.length) return [];
    if (group === 'guardrail' && list.some((i) => i.bucket !== undefined)) {
      const retain = list.filter((i) => i.bucket !== 'point-in-time');
      const pointInTime = list.filter((i) => i.bucket === 'point-in-time');
      const out: GroupedSection[] = [];
      if (retain.length) out.push({ group, bucket: 'retain', ...GUARDRAIL_BUCKET_META.retain, items: retain });
      if (pointInTime.length) out.push({ group, bucket: 'point-in-time', ...GUARDRAIL_BUCKET_META['point-in-time'], items: pointInTime });
      return out;
    }
    return [{ group, title: DECOMMISSION_GROUP_TITLE[group], items: list }];
  });
}

/**
 * Rows as the cockpit shows them. On a guardrail gate, who raised each guardrail and where from come from the
 * guardrail log, the record, not from the request the agent wrote.
 */
export function displayRows(req: GateRequest, guardrails: GuardrailView[]): GateItem[] {
  const items = req.items ?? [];
  if (req.log !== 'guardrails') return items;
  const byName = new Map(guardrails.map((g) => [g.entry.name, g.entry]));
  return items.map(({ source: _source, quote: _quote, ...row }) => {
    const entry = byName.get(row.name);
    if (!entry) return { ...row, source: 'not in the guardrail log' };
    return { ...row, source: `${raisedByLabel(entry.raisedBy)} · ${entry.source}`, ...(entry.quote ? { quote: entry.quote } : {}) };
  });
}
