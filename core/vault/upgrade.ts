import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { NexusError } from '../errors.ts';
import { BLOCK_END, BLOCK_START, RULES_END, RULES_START } from '../init/shared.ts';
import { activeBuilds } from '../lifecycle.ts';
import { listBuilds } from '../paths.ts';
import { META, isVault, readRegistry } from './registry.ts';
import { CONTRACT_VERSION } from './types.ts';

/** `adds`: standard registry files the vault lacks; `contract`: the number change, or null when it already matches. */
export interface UpgradePlan { adds: { path: string; data: string }[]; contract: { from: number | null; to: number } | null; problems: string[] }

const nothing = (problem: string): UpgradePlan => ({ adds: [], contract: null, problems: [problem] });

const CONTRACT_LINE = `docs/${META}/contract.md has no contract: line to raise; fix it before upgrading`;

/**
 * contract.md with its frontmatter `contract:` number set to `to`; null when no such line is there. A trailing comment
 * and a leading byte-order mark stay, `1.0` becomes a plain integer, and a body line never counts.
 */
function raiseContract(text: string, to: number): string | null {
  const block = /^﻿?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/.exec(text)?.[0];
  if (block === undefined) return null;
  const line = /^(contract:[ \t]*)\d+(?:\.0+)?(?=[ \t]*(?:#.*)?\r?$)/m;
  if (!line.test(block)) return null;
  return block.replace(line, `$1${to}`) + text.slice(block.length);
}

/**
 * What it takes to bring a vault up to this nexus's contract: each standard class note it lacks (a class the vault
 * already defines, under its own file or edited, is never touched) and the contract number. Reads only.
 */
export function planUpgrade(root: string, standard: string): UpgradePlan {
  const docs = join(root, 'docs');
  if (!isVault(docs)) return nothing('docs/_meta/classes/ not found: run nexus init first');
  const { registry } = readRegistry(docs);
  const contractFile = join(docs, META, 'contract.md');
  const hasContract = existsSync(contractFile);
  if (hasContract && registry.contract === null) return nothing(`docs/${META}/contract.md can't be read; fix it before upgrading`);
  const from = hasContract ? registry.contract : null;
  if (from !== null && from > CONTRACT_VERSION) return nothing(`this vault follows contract ${from}; this nexus supports ${CONTRACT_VERSION}. Update nexus.`);
  if (from !== null && from !== CONTRACT_VERSION && raiseContract(readFileSync(contractFile, 'utf8'), CONTRACT_VERSION) === null) return nothing(CONTRACT_LINE);
  const adds: UpgradePlan['adds'] = [];
  const classes = join(standard, 'classes');
  for (const file of readdirSync(classes).filter((f) => f.endsWith('.md')).sort()) {
    const name = file.slice(0, -3);
    if (registry.classes.has(name) || existsSync(join(docs, META, 'classes', file))) continue;
    adds.push({ path: `docs/${META}/classes/${file}`, data: readFileSync(join(classes, file), 'utf8') });
  }
  const templates = join(standard, 'templates');
  if (existsSync(templates)) {
    for (const file of readdirSync(templates).filter((f) => f.endsWith('.md')).sort()) {
      if (existsSync(join(docs, META, 'templates', file))) continue;
      adds.push({ path: `docs/${META}/templates/${file}`, data: readFileSync(join(templates, file), 'utf8') });
    }
  }
  if (!hasContract) adds.push({ path: `docs/${META}/contract.md`, data: readFileSync(join(standard, 'contract.md'), 'utf8') });
  return { adds, contract: from === CONTRACT_VERSION ? null : { from, to: CONTRACT_VERSION }, problems: [] };
}

/** Writes the plan: new files only, then the number. Checks everything first, and removes its own adds if a write fails. */
export function applyUpgrade(root: string, plan: UpgradePlan): void {
  if (plan.problems.length) throw new NexusError(plan.problems.join('; '));
  const appeared = (path: string) => new NexusError(`${path} appeared since the plan was made; nothing was changed`);
  for (const a of plan.adds) if (existsSync(join(root, a.path))) throw appeared(a.path);
  const contractFile = join(root, 'docs', META, 'contract.md');
  let raised: string | null = null;
  if (plan.contract && plan.contract.from !== null) {
    raised = raiseContract(readFileSync(contractFile, 'utf8'), plan.contract.to);
    if (raised === null) throw new NexusError(CONTRACT_LINE);
  }
  const written: string[] = [];
  try {
    for (const a of plan.adds) {
      const file = join(root, a.path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, a.data, { flag: 'wx' }); // the backstop for a file created between the check and here
      written.push(file);
    }
    if (raised !== null) writeFileSync(contractFile, raised);
  } catch (e) {
    for (const f of written) rmSync(f, { force: true });
    const path = (e as NodeJS.ErrnoException).path;
    if ((e as NodeJS.ErrnoException).code === 'EEXIST' && path !== undefined) throw appeared(relative(root, path).split(sep).join('/'));
    throw e;
  }
}

/** docs/_meta/ is walled while a build is active: upgrade then, and the wall would refuse it anyway. */
export function upgradeRefusal(root: string): string | null {
  const [active] = activeBuilds(root);
  return active === undefined ? null : `build "${active}" is active: docs/${META}/ is walled during a build, so upgrade once it closes (decommission upgrades the vault for you)`;
}

export type SyncBlockStatus = 'update' | 'current' | 'skipped';
export interface SyncBlockAction { path: string; status: SyncBlockStatus; text?: string }
export interface SyncBlocksPlan { actions: SyncBlockAction[]; problems: string[] }

const SYNC_TARGETS: readonly { file: string; template: string; preserveRules: boolean }[] = [
  { file: 'CLAUDE.md', template: 'claude-block.md', preserveRules: false },
  { file: 'AGENTS.md', template: 'agents-block.md', preserveRules: true },
];

function countOccurrences(text: string, needle: string): number {
  let count = 0;
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) count++;
  return count;
}

/**
 * Refuses `--sync-blocks` whenever ANY build folder exists in `.build/` (active, paused, or close-out):
 * charter files are walled during builds and should only be synced cleanly outside a build.
 */
export function syncBlocksRefusal(root: string): string | null {
  const builds = listBuilds(root);
  if (!builds.length) return null;
  return `build${builds.length === 1 ? '' : 's'} present (${builds.join(', ')}): --sync-blocks only runs when no build exists in .build/ (finish and decommission or abandon first)`;
}

/**
 * Plans fail-closed syncing of managed `<!-- nexus:start --> ... <!-- nexus:end -->` blocks in repo-root charter files
 * (CLAUDE.md and AGENTS.md). Preserves BOM, EOL, surrounding user prose, and Codex's nested
 * `<!-- nexus:rules:start --> ... <!-- nexus:rules:end -->` body verbatim. Files without markers (such as GEMINI.md)
 * are skipped cleanly; any half-open, duplicate, or out-of-order markers fail the entire plan with zero writes.
 */
export function planSyncBlocks(root: string, standard: string): SyncBlocksPlan {
  const actions: SyncBlockAction[] = [];
  const problems: string[] = [];
  const refusal = syncBlocksRefusal(root);
  if (refusal) problems.push(refusal);

  for (const target of SYNC_TARGETS) {
    const abs = join(root, target.file);
    if (!existsSync(abs)) {
      actions.push({ path: target.file, status: 'skipped' });
      continue;
    }
    const current = readFileSync(abs, 'utf8');
    const bom = current.startsWith('\uFEFF') ? '\uFEFF' : '';
    const body = current.slice(bom.length);
    const eol = body.includes('\r\n') ? '\r\n' : '\n';

    const starts = countOccurrences(body, BLOCK_START);
    const ends = countOccurrences(body, BLOCK_END);
    if (starts === 0 && ends === 0) {
      actions.push({ path: target.file, status: 'skipped' });
      continue;
    }
    const startIdx = body.indexOf(BLOCK_START);
    const endIdx = body.indexOf(BLOCK_END);
    if (starts !== 1 || ends !== 1 || endIdx < startIdx) {
      problems.push(`${target.file} has malformed nexus block markers (${starts} start, ${ends} end): fix markers before running --sync-blocks`);
      continue;
    }
    const existingBlock = body.slice(startIdx, endIdx + BLOCK_END.length);
    const tplRaw = readFileSync(join(standard, target.template), 'utf8').replace(/\r\n/g, '\n').trimEnd();
    let replacementLf = tplRaw;

    if (target.preserveRules) {
      const rStarts = countOccurrences(existingBlock, RULES_START);
      const rEnds = countOccurrences(existingBlock, RULES_END);
      const totalRStarts = countOccurrences(body, RULES_START);
      const totalREnds = countOccurrences(body, RULES_END);
      if (totalRStarts !== rStarts || totalREnds !== rEnds) {
        problems.push(`${target.file} has stray Codex rules markers outside the nexus block (${totalRStarts} start, ${totalREnds} end total): fix markers before running --sync-blocks`);
        continue;
      }
      if (rStarts !== 0 || rEnds !== 0) {
        const rs = existingBlock.indexOf(RULES_START);
        const re = existingBlock.indexOf(RULES_END);
        if (rStarts !== 1 || rEnds !== 1 || re < rs) {
          problems.push(`${target.file} has malformed Codex rules markers (${rStarts} start, ${rEnds} end): fix markers before running --sync-blocks`);
          continue;
        }
        const existingRulesLf = existingBlock.slice(rs, re + RULES_END.length).replace(/\r\n/g, '\n');
        const trs = replacementLf.indexOf(RULES_START);
        const tre = replacementLf.indexOf(RULES_END);
        if (trs !== -1 && tre > trs) {
          replacementLf = `${replacementLf.slice(0, trs)}${existingRulesLf}${replacementLf.slice(tre + RULES_END.length)}`;
        }
      }
    }

    const replacement = replacementLf.replace(/\n/g, eol);
    if (existingBlock === replacement) {
      actions.push({ path: target.file, status: 'current' });
      continue;
    }
    const next = `${bom}${body.slice(0, startIdx)}${replacement}${body.slice(endIdx + BLOCK_END.length)}`;
    actions.push({ path: target.file, status: 'update', text: next });
  }
  return { actions, problems };
}

/** Applies a planned block sync; refuses to write anything if any problem was recorded. */
export function applySyncBlocks(root: string, plan: SyncBlocksPlan): void {
  if (plan.problems.length) throw new NexusError(plan.problems.join('; '));
  for (const a of plan.actions) {
    if (a.status === 'update' && a.text !== undefined) writeFileSync(join(root, a.path), a.text);
  }
}
