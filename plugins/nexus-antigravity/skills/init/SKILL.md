---
name: init
description: "Set a repo up with nexus: environment pre-flight, docs/ vault, Obsidian base, multi-harness charters, and optional stack scaffolding. Start as /nexus:init from the repo root."
disable-model-invocation: true
argument-hint: "[repo root]; run from the root of a new repo (for existing repos with code/docs, use /nexus:convert)"
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Set a repo up with nexus

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
`nexus init` checks everything before writing and stops with nothing changed on any conflict.

0. Run `nexus doctor env` first and report any missing prerequisites (Node 20+, Git) or warnings (Superpowers,
   Obsidian advisory, plugin parity). Stop only on failing prerequisites.
1. Work from the repo root: the argument, or the current folder. If `docs/_meta/` already exists, offer to add a
   harness instead (`nexus init --add-harness <claude-code|codex|antigravity> --check`, then apply on approval) and
   stop without modifying `docs/_meta/`.
2. Run a concise two-part interview (one group at a time):
   - **Core:** repo components (lowercase hyphenated slugs; none for a single-part repo), starter tags, and which
     harnesses this repo uses (`claude-code`, `codex`, `antigravity`). Because `docs/_meta/tags.md` is a strict closed
     vocabulary walled during builds, recommend a tailored **6–10 tag orthogonal starter set** as the `(Recommended)`
     default (demoting `None` to an explicit opt-out): wayfinding (`start-here`), stack/platform tags inferred from
     chosen modules (`stack/typescript`, `stack/python`, `ci`, etc.), and cross-cutting engineering/domain concerns
     orthogonal to component names (e.g. `security`, `testing`, `deploy`, `data-model`, `design-system`, `auth`).
   - **Optional Repo Foundation Menu (all opt-in):**
     - `obsidianPack`: Obsidian Graph Viewer Pack (14 pinned plugins + Baseline theme; default is base settings only)
     - `pythonUv`: Python `uv` baseline (`pyproject.toml`, `src/`, `tests/`, Ruff & pytest config)
     - `nodePnpm`: Node/TypeScript `pnpm` 11 baseline (`package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `vitest.config.ts`)
     - `githubCi`: GitHub Actions CI workflow (pinned `northology/nexus/actions/docs-check@nexus--v<version>` + chosen stack jobs)
     - `license`: `FSL-1.1-ALv2`, `MIT`, `Apache-2.0`, or `proprietary`
     - `hygiene`: `.editorconfig` and/or `.githooks/pre-commit` secret check (`init` activates `git config core.hooksPath .githooks`)
3. Write `.nexus/init-answers.json` with `{ "answers": 1, "components": [...], "tags": [...], "harnesses": [...],
   "modules": { ... } }` (omit `modules` if none were chosen).
4. Run `nexus init --answers .nexus/init-answers.json --check` (adding `--with-obsidian-plugins` if `obsidianPack`
   was selected) and show the user the plan. Stop until they say go.
5. Run `nexus init --answers .nexus/init-answers.json` (with `--with-obsidian-plugins` if selected). If downloads fail
   offline, offer `nexus init --answers .nexus/init-answers.json --no-plugins` now and `nexus obsidian install` once
   online. If init stops on a conflict, show what it printed and stop: never edit around it.
6. Report the exact files written for an explicit initial commit. Never commit yourself. Then ask the user to start a fresh session (or restart Antigravity) so hooks bind cleanly, then run `nexus doctor` to verify the plugin and environment are healthy.
   Optional next step: run `/nexus:align` to scaffold `PRODUCT.md`, `DESIGN.md`, and/or `SECURITY.md` (or skip).
