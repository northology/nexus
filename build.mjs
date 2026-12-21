import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { rewriteInstallSkill, rewriteSkill, userOnly } from './scripts/harness-wording.ts';

// The plugin must ship the real cockpit. Check before touching dist/, so a failed build leaves the last one alone.
if (!existsSync('cockpit/dist/index.html')) {
  console.error('nexus build: cockpit/dist/index.html is missing; run `pnpm cockpit` first (or `pnpm build`, which does both).');
  process.exit(1);
}

// Skills that live in Claude Code's hookless user-level installer (`nexus-install`).
// `align` ships in BOTH `nexus-install` and `nexus` so Claude Code teammates without `nexus-install` can still run `/nexus:align`.
// Codex and Antigravity keep all skills in their single unified package.
const INSTALL_SKILLS = new Set(['init', 'align', 'convert']);
const CLAUDE_INSTALL_ONLY = new Set(['init', 'convert']);

// Four packages from one source: Claude Code splits user installer (`nexus-install`) + project plugin (`nexus`),
// while Codex and Antigravity each ship one unified package.
const PACKAGES = [
  { harness: 'claude-code', pkg: 'nexus-install', out: 'dist/nexus-install', installOnly: true },
  { harness: 'claude-code', pkg: 'claude-code', out: 'dist/nexus', installOnly: false },
  { harness: 'codex', pkg: 'codex', out: 'dist/nexus-codex', installOnly: false },
  { harness: 'antigravity', pkg: 'antigravity', out: 'dist/nexus-antigravity', installOnly: false },
];

const common = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  legalComments: 'none',
  banner: { js: "import { createRequire as __nexusRequire } from 'node:module'; const require = __nexusRequire(import.meta.url);" },
  logLevel: 'warning',
};
const source = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8'));
const json = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);

for (const { harness, pkg, out, installOnly } of PACKAGES) {
  rmSync(out, { recursive: true, force: true });
  const define = {
    __NEXUS_VERSION__: JSON.stringify(source.version),
    __NEXUS_PACKAGE__: JSON.stringify(pkg),
    ...(harness === 'claude-code' ? {} : { __NEXUS_HARNESS__: JSON.stringify(harness) }),
  };
  const opts = { ...common, define };

  await build({ ...opts, entryPoints: ['scripts/bin.ts'], outfile: `${out}/bin/nexus.mjs` });
  // The docs vault checker, alone: used by PostToolUse hooks, CI, and standalone `doctor docs`.
  await build({ ...opts, entryPoints: ['scripts/docs-check-bin.ts'], outfile: `${out}/bin/docs-check.mjs` });

  if (!installOnly) {
    // The wall: a loader with no dependencies of its own (the PreToolUse entry), and the guard it loads at run time.
    await build({ ...opts, entryPoints: ['scripts/guard-core.ts'], outfile: `${out}/bin/guard-core.mjs` });
    await build({ ...opts, entryPoints: ['scripts/guard-loader.ts'], outfile: `${out}/bin/guard.mjs` });
  }

  if (installOnly) {
    // Hookless installer only needs reference/superpowers.md (for `nexus doctor superpowers`), not cockpit/design refs.
    mkdirSync(`${out}/reference`, { recursive: true });
    cpSync('reference/superpowers.md', `${out}/reference/superpowers.md`);
    for (const dir of ['schemas', 'standard']) cpSync(dir, `${out}/${dir}`, { recursive: true });
  } else {
    for (const dir of ['reference', 'schemas', 'standard']) {
      cpSync(dir, `${out}/${dir}`, { recursive: true });
    }
  }
  for (const doc of ['CHANGELOG.md', 'LICENSE', 'THIRD-PARTY-NOTICES.md']) cpSync(doc, `${out}/${doc}`);
  // Rewrite repo-root relative asset/doc links inside package READMEs to GitHub links so bundled READMEs never break.
  const pkgReadme = readFileSync('README.md', 'utf8')
    .replaceAll('srcset="assets/', 'srcset="https://raw.githubusercontent.com/northology/nexus/main/assets/')
    .replaceAll('src="assets/', 'src="https://raw.githubusercontent.com/northology/nexus/main/assets/')
    .replaceAll('(INSTALL.md)', '(https://github.com/northology/nexus/blob/main/INSTALL.md)')
    .replaceAll('(INSTALL.md#', '(https://github.com/northology/nexus/blob/main/INSTALL.md#')
    .replaceAll('(SECURITY.md)', '(https://github.com/northology/nexus/blob/main/SECURITY.md)');
  writeFileSync(`${out}/README.md`, pkgReadme);

  const allSkills = readdirSync('skills').sort();
  for (const skill of allSkills) {
    if (installOnly && !INSTALL_SKILLS.has(skill)) continue;
    if (!installOnly && harness === 'claude-code' && CLAUDE_INSTALL_ONLY.has(skill)) continue;
    cpSync(`skills/${skill}`, `${out}/skills/${skill}`, { recursive: true });
  }

  if (installOnly) {
    // Hookless, cockpit-free Claude Code user installer.
    for (const skill of readdirSync(`${out}/skills`)) {
      const file = `${out}/skills/${skill}/SKILL.md`;
      writeFileSync(file, rewriteInstallSkill(readFileSync(file, 'utf8')));
    }
    mkdirSync(`${out}/.claude-plugin`, { recursive: true });
    json(`${out}/.claude-plugin/plugin.json`, {
      ...source,
      name: 'nexus-install',
      description: 'One-time user installer for nexus: environment pre-flight and repo bootstrap (/nexus-install:init, /nexus-install:convert, /nexus-install:align).',
    });
    continue;
  }

  cpSync('cockpit/dist', `${out}/cockpit`, { recursive: true });

  if (harness === 'claude-code') {
    // Only the plugin's own manifest: .claude-plugin/ here also holds the nexus marketplace's, which stays behind.
    mkdirSync(`${out}/.claude-plugin`, { recursive: true });
    cpSync('.claude-plugin/plugin.json', `${out}/.claude-plugin/plugin.json`);
    mkdirSync(`${out}/hooks`, { recursive: true });
    cpSync('hooks/hooks.json', `${out}/hooks/hooks.json`);
    continue;
  }
  // The other harnesses run the CLI by a path relative to the skill, and Codex starts a skill as $nexus:<skill>.
  for (const skill of readdirSync(`${out}/skills`)) {
    const file = `${out}/skills/${skill}/SKILL.md`;
    const text = readFileSync(file, 'utf8');
    writeFileSync(file, rewriteSkill(text, harness));
    // Codex reads user-only from agents/openai.yaml; Antigravity keeps Claude Code's disable-model-invocation.
    if (harness === 'codex' && userOnly(text)) {
      mkdirSync(`${out}/skills/${skill}/agents`, { recursive: true });
      cpSync('harness/codex/openai.yaml', `${out}/skills/${skill}/agents/openai.yaml`);
    }
  }
  if (harness === 'codex') {
    mkdirSync(`${out}/.codex-plugin`, { recursive: true });
    json(`${out}/.codex-plugin/plugin.json`, { name: source.name, version: source.version, description: source.description, author: source.author });
    mkdirSync(`${out}/hooks`, { recursive: true });
    cpSync('harness/codex/hooks.json', `${out}/hooks/hooks.json`);
  } else {
    // Antigravity rejects keys its schema doesn't list, and runs hooks from the plugin's folder.
    mkdirSync(`${out}/.antigravity-plugin`, { recursive: true });
    json(`${out}/.antigravity-plugin/plugin.json`, { name: source.name, displayName: source.name, version: source.version, description: source.description, logo: 'assets/logo.svg' });
    mkdirSync(`${out}/assets`, { recursive: true });
    cpSync('harness/antigravity/logo.svg', `${out}/assets/logo.svg`);
    cpSync('harness/antigravity/hooks.json', `${out}/hooks.json`);
  }
}

console.log(`built ${PACKAGES.map((p) => p.out).join(', ')}`);
