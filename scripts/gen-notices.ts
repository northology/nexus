// Generates THIRD-PARTY-NOTICES.md from bundled runtime packages in node_modules and standard/obsidian/plugins.json.
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// Direct packages bundled into plugins/<pkg>/bin/ or plugins/<pkg>/cockpit/assets/.
const BUNDLED_ROOTS = [
  'ajv',
  'yaml',
  'react',
  'react-dom',
  'react-markdown',
  'rehype-highlight',
  'remark-gfm',
  'mermaid',
  'd3-array',
  'd3-scale',
  'd3-shape',
  '@fontsource/schibsted-grotesk',
  '@fontsource/fragment-mono',
];

interface PkgMeta {
  name: string;
  version: string;
  license: string;
  copyright: string;
  repo: string;
  dir: string;
}

interface RawPkgJson {
  name?: string;
  version?: string;
  license?: string | { type?: string };
  author?: string | { name?: string };
  repository?: string | { url?: string };
  homepage?: string;
  dependencies?: Record<string, string>;
}

function readLicenseText(dir: string): string {
  const entries = readdirSync(dir);
  const hit = entries.find((e) => /^licen[cs]e(?:\.(?:md|txt))?$/i.test(e));
  return hit ? readFileSync(join(dir, hit), 'utf8').replace(/\r\n/g, '\n') : '';
}

function inferLicense(pj: RawPkgJson, licText: string): string {
  if (typeof pj.license === 'string' && pj.license.trim()) return pj.license.trim();
  if (pj.license && typeof pj.license === 'object' && pj.license.type) return pj.license.type.trim();
  if (/MIT License/i.test(licText)) return 'MIT';
  if (/ISC License/i.test(licText)) return 'ISC';
  if (/Apache License.*2\.0/i.test(licText)) return 'Apache-2.0';
  return 'See package';
}

function extractCopyright(pj: RawPkgJson, licText: string): string {
  const lines = licText
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        /^copyright\s+(?:\(c\)|©|\d{4}|[A-Z])/i.test(l) &&
        !/\[yyyy\]|<year>|notice that is|license to|rights in|owner|holder|statement/i.test(l),
    );
  if (lines.length > 0) {
    const cleaned = lines
      .slice(0, 2)
      .map((l) => l.replace(/\s+\S+\.(?:ttf|otf|woff2?):.*$/i, '').trim())
      .join('; ')
      .replace(/\|/g, '\\|');
    return cleaned.length > 140 ? `${cleaned.slice(0, 137)}...` : cleaned;
  }
  if (typeof pj.author === 'string' && pj.author.trim()) return pj.author.trim().replace(/\|/g, '\\|');
  if (pj.author && typeof pj.author === 'object' && pj.author.name) return pj.author.name.trim().replace(/\|/g, '\\|');
  return 'Package authors';
}

function cleanRepo(pj: RawPkgJson): string {
  const raw = typeof pj.repository === 'string' ? pj.repository : pj.repository?.url ?? pj.homepage ?? '';
  if (!raw) return '';
  return raw
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
    .replace(/^github:/, 'https://github.com/')
    .replace(/\.git$/, '');
}

function collectBundledPackages(): PkgMeta[] {
  const seen = new Map<string, PkgMeta>();

  function walk(pkgDir: string): void {
    if (!existsSync(pkgDir)) return;
    const real = realpathSync(pkgDir);
    const pjPath = join(real, 'package.json');
    if (!existsSync(pjPath)) return;
    const pj = JSON.parse(readFileSync(pjPath, 'utf8')) as RawPkgJson;
    if (!pj.name || !pj.version) return;
    const key = `${pj.name}@${pj.version}`;
    if (seen.has(key)) return;

    const licText = readLicenseText(real);
    seen.set(key, {
      name: pj.name,
      version: pj.version,
      license: inferLicense(pj, licText),
      copyright: extractCopyright(pj, licText),
      repo: cleanRepo(pj),
      dir: real,
    });

    const parentNm = dirname(real);
    const searchRoots = [join(real, 'node_modules'), parentNm, dirname(parentNm), join(ROOT, 'node_modules')];
    for (const dep of Object.keys(pj.dependencies ?? {})) {
      for (const sr of searchRoots) {
        const cand = join(sr, dep);
        if (existsSync(join(cand, 'package.json'))) {
          walk(cand);
          break;
        }
      }
    }
  }

  for (const rootPkg of BUNDLED_ROOTS) walk(join(ROOT, 'node_modules', rootPkg));
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

function readOflText(): string {
  const text = readLicenseText(join(ROOT, 'node_modules', '@fontsource', 'fragment-mono'));
  const idx = text.indexOf('SIL OPEN FONT LICENSE');
  return idx >= 0 ? text.slice(idx).trim() : text.trim();
}

function readLicenseFrom(pkgs: PkgMeta[], match: (p: PkgMeta) => boolean, sliceFrom?: string): string {
  for (const p of pkgs) {
    if (!match(p)) continue;
    const raw = readLicenseText(p.dir).trim();
    if (!raw) continue;
    if (sliceFrom) {
      const idx = raw.indexOf(sliceFrom);
      if (idx >= 0) return raw.slice(idx).trim();
      continue;
    }
    return raw;
  }
  return '';
}

function buildNotices(): string {
  const pkgs = collectBundledPackages();
  const byKey = new Map<string, PkgMeta>();
  for (const p of pkgs) byKey.set(`${p.name}@${p.version}`, p);

  const mitText = readLicenseFrom(pkgs, (p) => p.license === 'MIT', 'Permission is hereby granted');
  const iscText = readLicenseFrom(pkgs, (p) => p.license === 'ISC', 'Permission to use');
  const bsd3Text = readLicenseFrom(pkgs, (p) => p.license === 'BSD-3-Clause', 'Redistribution and use in source');
  const apacheText = readLicenseFrom(pkgs, (p) => p.license === 'Apache-2.0', 'Apache License')
    || readLicenseFrom(pkgs, (p) => /Apache-2\.0/.test(p.license), 'Apache License');
  const eplText = readLicenseFrom(pkgs, (p) => p.license === 'EPL-2.0', 'Eclipse Public License');

  const obsidian = JSON.parse(readFileSync(join(ROOT, 'standard', 'obsidian', 'plugins.json'), 'utf8')) as {
    plugins: { id: string; version: string; repo: string }[];
    theme: { name: string; version: string; repo: string };
  };

  const directRows = BUNDLED_ROOTS.map((name) => {
    const pj = JSON.parse(readFileSync(join(ROOT, 'node_modules', name, 'package.json'), 'utf8')) as RawPkgJson;
    return byKey.get(`${pj.name}@${pj.version}`);
  })
    .filter((p): p is PkgMeta => Boolean(p))
    .map((p) => `| \`${p.name}\` | ${p.version} | ${p.license} | ${p.copyright} |`);

  const nonPermissiveNote = pkgs
    .filter((p) => /EPL|MPL|Apache/i.test(p.license))
    .map((p) => `- \`${p.name}@${p.version}\` — **${p.license}**${p.repo ? ` (${p.repo})` : ''} — ${p.copyright}`);

  const allRows = pkgs.map((p) => `| \`${p.name}\` | ${p.version} | ${p.license} | ${p.copyright} |`);

  const obsidianRows = [
    ...obsidian.plugins.map((p) => `| \`${p.id}\` | ${p.version} | https://github.com/${p.repo} |`),
    `| **Theme:** ${obsidian.theme.name} | ${obsidian.theme.version} | https://github.com/${obsidian.theme.repo} |`,
  ];

  const out = `# Third-Party Notices and Acknowledgements

nexus ships pre-built CLI bundles (\`plugins/*/bin/\`) and cockpit assets (\`plugins/*/cockpit/\`) that incorporate
third-party open-source software and fonts. This file records their copyright notices and licences, along with adapted
skills and external tools referenced by nexus.

Regenerate this file after dependency changes with \`pnpm notices\`.

## Adapted skills

- **\`skills/grill-me/\`** — Adapted from Matt Pocock's \`grilling\` skill (https://github.com/mattpocock/skills),
  licensed under the **MIT License** (Copyright (c) 2026 Matt Pocock). Full licence text is included in
  \`skills/grill-me/LICENSE\`.

## Bundled fonts (SIL Open Font License 1.1)

The cockpit bundles webfont files for two open-source font families via Fontsource:

- **Schibsted Grotesk** — Copyright 2023 The Schibsted-Grotesk Project Authors
  (https://github.com/schibsted/schibsted-grotesk), licensed under **OFL-1.1**.
- **Fragment Mono** — Copyright 2022 The Fragment-Mono Project Authors
  (https://github.com/weiweihuanghuang/fragment-mono), licensed under **OFL-1.1**.

\`\`\`text
${readOflText()}
\`\`\`

## Direct bundled runtime dependencies

The CLI bundles (\`bin/nexus.mjs\`, \`bin/guard-core.mjs\`, \`bin/docs-check.mjs\`) and browser cockpit
(\`cockpit/assets/\`) directly bundle the following packages:

| Package | Version | Licence | Copyright / Author |
|---|---:|---|---|
${directRows.join('\n')}

### Apache-2.0, MPL-2.0, and EPL-2.0 transitive components

Unmodified transitive components bundled through Mermaid and the cockpit Markdown/diagram stack:

${nonPermissiveNote.join('\n')}

- \`dompurify\` is dual-licensed \`(MPL-2.0 OR Apache-2.0)\` and is used under **Apache-2.0**.
- \`elkjs\` is licensed under **Eclipse Public License 2.0 (EPL-2.0)** and bundled unmodified from upstream source
  (https://github.com/kieler/elkjs).

## Full licence texts for bundled dependencies

Pre-built bundles in \`plugins/\` strip inline comments during minification; the complete text of every licence family
represented in the bundled dependency inventory is reproduced below.

### MIT License

\`\`\`text
${mitText}
\`\`\`

### ISC License

\`\`\`text
${iscText}
\`\`\`

### BSD-3-Clause License

\`\`\`text
${bsd3Text}
\`\`\`

### Apache License 2.0

\`\`\`text
${apacheText}
\`\`\`

### Eclipse Public License 2.0 (EPL-2.0 — \`elkjs\`)

Unmodified upstream source code for \`elkjs\` is publicly available at https://github.com/kieler/elkjs.

\`\`\`text
${eplText}
\`\`\`

## External tools and optional runtime downloads (not bundled)

These tools are **not** bundled or redistributed in nexus; users install them separately from their upstream projects:

- **Superpowers** (https://github.com/obra/superpowers, MIT) — separate agent plugin handling brainstorming,
  spec/plan authoring, and execution under \`/nexus:plan\`.
- **Node.js** (https://nodejs.org, MIT) — runtime prerequisite for the CLI, hooks, and local cockpit server.
- **Git** (https://git-scm.com, GPL-2.0) — prerequisite for branch isolation and build records.
- **Obsidian** (https://obsidian.md, proprietary) — optional viewer for the \`docs/\` vault (the Obsidian CLI is the
  only Obsidian dependency when using Obsidian features; the community plugins and theme below are not required for
  nexus to function). Running the optional \`nexus obsidian install\` helper downloads a curated set of
  community plugins and theme for human browsing of the knowledge graph (directly from their upstream GitHub releases,
  pinned in \`standard/obsidian/plugins.json\`):

| Plugin / Theme | Version | Upstream repository |
|---|---:|---|
${obsidianRows.join('\n')}

## Complete bundled runtime dependency inventory (${pkgs.length} packages)

| Package | Version | Licence | Copyright / Author |
|---|---:|---|---|
${allRows.join('\n')}
`;

  return out;
}

const outPath = join(ROOT, 'THIRD-PARTY-NOTICES.md');
writeFileSync(outPath, buildNotices(), 'utf8');
console.log('THIRD-PARTY-NOTICES.md updated');
