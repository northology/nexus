import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { gitTry } from '../git.ts';
import { stripBom } from '../store.ts';
import { readFrontmatter } from '../vault/frontmatter.ts';
import { issuePaths } from '../vault/maintain.ts';
import { isVault } from '../vault/registry.ts';
import { thingNotes, under } from '../vault/touched.ts';
import { DECISIONS_LOG, ISSUES_LOG } from './paths.ts';
import type { BuildCommits } from './record.ts';

export interface SweepCandidate {
  kind: 'issue' | 'decision';
  from: 'log' | 'note';
  name: string;
  build: string | null;
  text: string;
  file?: string;
  reasons: string[];
}

export interface SweepResult {
  touchedFiles: number;
  touchedComponents: string[];
  issues: SweepCandidate[];
  decisions: SweepCandidate[];
}

const OPEN_ISSUE = new Set(['open', 'deferred']);
const ACTIVE_DECISION = new Set(['accepted']);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

function buildComponents(docs: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const dir = join(docs, 'governance', 'builds');
  if (!existsSync(dir)) return out;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const slug = basename(file, '.md');
    try {
      const fm = readFrontmatter(readFileSync(join(dir, file), 'utf8')).data;
      const comps = fm?.['components'];
      if (Array.isArray(comps)) {
        out.set(slug, new Set(comps.filter((c): c is string => typeof c === 'string')));
      }
    } catch {
      // skip unreadable build record
    }
  }
  return out;
}

function matchedPaths(root: string, text: string, touchedFiles: string[], touchedDirs: Set<string>): string[] {
  const hits: string[] = [];
  for (const p of issuePaths(root, text)) {
    const matchesFile = touchedFiles.some((tf) => tf === p.path || under(tf, p.path) || under(p.path, tf));
    const matchesDir = touchedDirs.has(p.path);
    if (matchesFile || matchesDir) hits.push(p.path);
  }
  return hits;
}

function readEntries(file: string): Record<string, unknown>[] {
  if (!existsSync(file)) return [];
  try {
    const data = JSON.parse(stripBom(readFileSync(file, 'utf8'))) as { entries?: unknown };
    return Array.isArray(data.entries) ? (data.entries as Record<string, unknown>[]) : [];
  } catch {
    return [];
  }
}

/**
 * Deterministic pre-decommission sweep: compares touched files & components from `git diff --name-only <base> <final>`
 * against open earlier-build issues (JSON + legacy notes) and active earlier-build decisions so overlapping builds
 * surface candidate resolutions for explicit user approval on the decommission gate.
 */
export function sweepEarlierBuilds(root: string, build: string, commits: BuildCommits): SweepResult {
  const diff = gitTry(root, ['diff', '--name-only', commits.base, commits.final]);
  const touchedFiles = diff.ok && diff.out ? diff.out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
  const touchedDirs = new Set<string>();
  for (const f of touchedFiles) {
    for (let d = dirname(f); d && d !== '.' && d !== '/'; d = dirname(d)) touchedDirs.add(d);
  }
  const docs = join(root, 'docs');
  const compSet = new Set<string>();
  if (isVault(docs)) {
    for (const { note, source } of thingNotes(docs)) {
      const comp = str(note.fm.data?.['component']);
      if (!comp) continue;
      if (touchedFiles.some((f) => under(f, source))) compSet.add(comp);
    }
  }
  const touchedComponents = [...compSet].sort();
  const earlierComps = buildComponents(docs);
  const issues: SweepCandidate[] = [];
  const decisions: SweepCandidate[] = [];

  for (const e of readEntries(join(root, ISSUES_LOG))) {
    const name = str(e['name']);
    const status = str(e['status']) ?? '';
    const refBuild = str(e['build']);
    if (!name || !OPEN_ISSUE.has(status) || refBuild === build) continue;
    const text = str(e['text']) ?? '';
    const reasons: string[] = [];
    const paths = matchedPaths(root, text, touchedFiles, touchedDirs);
    if (paths.length) reasons.push(`touches ${paths.join(', ')}`);
    const sharedComps = refBuild ? [...(earlierComps.get(refBuild) ?? [])].filter((c) => compSet.has(c)) : [];
    if (sharedComps.length) reasons.push(`shared component ${sharedComps.join(', ')}`);
    if (reasons.length) issues.push({ kind: 'issue', from: 'log', name, build: refBuild, text, reasons });
  }

  const issueNotesDir = join(docs, 'governance', 'issues');
  if (existsSync(issueNotesDir)) {
    for (const f of readdirSync(issueNotesDir).filter((n) => n.endsWith('.md')).sort()) {
      const rel = `docs/governance/issues/${f}`;
      try {
        const fm = readFrontmatter(readFileSync(join(issueNotesDir, f), 'utf8'));
        const status = str(fm.data?.['status']) ?? '';
        const refBuild = str(fm.data?.['build']);
        if (!OPEN_ISSUE.has(status) || refBuild === build) continue;
        const text = fm.body.join('\n').trim();
        const comp = str(fm.data?.['component']);
        const reasons: string[] = [];
        const paths = matchedPaths(root, text, touchedFiles, touchedDirs);
        if (paths.length) reasons.push(`touches ${paths.join(', ')}`);
        if (comp && compSet.has(comp)) reasons.push(`component ${comp}`);
        if (reasons.length) issues.push({ kind: 'issue', from: 'note', name: basename(f, '.md'), build: refBuild, text, file: rel, reasons });
      } catch {
        // skip unreadable note
      }
    }
  }

  for (const e of readEntries(join(root, DECISIONS_LOG))) {
    const name = str(e['name']);
    const status = str(e['status']) ?? '';
    const refBuild = str(e['build']);
    if (!name || !ACTIVE_DECISION.has(status) || refBuild === build) continue;
    const text = str(e['text']) ?? '';
    const reasons: string[] = [];
    const paths = matchedPaths(root, text, touchedFiles, touchedDirs);
    if (paths.length) reasons.push(`touches ${paths.join(', ')}`);
    const sharedComps = refBuild ? [...(earlierComps.get(refBuild) ?? [])].filter((c) => compSet.has(c)) : [];
    if (sharedComps.length) reasons.push(`shared component ${sharedComps.join(', ')}`);
    if (reasons.length) decisions.push({ kind: 'decision', from: 'log', name, build: refBuild, text, reasons });
  }

  issues.sort((a, b) => a.name.localeCompare(b.name) || (a.build ?? '').localeCompare(b.build ?? ''));
  decisions.sort((a, b) => a.name.localeCompare(b.name) || (a.build ?? '').localeCompare(b.build ?? ''));
  return { touchedFiles: touchedFiles.length, touchedComponents, issues, decisions };
}

export function sweepLines(s: SweepResult): string[] {
  const total = s.issues.length + s.decisions.length;
  if (!total) return ['Candidate earlier-build resolutions: none'];
  const out = [`Candidate earlier-build resolutions (${s.issues.length} ${s.issues.length === 1 ? 'issue' : 'issues'}, ${s.decisions.length} ${s.decisions.length === 1 ? 'decision' : 'decisions'}):`];
  for (const i of s.issues) {
    const owner = i.build ? `from ${i.build}` : i.file ?? 'issue note';
    out.push(`  close-issue         ${i.name} (${owner}; ${i.reasons.join('; ')})`);
  }
  for (const d of s.decisions) {
    const owner = d.build ? `from ${d.build}` : 'decision log';
    out.push(`  supersede-decision  ${d.name} (${owner}; ${d.reasons.join('; ')})`);
  }
  return out;
}
