import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { NexusError } from '../errors.ts';
import { gitTry } from '../git.ts';
import { currentHarness, type Harness } from '../harness.ts';
import { ruleTarget } from '../vault/generate.ts';
import { readMarker } from '../vault/generated.ts';
import { answersText, parseAnswers, type InitAnswers } from './answers.ts';
import { moduleActions } from './modules.ts';
import { addBlock, addConfig, addLines, addSettings, BLOCK_START, RULES_START, type SharedResult } from './shared.ts';
import { REGISTRY_ENTRIES, REPO_NAME_TOKEN } from './standard.ts';

export type InitActionKind = 'create' | 'add' | 'present';
export interface InitAction { path: string; kind: InitActionKind; data: string | Uint8Array }
export interface InitPlan { actions: InitAction[]; problems: string[] }
/** `harness`: whose files init writes; unset is the one this package was built for. */
export interface PlanInitOptions {
  standard: string;
  answers: InitAnswers;
  downloads: Map<string, Uint8Array> | null;
  repoName: string;
  harness?: Harness;
  includeObsidianPack?: boolean;
  addHarness?: Harness;
}
export type Writer = (abs: string, data: string | Uint8Array) => void;

export const GITATTRIBUTES_LINES = [
  '*.sh text eol=lf',
  '.githooks/* text eol=lf',
  '*.png binary',
  'docs/.obsidian/plugins/** -text',
  'docs/.obsidian/themes/** -text',
];

export const GITIGNORE_LINES = [
  '.env',
  '.env.*',
  '!.env.example',
  '*.key',
  '*.pem',
  '.scratch/',
  '.superpowers/',
  '.claude/settings.local.json',
  '.nexus/convert-state.json',
  '.nexus/server.json',
  '.nexus/change-queue.json',
  '.nexus/abandoned/',
  'docs/.obsidian/workspace*.json',
  '/nul',
];

export const IGNORE_LINES = ['docs/governance/archive/', 'docs/superpowers/archive/'];

const flow = (items: string[]): string => `[${items.map((i) => JSON.stringify(i)).join(', ')}]`;

/** Every file under dir, relative to it, with forward slashes. */
function filesUnder(dir: string, rel = ''): string[] {
  return readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, r) : [r];
  });
}

/** docs/_meta/ from standard/, with the answers' components and tags in place of the empty lists. */
function registryFiles(standard: string, a: InitAnswers): Map<string, string> {
  const out = new Map<string, string>();
  for (const entry of REGISTRY_ENTRIES) {
    const src = join(standard, entry);
    // Only top-level standard/templates/*.md go into docs/_meta/templates/ (matching upgrade.ts); nested templates/alignment/ stays plugin-side.
    const rels =
      entry === 'templates'
        ? readdirSync(src, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => `${entry}/${e.name}`)
        : statSync(src).isDirectory()
          ? filesUnder(src).map((f) => `${entry}/${f}`)
          : [entry];
    for (const rel of rels) out.set(`docs/_meta/${rel}`, readFileSync(join(standard, rel), 'utf8'));
  }
  const set = (rel: string, key: string, items: string[]): void => {
    out.set(rel, (out.get(rel) ?? '').replace(new RegExp(`^${key}: \\[\\]$`, 'm'), `${key}: ${flow(items)}`));
  };
  set('docs/_meta/components.md', 'components', a.components);
  set('docs/_meta/tags.md', 'vocabulary', a.tags);
  return out;
}

/**
 * An empty .gitkeep in each class's folder, read from the registry init writes, so the vault's layout is there to
 * see from the first commit (git keeps no empty folder). Check and generate read only .md files, so these never count.
 */
function folderKeeps(registry: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [rel, text] of registry) {
    const folder = rel.startsWith('docs/_meta/classes/') ? /^folder:[ \t]*(\S+)[ \t]*$/m.exec(text)?.[1] : undefined;
    if (folder) out.set(`docs/${folder.replace(/^\/+|\/+$/g, '')}/.gitkeep`, '');
  }
  return out;
}

/** docs/.obsidian/ settings from standard/obsidian/base/, overlaid with pack/ when requested. */
export function obsidianFiles(standard: string, repoName: string, includePack = false): Map<string, string> {
  const name = JSON.stringify(repoName).slice(1, -1);
  const readDir = (dir: string): [string, string][] =>
    existsSync(dir)
      ? filesUnder(dir).map((rel): [string, string] => [`docs/.obsidian/${rel}`, readFileSync(join(dir, rel), 'utf8').split(REPO_NAME_TOKEN).join(name)])
      : [];
  const entries = readDir(join(standard, 'obsidian', 'base'));
  if (includePack) entries.push(...readDir(join(standard, 'obsidian', 'pack')));
  return new Map(entries);
}

const UPGRADEABLE_BASE_FILES = new Set(['community-plugins.json', 'appearance.json']);

/**
 * Pack configs to add during `nexus obsidian install`: installs missing pack plugin configs, and upgrades
 * community-plugins.json / appearance.json from base/ to pack/ only when their bytes still match base/ verbatim.
 */
export function obsidianPackUpgradeActions(root: string, standard: string, repoName: string): InitAction[] {
  const packDir = join(standard, 'obsidian', 'pack');
  const baseDir = join(standard, 'obsidian', 'base');
  if (!existsSync(packDir)) return [];
  const name = JSON.stringify(repoName).slice(1, -1);
  const actions: InitAction[] = [];
  for (const rel of filesUnder(packDir).sort()) {
    const targetRel = `docs/.obsidian/${rel}`;
    const targetAbs = join(root, targetRel);
    const packText = readFileSync(join(packDir, rel), 'utf8').split(REPO_NAME_TOKEN).join(name);
    if (!existsSync(targetAbs)) {
      actions.push({ path: targetRel, kind: 'create', data: packText });
      continue;
    }
    if (UPGRADEABLE_BASE_FILES.has(rel)) {
      const baseAbs = join(baseDir, rel);
      if (existsSync(baseAbs)) {
        const baseText = readFileSync(baseAbs, 'utf8').split(REPO_NAME_TOKEN).join(name);
        const current = readFileSync(targetAbs, 'utf8');
        if (current === baseText && current !== packText) {
          actions.push({ path: targetRel, kind: 'add', data: packText });
        }
      }
    }
  }
  return actions;
}

const read = (path: string): string | null => (existsSync(path) ? readFileSync(path, 'utf8') : null);

/** The same answers, however the file was written: compared by meaning, not by bytes (the skill writes it by hand). */
function sameAnswers(text: string, answers: InitAnswers): boolean {
  try {
    return answersText(parseAnswers(JSON.parse(text.replace(/^﻿/, '')))) === answersText(answers);
  } catch {
    return false;
  }
}

/**
 * What a repo already holds that init can't build on: notes in docs/ (init sets up an empty vault; legacy content is
 * pieced in afterwards), and hand-written files where generate writes, which it would stop on after init had written.
 */
function existingContent(root: string, harnesses: Harness[]): string[] {
  const problems: string[] = [];
  const docs = join(root, 'docs');
  if (existsSync(docs)) {
    const held = readdirSync(docs, { withFileTypes: true })
      .filter((e) => !e.name.startsWith('.') && e.name !== 'README.md')
      .map((e) => (e.isDirectory() ? `${e.name}/` : e.name))
      .sort();
    if (held.length) problems.push(`docs/ already holds ${held.join(', ')}: init sets up an empty vault; for an existing repo use /nexus-install:convert (or \`nexus convert scan\`), or move docs/ out first (nothing was written)`);
  }
  for (const h of harnesses) problems.push(...unmarkedRules(root, h));
  return problems;
}

/** Hand-written files where generate writes this harness's rules, which it would stop on after init had written. */
function unmarkedRules(root: string, harness: Harness): string[] {
  const problems: string[] = [];
  const target = ruleTarget(harness);
  const rules = target === null ? null : join(root, target.dir);
  if (target !== null && rules !== null && existsSync(rules)) {
    // Antigravity's folder is shared with the user's own rules: only the nexus- files are ours.
    const ours = target.prefix ? `${target.dir}/${target.prefix}*.md files are ones nexus generates` : `${target.dir}/ holds only files nexus generates`;
    for (const e of readdirSync(rules, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isFile() && e.name.endsWith('.md') && e.name.startsWith(target.prefix) && !readMarker(readFileSync(join(rules, e.name), 'utf8'))) {
        problems.push(`${target.dir}/${e.name} has no generated marker: ${ours}, so move it first`);
      }
    }
  }
  return problems;
}

function chartersFor(harnesses: Harness[]): string[] {
  const rules: string[] = [];
  if (harnesses.includes('claude-code')) rules.push('CLAUDE.md');
  if (harnesses.includes('codex') || harnesses.includes('antigravity')) rules.push('AGENTS.md');
  if (harnesses.includes('antigravity')) rules.push('GEMINI.md');
  return rules;
}

/** The files a repo may already have that init adds to for these harnesses: charters, settings, config, and ignores. */
function sharedFiles(
  standard: string,
  harnesses: Harness[],
  extraGitignore: string[] = [],
  configHarnesses: Harness[] = harnesses,
): [string, (text: string | null) => SharedResult][] {
  const files: [string, (text: string | null) => SharedResult][] = [];
  if (harnesses.includes('claude-code')) {
    files.push(
      ['.claude/settings.json', addSettings],
      ['CLAUDE.md', (t) => addBlock(t, readFileSync(join(standard, 'claude-block.md'), 'utf8'))],
    );
  }
  if (harnesses.includes('codex') || harnesses.includes('antigravity')) {
    files.push(['AGENTS.md', (t) => addBlock(t, readFileSync(join(standard, 'agents-block.md'), 'utf8'))]);
  }
  files.push(
    ['.nexus/config.json', (t) => addConfig(t, { staticRules: chartersFor(configHarnesses), harnesses: configHarnesses })],
    ['.gitattributes', (t) => addLines(t, GITATTRIBUTES_LINES)],
    ['.gitignore', (t) => addLines(t, [...GITIGNORE_LINES, ...extraGitignore])],
    ['.ignore', (t) => addLines(t, IGNORE_LINES)],
  );
  return files;
}

function planShared(
  root: string,
  standard: string,
  harnesses: Harness[],
  plan: InitPlan,
  extraGitignore: string[] = [],
  configHarnesses: Harness[] = harnesses,
): void {
  for (const [path, add] of sharedFiles(standard, harnesses, extraGitignore, configHarnesses)) {
    const r = add(read(join(root, path)));
    if (r.status === 'conflict') plan.problems.push(`${path}: ${r.reason ?? 'conflict'}`);
    else plan.actions.push({ path, kind: r.status, data: r.text ?? '' });
  }
}

/**
 * Detect harnesses already configured in a pre-v2 (1.4.x) repo whose .nexus/config.json lacks a `harnesses` array,
 * so joining a second harness preserves existing harnesses in `.nexus/config.json` and `docs generate`.
 */
function detectExistingHarnesses(root: string): Harness[] {
  const cfg = read(join(root, '.nexus', 'config.json'));
  if (cfg !== null) {
    try {
      const parsed = JSON.parse(cfg.replace(/^﻿/, '')) as Record<string, unknown>;
      if (Array.isArray(parsed['harnesses']) && parsed['harnesses'].length > 0) return [];
    } catch {
      // let addConfig report the JSON conflict
    }
  }
  const found: Harness[] = [];
  const claudeMd = read(join(root, 'CLAUDE.md'));
  const claudeSettings = read(join(root, '.claude', 'settings.json'));
  if (
    (claudeMd !== null && claudeMd.includes(BLOCK_START))
    || existsSync(join(root, '.claude', 'rules', 'nexus'))
    || (claudeSettings !== null && claudeSettings.includes('nexus@nexus'))
  ) {
    found.push('claude-code');
  }
  const agentsMd = read(join(root, 'AGENTS.md'));
  const agyRulesDir = join(root, '.agents', 'rules');
  const hasAgyRules = existsSync(agyRulesDir) && readdirSync(agyRulesDir).some((f) => f.startsWith('nexus-') && f.endsWith('.md'));
  if (existsSync(join(root, 'GEMINI.md')) || hasAgyRules) found.push('antigravity');
  if (agentsMd !== null && agentsMd.includes(RULES_START)) found.push('codex');
  return found;
}

/** Add a create-only file to the plan: marks `present` if it already exists, never overwrites or conflicts. */
function planCreateOnly(root: string, path: string, data: string, plan: InitPlan): void {
  if (existsSync(join(root, path))) plan.actions.push({ path, kind: 'present', data: '' });
  else plan.actions.push({ path, kind: 'create', data });
}

function geminiStub(standard: string, withClaude: boolean): string {
  const name = withClaude ? 'gemini-stub-claude.md' : 'gemini-stub-agents.md';
  return readFileSync(join(standard, name), 'utf8');
}

/**
 * Symmetrical harness join on a repo already set up (`docs/_meta/` exists): adds only that harness's charters,
 * settings, and `.nexus/config.json` entry without touching `docs/_meta/`, `.nexus/init-answers.json`, or Obsidian.
 */
export function planAddHarness(root: string, standard: string, harness: Harness): InitPlan {
  const plan: InitPlan = { actions: [], problems: unmarkedRules(root, harness) };
  const configHarnesses = [...new Set([...detectExistingHarnesses(root), harness])];
  planShared(root, standard, [harness], plan, [], configHarnesses);
  if (harness === 'antigravity') {
    planCreateOnly(root, 'GEMINI.md', geminiStub(standard, existsSync(join(root, 'CLAUDE.md'))), plan);
  }
  if (!plan.problems.length && plan.actions.every((a) => a.kind === 'present')) {
    const charter = harness === 'claude-code' ? "CLAUDE.md's" : "AGENTS.md's";
    return { actions: [], problems: [`this repo is already set up for ${harness} (docs/_meta/ and ${charter} nexus block are there)`] };
  }
  return plan;
}

/** Everything init would do, and every reason it can't. Reads only; writes nothing. */
export function planInit(root: string, opts: PlanInitOptions): InitPlan {
  const harness = opts.harness ?? currentHarness();
  const hasVault = existsSync(join(root, 'docs', '_meta'));
  if (opts.addHarness) {
    if (!hasVault) return { actions: [], problems: ['docs/_meta/ not found: run `nexus init` first before using --add-harness'] };
    return planAddHarness(root, opts.standard, opts.addHarness);
  }
  if (hasVault) {
    if (harness !== 'claude-code') return planAddHarness(root, opts.standard, harness);
    return { actions: [], problems: ['docs/_meta/ already exists: this repo is already set up (init runs once per repo)'] };
  }
  const harnesses: Harness[] = opts.answers.harnesses?.length ? [...new Set(opts.answers.harnesses)] : [harness];
  const actions: InitAction[] = [];
  const problems: string[] = [];
  const registry = registryFiles(opts.standard, opts.answers);
  const creates = new Map<string, string | Uint8Array>([
    ...registry,
    ...folderKeeps(registry),
    ...obsidianFiles(opts.standard, opts.repoName, Boolean(opts.includeObsidianPack)),
    ...(opts.downloads ?? []),
  ]);
  for (const [path, data] of creates) {
    if (existsSync(join(root, path))) problems.push(`${path} already exists`);
    else actions.push({ path, kind: 'create', data });
  }
  problems.push(...existingContent(root, harnesses));
  const answers = '.nexus/init-answers.json';
  const current = read(join(root, answers));
  if (current === null) actions.push({ path: answers, kind: 'create', data: answersText(opts.answers) });
  else if (sameAnswers(current, opts.answers)) actions.push({ path: answers, kind: 'present', data: current });
  else problems.push(`${answers} already exists with other answers`);

  const plan: InitPlan = { actions, problems };
  const ownerRes = gitTry(root, ['config', 'user.name']);
  const owner = ownerRes.ok && ownerRes.out.trim() ? ownerRes.out.trim() : undefined;
  const mod = moduleActions(opts.standard, opts.repoName, opts.answers.modules, owner ? { owner } : {});
  planShared(root, opts.standard, harnesses, plan, mod.gitignoreLines);

  // Create-only stubs (never overwrite or conflict with pre-seeded repo files).
  planCreateOnly(root, 'README.md', `# ${opts.repoName}\n\nRepository documentation lives in \`docs/\`.\n`, plan);
  planCreateOnly(root, '.env.example', '# Copy to .env and fill in local values (never commit .env)\n', plan);
  if (harnesses.includes('antigravity')) {
    planCreateOnly(root, 'GEMINI.md', geminiStub(opts.standard, harnesses.includes('claude-code')), plan);
  }
  for (const [path, data] of mod.creates) planCreateOnly(root, path, data, plan);

  return plan;
}

function ensureDir(dir: string, made: string[]): void {
  if (existsSync(dir)) return;
  ensureDir(dirname(dir), made);
  mkdirSync(dir);
  made.push(dir);
}

/** Writes a plan with no problems. If a write fails, removes what it created and restores what it added to. */
export function applyPlan(root: string, plan: InitPlan, writer: Writer = writeFileSync): void {
  if (plan.problems.length) throw new NexusError(`init stopped on ${plan.problems.length} problem(s); nothing was written`);
  const created: string[] = [];
  const dirs: string[] = [];
  const restore: { abs: string; text: string }[] = [];
  try {
    for (const a of plan.actions) {
      if (a.kind === 'present') continue;
      const abs = join(root, a.path);
      if (a.kind === 'add') restore.push({ abs, text: readFileSync(abs, 'utf8') });
      ensureDir(dirname(abs), dirs);
      if (a.kind === 'create') created.push(abs);
      writer(abs, a.data);
      if (a.path.startsWith('.githooks/') && writer === writeFileSync) {
        try {
          chmodSync(abs, 0o755);
        } catch {
          // Best-effort on filesystems without POSIX mode bits.
        }
      }
    }
  } catch (e) {
    // Each undo step on its own, so one that fails can't hide the first error or stop the rest.
    const stuck: string[] = [];
    const attempt = (abs: string, undo: () => void): void => {
      try {
        undo();
      } catch {
        stuck.push(relative(root, abs).replace(/\\/g, '/'));
      }
    };
    for (const f of created.reverse()) attempt(f, () => rmSync(f, { force: true }));
    for (const r of restore) attempt(r.abs, () => writeFileSync(r.abs, r.text));
    for (const d of dirs.reverse()) {
      try {
        rmdirSync(d);
      } catch {
        // A folder that still holds something wasn't only ours.
      }
    }
    const first = `init failed while writing (${(e as Error).message})`;
    throw new NexusError(stuck.length
      ? `${first}; it removed what it could, but couldn't restore ${stuck.join(', ')}: put those right by hand`
      : `${first}; everything it wrote was removed and the shared files were restored`);
  }
}

const GROUPS = ['docs/_meta/', 'docs/.obsidian/plugins/', 'docs/.obsidian/themes/', 'docs/.obsidian/'];

/** One line per group of created files, and per shared file. */
export function describePlan(plan: InitPlan): string[] {
  const rows = new Map<string, { kind: InitActionKind; group: string; count: number }>();
  for (const a of plan.actions) {
    const group = a.kind === 'create' ? (GROUPS.find((g) => a.path.startsWith(g)) ?? a.path) : a.path;
    const key = `${a.kind} ${group}`;
    rows.set(key, { kind: a.kind, group, count: (rows.get(key)?.count ?? 0) + 1 });
  }
  return [...rows.values()].map((r) => `  ${r.kind.padEnd(8)} ${r.group}${r.group.endsWith('/') ? ` (${r.count} files)` : ''}`);
}
