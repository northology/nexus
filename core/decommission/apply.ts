import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NexusError } from '../errors.ts';
import { readAnswers, readGate } from '../gates.ts';
import { dirtyPaths, git, gitTry, revParse } from '../git.ts';
import { type Harness } from '../harness.ts';
import { buildPath } from '../paths.ts';
import { readSnapshot } from '../snapshot.ts';
import { checkVault } from '../vault/check.ts';
import { applyGenerate, configuredHarnesses, planGenerateAll, RULES_DIR } from '../vault/generate.ts';
import { applyUpgrade, planUpgrade } from '../vault/upgrade.ts';
import { archiveDocuments } from './archive.ts';
import { chosenDecisions, recordProblems, writeBuildRecord } from './build-record.ts';
import { carryScratch, removeCarried, type Carry, type Skipped } from './carry.ts';
import { BUILD_ATTRIBUTES, currentDecommissionGate, DECISIONS_LOG, ISSUES_LOG, reportDraft, RULE_NOTES } from './paths.ts';
import { decommissionProblems } from './record.ts';
import { applyResolutions, readGovLogEntries, writeRecords } from './records.ts';

const ARCHIVED_RULE_NOTES = 'docs/governance/archive/rules';

export interface ApplyOptions {
  standard: string;
  /** Passed to git, over this process's environment: the commit identity comes from here or git's config. */
  env?: Record<string, string | undefined>;
  /** Whose rule files generate writes and the commit takes; unset is the one this package was built for. */
  harness?: Harness;
}
export interface Applied {
  commit: string;
  /** The commit that put the build folder, gate answers included, into history first; null when it already was. */
  record: string | null;
  /** The build's record in the vault: its final report. */
  buildRecord: string;
  /** The build folder, when something held it open after the commit and it was left for `git clean -fd`. */
  left?: string;
  archived: string[];
  /** What came into the archive from .scratch/ and the build's Superpowers run workspaces; `skipped` stayed put. */
  carried: string[];
  skipped: Skipped[];
  /** Carried sources something held open, left in place after the commit. */
  held?: string[];
  decisions: number;
  issues: number;
  closedIssues: number;
  supersededDecisions: number;
  generated: string[];
  upgraded: string[];
}

/**
 * What the answered gate and the agent's writing still lack, one sentence each: the gate's rows are exactly the build's
 * accepted guardrails, each accepted row has its rule note, and the final report is drafted, with the decisions of
 * note and (in a repo that lists them) the components it touched. A build with no accepted guardrail has an approve
 * gate instead, on the report alone.
 */
export function gateProblems(root: string, build: string): string[] {
  const out: string[] = [];
  const snap = readSnapshot(root, build, { progress: false });
  const gate = currentDecommissionGate(snap.gates.map((g) => g.name), build);
  const request = readGate(root, build, gate);
  const items = request.items ?? [];
  const guardrailRows = items.filter((i) => (i.group ?? 'guardrail') === 'guardrail').map((i) => i.name).sort();
  const retireRows = items.filter((i) => i.group === 'retire-guardrail');
  const closeRows = items.filter((i) => i.group === 'close-issue');
  const superRows = items.filter((i) => i.group === 'supersede-decision');
  const accepted = snap.guardrails.filter((g) => g.state === 'accepted').map((g) => g.entry.name).sort();
  if (request.type === 'approve' && accepted.length) {
    out.push(`the build has accepted guardrails (${accepted.join(', ')}): its decommission gate is a mark-list with a row for each`);
  } else if (request.type !== 'approve' && guardrailRows.join('\n') !== accepted.join('\n')) {
    out.push(`${gate}'s rows (${guardrailRows.join(', ') || 'none'}) aren't the build's accepted guardrails (${accepted.join(', ') || 'none'}): the user decides on every one`);
  }
  const marks = readAnswers(root, build, gate).marks ?? {};
  for (const row of guardrailRows) {
    if (Object.hasOwn(marks, row) && marks[row] === 'accepted') {
      const activeRule = join(root, RULE_NOTES, `${row}.md`);
      const archivedRule = join(root, ARCHIVED_RULE_NOTES, `${row}.md`);
      if (!existsSync(activeRule) && !existsSync(archivedRule)) {
        out.push(`${row} was accepted, but ${RULE_NOTES}/${row}.md (or ${ARCHIVED_RULE_NOTES}/${row}.md) doesn't exist: write its rule note`);
      }
    }
  }
  for (const item of retireRows) {
    const slug = item.refName ?? item.name;
    const mark = Object.hasOwn(marks, item.name) ? marks[item.name] : undefined;
    const activeRule = join(root, RULE_NOTES, `${slug}.md`);
    const archivedRule = join(root, ARCHIVED_RULE_NOTES, `${slug}.md`);
    if (mark === 'accepted') {
      if (!existsSync(archivedRule)) out.push(`${item.name} was marked Retire, but ${ARCHIVED_RULE_NOTES}/${slug}.md doesn't exist: archive the rule note`);
      if (existsSync(activeRule)) out.push(`${item.name} was marked Retire, but ${RULE_NOTES}/${slug}.md still exists: remove the active rule note`);
    } else if (mark === 'declined' && !existsSync(activeRule)) {
      out.push(`${item.name} was marked Keep, but ${RULE_NOTES}/${slug}.md is missing: keep the active rule note in place`);
    }
  }
  if (closeRows.length) {
    const issueEntries = readGovLogEntries(root, ISSUES_LOG);
    for (const item of closeRows) {
      const slug = item.refName ?? item.name;
      const inLog = issueEntries.some((e) => e['name'] === slug && (!item.refBuild || e['build'] === item.refBuild));
      const inNote = existsSync(join(root, 'docs', 'governance', 'issues', `${slug}.md`));
      if (!inLog && !inNote) {
        out.push(`${item.name} targets issue "${slug}"${item.refBuild ? ` (build ${item.refBuild})` : ''}, which was not found in ${ISSUES_LOG} or docs/governance/issues/`);
      }
    }
  }
  if (superRows.length) {
    const decEntries = readGovLogEntries(root, DECISIONS_LOG);
    for (const item of superRows) {
      const slug = item.refName ?? item.name;
      const inLog = decEntries.some((e) => e['name'] === slug && (!item.refBuild || e['build'] === item.refBuild));
      if (!inLog) {
        out.push(`${item.name} targets decision "${slug}"${item.refBuild ? ` (build ${item.refBuild})` : ''}, which was not found in ${DECISIONS_LOG}`);
      }
    }
  }
  if (!existsSync(buildPath(root, build, ...reportDraft(build).split('/')))) {
    out.push(`the build has no final report: write .build/${build}/${reportDraft(build)}`);
  }
  out.push(...recordProblems(root, build));
  return out;
}

const stopped = (lines: string[]): NexusError => new NexusError(['decommission apply stopped before changing anything:', ...lines.map((l) => `- ${l}`)].join('\n'));

/**
 * Decommissions a finished build on the current branch. First the build folder is committed as it stands (the record
 * commit), so the gate's answers and the whole record stay in git history. Then one commit takes its documents into
 * the archive, its decisions and open issues into the repo's logs, the vault upgrade, the generated rule files and
 * hubs, and the removal of .build/<build>/. A failure leaves the build folder and commits no change to the vault;
 * what it wrote stays in the working tree to fix and run again.
 */
export function applyDecommission(root: string, build: string, opts: ApplyOptions): Applied {
  const at = resolve(root);
  const harnesses = configuredHarnesses(at, opts.harness);
  const problems = decommissionProblems(at, build, 'apply', opts.harness);
  if (!problems.length) problems.push(...gateProblems(at, build));
  if (problems.length) throw stopped(problems);
  // Literal pathspecs: a note named "notes [draft].md" stages that file, never a glob's matches.
  const env = { ...(opts.env ?? {}), GIT_LITERAL_PATHSPECS: '1' };
  const buildDir = `.build/${build}`;
  let doing = 'archiving the documents';
  let staged = false;
  let done: Applied;
  let record: string | null = null;
  let carry: Carry = { carried: [], skipped: [], sources: [] };
  const deletedLegacyNotes: { path: string; bytes: Buffer }[] = [];
  // Nothing in .build/ but this build and its .gitattributes: the decommission removes the folder too.
  const lastBuild = readdirSync(join(at, '.build')).every((name) => name === build || name === '.gitattributes');
  const dirty = dirtyPaths(at, []);
  if (dirty.some((p) => p.startsWith(`${buildDir}/`) || p === BUILD_ATTRIBUTES)) {
    const paths = [buildDir, ...(dirty.includes(BUILD_ATTRIBUTES) ? [BUILD_ATTRIBUTES] : [])];
    git(at, ['add', '-A', '--', ...paths], { env });
    git(at, ['commit', '-q', '-m', `Record ${build} before decommission`, '--', ...paths], { env });
    record = revParse(at, 'HEAD');
  }
  try {
    const archived = archiveDocuments(at, build);
    doing = 'carrying the scratch folders';
    carry = carryScratch(at, build);
    doing = "writing the build's record";
    const buildRecord = writeBuildRecord(at, build, archived, carry.carried);
    doing = 'writing the decision and issue logs';
    const gateName = currentDecommissionGate(readSnapshot(at, build, { progress: false }).gates.map((g) => g.name), build);
    const resolutions = applyResolutions(at, build, readGate(at, build, gateName), readAnswers(at, build, gateName));
    for (const legacyNote of resolutions.legacyNotesToDelete) {
      if (existsSync(legacyNote)) {
        deletedLegacyNotes.push({ path: legacyNote, bytes: readFileSync(legacyNote) });
        rmSync(legacyNote, { force: true });
      }
    }
    const records = writeRecords(at, build, chosenDecisions(at, build));
    doing = 'upgrading the vault';
    const up = planUpgrade(at, opts.standard);
    if (up.problems.length) throw new NexusError(up.problems.join('; '));
    applyUpgrade(at, up);
    doing = 'generating rule files and hubs';
    const gen = planGenerateAll(at, harnesses);
    applyGenerate(at, gen);
    doing = 'checking the vault';
    const blocks = checkVault(at).findings.filter((f) => f.level === 'block');
    if (blocks.length) throw new NexusError(blocks.map((f) => `${f.file}${f.line === undefined ? '' : `:${f.line}`}: ${f.message} (${f.rule})`).join('; '));
    doing = 'committing';
    staged = true;
    // Claude Code's rule folder when configured, plus every non-docs rule file touched for other harnesses
    // (Antigravity's nexus- files, Codex's AGENTS.md), so user files in shared folders stay out of the commit.
    const ruleSet = new Set<string>();
    if (harnesses.includes('claude-code') && existsSync(join(at, RULES_DIR))) ruleSet.add(RULES_DIR);
    for (const p of [...gen.writes, ...gen.removes]) {
      if (p.startsWith('docs/')) continue;
      if (ruleSet.has(RULES_DIR) && p.startsWith(`${RULES_DIR}/`)) continue;
      ruleSet.add(p);
    }
    const rules = [...ruleSet];
    git(at, ['add', '-A', '--', 'docs', ...rules], { env });
    // Out of the index only: the folder itself goes once the commit exists.
    git(at, ['rm', '-r', '-q', '-f', '--cached', '--', buildDir], { env });
    // The last build takes .build/.gitattributes with it, so no empty .build/ is left behind.
    if (lastBuild) git(at, ['rm', '-q', '-f', '--cached', '--ignore-unmatch', '--', BUILD_ATTRIBUTES], { env });
    git(at, ['commit', '-q', '-m', `Decommission ${build}`], { env });
    done = { commit: revParse(at, 'HEAD') ?? '', record, buildRecord, archived, carried: carry.carried, skipped: carry.skipped, ...records, closedIssues: resolutions.closedIssues, supersededDecisions: resolutions.supersededDecisions, generated: [...gen.writes, ...gen.removes], upgraded: [...up.adds.map((a) => a.path), ...(up.contract ? ['docs/_meta/contract.md'] : [])] };
  } catch (e) {
    if (staged) gitTry(at, ['reset', '-q'], { env });
    for (const { path, bytes } of deletedLegacyNotes) {
      try {
        writeFileSync(path, bytes);
      } catch {
        // best-effort restore on failed apply so retry works cleanly
      }
    }
    throw new NexusError(`decommission apply stopped while ${doing} (${(e as Error).message}). The decommission wasn't committed and ${buildDir}/ is in place: fix it and run apply again, or discard the changes under docs/ with git.`);
  }
  // The commit holds the carried files: their sources go now, what something holds open stays and is named.
  const held = removeCarried(at, carry.sources);
  if (held.length) done = { ...done, held };
  // Clean up build-scoped conversion handoff state (if present and owned by this build or unbound) BEFORE buildDir
  // removal so an open handle on .build/ never leaves convert-state.json behind to hijack a future build.
  const convertState = join(at, '.nexus', 'convert-state.json');
  if (existsSync(convertState)) {
    try {
      const rawState = readFileSync(convertState, 'utf8').replace(/^\uFEFF/, '');
      const parsed = JSON.parse(rawState) as { build?: unknown };
      if (parsed.build === build || parsed.build === null || parsed.build === undefined) {
        rmSync(convertState, { force: true });
      }
    } catch {
      // unreadable state file: leave it alone rather than failing after commit
    }
  }
  // The commit holds the removal; a folder something still holds open is left for the next `git clean`.
  try {
    rmSync(join(at, buildDir), { recursive: true, force: true, maxRetries: 2, retryDelay: 50 });
  } catch {
    return { ...done, left: buildDir };
  }
  // The commit also removed .build/.gitattributes: the folder it leaves goes too, if nothing else has appeared in it.
  if (lastBuild) {
    try {
      rmSync(join(at, BUILD_ATTRIBUTES), { force: true });
      if (readdirSync(join(at, '.build')).length === 0) rmSync(join(at, '.build'), { recursive: true, force: true });
    } catch {
      // left for the next `git clean`
    }
  }
  return done;
}
