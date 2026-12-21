import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readConfig } from '../config.ts';
import { NexusError } from '../errors.ts';
import { gitTry, insideGit } from '../git.ts';
import { listBuilds } from '../paths.ts';
import { globToRegExp } from '../protect.ts';
import { readQueue } from '../queue.ts';
import { stripBom } from '../store.ts';
import type { ChangeQueueItem } from '../types.ts';
import { checkVault, walkVault } from './check.ts';
import { readFrontmatter } from './frontmatter.ts';
import { AGENT_RULES_DIR, AGENT_RULES_PREFIX, planGenerateAll, RULES_DIR, type GenerateIssue } from './generate.ts';
import { isVault } from './registry.ts';
import { cleanSource, thingNotes, under } from './touched.ts';

/**
 * How a thing note's source stands: a path in the working tree, a path git once tracked that is gone, or a name that
 * was never a repo path (a database view, a service, an external system).
 */
export type SourceState = 'present' | 'gone' | 'not-a-path';

export interface MaintainNote {
  note: string;
  class: string;
  component: string | null;
  source: string;
  state: SourceState;
  /** The note's last commit; null when it has none yet. */
  noteCommit: string | null;
  /** Commits touching the source after noteCommit: `git diff <noteCommit> -- <source>` shows what they changed. */
  sourceCommits: number;
  /** The source has changes not yet committed. */
  uncommitted: boolean;
}

/** A file, or a folder whose every file no note covers, rolled up to one entry. */
export interface UncoveredEntry { path: string; folder: boolean; files: number; sample: string[] }

export interface MaintainIssue {
  name: string;
  build: string | null;
  /** The issues log (docs/governance/issues.json), or an issue note. */
  from: 'log' | 'note';
  status: string;
  text: string;
  /** The issue note's file, when it is one. */
  file?: string;
  /** When it was logged (an ISO time), or the note's last commit time; null when neither is known. */
  since: string | null;
  /** Commits in the repo since then. */
  commitsSince: number;
  /** The repo paths its text names, and whether each still exists. */
  paths: { path: string; exists: boolean }[];
}

export interface MaintainDecision {
  name: string;
  build: string | null;
  from: 'log' | 'note';
  status: string;
  text: string;
  file?: string;
  since: string | null;
  commitsSince: number;
  paths: { path: string; exists: boolean }[];
}

export interface DuplicateHint {
  kind: 'issue' | 'decision';
  names: string[];
  reason: 'same-slug' | 'cross-source' | 'similar-slug';
}

export interface MaintainRule {
  name: string;
  file: string;
  title: string;
  tier: string;
  paths: string[];
  /** Files a scoped rule's paths match; null for a rule with no paths. */
  matches: number | null;
}

export interface RuleOverlapHint {
  rules: [string, string];
  reason: 'shared-path' | 'similar-title';
}

export type AlignmentDocFile = 'PRODUCT.md' | 'DESIGN.md' | 'SECURITY.md';
export interface AlignmentDocStatus {
  file: AlignmentDocFile;
  present: boolean;
  inStaticRules: boolean;
  lastCommit: string | null;
  commitsSince: number;
}

export interface MaintainReport {
  head: string | null;
  components: string[];
  notes: MaintainNote[];
  uncovered: { files: number; ignored: number; entries: UncoveredEntry[] };
  links: { file: string; line: number | null; message: string }[];
  check: { blocks: number; warnings: number };
  generated: GenerateIssue[];
  issues: MaintainIssue[];
  decisions: MaintainDecision[];
  duplicates: DuplicateHint[];
  rules: MaintainRule[];
  ruleOverlaps: RuleOverlapHint[];
  alignment: AlignmentDocStatus[];
  queue: ChangeQueueItem[];
}

/** The vault, build folder, and nexus state folder are nexus machinery, not uncovered source files. */
const LEFT_OUT = ['docs', '.build', '.nexus'];
const SAMPLE = 3;
const OPEN_ISSUE = new Set(['open', 'deferred']);
const ACTIVE_DECISION = new Set(['accepted']);
const ALIGNMENT_FILES: readonly AlignmentDocFile[] = ['PRODUCT.md', 'DESIGN.md', 'SECURITY.md'];

const DEFAULT_IGNORED_BASENAMES = new Set([
  'pnpm-lock.yaml',
  'package-lock.json',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
  'uv.lock',
  'Cargo.lock',
  'poetry.lock',
  'composer.lock',
  'Gemfile.lock',
  'go.sum',
  'flake.lock',
]);
const DEFAULT_IGNORED_SUFFIXES = ['.min.js', '.min.css', '.map'];

const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'when', 'only', 'must', 'not', 'use', 'run', 'add', 'fix']);

/** A repo path token in an issue or decision's text: requires at least one `/` so bare filenames in prose don't false-positive. */
const PATH_TOKEN = /(?:^|[\s`'"(])((?:[\w.-]+\/)+[\w.-]+)(?=$|[\s`'"),;:])/g;

const lines = (out: string): string[] => out.split('\0').filter(Boolean);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

function isGeneratedRuleOutput(p: string): boolean {
  if (under(p, RULES_DIR)) return true;
  return p.startsWith(`${AGENT_RULES_DIR}/${AGENT_RULES_PREFIX}`) && p.endsWith('.md') && !p.slice(AGENT_RULES_DIR.length + 1).includes('/');
}

/** Tracked and untracked (not ignored) files outside the vault, build, nexus state, and generated rule folders. */
function repoFiles(root: string): string[] {
  const r = gitTry(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { raw: true });
  if (!r.ok) throw new NexusError(`git ls-files failed: ${r.err}`);
  return [...new Set(lines(r.out))]
    .filter((p) => existsSync(join(root, p)) && !LEFT_OUT.some((x) => under(p, x)) && !isGeneratedRuleOutput(p))
    .sort();
}

function isIgnoredForCoverage(path: string, custom: RegExp[]): boolean {
  const base = basename(path);
  if (DEFAULT_IGNORED_BASENAMES.has(base)) return true;
  if (DEFAULT_IGNORED_SUFFIXES.some((s) => path.endsWith(s))) return true;
  return custom.some((re) => re.test(path));
}

function lastCommit(root: string, path: string): string | null {
  const r = gitTry(root, ['log', '-1', '--format=%H', '--', path]);
  return r.ok && r.out ? r.out : null;
}

function count(root: string, args: string[]): number {
  const r = gitTry(root, ['rev-list', '--count', ...args]);
  return r.ok && r.out ? Number(r.out) : 0;
}

function sourceState(root: string, source: string): SourceState {
  if (existsSync(join(root, source))) return 'present';
  const r = gitTry(root, ['log', '-1', '--format=%H', '--all', '--', source]);
  return r.ok && r.out !== '' ? 'gone' : 'not-a-path';
}

function rollUp(files: string[], covered: (p: string) => boolean): UncoveredEntry[] {
  const out: UncoveredEntry[] = [];
  const walk = (prefix: string, members: string[]): void => {
    const direct: string[] = [];
    const groups = new Map<string, string[]>();
    for (const f of members) {
      const rest = prefix ? f.slice(prefix.length + 1) : f;
      const slash = rest.indexOf('/');
      if (slash < 0) direct.push(f);
      else {
        const dir = prefix ? `${prefix}/${rest.slice(0, slash)}` : rest.slice(0, slash);
        groups.set(dir, [...(groups.get(dir) ?? []), f]);
      }
    }
    for (const f of direct) if (!covered(f)) out.push({ path: f, folder: false, files: 1, sample: [] });
    for (const [dir, inside] of groups) {
      const [only] = inside;
      if (inside.length === 1 && only !== undefined) {
        if (!covered(only)) out.push({ path: only, folder: false, files: 1, sample: [] });
      } else if (inside.every((f) => !covered(f))) out.push({ path: dir, folder: true, files: inside.length, sample: inside.slice(0, SAMPLE) });
      else if (inside.some((f) => !covered(f))) walk(dir, inside);
    }
  };
  walk('', files);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** Extracts repo path-like tokens mentioned in an issue or decision's text, paired with whether each exists on disk. */
export function issuePaths(root: string, text: string): { path: string; exists: boolean }[] {
  const seen = new Set<string>();
  const out: { path: string; exists: boolean }[] = [];
  for (const m of text.matchAll(PATH_TOKEN)) {
    const path = cleanSource((m[1] ?? '').replace(/[.]+$/, ''));
    if (!path || seen.has(path) || /^https?:/.test(path)) continue;
    seen.add(path);
    out.push({ path, exists: existsSync(join(root, path)) });
  }
  return out;
}

function loadCommitTimes(root: string): number[] {
  const r = gitTry(root, ['log', '--format=%cI', 'HEAD']);
  if (!r.ok || !r.out) return [];
  const out: number[] = [];
  for (const line of r.out.split(/\r?\n/)) {
    const ts = Date.parse(line.trim());
    if (!Number.isNaN(ts)) out.push(ts);
  }
  return out;
}

function sinceCount(commitTimes: number[], since: string | null): number {
  if (!since) return 0;
  const cutoff = Date.parse(since);
  if (Number.isNaN(cutoff)) return 0;
  let n = 0;
  for (const ts of commitTimes) if (ts >= cutoff) n += 1;
  return n;
}

function readGovLog(root: string, fileName: 'issues.json' | 'decisions.json', allowed: Set<string>, commitTimes: number[]): { name: string; build: string | null; status: string; text: string; since: string | null; commitsSince: number; paths: { path: string; exists: boolean }[] }[] {
  const file = join(root, 'docs', 'governance', fileName);
  if (!existsSync(file)) return [];
  let data: unknown;
  try {
    data = JSON.parse(stripBom(readFileSync(file, 'utf8')));
  } catch {
    throw new NexusError(`docs/governance/${fileName} is not valid JSON`);
  }
  const entries = (data as { entries?: unknown }).entries;
  if (!Array.isArray(entries)) return [];
  const out: { name: string; build: string | null; status: string; text: string; since: string | null; commitsSince: number; paths: { path: string; exists: boolean }[] }[] = [];
  for (const e of entries as Record<string, unknown>[]) {
    const name = str(e['name']);
    const status = str(e['status']) ?? '';
    if (!name || !allowed.has(status)) continue;
    const text = str(e['text']) ?? '';
    const since = str(e['time']);
    const build = str(e['build']);
    out.push({ name, build, status, text, since, commitsSince: sinceCount(commitTimes, since), paths: issuePaths(root, text) });
  }
  return out;
}

function slugTokens(slug: string): Set<string> {
  return new Set(
    slug
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t)),
  );
}

function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4 && !STOPWORDS.has(t)),
  );
}

function jaccard(a: Set<string>, b: Set<string>): { score: number; shared: number } {
  if (!a.size || !b.size) return { score: 0, shared: 0 };
  let shared = 0;
  for (const t of a) if (b.has(t)) shared++;
  const union = a.size + b.size - shared;
  return { score: union ? shared / union : 0, shared };
}

function detectDuplicates(kind: 'issue' | 'decision', items: { name: string; from: 'log' | 'note' }[]): DuplicateHint[] {
  const out: DuplicateHint[] = [];
  const byName = new Map<string, ('log' | 'note')[]>();
  for (const item of items) byName.set(item.name, [...(byName.get(item.name) ?? []), item.from]);
  for (const [name, sources] of [...byName.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (sources.includes('log') && sources.includes('note')) {
      out.push({ kind, names: [name], reason: 'cross-source' });
    } else if (sources.length > 1) {
      out.push({ kind, names: [name], reason: 'same-slug' });
    }
  }
  const uniqueNames = [...byName.keys()].sort();
  for (let i = 0; i < uniqueNames.length; i++) {
    const a = uniqueNames[i]!;
    const ta = slugTokens(a);
    for (let j = i + 1; j < uniqueNames.length; j++) {
      const b = uniqueNames[j]!;
      const { score, shared } = jaccard(ta, slugTokens(b));
      if (shared >= 2 && score >= 0.6) out.push({ kind, names: [a, b], reason: 'similar-slug' });
    }
  }
  return out;
}

function detectRuleOverlaps(rules: MaintainRule[]): RuleOverlapHint[] {
  const out: RuleOverlapHint[] = [];
  for (let i = 0; i < rules.length; i++) {
    const a = rules[i]!;
    const aPaths = new Set(a.paths.map((p) => cleanSource(p)));
    const aTitle = titleTokens(a.title);
    for (let j = i + 1; j < rules.length; j++) {
      const b = rules[j]!;
      const sharesPath = b.paths.some((p) => aPaths.has(cleanSource(p)));
      if (sharesPath) {
        out.push({ rules: [a.name, b.name], reason: 'shared-path' });
        continue;
      }
      const { score, shared } = jaccard(aTitle, titleTokens(b.title));
      if (shared >= 3 && score >= 0.5) out.push({ rules: [a.name, b.name], reason: 'similar-title' });
    }
  }
  return out;
}

function alignmentDocs(root: string, staticRules: string[]): AlignmentDocStatus[] {
  const normalized = new Set(staticRules.map((s) => cleanSource(s).toLowerCase()));
  return ALIGNMENT_FILES.map((file) => {
    const present = existsSync(join(root, file));
    const commit = present ? lastCommit(root, file) : null;
    const commitsSince = present && commit ? count(root, [`${commit}..HEAD`]) : 0;
    return {
      file,
      present,
      inStaticRules: normalized.has(file.toLowerCase()),
      lastCommit: commit,
      commitsSince,
    };
  });
}

function idleQueueItems(root: string): ChangeQueueItem[] {
  if (listBuilds(root).length > 0) return [];
  try {
    return readQueue(root, { idle: true }).queue.items;
  } catch {
    return [];
  }
}

/**
 * Five-lens repository maintenance gather: thing notes vs code, uncovered files (honouring default lockfiles +
 * auditIgnore globs), open issues & active decisions (both JSON and legacy notes, with duplicate hints), active rules
 * (with 0-match & overlap hints), alignment canon docs, unresolved links, generated drift, and pending idle Repo
 * Change Queue items. Strictly read-only.
 */
export function maintainVault(root: string): MaintainReport {
  const docs = join(root, 'docs');
  if (!insideGit(root)) throw new NexusError('docs maintain needs a git repository');
  if (!isVault(docs)) throw new NexusError('not a nexus vault: docs/_meta/classes/ not found');
  const { config } = readConfig(root);
  const customIgnores = (config.auditIgnore ?? []).map((p) => {
    const dir = /[\\/]$/.test(p.trim());
    const norm = cleanSource(p);
    return globToRegExp(dir && norm ? `${norm}/**` : norm);
  });
  const head = lastCommitOf(root);
  const things = thingNotes(docs);
  const notes: MaintainNote[] = things.map(({ note: n, source }) => {
    const noteCommit = lastCommit(root, n.file);
    const state = sourceState(root, source);
    const status = state === 'present' ? gitTry(root, ['status', '--porcelain', '--', source]) : null;
    return {
      note: n.file,
      class: str(n.fm.data?.['class']) ?? '',
      component: str(n.fm.data?.['component']),
      source,
      state,
      noteCommit,
      sourceCommits: noteCommit && state !== 'not-a-path' ? count(root, [`${noteCommit}..HEAD`, '--', source]) : 0,
      uncommitted: status !== null && status.ok && status.out !== '',
    };
  }).sort((a, b) => a.note.localeCompare(b.note));

  const allFiles = repoFiles(root);
  const coverageFiles = allFiles.filter((f) => !isIgnoredForCoverage(f, customIgnores));
  const ignoredCount = allFiles.length - coverageFiles.length;
  const sources = things.map((t) => t.source);
  const covered = (p: string): boolean => sources.some((s) => under(p, s));
  const uncovered = {
    files: coverageFiles.filter((f) => !covered(f)).length,
    ignored: ignoredCount,
    entries: rollUp(coverageFiles, covered),
  };

  const report = checkVault(root);
  const links = report.findings.filter((f) => f.rule === 'link-unresolved').map((f) => ({ file: f.file, line: f.line ?? null, message: f.message }));
  const check = { blocks: report.findings.filter((f) => f.level === 'block').length, warnings: report.findings.filter((f) => f.level === 'warn').length };
  let generated: GenerateIssue[] = [];
  try {
    generated = planGenerateAll(root).issues;
  } catch {
    generated = [];
  }

  const commitTimes = loadCommitTimes(root);
  const issues: MaintainIssue[] = readGovLog(root, 'issues.json', OPEN_ISSUE, commitTimes).map((e) => ({ ...e, from: 'log' as const }));
  const decisions: MaintainDecision[] = readGovLog(root, 'decisions.json', ACTIVE_DECISION, commitTimes).map((e) => ({ ...e, from: 'log' as const }));
  const rules: MaintainRule[] = [];
  for (const rel of walkVault(docs).notes) {
    const fm = readFrontmatter(readFileSync(join(docs, rel), 'utf8'));
    const cls = str(fm.data?.['class']);
    const status = str(fm.data?.['status']) ?? '';
    const file = `docs/${rel}`;
    const name = basename(rel, '.md');
    if (cls === 'issue' && OPEN_ISSUE.has(status)) {
      const at = gitTry(root, ['log', '-1', '--format=%cI', '--', file]);
      const since = at.ok && at.out ? at.out : null;
      const text = fm.body.join('\n').trim();
      issues.push({ name, build: str(fm.data?.['build']), from: 'note', status, text, file, since, commitsSince: sinceCount(commitTimes, since), paths: issuePaths(root, text) });
    }
    if (cls === 'decision' && ACTIVE_DECISION.has(status)) {
      const at = gitTry(root, ['log', '-1', '--format=%cI', '--', file]);
      const since = at.ok && at.out ? at.out : null;
      const text = fm.body.join('\n').trim();
      decisions.push({ name, build: str(fm.data?.['build']), from: 'note', status, text, file, since, commitsSince: sinceCount(commitTimes, since), paths: issuePaths(root, text) });
    }
    if (cls === 'rule' && status === 'active') {
      const raw = fm.data?.['paths'];
      const paths = (Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw]).filter((p): p is string => typeof p === 'string');
      const res = paths.map((p) => globToRegExp(cleanSource(p)));
      rules.push({
        name,
        file,
        title: (fm.body.find((l) => l.startsWith('# ')) ?? '').slice(2).trim(),
        tier: str(fm.data?.['tier']) ?? '',
        paths,
        matches: paths.length ? allFiles.filter((f) => res.some((re) => re.test(f))).length : null,
      });
    }
  }
  issues.sort((a, b) => a.name.localeCompare(b.name) || (a.build ?? '').localeCompare(b.build ?? ''));
  decisions.sort((a, b) => a.name.localeCompare(b.name) || (a.build ?? '').localeCompare(b.build ?? ''));
  rules.sort((a, b) => a.name.localeCompare(b.name));

  const duplicates = [...detectDuplicates('issue', issues), ...detectDuplicates('decision', decisions)];
  const ruleOverlaps = detectRuleOverlaps(rules);
  const alignment = alignmentDocs(root, config.staticRules);
  const queue = idleQueueItems(root);
  const components = [...new Set([...notes.map((n) => n.component).filter((c): c is string => c !== null)])].sort();
  return { head, components, notes, uncovered, links, check, generated, issues, decisions, duplicates, rules, ruleOverlaps, alignment, queue };
}

function lastCommitOf(root: string): string | null {
  const r = gitTry(root, ['rev-parse', '--verify', '-q', 'HEAD']);
  return r.ok && r.out ? r.out : null;
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The maintain gather report as text: header, then every lens section that needs a look. */
export function formatMaintain(r: MaintainReport): string[] {
  const out = [
    `nexus docs maintain: ${plural(r.notes.length, 'thing note')}, ${plural(r.uncovered.files, 'uncovered file')}, ${plural(r.issues.length, 'open issue')}, ${plural(r.decisions.length, 'active decision')}, ${plural(r.rules.length, 'active rule')}`,
  ];
  for (const n of r.notes) {
    if (n.state === 'present' && !n.sourceCommits && !n.uncommitted) continue;
    const why = n.state === 'gone' ? 'source gone' : n.state === 'not-a-path' ? 'source is not a repo path' : [n.sourceCommits ? `${plural(n.sourceCommits, 'commit')} since ${n.noteCommit?.slice(0, 7)}` : '', n.uncommitted ? 'uncommitted changes' : ''].filter(Boolean).join(', ');
    out.push(`  note       ${n.note} (${n.source}): ${why}`);
  }
  for (const e of r.uncovered.entries) out.push(`  uncovered  ${e.path}${e.folder ? `/ (${plural(e.files, 'file')})` : ''}`);
  for (const l of r.links) out.push(`  link       ${l.file}${l.line ? `:${l.line}` : ''}: ${l.message}`);
  for (const g of r.generated) out.push(`  generated  ${g.kind} ${g.file}`);
  for (const i of r.issues) {
    const gone = i.paths.filter((p) => !p.exists).map((p) => p.path);
    const since = i.since ? `${plural(i.commitsSince, 'commit')} since ${i.since.slice(0, 10)}` : 'no date';
    out.push(`  issue      ${i.name} (${i.from}, ${i.status}): ${since}${gone.length ? `; names missing ${gone.join(', ')}` : ''}`);
  }
  for (const d of r.decisions) {
    const gone = d.paths.filter((p) => !p.exists).map((p) => p.path);
    const since = d.since ? `${plural(d.commitsSince, 'commit')} since ${d.since.slice(0, 10)}` : 'no date';
    out.push(`  decision   ${d.name} (${d.from}, ${d.status}): ${since}${gone.length ? `; names missing ${gone.join(', ')}` : ''}`);
  }
  for (const dup of r.duplicates) out.push(`  duplicate  ${dup.kind} ${dup.names.join(' / ')} (${dup.reason})`);
  const scoped = r.rules.filter((x) => x.matches !== null);
  if (r.rules.length) out.push(`  rules      ${r.rules.length} active: ${r.rules.length - scoped.length} with no paths, ${scoped.length} scoped`);
  for (const x of scoped) if (x.matches === 0) out.push(`  rule       ${x.name}: its paths match no file (${x.paths.join(', ')})`);
  for (const ov of r.ruleOverlaps) out.push(`  overlap    rules ${ov.rules[0]} & ${ov.rules[1]} (${ov.reason})`);
  for (const a of r.alignment) {
    if (!a.present) continue;
    out.push(`  alignment  ${a.file}: ${plural(a.commitsSince, 'commit')} since last edit${a.inStaticRules ? '' : ' (not in staticRules)'}`);
  }
  if (r.queue.length) out.push(`  queue      ${plural(r.queue.length, 'pending idle change')} in .nexus/change-queue.json`);
  if (r.check.blocks || r.check.warnings) out.push(`  check      ${plural(r.check.blocks, 'block')}, ${plural(r.check.warnings, 'warning')}: run nexus docs check`);
  return out;
}
