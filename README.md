# nexus

An end-to-end project management suite, browser review cockpit, and self-maintaining knowledge graph for AI-assisted
repositories — built for Claude Code, Codex, and Antigravity.

This repository is the **nexus plugin marketplace** holding pre-built releases for each harness:
`plugins/nexus/` (Claude Code), `plugins/nexus-codex/` (Codex), and `plugins/nexus-antigravity/` (Antigravity).

## Why nexus

AI coding sessions lose context fast: architecture decisions vanish into scrollback, documentation goes stale right
after shipping, and agents drift across standing rules.

nexus turns a repository into a structured, self-maintaining workspace:

- **End-to-end build management:** Features run as branch-isolated, multi-phase builds tracked in `.build/<build>/`
  with a live local cockpit (`Gate`, `Plan`, `Phases`, `Logs`, `Concepts`, `Documents`, `Repo`). You steer through
  explicit browser gates and visual concept rounds instead of digging through chat transcripts.
- **A self-maintaining knowledge graph (`docs/`):** On decommission, lasting rules, curated decisions, open issues, and
  build records fold automatically into a typed Markdown/Obsidian vault. Component hubs (`docs/dev/context/`) and
  harness rule files regenerate from one source of truth, `/nexus:adhoc` keeps notes fresh after standalone work, and
  `/nexus:audit` verifies docs and rules directly against live code.
- **Enforced guardrails & full auditability:** A pre-write guard protects standing rules and build records while a
  build is active, so agreements only change through explicit gate approval. Every decision, guardrail, and record
  lives in plain Git-committed Markdown and JSON with zero external SaaS or telemetry.

## How a project stays coherent

1. **Initialize once (`/nexus:init`):** Defines your repo's components and tags, creates the typed `docs/` vault and
   navigation hubs, and wires nexus into the repo.
2. **Build through gates (`/nexus:plan <build>`):** Opens a phase branch and local cockpit (`http://localhost:4410`),
   moving cleanly through **Guardrails → Scope → Spec → Plan → Finish** with optional visual **Concept** rounds. Any
   new session picks up right where the last one stopped via `nexus phase status`.
3. **Fold knowledge back in (`/nexus:decommission <build>`):** Promotes chosen guardrails to permanent repo rules,
   logs decisions of note and open issues in `docs/governance/`, archives build specs/plans/notes, removes
   `.build/<build>/`, and lands the build on `main`.
4. **Maintain between builds (`/nexus:adhoc` and `/nexus:audit`):** Syncs vault notes touched by ad-hoc changes, audits
   notes/issues/rules against current code, and regenerates component hubs and harness rules via `nexus docs generate`.

## Skills and commands

Use `/nexus:<skill>` in Claude Code and Antigravity, or `$nexus:<skill>` in Codex:

| Skill | When to use it |
|---|---|
| `/nexus:init` | Set up the `docs/` vault, component hubs, and nexus config once per repo |
| `/nexus:plan <build> [phase]` | Start, resume, or continue a multi-phase build through all five gates |
| `/nexus:decommission <build>` | Roll a finished build's lasting rules, decisions, issues, and report into `docs/` and land on `main` |
| `/nexus:adhoc` | Update affected vault notes and monthly change logs after standalone edits outside a build |
| `/nexus:audit` | Read-only verification of vault notes, open issues, and active rules against live code |
| `/nexus:grill-me` | Stress-test a plan or architecture choice before locking it in |

Key CLI commands (invoked by the agent or via `node <plugin>/bin/nexus.mjs <command>`):

| Command | Purpose |
|---|---|
| `nexus serve --open` | Launch and open the local browser cockpit |
| `nexus builds` / `nexus phase status` | List active builds or inspect open gates and the next step to resume |
| `nexus plan` | Show the active phase's implementation plan and task progress |
| `nexus governance list` | List active standing rules, accepted guardrails, and recorded governance items |
| `nexus review list` | List Repo-view reviews of repo rules, memory, and instruction files |
| `nexus docs generate` / `nexus docs check` | Rebuild component hubs and harness rules; validate vault schemas and links |
| `nexus docs touched` / `nexus docs audit` | Find notes affected by recent code edits, or audit vault accuracy against code |
| `nexus docs upgrade` | Upgrade an older repo vault schema in place (add-only) |
| `nexus check` | Validate every file in `.build/` against its schema |

Commit `.build/` with your work — nexus never pushes automatically. Full workflow guides and command references live in
the cockpit's **Guidance** tab ([`plugins/nexus/reference/guide/`](plugins/nexus/reference/guide/)).

## Requirements

| Requirement | Notes |
|---|---|
| **Supported harness** | Claude Code (2.1.288+), Codex CLI, or Antigravity |
| **Node.js 20+** | Available as `node` on the harness `PATH` |
| **Git** | Any recent version (each phase runs on its own branch with `.build/` committed) |
| **[Superpowers](https://github.com/obra/superpowers)** | Handles brainstorming, specs, plans, and execution under `/nexus:plan` |

Built and tested primarily on Windows; macOS and Linux paths are supported. Obsidian is optional.

## Install

### Claude Code

If you prefer HTTPS over SSH for GitHub clones, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` in Claude Code's environment
first.

```text
/plugin install superpowers@claude-plugins-official
/plugin marketplace add northology/nexus
```

Then, inside each repo where you want nexus, install at **project scope** (or run
`claude plugin install nexus@nexus --scope project`):

```text
/plugin install nexus@nexus
```

Run `/reload-plugins` (or restart Claude Code), then ask your agent to run `nexus doctor guard`.

### Codex

```text
codex plugin marketplace add northology/nexus
codex plugin add nexus@nexus
codex plugin marketplace add obra/superpowers
codex plugin add superpowers@superpowers-dev
```

Open `/hooks` inside `codex` and trust all three nexus hooks (the guard does not run until trusted). Add
`multi_agent = true` under `[features]` in `~/.codex/config.toml` so Superpowers' spec check can run. Invoke skills as
`$nexus:init`, `$nexus:plan`, `$nexus:adhoc`, `$nexus:audit`, and `$nexus:decommission`.

### Antigravity

Clone this repository and install the Antigravity package and Superpowers:

```text
git clone https://github.com/northology/nexus.git
agy plugin install <clone>/plugins/nexus-antigravity
agy plugin install https://github.com/obra/superpowers
```

Invoke skills as `/nexus:init`, `/nexus:plan`, `/nexus:adhoc`, `/nexus:audit`, and `/nexus:decommission`.

**Workspace-scoped install (e.g. T3 Code or isolated GUIs):** Copy `plugins/nexus-antigravity/` to
`.agents/plugins/nexus/` and Superpowers to `.agents/plugins/superpowers/` inside the repo (real copies, not
symlinks), and add `.agents/plugins/` to `.gitignore`. Update between build phases, since the guard protects
`.agents/plugins/` while a build is active.

## Updating

- **Claude Code:** `claude plugin marketplace update nexus`, `claude plugin update nexus@nexus`, then `/reload-plugins`
  (or enable auto-update under `/plugin → Marketplaces → nexus`).
- **Codex:** `codex plugin marketplace upgrade nexus`, then remove and re-add `nexus@nexus`.
- **Antigravity:** Pull your clone and re-run `agy plugin install <clone>/plugins/nexus-antigravity`.

Active builds carry across updates. Run `nexus doctor guard` after updating nexus and `nexus doctor superpowers` after
updating Superpowers. See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Health checks and troubleshooting

Ask your agent to run these checks, or invoke the CLI directly via `node <plugin>/bin/nexus.mjs <command>` using your
installed plugin folder (`~/.claude/plugins/cache/nexus/nexus/<version>/`,
`~/.codex/plugins/cache/nexus/nexus/<version>/`, or `~/.gemini/config/plugins/nexus/`):

| Check | Purpose |
|---|---|
| `nexus doctor guard` | Confirms the guard loads, hook runs, and reports harness enforcement strength |
| `nexus doctor superpowers` | Verifies every Superpowers prompt anchor nexus relies on |
| `nexus doctor docs` | Verifies the docs-check bundle and vault registry |
| `nexus check` | Validates build files against their schemas |

| Symptom | Fix |
|---|---|
| Marketplace clone/update fails | Set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` if using HTTPS without an SSH key, or check your Git network access. |
| Agent write refused by guard | Expected while a build is active. Standing rules need an approved gate permit; build records change only via nexus and the cockpit. You can always edit files directly yourself. |
| "The guard couldn't run" | Run `nexus doctor guard`, then reinstall the plugin. |
| Cockpit can't reach server | Restart `nexus serve --open`; the page reconnects automatically. |
| Specs/plans blocked in `docs/superpowers/` | Active build docs belong in `.build/<build>/documents/`. Run `nexus doctor superpowers`. |

See [`plugins/nexus/README.md`](plugins/nexus/README.md) for optional `.nexus/config.json` settings.

## Harness caveats

- **Codex guard & `AGENTS.md` cap:** Codex hooks run only once trusted in `/hooks` and fail open on hook errors or
  timeouts. Codex also reads at most 32 KiB of `AGENTS.md` (`nexus docs generate` warns if rules exceed that limit).
- **Codex on Windows:** If Codex's sandbox setup fails, `workspace-write` runs read-only and blocks `nexus init`; fix
  the sandbox or use another mode for initialization.
- **Antigravity:** Hooks fail open on error/timeout, there is no automatic post-write docs check (run
  `nexus docs check` manually), and one-shot `agy -p` runs terminate background tasks on exit (start `nexus serve` in a
  separate terminal when working that way).

## Uninstall

```text
claude plugin uninstall nexus@nexus --scope project
```

To remove the marketplace and uninstall everywhere, run `claude plugin marketplace remove nexus`. Existing `.build/`
and `docs/` folders are left untouched.

## Feedback & License

Open an issue in this repository with what you ran, what happened, and (for build issues) the output of
`nexus phase status` and `nexus check`.

All rights reserved; free to install and use for your own work. See [LICENSE](LICENSE).
