import { existsSync, readdirSync, type readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripBom } from '../store.ts';
import { cachedRead } from '../text-cache.ts';
import { readFrontmatter } from '../vault/frontmatter.ts';
import { isVault, META } from '../vault/registry.ts';
import { attempt, fileFacts, linkProblem } from './env.ts';
import { titleOf } from './instructions.ts';
import { mdFiles, pathsOf } from './rule-files.ts';
import type { Found, InventoryProblem, ItemKind } from './types.ts';

const KINDS: { folder: string; kind: ItemKind; statuses: string[] }[] = [
  { folder: 'decisions', kind: 'decision', statuses: ['accepted'] },
  { folder: 'rules', kind: 'rule', statuses: ['active'] },
  { folder: 'issues', kind: 'issue', statuses: ['open', 'deferred'] },
];

const JSON_LOGS: { filename: string; kind: ItemKind; statuses: string[] }[] = [
  { filename: 'decisions.json', kind: 'decision', statuses: ['accepted'] },
  { filename: 'issues.json', kind: 'issue', statuses: ['open', 'deferred'] },
];

function yamlScalar(v: string): string {
  return /^[A-Za-z0-9._:/-]+$/.test(v) && !/^(?:true|false|null|~)$/i.test(v) ? v : JSON.stringify(v);
}

/** Formats one JSON governance log entry as Markdown with YAML frontmatter so RepoReader displays it like a note. */
function formatJsonEntry(e: Record<string, unknown>, text: string): string {
  const fm: string[] = [];
  for (const k of ['build', 'name', 'status', 'phase', 'source', 'time'] as const) {
    const val = e[k];
    if (typeof val === 'string' && val.trim() !== '') fm.push(`${k}: ${yamlScalar(val)}`);
  }
  const body: string[] = [text];
  if (typeof e['quote'] === 'string' && e['quote'].trim() !== '') {
    body.push(e['quote'].trim().split('\n').map((l) => `> ${l}`).join('\n'));
  }
  if (typeof e['note'] === 'string' && e['note'].trim() !== '') {
    body.push(`Note: ${e['note'].trim()}`);
  }
  return `---\n${fm.join('\n')}\n---\n\n${body.join('\n\n')}\n`;
}

/** Live decisions, active rules and open or deferred issues (both legacy .md notes and canonical JSON logs). The archive is not standing and isn't listed. An unreadable note or log is a problem, not a throw. */
export function vaultItems(root: string, problems: InventoryProblem[] = [], read: typeof readFileSync = cachedRead): { vault: boolean; found: Found[] } {
  const docs = join(root, 'docs');
  // docs/ (or its _meta/) as a network or device link is named, not followed.
  const refused = linkProblem(join(docs, META, 'classes'), root);
  if (refused !== null) {
    problems.push({ location: docs, message: refused.problem });
    return { vault: false, found: [] };
  }
  if (!isVault(docs)) return { vault: false, found: [] };
  const found: Found[] = [];
  const govDir = join(docs, 'governance');
  for (const k of KINDS) {
    const folder = join(govDir, k.folder);
    for (const file of mdFiles(folder, folder, problems, readdirSync, new Set(), root)) {
      const facts = fileFacts(file, folder);
      if (facts !== null && 'problem' in facts) {
        problems.push({ location: file, message: facts.problem });
        continue;
      }
      const text = attempt(file, problems, () => read(file, 'utf8'));
      if (text === null) continue;
      const fm = readFrontmatter(text).data;
      const status = fm?.['status'];
      if (typeof status !== 'string' || !k.statuses.includes(status)) continue;
      const paths = k.kind === 'rule' && fm?.['tier'] === 'scoped' ? pathsOf(fm) : [];
      const scope = k.kind !== 'rule' ? 'on-demand' : paths.length > 0 ? 'path-scoped' : 'always';
      found.push({ kind: k.kind, title: titleOf(text, file), file, scope, ...(paths.length > 0 ? { paths } : {}) });
    }
  }
  for (const log of JSON_LOGS) {
    const file = join(govDir, log.filename);
    const link = linkProblem(file, root);
    if (link !== null) {
      problems.push({ location: file, message: link.problem });
      continue;
    }
    if (!existsSync(file)) continue;
    const facts = fileFacts(file, govDir);
    if (facts === null) continue;
    if ('problem' in facts) {
      problems.push({ location: file, message: facts.problem });
      continue;
    }
    const raw = attempt(file, problems, () => read(file, 'utf8'));
    if (raw === null) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(stripBom(raw));
    } catch (e) {
      problems.push({ location: file, message: `can't be read: ${(e as Error).message}` });
      continue;
    }
    const entries = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>)['entries'] : null;
    if (!Array.isArray(entries)) {
      problems.push({ location: file, message: "can't be read: expected an object with an entries array" });
      continue;
    }
    for (const item of entries) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const e = item as Record<string, unknown>;
      const status = e['status'];
      if (typeof status !== 'string' || !log.statuses.includes(status)) continue;
      const name = typeof e['name'] === 'string' ? e['name'].trim() : '';
      const build = typeof e['build'] === 'string' ? e['build'].trim() : '';
      if (!name) continue;
      const anchor = build ? `${build}:${name}` : name;
      const text = typeof e['text'] === 'string' && e['text'].trim() !== '' ? e['text'].trim() : name;
      const time = typeof e['time'] === 'string' ? e['time'] : facts.changed;
      found.push({ kind: log.kind, title: text, file, scope: 'on-demand', anchor, text: formatJsonEntry(e, text), time });
    }
  }
  return { vault: true, found };
}
