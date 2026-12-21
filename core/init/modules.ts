import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nexusVersion } from '../version.ts';
import type { InitModules } from './answers.ts';

export interface ModuleOutput {
  creates: Map<string, string>;
  gitignoreLines: string[];
}

function slug(name: string): string {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'app';
}

function pyPackage(name: string): string {
  const s = slug(name).replace(/-/g, '_');
  return /^[a-z]/.test(s) ? s : `pkg_${s}`;
}

function pyprojectToml(repoName: string): string {
  const name = slug(repoName);
  const pkg = pyPackage(repoName);
  return `[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "${name}"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = []

[dependency-groups]
dev = [
  "pytest>=8.0",
  "ruff>=0.8",
]

[tool.hatch.build.targets.wheel]
packages = ["src/${pkg}"]

[tool.pytest.ini_options]
pythonpath = ["src", "."]
testpaths = ["tests"]

[tool.ruff]
line-length = 100
target-version = "py311"
`;
}

function packageJson(repoName: string): string {
  return `${JSON.stringify({
    name: slug(repoName),
    version: '0.1.0',
    private: true,
    type: 'module',
    engines: { node: '>=22' },
    scripts: {
      dev: 'echo "configure dev script"',
      build: 'echo "configure build script"',
      typecheck: 'tsc --noEmit',
      lint: 'oxlint',
      test: 'vitest run',
    },
    devDependencies: {
      oxlint: '^0.16.0',
      typescript: '^5.8.0',
      vitest: '^3.1.0',
    },
  }, null, 2)}\n`;
}

const VITEST_CONFIG = `import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: ['node_modules/**', 'dist/**', '.agents/**', '.build/**', '.scratch/**'],
  },
});
`;

const PNPM_WORKSPACE = `allowBuilds:
  esbuild: true
`;

const TSCONFIG_JSON = `${JSON.stringify({
  compilerOptions: {
    target: 'ES2023',
    module: 'NodeNext',
    moduleResolution: 'NodeNext',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  },
  include: ['src', 'tests'],
}, null, 2)}\n`;

function ciWorkflow(modules: InitModules): string {
  const tag = `nexus--v${nexusVersion()}`;
  const jobs: string[] = [
    `  docs-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: northology/nexus/actions/docs-check@${tag}`,
  ];
  if (modules.pythonUv) {
    jobs.push(`  python:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - run: uv sync --dev
      - run: uv run ruff check .
      - run: uv run pytest`);
  }
  if (modules.nodePnpm) {
    jobs.push(`  node:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 11
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: pnpm
      # Switch to \`pnpm install --frozen-lockfile\` once pnpm-lock.yaml is committed.
      - run: pnpm install
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm test`);
  }
  return `name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
${jobs.join('\n\n')}
`;
}

const EDITORCONFIG = `root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.py]
indent_size = 4
`;

const PRE_COMMIT_HOOK = `#!/usr/bin/env sh
set -eu

staged=$(git diff --cached --name-only --diff-filter=ACM)
[ -z "$staged" ] && exit 0

for f in $staged; do
  case "$f" in
    .env|.env.*)
      [ "$f" = ".env.example" ] && continue
      echo "pre-commit: refusing to commit env file $f" >&2
      exit 1
      ;;
  esac
done

if git diff --cached -U0 | grep -E '^\\+.*(BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|sk-[0-9A-Za-z]{20,})' >/dev/null 2>&1; then
  echo "pre-commit: staged diff looks like it contains a private key or API token" >&2
  exit 1
fi
`;

/** Optional repository foundation files and extra .gitignore lines for the selected init modules. */
export function moduleActions(
  standard: string,
  repoName: string,
  modules?: InitModules,
  opts: { owner?: string; year?: string } = {},
): ModuleOutput {
  const creates = new Map<string, string>();
  const gitignoreLines: string[] = [];
  if (!modules) return { creates, gitignoreLines };

  if (modules.pythonUv) {
    const pkg = pyPackage(repoName);
    creates.set('pyproject.toml', pyprojectToml(repoName));
    creates.set(`src/${pkg}/__init__.py`, '');
    creates.set('tests/.gitkeep', '');
    gitignoreLines.push('__pycache__/', '.venv/', '.pytest_cache/', '.ruff_cache/', '*.egg-info/', 'dist/');
  }

  if (modules.nodePnpm) {
    creates.set('package.json', packageJson(repoName));
    creates.set('pnpm-workspace.yaml', PNPM_WORKSPACE);
    creates.set('tsconfig.json', TSCONFIG_JSON);
    creates.set('vitest.config.ts', VITEST_CONFIG);
    creates.set('src/.gitkeep', '');
    creates.set('tests/.gitkeep', '');
    gitignoreLines.push('node_modules/', 'dist/', 'coverage/');
  }

  if (modules.githubCi) {
    creates.set('.github/workflows/ci.yml', ciWorkflow(modules));
  }

  if (modules.license) {
    const tpl = join(standard, 'licenses', `${modules.license}.txt`);
    if (existsSync(tpl)) {
      const year = opts.year ?? String(new Date().getUTCFullYear());
      const owner = opts.owner?.trim() || repoName;
      creates.set(
        'LICENSE',
        readFileSync(tpl, 'utf8')
          .replaceAll('<REPO>', repoName)
          .replaceAll('<YEAR>', year)
          .replaceAll('<OWNER>', owner),
      );
    }
  }

  const hygiene = modules.hygiene;
  const wantEditorconfig = hygiene === true || (typeof hygiene === 'object' && Boolean(hygiene.editorconfig));
  const wantPreCommit = hygiene === true || (typeof hygiene === 'object' && Boolean(hygiene.preCommit));
  if (wantEditorconfig) creates.set('.editorconfig', EDITORCONFIG);
  if (wantPreCommit) creates.set('.githooks/pre-commit', PRE_COMMIT_HOOK);

  return { creates, gitignoreLines: [...new Set(gitignoreLines)] };
}
