import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkAnchors, compareVersions, findSuperpowers, readAnchors, superpowersWhere, wallStrength } from './doctor.ts';
import { gitTry, insideGit } from './git.ts';
import { currentHarness, type Harness } from './harness.ts';
import { stripBom } from './store.ts';
import { doctorDocs } from './vault/doctor.ts';
import { isVault } from './vault/registry.ts';
import { isInstallPackage, nexusVersion, packageTag } from './version.ts';

export type DoctorStatus = 'ok' | 'warn' | 'fail';

export interface DoctorCheck {
  group: 'env' | 'superpowers' | 'guard' | 'docs' | 'repo';
  name: string;
  status: DoctorStatus;
  message: string;
}

export interface DoctorReport {
  ok: boolean;
  version: string;
  harness: string;
  checks: DoctorCheck[];
}

export interface DoctorEnvOptions {
  root: string;
  home: string;
  harness?: Harness;
  anchorsFile: string;
  superpowersPath?: string;
  env?: Record<string, string | undefined>;
}

export interface DoctorAllOptions extends DoctorEnvOptions {
  hookless?: boolean;
  guardCoreUrl?: string;
  guardEntryPath?: string;
  docsBundle: string;
  docsHooks: string | null;
}

function superpowersInstallHint(harness: Harness): string {
  if (harness === 'codex') return 'Install Superpowers in Codex via `codex plugin marketplace add obra/superpowers` then `codex plugin add superpowers@superpowers-dev`.';
  if (harness === 'antigravity') return 'Install Superpowers via `agy plugin install https://github.com/obra/superpowers` (or workspace `.agents/plugins/superpowers/`).';
  return 'Install Superpowers in Claude Code via `/plugin install superpowers@claude-plugins-official`.';
}

function newestPluginVersion(cacheDir: string, pluginName: string): string | null {
  if (!existsSync(cacheDir)) return null;
  const found: { version: string; manifest: string }[] = [];
  for (const market of readdirSync(cacheDir, { withFileTypes: true })) {
    if (!market.isDirectory()) continue;
    const base = join(cacheDir, market.name, pluginName);
    if (!existsSync(base)) continue;
    for (const v of readdirSync(base, { withFileTypes: true })) {
      if (!v.isDirectory() || !/^\d+(\.\d+)*$/.test(v.name)) continue;
      const manifest = join(base, v.name, '.claude-plugin', 'plugin.json');
      if (existsSync(manifest)) found.push({ version: v.name, manifest });
    }
  }
  found.sort((a, b) => compareVersions(b.version, a.version));
  const best = found[0];
  if (!best) return null;
  try {
    const v = (JSON.parse(stripBom(readFileSync(best.manifest, 'utf8'))) as { version?: unknown }).version;
    return typeof v === 'string' && v ? v : best.version;
  } catch {
    return best.version;
  }
}

function checkObsidian(home: string, env: Record<string, string | undefined>): DoctorCheck {
  const probe = spawnSync('obsidian', ['--version'], { encoding: 'utf8', env: { ...process.env, ...env } });
  if (probe.status === 0) return { group: 'env', name: 'obsidian', status: 'ok', message: 'Obsidian CLI found on PATH' };
  const claudeCfg = env['CLAUDE_CONFIG_DIR'] ? resolve(env['CLAUDE_CONFIG_DIR']) : join(home, '.claude');
  const candidates = [
    join(claudeCfg, 'plugins', 'cache'),
    join(home, '.gemini', 'config', 'plugins', 'obsidian'),
  ];
  for (const dir of candidates) {
    if (!existsSync(dir)) continue;
    if (dir.endsWith('obsidian')) return { group: 'env', name: 'obsidian', status: 'ok', message: `Obsidian plugin found at ${dir}` };
    try {
      for (const m of readdirSync(dir, { withFileTypes: true })) {
        if (m.isDirectory() && existsSync(join(dir, m.name, 'obsidian'))) {
          return { group: 'env', name: 'obsidian', status: 'ok', message: `Obsidian plugin found under ${join(dir, m.name, 'obsidian')}` };
        }
      }
    } catch {
      // advisory only
    }
  }
  return { group: 'env', name: 'obsidian', status: 'warn', message: 'Obsidian CLI or plugin not detected (optional advisory)' };
}

/** Environment pre-flight checks: Node 20+, git, Superpowers anchors, Obsidian advisory, and Claude Code plugin version parity. */
export function doctorEnv(opts: DoctorEnvOptions): DoctorReport {
  const harness = opts.harness ?? currentHarness();
  const env = opts.env ?? {};
  const checks: DoctorCheck[] = [];

  // 1. Node.js >= 20
  const major = Number(process.versions.node.split('.')[0] ?? 0);
  checks.push(major >= 20
    ? { group: 'env', name: 'node', status: 'ok', message: `Node.js v${process.versions.node} (>= 20)` }
    : { group: 'env', name: 'node', status: 'fail', message: `Node.js v${process.versions.node} is too old; nexus requires Node.js >= 20` });

  // 2. git on PATH
  const gitRes = spawnSync('git', ['--version'], { encoding: 'utf8', env: { ...process.env, ...env } });
  checks.push(gitRes.status === 0
    ? { group: 'env', name: 'git', status: 'ok', message: (gitRes.stdout || 'git available').trim() }
    : { group: 'env', name: 'git', status: 'fail', message: 'git was not found on PATH; install Git before running nexus' });

  // 3. Superpowers presence & anchors
  const codexHome = env['CODEX_HOME'] ? resolve(env['CODEX_HOME']) : undefined;
  const claudeConfigDir = env['CLAUDE_CONFIG_DIR'] ? resolve(env['CLAUDE_CONFIG_DIR']) : undefined;
  const spDir = opts.superpowersPath ?? findSuperpowers(opts.home, harness, {
    root: opts.root,
    ...(codexHome ? { codexHome } : {}),
    ...(claudeConfigDir ? { claudeConfigDir } : {}),
  });
  if (!spDir) {
    checks.push({
      group: 'superpowers',
      name: 'superpowers',
      status: 'warn',
      message: `Superpowers not found under ${superpowersWhere(harness, claudeConfigDir)}. ${superpowersInstallHint(harness)}`,
    });
  } else {
    try {
      const anchors = readAnchors(opts.anchorsFile);
      const results = checkAnchors(spDir, anchors);
      const missing = results.filter((r) => !r.ok);
      checks.push(missing.length === 0
        ? { group: 'superpowers', name: 'superpowers', status: 'ok', message: `Superpowers at ${spDir}: all ${anchors.length} anchors found` }
        : { group: 'superpowers', name: 'superpowers', status: 'fail', message: `Superpowers at ${spDir}: ${missing.length} of ${anchors.length} anchors missing (run \`nexus doctor superpowers\` for details)` });
    } catch (e) {
      checks.push({ group: 'superpowers', name: 'superpowers', status: 'fail', message: (e as Error).message });
    }
  }

  // 4. Obsidian advisory
  checks.push(checkObsidian(opts.home, env));

  // 5. Claude Code nexus-install vs nexus version parity
  if (harness !== 'claude-code') {
    checks.push({
      group: 'env',
      name: 'version-parity',
      status: 'ok',
      message: `plugin version parity: n/a (${harness} uses a single unified package)`,
    });
  } else {
    const claudeCache = join(claudeConfigDir ?? join(opts.home, '.claude'), 'plugins', 'cache');
    const installVer = newestPluginVersion(claudeCache, 'nexus-install');
    const coreVer = newestPluginVersion(claudeCache, 'nexus');
    if (installVer && coreVer && installVer !== coreVer) {
      checks.push({
        group: 'env',
        name: 'version-parity',
        status: 'warn',
        message: `nexus-install (${installVer}) and nexus (${coreVer}) versions differ in ${claudeCache}; update both plugins`,
      });
    } else if (installVer && coreVer) {
      checks.push({
        group: 'env',
        name: 'version-parity',
        status: 'ok',
        message: `nexus-install and nexus match (${coreVer})`,
      });
    } else {
      checks.push({
        group: 'env',
        name: 'version-parity',
        status: 'ok',
        message: 'plugin version parity: n/a (Claude Code plugin cache missing one or both packages)',
      });
    }
  }

  return {
    ok: checks.every((c) => c.status !== 'fail'),
    version: nexusVersion(),
    harness: packageTag(),
    checks,
  };
}

/** Umbrella doctor aggregating env, superpowers, guard, docs machinery, and repo hygiene. */
export async function doctorAll(opts: DoctorAllOptions): Promise<DoctorReport> {
  const harness = opts.harness ?? currentHarness();
  const base = doctorEnv(opts);
  const checks: DoctorCheck[] = [...base.checks];
  const hookless = opts.hookless ?? isInstallPackage();

  // Guard check
  if (hookless) {
    checks.push({ group: 'guard', name: 'wall', status: 'ok', message: 'hookless by design (nexus-install has no wall hooks)' });
  } else {
    let guardOk = true;
    let guardMsg = wallStrength(harness);
    try {
      const coreUrl = opts.guardCoreUrl ?? new URL('../scripts/guard-core.mjs', import.meta.url).href;
      const mod = (await import(coreUrl)) as { runGuard?: unknown };
      if (typeof mod.runGuard !== 'function') throw new Error('guard-core.mjs has no runGuard export');
      const entryPath = opts.guardEntryPath;
      if (entryPath) {
        const entry = spawnSync(process.execPath, [entryPath], { input: '{}', encoding: 'utf8' });
        if (entry.status !== 0) throw new Error(`guard.mjs exited ${String(entry.status)}`);
      }
      // Keep wallStrength(harness) intact so Codex/Antigravity fail-open caveats stay visible.
      guardMsg = `${wallStrength(harness)} Guard bundle and hook entry ok.`;
    } catch (e) {
      guardOk = false;
      guardMsg = `guard check failed: ${(e instanceof Error ? e.message : String(e)).split(/\r?\n/)[0] ?? ''}`;
    }
    checks.push({ group: 'guard', name: 'wall', status: guardOk ? 'ok' : 'fail', message: guardMsg });
  }

  // Docs machinery check
  if (isVault(join(opts.root, 'docs'))) {
    const docsRes = doctorDocs(opts.root, {
      bundle: opts.docsBundle,
      hooks: hookless ? null : opts.docsHooks,
      hooklessReason: hookless ? 'hookless-package' : 'no-docs-hook',
    });
    for (const [idx, r] of docsRes.entries()) {
      checks.push({ group: 'docs', name: `docs-${idx + 1}`, status: r.ok ? (r.warn ? 'warn' : 'ok') : 'fail', message: r.text });
    }
  } else {
    checks.push({ group: 'docs', name: 'vault', status: 'ok', message: 'no docs vault here (docs/_meta/classes/ not found)' });
  }

  // Repo hygiene check
  if (insideGit(opts.root)) {
    const name = gitTry(opts.root, ['config', 'user.name']);
    const email = gitTry(opts.root, ['config', 'user.email']);
    checks.push(name.ok && name.out && email.ok && email.out
      ? { group: 'repo', name: 'git-identity', status: 'ok', message: `git identity set (${name.out})` }
      : { group: 'repo', name: 'git-identity', status: 'warn', message: 'git user.name or user.email is not configured' });

    const ignored = gitTry(opts.root, ['check-ignore', '-q', '--', '.scratch/']);
    checks.push(ignored.ok
      ? { group: 'repo', name: 'scratch-ignored', status: 'ok', message: '.scratch/ is gitignored' }
      : { group: 'repo', name: 'scratch-ignored', status: 'warn', message: '.scratch/ is not in .gitignore' });

    if (existsSync(join(opts.root, '.githooks'))) {
      const hooksPath = gitTry(opts.root, ['config', 'core.hooksPath']);
      checks.push(hooksPath.ok && hooksPath.out.trim() !== ''
        ? { group: 'repo', name: 'githooks', status: 'ok', message: `git core.hooksPath is ${hooksPath.out.trim()}` }
        : { group: 'repo', name: 'githooks', status: 'warn', message: '.githooks/ exists but git core.hooksPath is not set — run `git config core.hooksPath .githooks`' });
    }
  } else {
    checks.push({ group: 'repo', name: 'git', status: 'warn', message: 'not inside a git repository' });
  }

  return {
    ok: checks.every((c) => c.status !== 'fail'),
    version: base.version,
    harness: base.harness,
    checks,
  };
}

export function formatDoctor(report: DoctorReport): string[] {
  const lines = [`nexus ${report.version} (${report.harness})`];
  for (const c of report.checks) {
    const tag = c.status === 'ok' ? 'ok   ' : c.status === 'warn' ? 'warn ' : 'FAIL ';
    lines.push(`${tag} [${c.group}] ${c.message}`);
  }
  return lines;
}
