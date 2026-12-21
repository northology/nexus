import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NexusError } from '../errors.ts';
import { readLog } from '../logs.ts';
import { readJson, writeJson } from '../store.ts';
import type { GateAnswers, GateRequest, LogEntry } from '../types.ts';
import { DECISIONS_LOG, ISSUES_LOG } from './paths.ts';

type Entry = Record<string, unknown>;

export function readGovLogEntries(root: string, path: string): Entry[] {
  const file = join(root, path);
  if (!existsSync(file)) return [];
  const data = readJson(file);
  const entries = typeof data === 'object' && data !== null ? (data as { entries?: unknown }).entries : undefined;
  if (!Array.isArray(entries)) throw new NexusError(`${path} isn't a log: it must be { "entries": [...] }`);
  return entries as Entry[];
}

/** Replaces this build's entries in a repo log and keeps every other build's; no file is made for nothing. */
function merge(root: string, path: string, build: string, entries: LogEntry[]): number {
  const others = readGovLogEntries(root, path).filter((e) => e['build'] !== build);
  if (!entries.length && !existsSync(join(root, path))) return 0;
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeJson(join(root, path), { entries: [...others, ...entries.map((e) => ({ build, ...e }))] });
  return entries.length;
}

/**
 * Applies accepted `close-issue` and `supersede-decision` rows from a grouped decommission gate atomically inside
 * `applyDecommission()` (zero extra permits; lands in the single `Decommission <build>` commit). Also deletes legacy
 * `docs/governance/issues/<slug>.md` notes when targeted by an accepted `close-issue` row.
 */
export function applyResolutions(root: string, build: string, request: GateRequest, answers: GateAnswers): { closedIssues: number; supersededDecisions: number; legacyNotesToDelete: string[] } {
  const marks = answers.marks ?? {};
  const closeRows = (request.items ?? []).filter((i) => i.group === 'close-issue' && Object.hasOwn(marks, i.name) && marks[i.name] === 'accepted');
  const superRows = (request.items ?? []).filter((i) => i.group === 'supersede-decision' && Object.hasOwn(marks, i.name) && marks[i.name] === 'accepted');
  let closedIssues = 0;
  let supersededDecisions = 0;
  const legacyNotesToDelete: string[] = [];

  if (closeRows.length) {
    const entries = readGovLogEntries(root, ISSUES_LOG);
    let logChanged = false;
    for (const row of closeRows) {
      const slug = row.refName ?? row.name;
      let matched = false;
      for (const e of entries) {
        if (e['name'] !== slug) continue;
        if (e['build'] === build) continue;
        if (row.refBuild && e['build'] !== row.refBuild) continue;
        if (e['status'] !== 'open' && e['status'] !== 'deferred') continue;
        e['status'] = 'closed';
        e['closedBy'] = build;
        logChanged = true;
        matched = true;
      }
      const legacyNote = join(root, 'docs', 'governance', 'issues', `${slug}.md`);
      if (existsSync(legacyNote)) {
        legacyNotesToDelete.push(legacyNote);
        matched = true;
      }
      if (matched) closedIssues++;
    }
    if (logChanged) {
      mkdirSync(dirname(join(root, ISSUES_LOG)), { recursive: true });
      writeJson(join(root, ISSUES_LOG), { entries });
    }
  }

  if (superRows.length) {
    const entries = readGovLogEntries(root, DECISIONS_LOG);
    let logChanged = false;
    for (const row of superRows) {
      const slug = row.refName ?? row.name;
      let matched = false;
      for (const e of entries) {
        if (e['name'] !== slug) continue;
        if (e['build'] === build) continue;
        if (row.refBuild && e['build'] !== row.refBuild) continue;
        if (e['status'] !== 'accepted') continue;
        e['status'] = 'superseded';
        e['supersededBy'] = build;
        logChanged = true;
        matched = true;
      }
      if (matched) supersededDecisions++;
    }
    if (logChanged) {
      mkdirSync(dirname(join(root, DECISIONS_LOG)), { recursive: true });
      writeJson(join(root, DECISIONS_LOG), { entries });
    }
  }

  return { closedIssues, supersededDecisions, legacyNotesToDelete };
}

/**
 * Moves the build's record into the repo's: the decisions of note the agent picked (approvals and the rest stay in the
 * build's record) into the decision log, every open issue into the issues log. Run again, it writes the same thing.
 */
export function writeRecords(root: string, build: string, decisions: LogEntry[]): { decisions: number; issues: number } {
  const issues = readLog(root, build, 'issues').entries.filter((e) => e.status === 'open');
  return { decisions: merge(root, DECISIONS_LOG, build, decisions), issues: merge(root, ISSUES_LOG, build, issues) };
}
