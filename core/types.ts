import type { Inventory } from './governance/types.ts';
import type { ViewSummary } from './views/types.ts';
export type Stage = 'planning' | 'plan' | 'build' | 'close-out';
export interface GateRecord { opened: string; read: string | null }
export interface PhaseRecord { name: string; branch: string; started: string; finished: string | null }
export interface PauseState { gate: string; at: string }
export interface PauseRecord { gate: string; pausedAt: string; resumedAt: string }
export interface AbandonResult { archive: string; gate: string; renamedBranches: { from: string; to: string }[] }

export interface Build {
  name: string;
  stage: Stage;
  branch: string;
  summary: string;
  created: string;
  gates: Record<string, GateRecord>;
  phase?: string;
  phases?: PhaseRecord[];
  paused?: PauseState;
  pauses?: PauseRecord[];
}

export type LogName = 'decisions' | 'issues' | 'changes' | 'questions' | 'guardrails';
export type RaisedBy = 'user' | 'claude' | 'agent';
export interface LogEntry {
  phase?: string;
  name: string;
  text: string;
  status: string;
  source: string;
  time: string;
  quote?: string;
  note?: string;
  commit?: string;
  raisedBy?: RaisedBy;
  task?: string;
  /** The concept topic a live-mode refinement belongs to; Concepts › Chosen lists it. */
  topic?: string;
}
export interface LogFile { entries: LogEntry[] }

export type GateStep = 'guardrails' | 'scope' | 'spec' | 'plan' | 'finish' | 'decommission';
export type GateType = 'mark-list' | 'concept-pick' | 'approve' | 'review' | 'maintain';
export type MaintainLens = 'issues' | 'decisions' | 'rules' | 'graph' | 'alignment' | 'queue';
export type MaintainAction =
  | 'close-issue'
  | 'dedupe-issue'
  | 'retarget-issue'
  | 'supersede-decision'
  | 'dedupe-decision'
  | 'flag-conflict'
  | 'merge-rules'
  | 'retire-rule'
  | 'scope-rule'
  | 'resolve-conflict'
  | 'update-note'
  | 'retire-note'
  | 'add-note'
  | 'fix-links'
  | 'regenerate'
  | 'calibrate-doc'
  | 'apply-queue';
export type DecommissionGroup = 'guardrail' | 'retire-guardrail' | 'close-issue' | 'supersede-decision' | 'repo-change';
export interface GateItem {
  name: string;
  text: string;
  source?: string;
  quote?: string;
  conflicts?: string[];
  /** review only: the inventory id of the row's item. */
  item?: string;
  /** review (required, inventory location) or maintain (optional repo path or anchored log id). */
  target?: string;
  /** maintain only: which gardening lens produced this finding. */
  lens?: MaintainLens;
  /** maintain only: the proposed maintenance action. */
  action?: MaintainAction;
  /** maintain only: concise file:line, commit hash, or quote backing the finding. */
  evidence?: string;
  /** decommission mark-list only: typed approval group. */
  group?: DecommissionGroup;
  /** decommission retire-guardrail / close-issue / supersede-decision rows: earlier build name. */
  refBuild?: string;
  /** decommission retire-guardrail / close-issue / supersede-decision rows: original entry slug. */
  refName?: string;
  /** guardrails gates only: accepting the row retires the accepted guardrail it names. */
  retire?: true;
}
export type ConceptSource = 'self' | 'design' | 'superpowers' | 'impeccable';
export interface DesignMeta {
  track?: 'ui' | 'viz';
  idiom?: string;
  task?: string;
  n?: string | number;
  source?: string;
}
export interface GateOption { name: string; label: string; page: string; source?: ConceptSource; meta?: DesignMeta }
export interface GateRequest {
  phase?: string;
  step?: GateStep;
  name: string;
  type: GateType;
  title: string;
  why: string;
  opened: string;
  items?: GateItem[];
  options?: GateOption[];
  /** concept-pick only: gates sharing a topic are rounds of one question. */
  topic?: string;
  document?: string;
  log?: 'guardrails';
  /** Approve gates only; the server copies it into the answers file at submission. */
  permit?: StampedPermit;
}
export type Mark = 'accepted' | 'revise' | 'declined';
export interface GateAnswers {
  gate: string;
  submitted: string;
  marks?: Record<string, Mark>;
  choice?: string;
  choices?: string[];
  none?: true;
  decision?: 'approve' | 'send-back';
  note?: string;
  notes?: Record<string, string>;
  /** Stamped by the server at submission; the only record of what the user saw. */
  log?: 'guardrails';
  texts?: Record<string, string>;
  permit?: StampedPermit;
  /** Stamped by the server on review answers: the files each row's mark may change. */
  targets?: Record<string, string[]>;
  /** concept-pick only: optional visual review pins attached to the vote. */
  pins?: DesignPin[];
}
/** A repo-level review in .nexus/reviews/: its request, its answers once the user submits, when it opened and was applied. */
export interface ReviewState { request: GateRequest; answers: GateAnswers | null; opened: string; read: string | null }
export interface StampedPermit { target: string; change: string }

export interface PlanTask { id: string; number: number; title: string; steps: number }
export interface FixRound { round: number; addressed: number; open: number; findings: string | null; commits: string | null }
export interface TaskRecord { state: 'done' | 'incomplete'; commits: string | null; note?: string | null; parked: number; fixRounds: FixRound[] }
export interface PlanRecord { imported: string; ledger: string; tasks: Record<string, TaskRecord>; final: { rulings: number; minors: number } }
export interface PlanEntry {
  id: string;
  phase: string;
  gate: string;
  document: string;
  title: string;
  indexed: string;
  tasks: PlanTask[];
  record: PlanRecord | null;
}
export interface PlanFile { plans?: PlanEntry[] }
/** A planned phase in phases.json: the build's roadmap, numbered in the cockpit by its place. */
export interface PlannedPhase { name: string; description: string }
export interface PhasesFile { phases: PlannedPhase[] }
export type TaskState = 'pending' | 'in-progress' | 'fix-round' | 'done' | 'incomplete' | 'unknown';
export interface TaskProgress {
  state: TaskState;
  commits: string | null;
  /** The note on the task's completion line, such as its test command or review result. */
  note: string | null;
  /** From "complete (commits …, K parked)". */
  parked: number;
  fixRounds: FixRound[];
  parkedFindings: string[];
  rulings: string[];
  minors: string[];
}
export interface PlanProgress {
  source: 'ledger' | 'record' | 'none';
  /** When the ledger was last written, or when the record was kept. */
  read: string | null;
  ledger: string | null;
  tasks: Record<string, TaskProgress>;
  final: { rulings: string[]; minors: string[] };
}

export interface FileEntry { path: string; size: number; modified: string }
export interface Problem { file: string; message: string }
export interface GateView { name: string; request: GateRequest; answers: GateAnswers | null; read: string | null }
export type FileArea = 'documents' | 'notes' | 'files' | 'concepts';
/** `retired`: accepted once, then retired at a later gate's retire row. Derived, never stored. */
export type GuardrailState = 'proposed' | 'accepted' | 'declined' | 'withdrawn' | 'retired';
export interface GuardrailView { entry: LogEntry; state: GuardrailState; gate: string | null; decided: string | null }
/** `revision` changes whenever the file does (`<modified>-<size>`); null when it can't be read. */
export interface RuleFile { index: number; path: string; problem: string | null; revision: string | null }

export interface Snapshot {
  name: string;
  build: Build | null;
  logs: Record<LogName, LogEntry[]>;
  plan: PlanFile | null;
  /** The planned phases from phases.json, in order; null when the build has none or the file doesn't match its
   * schema. Two phases with one name keep the list and add a problem, which the Phases tab shows instead. */
  phases: PlannedPhase[] | null;
  /** Each plan entry's progress, keyed by plan ID: from the live ledger, the kept record, or none. */
  planProgress: Record<string, PlanProgress>;
  gates: GateView[];
  guardrails: GuardrailView[];
  rules: RuleFile[];
  files: Record<FileArea, FileEntry[]>;
  problems: Problem[];
}

/** What /api/repo answers: the inventory and the declared views. */
export interface RepoSnapshot { inventory: Inventory; views: ViewSummary[]; problems: string[] }

/** Standalone design studies under `.scratch/design/<slug>/` and read-only repo canon (browser-safe). */
export interface DesignViewportPreset { label: string; width: number; height: number }
export interface DesignStudyBrief { path: string; label: string; text: string; modified: string }
export interface DesignTypeToken { name: string; fontFamily?: string; fontSize?: string; fontWeight?: string | number; lineHeight?: string | number; letterSpacing?: string }
export interface DesignScaleToken { name: string; value: string }
export interface DesignTokens { colors: DesignSwatch[]; typography: DesignTypeToken[]; spacing: DesignScaleToken[]; rounded: DesignScaleToken[] }
export interface DesignCanonRef { path: string; label: string; text: string }
export interface DesignStudyFile { path: string; modified: string; label?: string; meta?: DesignMeta; thumb?: string }
export interface DesignStudy {
  slug: string;
  title?: string;
  track?: 'ui' | 'viz';
  meta?: DesignMeta;
  presets?: DesignViewportPreset[];
  files: DesignStudyFile[];
  briefs?: DesignStudyBrief[];
  updated: string;
  unresolvedPins?: number;
}
export interface DesignSwatch { name: string; hex: string }
export interface DesignCanonDoc { name: 'PRODUCT.md' | 'DESIGN.md'; text: string; swatches?: DesignSwatch[]; tokens?: DesignTokens }
export interface DesignCanon { product: DesignCanonDoc | null; design: DesignCanonDoc | null; references?: DesignCanonRef[] }
export interface DesignResponse { studies: DesignStudy[]; problems: string[]; canon: DesignCanon }

/** Visual pin feedback types (browser-safe). */
export type DesignPinKind = 'keep' | 'tweak' | 'fix' | 'question';
export interface DesignPin {
  id: string;
  page: string;
  viewport: string;
  theme: 'light' | 'dark';
  xPct: number;
  yPct: number;
  scrollY?: number;
  docH?: number;
  kind: DesignPinKind;
  note: string;
  created: string;
  resolved?: boolean;
}
export interface DesignPinInput {
  id?: string;
  page: string;
  viewport: string;
  theme: 'light' | 'dark';
  xPct: number;
  yPct: number;
  scrollY?: number;
  docH?: number;
  kind: DesignPinKind;
  note: string;
  created?: string;
  resolved?: boolean;
}
export interface DesignFeedback { version: 1; updated: string; pins: DesignPin[] }
export interface PendingDesignFeedback { slug: string; unresolvedCount: number; totalCount: number; file: string }

/** Permit-free Repo Change Queue types (browser-safe). */
export type QueueAction = 'revise' | 'remove' | 'suggest';
export type QueueSection = 'decisions' | 'issues' | 'rules' | 'memory';
export interface ChangeQueueItem {
  id: string;
  action: QueueAction;
  section: QueueSection;
  targetId?: string;
  location?: string;
  title: string;
  note: string;
  created: string;
}
export interface QueueItemInput {
  id?: string;
  action: QueueAction;
  section: QueueSection;
  targetId?: string;
  location?: string;
  title: string;
  note?: string;
  created?: string;
}
export interface ChangeQueue { version: 1; updated: string; items: ChangeQueueItem[] }
export interface QueueState { mode: 'build' | 'idle'; build: string | null; file: string; queue: ChangeQueue }
