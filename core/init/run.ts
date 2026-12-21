import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { git, gitTry, insideGit } from '../git.ts';
import { currentHarness, type Harness } from '../harness.ts';
import { sha256 } from '../vault/generated.ts';
import { isVault } from '../vault/registry.ts';
import type { InitAnswers } from './answers.ts';
import { applyPlan, obsidianPackUpgradeActions, planInit, type InitAction, type InitPlan } from './init.ts';
import { downloadAll, pinnedDownloads, readPins, type Download, type Fetcher } from './obsidian.ts';

/** `harness`: whose files init writes; unset is the one this package was built for. */
export interface RunInitOptions {
  standard: string;
  answers: InitAnswers;
  fetcher: Fetcher | null;
  check: boolean;
  harness?: Harness;
  withObsidianPlugins?: boolean;
  addHarness?: Harness;
}
export interface RunInitResult {
  plan: InitPlan;
  downloads: number | null;
  written: boolean;
  unreachable: boolean;
  gitInit: boolean;
}

function configureGitHooks(root: string, plan: InitPlan): void {
  if (!plan.actions.some((a) => a.path.startsWith('.githooks/') && a.kind !== 'present')) return;
  if (!insideGit(root)) return;
  const current = gitTry(root, ['config', '--local', 'core.hooksPath']);
  if (current.ok && current.out.trim() !== '') return;
  gitTry(root, ['config', 'core.hooksPath', '.githooks']);
}

/** init end to end: preflight the target, download and verify when opting into the Obsidian pack, git init if needed, then write. */
export async function runInit(root: string, opts: RunInitOptions): Promise<RunInitResult> {
  const harness = opts.harness ?? currentHarness();
  const addsHarness = Boolean(opts.addHarness) || (harness !== 'claude-code' && existsSync(join(root, 'docs', '_meta')));
  const includePack = !addsHarness && Boolean(opts.withObsidianPlugins || opts.answers.modules?.obsidianPack) && opts.fetcher !== null;
  const base = {
    standard: opts.standard,
    answers: opts.answers,
    repoName: basename(resolve(root)),
    harness,
    includeObsidianPack: includePack,
    ...(opts.addHarness ? { addHarness: opts.addHarness } : {}),
  };
  const pre = planInit(root, { ...base, downloads: null });
  const needsGitInit = !addsHarness && !insideGit(root);

  if (!includePack || opts.fetcher === null || addsHarness) {
    const write = !opts.check && !pre.problems.length;
    if (write) {
      if (needsGitInit) git(root, ['init', '-b', 'main']);
      applyPlan(root, pre);
      configureGitHooks(root, pre);
    }
    return { plan: pre, downloads: null, written: write, unreachable: false, gitInit: needsGitInit };
  }
  const list = pinnedDownloads(readPins(opts.standard));
  if (opts.check || pre.problems.length) {
    return { plan: pre, downloads: list.length, written: false, unreachable: false, gitInit: needsGitInit };
  }
  const got = await downloadAll(list, opts.fetcher);
  if (got.problems.length) {
    return { plan: { actions: pre.actions, problems: got.problems }, downloads: list.length, written: false, unreachable: got.unreachable, gitInit: needsGitInit };
  }
  const plan = planInit(root, { ...base, downloads: got.files });
  if (!plan.problems.length) {
    if (needsGitInit) git(root, ['init', '-b', 'main']);
    applyPlan(root, plan);
    configureGitHooks(root, plan);
  }
  return { plan, downloads: list.length, written: !plan.problems.length, unreachable: false, gitInit: needsGitInit };
}

export interface InstallResult { present: string[]; missing: string[]; packUpgrades: string[]; problems: string[]; written: boolean; unreachable: boolean }

/** The pinned plugin and theme files missing from an initialized vault, downloaded and verified, plus pack settings. */
export async function runObsidianInstall(root: string, opts: { standard: string; fetcher: Fetcher; check: boolean }): Promise<InstallResult> {
  const result: InstallResult = { present: [], missing: [], packUpgrades: [], problems: [], written: false, unreachable: false };
  if (!isVault(join(root, 'docs'))) return { ...result, problems: ['docs/_meta/classes/ not found: run nexus init first'] };
  const todo: Download[] = [];
  for (const d of pinnedDownloads(readPins(opts.standard))) {
    const abs = join(root, d.path);
    if (!existsSync(abs)) {
      todo.push(d);
      result.missing.push(d.path);
    } else if (sha256(readFileSync(abs)) === d.sha256) result.present.push(d.path);
    else result.problems.push(`${d.path} is there with other content; nexus won't replace it`);
  }
  const packActions = obsidianPackUpgradeActions(root, opts.standard, basename(resolve(root)));
  result.packUpgrades = packActions.map((a) => a.path);
  if (result.problems.length || opts.check || (!todo.length && !packActions.length)) return result;
  let downloaded: InitAction[] = [];
  if (todo.length) {
    const got = await downloadAll(todo, opts.fetcher);
    if (got.problems.length) return { ...result, problems: got.problems, unreachable: got.unreachable };
    downloaded = [...got.files].map(([path, data]) => ({ path, kind: 'create' as const, data }));
  }
  applyPlan(root, { actions: [...packActions, ...downloaded], problems: [] });
  return { ...result, written: true };
}
