import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { readConfig } from '../config.ts';
import { currentBranch, dirtyPaths, insideGit, revParse } from '../git.ts';
import type { Harness } from '../harness.ts';
import { isVault } from '../vault/registry.ts';

export interface GitignoreTrap { path: string; rule: string; suggestion: string }
export interface CoupledRef { file: string; line: number; match: string }
export interface DocDirEntry { path: string; mdCount: number }

export interface ConvertScanReport {
  root: string;
  git: { insideGit: boolean; branch: string | null; clean: boolean; dirtyCount: number; isWorktree: boolean; headExists: boolean };
  hasVault: boolean;
  harnessesConfigured: Harness[];
  charters: string[];
  alignmentDocs: string[];
  docDirs: DocDirEntry[];
  legacyMdCount: number;
  staticSiteGenerators: string[];
  gitignoreTraps: GitignoreTrap[];
  coupledRefs: CoupledRef[];
  coupledRefTotal: number;
  stacks: string[];
  suggestedComponents: string[];
  suggestedTags: string[];
  tier: 1 | 2;
}

const IGNORE_PROBES = [
  '.build/probe/logs/x.json',
  '.build/probe/documents/reports/x.md',
  'docs/superpowers/archive/probe/x.md',
] as const;

const STATIC_SITE_MARKERS = [
  'mkdocs.yml',
  'mkdocs.yaml',
  'docusaurus.config.js',
  'docusaurus.config.ts',
  'docusaurus.config.mjs',
  'docusaurus.config.cjs',
  'docs/.vitepress',
  '.vitepress',
  'quartz.config.ts',
  'quartz.config.js',
  '_config.yml',
  'docs/_config.yml',
] as const;

const CHARTER_FILES = ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'GEMINI.md', '.cursorrules', 'README.md'] as const;
const CHARTER_DIRS = ['.claude/rules', '.agents/rules'] as const;
const ALIGNMENT_FILES = ['PRODUCT.md', 'DESIGN.md', 'SECURITY.md'] as const;

const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.sh', '.ps1', '.yml', '.yaml', '.toml', '.json']);
const SKIP_SCAN_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.build', '.scratch', '.superpowers', '.venv', 'venv', '__pycache__', '.next', 'target', 'coverage']);
const SKIP_COMPONENT_DIRS = new Set([
  ...SKIP_SCAN_DIRS,
  'docs', 'devdocs', 'legacy-docs', 'tests', 'test', '__tests__', 'examples', 'example', 'fixtures',
  '.github', '.claude', '.agents', '.nexus', '.vscode', '.idea', 'public', 'static', 'assets', 'standard', 'schemas', 'reference', 'plugins',
]);
const LOCKFILES = new Set(['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'uv.lock', 'poetry.lock', 'cargo.lock']);
const MAX_COUPLED_REFS = 50;
const MAX_CODE_FILE_BYTES = 512 * 1024;
const SLUG_RE = /^[a-z][a-z0-9-]*$/;

function countMarkdown(dir: string): number {
  if (!existsSync(dir)) return 0;
  let count = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) count += countMarkdown(full);
    else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) count += 1;
  }
  return count;
}

function findDocDirs(root: string): DocDirEntry[] {
  const dirs = new Set<string>();
  for (const top of ['docs', 'devdocs', 'legacy-docs']) {
    if (existsSync(join(root, top)) && statSync(join(root, top)).isDirectory()) dirs.add(top);
  }
  for (const parent of ['services', 'packages', 'apps']) {
    const absParent = join(root, parent);
    if (!existsSync(absParent) || !statSync(absParent).isDirectory()) continue;
    for (const e of readdirSync(absParent, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      const sub = `${parent}/${e.name}/docs`;
      if (existsSync(join(root, sub)) && statSync(join(root, sub)).isDirectory()) dirs.add(sub);
    }
  }
  return [...dirs].sort().map((p) => ({ path: p, mdCount: countMarkdown(join(root, p)) }));
}

function detectGitignoreTraps(root: string, isGit: boolean): GitignoreTrap[] {
  if (!isGit) return [];
  // git check-ignore exits 1 when none of the paths are ignored (happy path), 0 when at least one matches.
  const res = spawnSync('git', ['check-ignore', '-v', '--no-index', ...IGNORE_PROBES], { cwd: root, encoding: 'utf8' });
  if (res.status !== 0 || !res.stdout) return [];
  const traps: GitignoreTrap[] = [];
  for (const line of res.stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const tab = line.indexOf('\t');
    if (tab === -1) continue;
    const meta = line.slice(0, tab);
    const path = line.slice(tab + 1).trim();
    // Parse `<source>:<linenum>:<pattern>` from the right of the line number so Windows drive colons (C:\...) stay intact.
    const match = /^.*:\d+:(.*)$/.exec(meta);
    const pattern = (match?.[1] ?? meta).trim();
    // git check-ignore -v also prints negated rules (`!pattern`) when they un-ignore a probe: those are NOT traps.
    if (pattern.startsWith('!')) continue;
    const suggestion = pattern.startsWith('/') ? `review ${pattern} so Nexus paths are not ignored` : `anchor \`${pattern}\` as \`/${pattern.replace(/\/+$/, '')}/\``;
    traps.push({ path, rule: meta, suggestion });
  }
  return traps;
}

function scanCoupledRefs(root: string, docDirs: DocDirEntry[]): { refs: CoupledRef[]; total: number } {
  if (!docDirs.length) return { refs: [], total: 0 };
  const docSet = new Set(docDirs.map((d) => d.path.toLowerCase()));
  // Match repo-relative path references (e.g. 'docs/foo', "./docs/bar", `docs/baz`) without matching URLs like https://x.dev/docs/foo.
  const patterns = docDirs.map((d) => {
    const escaped = d.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[\\s'"\`(=\\[])(?:\\./)?${escaped}/`);
  });
  const refs: CoupledRef[] = [];
  let total = 0;

  const walk = (dir: string, relPrefix: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = relPrefix ? `${relPrefix}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (SKIP_SCAN_DIRS.has(e.name) || docSet.has(rel.toLowerCase())) continue;
        walk(join(dir, e.name), rel);
        continue;
      }
      if (!e.isFile()) continue;
      if (LOCKFILES.has(e.name.toLowerCase()) || !CODE_EXTS.has(extname(e.name).toLowerCase())) continue;
      const abs = join(dir, e.name);
      try {
        if (statSync(abs).size > MAX_CODE_FILE_BYTES) continue;
        const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i] ?? '';
          const hit = patterns.find((re) => re.test(line));
          if (!hit) continue;
          total += 1;
          if (refs.length < MAX_COUPLED_REFS) {
            refs.push({ file: rel, line: i + 1, match: line.trim().slice(0, 120) });
          }
        }
      } catch {
        // unreadable file: skip silently during read-only scan
      }
    }
  };
  walk(root, '');
  return { refs, total };
}

function detectStacks(root: string): string[] {
  const stacks: string[] = [];
  if (existsSync(join(root, 'package.json'))) stacks.push(existsSync(join(root, 'pnpm-workspace.yaml')) ? 'node-pnpm' : 'node');
  if (existsSync(join(root, 'pyproject.toml')) || existsSync(join(root, 'requirements.txt'))) stacks.push('python');
  if (existsSync(join(root, 'Cargo.toml'))) stacks.push('rust');
  if (existsSync(join(root, 'go.mod'))) stacks.push('go');
  if (existsSync(join(root, '.github', 'workflows'))) stacks.push('github-actions');
  return stacks;
}

function suggestComponents(root: string): string[] {
  const found = new Set<string>();
  const addIfSlug = (name: string): void => {
    const slug = name.toLowerCase().replace(/_/g, '-');
    if (SLUG_RE.test(slug) && !SKIP_COMPONENT_DIRS.has(slug)) found.add(slug);
  };
  for (const parent of ['packages', 'services', 'apps']) {
    const abs = join(root, parent);
    if (!existsSync(abs) || !statSync(abs).isDirectory()) continue;
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (e.isDirectory() && !e.name.startsWith('.')) addIfSlug(e.name);
    }
  }
  if (found.size === 0) {
    for (const e of readdirSync(root, { withFileTypes: true })) {
      if (e.isDirectory() && !e.name.startsWith('.') && !SKIP_COMPONENT_DIRS.has(e.name.toLowerCase())) addIfSlug(e.name);
    }
  }
  return [...found].sort();
}

function readPackageDeps(root: string): Set<string> {
  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) return new Set();
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8').replace(/^\uFEFF/, '')) as Record<string, unknown>;
    const deps = new Set<string>();
    for (const key of ['dependencies', 'devDependencies', 'peerDependencies']) {
      const map = pkg[key];
      if (map && typeof map === 'object' && !Array.isArray(map)) {
        for (const name of Object.keys(map as Record<string, unknown>)) deps.add(name.toLowerCase());
      }
    }
    return deps;
  } catch {
    return new Set();
  }
}

function suggestTags(root: string, stacks: string[], suggestedComponents: string[]): string[] {
  const componentSet = new Set(suggestedComponents.map((c) => c.toLowerCase()));
  const tags: string[] = [];
  const add = (tag: string): void => {
    if (tags.length >= 10) return;
    if (componentSet.has(tag) || tags.includes(tag)) return;
    tags.push(tag);
  };

  // Wayfinding anchor: always recommended so starter vaults have an obvious entry point.
  add('start-here');

  const deps = readPackageDeps(root);
  const hasTs = existsSync(join(root, 'tsconfig.json')) || deps.has('typescript');
  if (hasTs) add('stack/typescript');
  else if (stacks.includes('node') || stacks.includes('node-pnpm')) add('stack/node');
  if (stacks.includes('python')) add('stack/python');
  if (stacks.includes('rust')) add('stack/rust');
  if (stacks.includes('go')) add('stack/go');

  if (stacks.includes('github-actions') || existsSync(join(root, '.gitlab-ci.yml'))) add('ci');
  if (existsSync(join(root, 'firebase.json')) || deps.has('firebase') || deps.has('firebase-admin')) add('firebase');
  if (
    existsSync(join(root, 'Dockerfile')) ||
    existsSync(join(root, 'docker-compose.yml')) ||
    existsSync(join(root, 'docker-compose.yaml')) ||
    existsSync(join(root, 'vercel.json')) ||
    existsSync(join(root, 'fly.toml')) ||
    existsSync(join(root, 'cloudbuild.yaml')) ||
    existsSync(join(root, 'firebase.json'))
  ) {
    add('deploy');
  }
  if (
    existsSync(join(root, 'tests')) ||
    existsSync(join(root, 'test')) ||
    existsSync(join(root, '__tests__')) ||
    existsSync(join(root, 'vitest.config.ts')) ||
    existsSync(join(root, 'vitest.config.js')) ||
    existsSync(join(root, 'playwright.config.ts')) ||
    existsSync(join(root, 'pytest.ini')) ||
    deps.has('vitest') ||
    deps.has('jest') ||
    deps.has('@playwright/test')
  ) {
    add('testing');
  }
  if (
    existsSync(join(root, 'SECURITY.md')) ||
    existsSync(join(root, '.githooks')) ||
    deps.has('helmet') ||
    deps.has('passport') ||
    deps.has('next-auth')
  ) {
    add('security');
  }
  if (
    existsSync(join(root, 'DESIGN.md')) ||
    existsSync(join(root, 'docs', 'design')) ||
    deps.has('react') ||
    deps.has('vue') ||
    deps.has('svelte') ||
    deps.has('tailwindcss')
  ) {
    add('design-system');
  }
  if (
    existsSync(join(root, 'schemas')) ||
    existsSync(join(root, 'prisma')) ||
    existsSync(join(root, 'migrations')) ||
    existsSync(join(root, 'dbt_project.yml')) ||
    deps.has('drizzle-orm') ||
    deps.has('prisma') ||
    deps.has('duckdb') ||
    deps.has('zod')
  ) {
    add('data-model');
  }
  if (deps.has('next-auth') || deps.has('passport') || deps.has('lucia') || deps.has('@auth/core') || deps.has('firebase-admin')) {
    add('auth');
  }

  // Ensure a practical minimum starter set of cross-cutting engineering facets even on minimal repos.
  for (const fallback of ['architecture', 'data-model', 'security', 'testing', 'deploy']) {
    if (tags.length >= 6) break;
    add(fallback);
  }
  return tags;
}

/** Deterministic read-only pre-flight scan for converting an existing repository to nexus. */
export function scanRepo(rootDir: string): ConvertScanReport {
  const root = resolve(rootDir);
  const isGit = insideGit(root);
  const gitPath = join(root, '.git');
  let isWorktree = false;
  if (isGit && existsSync(gitPath)) {
    try {
      isWorktree = lstatSync(gitPath).isFile();
    } catch {
      isWorktree = false;
    }
  }
  const dirty = isGit ? dirtyPaths(root, []) : [];
  const branch = isGit ? currentBranch(root) : null;
  const headExists = isGit ? revParse(root, 'HEAD') !== null : false;

  const hasVault = isVault(join(root, 'docs'));
  const harnessesConfigured = readConfig(root).config.harnesses ?? [];
  const charters: string[] = [];
  for (const f of CHARTER_FILES) if (existsSync(join(root, f))) charters.push(f);
  for (const d of CHARTER_DIRS) if (existsSync(join(root, d))) charters.push(`${d}/`);
  const alignmentDocs = ALIGNMENT_FILES.filter((f) => existsSync(join(root, f)));
  const docDirs = findDocDirs(root);
  const legacyMdCount = docDirs.reduce((sum, d) => sum + d.mdCount, 0);
  const staticSiteGenerators = STATIC_SITE_MARKERS.filter((m) => existsSync(join(root, m)));
  const gitignoreTraps = detectGitignoreTraps(root, isGit);
  const { refs: coupledRefs, total: coupledRefTotal } = scanCoupledRefs(root, docDirs);
  const stacks = detectStacks(root);
  const suggestedComponents = suggestComponents(root);
  const suggestedTags = suggestTags(root, stacks, suggestedComponents);
  const tier: 1 | 2 = legacyMdCount >= 250 || coupledRefTotal > 0 ? 2 : 1;

  return {
    root,
    git: { insideGit: isGit, branch, clean: dirty.length === 0, dirtyCount: dirty.length, isWorktree, headExists },
    hasVault,
    harnessesConfigured,
    charters,
    alignmentDocs,
    docDirs,
    legacyMdCount,
    staticSiteGenerators,
    gitignoreTraps,
    coupledRefs,
    coupledRefTotal,
    stacks,
    suggestedComponents,
    suggestedTags,
    tier,
  };
}

export function formatScan(r: ConvertScanReport): string[] {
  const lines: string[] = [];
  lines.push(`nexus convert scan: ${r.root}`);
  lines.push(
    `  git          ${r.git.insideGit ? `${r.git.branch ?? 'detached'} (${r.git.clean ? 'clean' : `${r.git.dirtyCount} dirty`}${r.git.isWorktree ? ', worktree' : ''}${r.git.headExists ? '' : ', unborn HEAD'})` : 'not a git repository'}`,
  );
  lines.push(`  vault        ${r.hasVault ? 'initialized (docs/_meta/classes/ present)' : 'not initialized'}`);
  lines.push(`  tier         Tier ${r.tier} (${r.tier === 1 ? 'standard single-phase' : 'heavy multi-phase'}: ${r.legacyMdCount} legacy .md files, ${r.coupledRefTotal} code-coupled refs)`);
  if (r.stacks.length) lines.push(`  stacks       ${r.stacks.join(', ')}`);
  if (r.suggestedComponents.length) lines.push(`  components   ${r.suggestedComponents.join(', ')}`);
  if (r.suggestedTags.length) lines.push(`  tags         ${r.suggestedTags.join(', ')}`);
  if (r.charters.length) lines.push(`  charters     ${r.charters.join(', ')}`);
  if (r.alignmentDocs.length) lines.push(`  alignment    ${r.alignmentDocs.join(', ')}`);
  if (r.docDirs.length) lines.push(`  doc folders  ${r.docDirs.map((d) => `${d.path}/ (${d.mdCount} .md)`).join(', ')}`);
  if (r.staticSiteGenerators.length) {
    lines.push(`  static site  ${r.staticSiteGenerators.join(', ')} (co-existence required: do not clobber published site; docs/ stays canonical for nexus v2.0)`);
  }
  if (r.gitignoreTraps.length) {
    lines.push(`  .gitignore   ${r.gitignoreTraps.length} trap(s):`);
    for (const t of r.gitignoreTraps) lines.push(`    - ${t.path} ignored by ${t.rule} -> ${t.suggestion}`);
  } else {
    lines.push('  .gitignore   0 traps');
  }
  if (r.coupledRefTotal > 0) {
    lines.push(`  coupled refs ${r.coupledRefTotal} reference(s) to existing doc paths in code/tests/CI (showing ${Math.min(5, r.coupledRefs.length)}):`);
    for (const ref of r.coupledRefs.slice(0, 5)) lines.push(`    - ${ref.file}:${ref.line}: ${ref.match}`);
  }
  return lines;
}
