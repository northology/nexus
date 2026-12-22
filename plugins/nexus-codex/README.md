<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/northology/nexus/main/assets/nexus-banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/northology/nexus/main/assets/nexus-banner-light.svg">
  <img alt="nexus" src="https://raw.githubusercontent.com/northology/nexus/main/assets/nexus-banner-light.svg" width="420">
</picture>

# nexus

An end-to-end project management suite, browser review cockpit, design studio, and self-maintaining knowledge graph for
AI-assisted repositories — built for Claude Code, Codex, and Antigravity.

## Why nexus

AI coding sessions lose continuity fast: architectural decisions disappear into chat scrollback, documentation goes
stale the week after shipping, and agents drift across standing rules or re-litigate settled design choices.

nexus closes that loop inside the repository itself:

- **Three-space browser cockpit (`Build | Repo | Design`):** Steer multi-phase builds through explicit browser gates
  (`Gate`, `Plan`, `Phases`, `Logs`, `Documents`), inspect standing rules and stage permit-free Repo Change Queue
  adjustments (`Repo`), and run a unified **Design** studio combining active-build concept rounds (`This build`) with
  stage-aware mixed-media standalone studies (`Standalone`: native rasters & HTML across `Single | Side by side |
  Swipe | Light × Dark | Matrix | Sheet`, `PlatesTray`, scroll-anchored visual pins, craft telemetry, 7-tab read-only
  **Living Canon Workbench** with W3C DTCG 2025.10 tokens & WCAG 2.1 contrast matrix, and Target-vs-Live verification
  with a read-only graphite Critic ledger) — responsive from `375px` portrait mobile to `1440p` monitors with a
  collapsible left rail (`[`).
- **A self-maintaining knowledge graph (`docs/`):** Finished builds automatically fold lasting rules, curated
  decisions, open issues, and build records into a typed Markdown/Obsidian vault (contract 4) in one atomic commit.
  Component navigation hubs (`docs/dev/context/`, including `shared.md`) and harness-specific rule files regenerate
  from one source of truth, so every new agent session — and every human teammate — starts oriented.
- **Enforced guardrails & full auditability:** A pre-write wall protects standing rules (including `.nexus/config.json`
  `staticRules` such as `PRODUCT.md`, `DESIGN.md`, and `SECURITY.md`), build records, and gate answers while a build is
  active. Every decision, guardrail, and record lives in plain Git-committed Markdown and JSON with zero external SaaS
  or telemetry.

## Development process and self-maintaining graph

Every piece of work follows one continuous lifecycle that keeps code, design canon, decisions, and navigation in sync:

1. **Onboard a repo (`/nexus-install:init`, `/nexus-install:convert`, `/nexus-install:align`):** On a new repo, run
   `/nexus-install:init` (or `/nexus:init` on Antigravity / `$nexus:init` on Codex) for modular Core + Optional Menu
   scaffolding (`docs/` vault, base Obsidian config, multi-harness charters, optional Obsidian viewer pack, stack,
   licence, and offline GitHub CI). On an existing repo, `/nexus-install:convert` mines legacy docs against live code
   and seeds a verified vault. `/nexus-install:align` optionally creates living `PRODUCT.md`, `DESIGN.md` (with managed
   `nexus design cover` indexing into `docs/design/`), and `SECURITY.md` baselines walled via `staticRules`.
2. **Frame and explore before committing (`/nexus:ideate`, `/nexus:design`, `/nexus:grill-me`):** Use `/nexus:ideate`
   to draft a whole-initiative brief in `.scratch/ideation/` that seeds `phases.json` and travels in
   `documents/briefs/`. Use `/nexus:design` for the 5-Beat Creative Work Breakdown Structure (CWBS) across Track A UI
   and Track B live-data visualisation studies (`Frame & Anti-Rut` without boilerplate `DESIGN.md` → `Divergent World
   Shotgun` → `Separated Plates + Living Primitive Kit + Structural Proof` → `Target-vs-Live Kitchen Pass` → `Distill &
   Evolve Living Canon`), reviewed directly in the Cockpit `Design` space with scroll-anchored visual pins.
3. **Plan and build in phases (`/nexus:plan <build> [phase]`):** Creates a phase branch and `.build/<build>/`
   workspace, launches or reuses the local cockpit (`http://127.0.0.1:4410`), and drives each phase through five
   browser gates: **Guardrails → Scope → Spec → Plan → Finish** (with visual **Concept** rounds in `Design › This
   build`, Beat 4 `nexus design verify` + fresh unanchored Critic checkpoints when a design target exists, and
   cockpit-authorised **Pause** / **Abandon** escape hatches). Any fresh session resumes via `nexus phase status`.
4. **Roll knowledge into the repo (`/nexus:decommission <build>`):** Once a build's final phase closes, one grouped
   decommission gate promotes chosen guardrails into permanent repo rules, promotes approved Living Design Canon updates
   (`canon-update` into `docs/design/`), closes resolved earlier-build issues, supersedes replaced decisions, applies
   queued Repo adjustments, archives briefs/specs/plans/audits/reports, removes `.build/<build>/`, and lands on `main`
   (or prepares a local branch for a protected-`main` PR).
5. **Keep the graph alive between builds (`/nexus:adhoc` and `/nexus:maintain`):** `/nexus:adhoc` syncs vault notes
   and monthly change entries after standalone fixes. `/nexus:maintain` runs a five-lens gardening pass across notes,
   open issues, active decisions, rules, alignment docs, and idle queued changes, opening a permit-free Maintenance
   gate in the cockpit's Repo view (or writing a read-only `--report-only` snapshot under `.scratch/audits/`).

Whenever rules or notes change, `nexus docs generate` rebuilds component hubs (`docs/dev/context/`) and compiles
standing rules for every harness declared in `.nexus/config.json` `harnesses` (`.claude/rules/nexus/`,
`.agents/rules/nexus-*.md`, and Codex's `AGENTS.md` rules slot) from one source.

## Command chooser

| Where you are | Run |
|---|---|
| Starting a brand-new repository | `/nexus-install:init` *(Antigravity: `/nexus:init`, Codex: `$nexus:init`)* |
| Onboarding an existing repository with code or legacy docs | `/nexus-install:convert` *(Antigravity: `/nexus:convert`, Codex: `$nexus:convert`)* |
| Creating or calibrating `PRODUCT.md`, `DESIGN.md`, `SECURITY.md` | `/nexus-install:align` or `/nexus:align` *(Codex: `$nexus:align`)* |
| Shaping a multi-phase initiative before creating a branch | `/nexus:ideate [topic]` |
| Exploring UI layouts or live-data charts in the `Design` space | `/nexus:design [ui\|viz] [topic]` |
| Stress-testing an idea or architecture before planning | `/nexus:grill-me` |
| Starting, resuming, or adding a phase to a tracked build | `/nexus:plan <build> [phase]` |
| Folding a finished build into `docs/` and landing on `main` | `/nexus:decommission <build>` |
| Syncing `docs/` notes after a quick fix outside a build | `/nexus:adhoc` |
| Running a five-lens repo hygiene pass (or `--report-only` audit) | `/nexus:maintain [--report-only]` |

## Skills and commands

Invoke skills as `/nexus-install:<skill>` (Claude Code user-scope installer) and `/nexus:<skill>` (Claude Code project
scope and Antigravity), or `$nexus:<skill>` in Codex. Passive `nexus` loads workflow context automatically;
`ui-craft` and `dataviz-craft` are compact agent-callable craft lenses invoked during implementation.

| Skill | Package (Claude Code) | When to use it |
|---|---|---|
| `/nexus-install:init` *(Antigravity: `/nexus:init`, Codex: `$nexus:init`)* | `nexus-install` | Initialize a new repo's `docs/` vault, Obsidian config, charters, and optional modules |
| `/nexus-install:convert` *(Antigravity: `/nexus:convert`, Codex: `$nexus:convert`)* | `nexus-install` | Scan, scaffold, and seed a verified `docs/` vault for an existing repository |
| `/nexus-install:align` / `/nexus:align` *(Codex: `$nexus:align`)* | `nexus-install` + `nexus` | Interview-guided bootstrap or calibration for `PRODUCT.md`, `DESIGN.md`, and `SECURITY.md` |
| `/nexus:ideate` | `nexus` | Draft a whole-initiative brief in `.scratch/ideation/` before starting `/nexus:plan` |
| `/nexus:design` | `nexus` | Run the 5-Beat CWBS Track A UI or Track B live-data studio (plates, kit, pins, target-vs-live verify) |
| `/nexus:plan <build> [phase]` | `nexus` | Start, resume, or add a phase to a tracked build through all five gates |
| `/nexus:decommission <build>` | `nexus` | Fold a finished build's rules, decisions, issues, and archive into `docs/` and land on `main` |
| `/nexus:adhoc` | `nexus` | Sync affected vault notes and change logs after standalone work outside a build |
| `/nexus:maintain` | `nexus` | Five-lens repo gardener opening a permit-free Maintenance gate (`--report-only` supported) |
| `/nexus:grill-me` (`grill-me`) | `nexus` | Stress-test a design, plan, or architecture decision before committing to it |
| `ui-craft` / `dataviz-craft` | `nexus` | Agent-callable craft lenses preserving visual and chart rigour during builds |
| `nexus` | `nexus` | Passive workflow context (build state, gates, guardrails, and wall discipline) |

Common CLI commands (run by the agent or directly via `node <plugin>/bin/nexus.mjs <command>`):

| Command | Purpose |
|---|---|
| `nexus serve --open` | Start or reuse the local cockpit (`127.0.0.1:4410`, recorded in `.nexus/server.json`; `--asset-port <n>` pins assets) |
| `nexus serve stop` | Stop the live cockpit recorded for this checkout and remove `.nexus/server.json` |
| `nexus builds` / `nexus phase status` | List checkout builds or inspect current gates and the exact `Next:` step to resume |
| `nexus plan` | Print the active phase's task plan and completion progress |
| `nexus pause` / `nexus resume` / `nexus abandon` | Cockpit-authorised mid-build pause, resume (replay-proof), or clean abandon without vault writes |
| `nexus governance list` | Inventory standing instructions, rules, accepted guardrails, and recorded governance items |
| `nexus queue list` / `nexus queue clear` | Inspect active/idle Repo Change Queue items or clear idle `.nexus/change-queue.json` |
| `nexus review list` | List Repo-view reviews and Maintenance gates |
| `nexus convert scan` / `nexus convert sanitize` | Pre-flight scan an existing repo or sanitize legacy Markdown frontmatter for archival |
| `nexus design cover` | Sync root `DESIGN.md`'s managed cover/index block from `docs/design/` Living Canon (`--check` supported) |
| `nexus design verify` | Deterministically verify `visual-evidence.json` SHA-256 hashes, checks, and sibling `critic.json` (`--json`) |
| `nexus docs generate` | Rebuild component hubs (`docs/dev/context/`) and rule files for all configured harnesses |
| `nexus docs check` | Validate vault note schemas, links, views, and generated-file freshness |
| `nexus docs touched` | List vault notes whose backing source paths changed since the last change entry |
| `nexus docs maintain` | Gather five-lens repo hygiene across notes, issues, decisions, rules, alignment docs, and queue |
| `nexus docs upgrade` | Upgrade an older vault schema (`--sync-blocks` refreshes managed `<!-- nexus:start -->` blocks) |
| `nexus doctor` / `nexus doctor env` | Run umbrella environment, wall, Superpowers, vault, and repo hygiene checks (`--json` supported) |
| `nexus check` | Validate every file in `.build/` against its JSON Schema |

Full command syntax, diagrams, and glossary live in the cockpit's **Guidance** tab (`reference/guide/`).

## Requirements

| Requirement | Notes |
|---|---|
| **Supported harness** | Claude Code (2.1.288+), Codex CLI, or Antigravity |
| **Node.js 20+** | Available as `node` on the harness `PATH` (`22.18+` to build from source) |
| **Git** | Each phase runs on its own branch with `.build/` committed |
| **[Superpowers](https://github.com/obra/superpowers)** | `7.0.0`, `7.0.1`, or `7.0.2` — handles brainstorming, specs, plans, and execution under `/nexus:plan` |

Built and tested primarily on Windows; macOS and Linux paths are supported. Obsidian is optional.

## Install

Pre-built packages ship directly in this repository (`plugins/`), so most users can install without building from
source. See [INSTALL.md](https://github.com/northology/nexus/blob/main/INSTALL.md) for Codex, Antigravity, workspace-scoped installs, Team/PR workflow, uninstalling,
and building from source.

**Claude Code (recommended two-plugin setup):**

Install the hookless onboarding plugin once at **user scope** (zero passive context or hooks on non-Nexus repos):

```text
/plugin install superpowers@claude-plugins-official
/plugin marketplace add northology/nexus
/plugin install nexus-install@nexus
```

Then run `/nexus-install:init` (new repo) or `/nexus-install:convert` (existing repo) inside any project — it enables
project-scoped `nexus@nexus` in `.claude/settings.json` automatically. Run `/reload-plugins`, then ask your agent to
run `nexus doctor`. (When joining an already-initialized repo, approve project-scoped `nexus@nexus` directly.)

## Harnesses

One source builds four packages across three harnesses: Claude Code ships hookless user-level `plugins/nexus-install/`
beside project-scoped `plugins/nexus/`, while Codex (`plugins/nexus-codex/`) and Antigravity
(`plugins/nexus-antigravity/`) stay single unified packages. All harnesses share the same cockpit, gates, vault, and
CLI; install steps, skill prefixes, and guard enforcement differ:

| Harness | Package | Skills | Guard enforcement |
|---|---|---|---|
| **Claude Code** | `plugins/nexus/` (+ `plugins/nexus-install/`) | `/nexus:<skill>` (+ `/nexus-install:<skill>`) | Strongest. `PreToolUse` hook blocks writes if the guard fails during an active build. |
| **Codex** | `plugins/nexus-codex/` | `$nexus:<skill>` | Guardrail only (`PreToolUse` runs after trusting hooks in `/hooks`; fails open on error or timeout). |
| **Antigravity** | `plugins/nexus-antigravity/` | `/nexus:<skill>` | `PreToolUse` explicit deny (fails open on hook error/timeout); no automatic post-write docs check. |

Key harness notes:

- **Codex:** Trust nexus's three hooks in `/hooks` and set `multi_agent = true` under `[features]` in `config.toml`.
  Codex reads at most 32 KiB of `AGENTS.md`; `nexus docs generate` warns if your generated rules exceed that cap.
- **Antigravity:** Run `nexus docs check` manually after editing vault notes. One-shot `agy -p` runs terminate
  background tasks on exit, so start the cockpit in a separate terminal (`nexus serve`) when working that way.
- **Multi-harness repos:** Initialize from any harness, then run `nexus init --add-harness <harness>` to join another
  harness without touching `docs/_meta/`. `nexus docs generate` updates every harness listed in `.nexus/config.json`.

**What the wall is not:** The PreToolUse wall (`bin/guard.mjs`) is an agent-behaviour guardrail, not an OS sandbox. It
blocks direct tool edits and common shell writes during active builds, while indirect script writes, MCP file tools,
and Codex/Antigravity hook failures are known limits documented in [reference/superpowers.md](reference/superpowers.md)
and [SECURITY.md](https://github.com/northology/nexus/blob/main/SECURITY.md).

## Set up a repo

Run `/nexus-install:init` (Antigravity: `/nexus:init`, Codex: `$nexus:init`) once on a new repo, or
`/nexus-install:convert` on an existing codebase. Commit `.build/` with your work — nexus never pushes for you. For
zero-dependency CI in GitHub Actions, `actions/docs-check/action.yml` runs the pre-built `docs-check.mjs` bundle with
no `npm install` step.

Optional `.nexus/config.json` (set up before starting a build, since the guard protects it while active):

```json
{
  "harnesses": ["claude-code", "antigravity"],
  "staticRules": ["CLAUDE.md", "PRODUCT.md", "DESIGN.md"],
  "protect": ["docs/decisions/**", "~/.config/tool/settings.json"],
  "auditIgnore": ["generated/**", "*.snap"],
  "designReferences": ["docs/design/tokens.md"],
  "designCanon": {
    "kit": "docs/design/kit/kit.html",
    "tokens": "docs/design/tokens.json",
    "plates": "docs/design/plates"
  }
}
```

- `harnesses`: harnesses whose rule files `nexus docs generate` and decommission keep in sync.
- `staticRules`: standing rule and alignment files shown in the cockpit and automatically walled during active builds.
- `protect`: extra repo-relative globs, `~/` paths, or absolute paths guarded during an active build.
- `auditIgnore`: extra repo-relative globs skipped by `nexus docs maintain` uncovered-file checks.
- `designReferences`: optional repo-relative design reference docs loaded by `/nexus:design`, `ui-craft`, and
  `dataviz-craft`.
- `designCanon`: optional repo-relative overrides for Living Canon `kit`, DTCG `tokens`, and `plates` (when omitted,
  nexus discovers `docs/design/` automatically).

## Health checks and troubleshooting

| Command | Purpose |
|---|---|
| `nexus doctor` | Umbrella check: Node, git, Superpowers anchors, Obsidian advisory, plugin parity, wall, vault, and repo hygiene |
| `nexus doctor env` | Pre-flight environment check before initializing a repo |
| `nexus doctor guard` | Confirms the guard bundle loads, the hook runs, and reports harness enforcement strength |
| `nexus doctor superpowers` | Verifies every Superpowers 7.0.0–7.0.2 prompt anchor nexus relies on |
| `nexus doctor docs` | Verifies the docs-check bundle and vault registry |
| `nexus check` | Validates every build file against its JSON Schema |

| Symptom | Fix |
|---|---|
| Write refused by the guard | Expected while a build is active. Standing rules (including `staticRules`) require an approved permit gate (30-minute window); build records and gate answers change only via nexus and the cockpit. You can always edit files directly yourself. |
| Need to pause or abandon mid-build | Ask the agent to open a `pause-<phase>-<n>` or `abandon-<build>` approve gate in the cockpit, then run `nexus pause` or `nexus abandon`. |
| "The guard couldn't run" | Run `nexus doctor guard`, then reinstall or rebuild the plugin. |
| Cockpit can't reach server or port is locked | Run `nexus serve stop` then `nexus serve --open`; the browser reconnects automatically. |
| Concept or Design iframe blank over SSH tunnel / remote editor | The cockpit automatically falls back to a sandboxed same-origin route; pass `--asset-port <n>` if forwarding a second port for live relative data fetches. |
| `5 Verify` shows `Stale hash` or blank `Live server` | Source files changed after capture — recapture renders and update `visual-evidence.json`, then confirm with `nexus design verify <slug>`. If `Live server` is blank, the dev server's `X-Frame-Options`/CSP blocked framing: use `Open raw` or captured renders. |
| Problems banner in cockpit | Run `nexus check` to list schema errors by file. |
| Specs/plans blocked in `docs/superpowers/` | Active build docs belong in `.build/<build>/documents/`. Run `nexus doctor superpowers`. |
| `/nexus:plan` won't resume | Clean or commit your working tree first, then re-run `/nexus:plan <build>`. |

## Development

| Folder | Contents |
|---|---|
| `core/` | Build model, schemas, gates, logs, guardrails, lifecycle, design/convert loaders, vault graph engine, and guard checks |
| `hooks/` | Per-prompt reminder hook, pre-write guard loader, and harness adapters |
| `server/` | Dependency-free local Node server, SSE watchers, and standalone asset server for the cockpit |
| `cockpit/` | React + Vite three-space cockpit UI (`Build | Repo | Design`) |
| `scripts/` | CLI entry points, command table, hook loader, and doc/notice generators |
| `skills/` | Skills: `nexus`, `/nexus:init`, `/nexus:align`, `/nexus:convert`, `/nexus:ideate`, `/nexus:design`, `ui-craft`, `dataviz-craft`, `/nexus:plan`, `/nexus:adhoc`, `/nexus:maintain`, `/nexus:decommission`, and `grill-me` |
| `standard/` | Baseline `docs/` vault schema (contract 4), templates, Obsidian `base/` + `pack/`, and alignment templates |
| `actions/` | Zero-dependency composite GitHub Action (`actions/docs-check/action.yml`) |
| `reference/` | Agent references, five distilled design cards (`reference/design/`), and cockpit **Guidance** (`reference/guide/`) |
| `schemas/` | JSON Schemas for build, config, queue, gate, design-feedback, visual-evidence, and design-critic files |
| `tests/` | Vitest unit/integration suites and Playwright end-to-end and visual tests |

Requires Node.js 22.18+ and pnpm 11 for development:

| Command | Action |
|---|---|
| `pnpm test` | Run Vitest suites |
| `pnpm e2e` | Build cockpit and run Playwright end-to-end and visual checks |
| `pnpm typecheck` | Type-check root, cockpit, and e2e TypeScript projects |
| `pnpm build` | Build cockpit and all four packages (`nexus`, `nexus-install`, `nexus-codex`, `nexus-antigravity`) into `dist/` |
| `pnpm guide` | Regenerate `reference/guide/commands.md` from `scripts/commands.ts` |
| `pnpm contracts` | Regenerate `reference/contracts.md` from `schemas/` |
| `pnpm notices` | Regenerate `THIRD-PARTY-NOTICES.md` from bundled runtime dependencies |

## License and contributing

nexus is Fair Source software licensed under **[FSL-1.1-ALv2](LICENSE)** (Functional Source License, Version 1.1,
Apache 2.0 Future License): free to use, fork, and customize for personal, public-sector, and commercial internal work,
while restricting competing commercial products or hosted services. Each release automatically converts to Apache
License 2.0 two years after publication.

Third-party licences, bundled font notices (OFL-1.1), and acknowledgements live in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md)
for guidelines and contributor terms.
