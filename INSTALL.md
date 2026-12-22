# Installing nexus

Setup instructions for Claude Code, Codex, and Antigravity. Pre-built packages ship directly in `northology/nexus`
under `plugins/`, so most users can install without Node build tools. Once installed, see [README.md](README.md) for
the full workflow overview.

## Prerequisites

| Requirement | Version | Check |
|---|---|---|
| **Node.js** (`node` on harness `PATH`) | 20+ (22.18+ to build from source) | `node --version` |
| **Git** | Any recent | `git --version` |
| **Harness** | Claude Code 2.1.288+, Codex CLI, or Antigravity | `claude --version`, `codex --version`, `agy --version` |
| **[Superpowers](https://github.com/obra/superpowers)** | 7.0.0, 7.0.1, or 7.0.2 | `nexus doctor superpowers` |
| **Web browser** | Any modern browser | For the local cockpit UI |

Obsidian is optional — `nexus init` creates an Obsidian-ready `docs/` vault with clean base settings, and the curated
Obsidian Graph Viewer plugin pack (`--with-obsidian-plugins` or `nexus obsidian install`) is strictly opt-in.

**Restart your harness after installing Node.js or editing `PATH`.** Hooks invoke `node` using the `PATH` inherited
when the harness starts.

### Install Superpowers

Install Superpowers in the same harness as nexus:

| Harness | Command |
|---|---|
| **Claude Code** | `/plugin install superpowers@claude-plugins-official` |
| **Codex** | `codex plugin marketplace add obra/superpowers` then `codex plugin add superpowers@superpowers-dev` |
| **Antigravity** | `agy plugin install https://github.com/obra/superpowers` |

In Codex, enable subagents in `~/.codex/config.toml` (or under `CODEX_HOME`) so Superpowers' spec check can run:

```toml
[features]
multi_agent = true
```

When multiple Superpowers versions are installed, `nexus doctor superpowers` checks only the newest one.

## Claude Code

If you prefer HTTPS over SSH for GitHub clones, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` in Claude Code's environment
first.

Claude Code uses a **two-plugin** split so non-Nexus repositories carry zero hooks and zero passive context:

1. **Install `nexus-install` once at user scope** (hookless, cockpit-free onboarding commands):

```text
/plugin marketplace add northology/nexus
/plugin install nexus-install@nexus
```

2. **Bootstrap any repo** with `/nexus-install:init` (new repo) or `/nexus-install:convert` (existing repo). Both
   enable project-scoped `nexus@nexus` inside `.claude/settings.json` automatically. Run `/reload-plugins` right
   afterward, then ask your agent to run `nexus doctor`.

3. **Joining an already-initialized repo (no `nexus-install` required):** When you open a repo that already enables
   `nexus@nexus` in `.claude/settings.json`, approve the project-scoped plugin prompt — or install directly with:

```text
/plugin install nexus@nexus --scope project
```

## Codex

Codex uses a single unified package (`plugins/nexus-codex/`) containing all onboarding and daily skills:

```text
codex plugin marketplace add northology/nexus
codex plugin add nexus@nexus
```

Start `codex`, open `/hooks`, and trust all three nexus hooks (prompt reminder, pre-write guard, and post-patch docs
check). Until trusted, the guard does not run. Invoke skills with `$nexus:<skill>` (for example, `$nexus:init`,
`$nexus:convert`, or `$nexus:plan`).

**Windows note:** If Codex's Windows sandbox fails setup, `workspace-write` sessions run read-only and `nexus init`
cannot write. Fix sandbox setup or use another sandbox mode for initialization.

## Antigravity

Antigravity uses a single unified package (`plugins/nexus-antigravity/`) containing all onboarding and daily skills.
Clone `northology/nexus` and install it:

```text
git clone https://github.com/northology/nexus.git
agy plugin install <clone>/plugins/nexus-antigravity
```

Antigravity copies the plugin into `~/.gemini/config/plugins/nexus/`. Start a fresh Antigravity session (or restart
the app) after installing so hooks bind cleanly, then invoke skills with `/nexus:<skill>`.

**Workspace-scoped install (e.g. T3 Code or isolated GUIs):** If Antigravity runs with an isolated config home and does
not load global plugins, copy `plugins/nexus-antigravity/` to `.agents/plugins/nexus/` and Superpowers to
`.agents/plugins/superpowers/` inside the repo, and add `.agents/plugins/` to `.gitignore`. Use real directory copies
(symlinks and junctions are skipped) and update them only between build phases, since the guard protects
`.agents/plugins/` while a build is active.

## 1-Screen Command Chooser

| Goal | Claude Code | Codex | Antigravity |
|---|---|---|---|
| Set up a new repository | `/nexus-install:init` | `$nexus:init` | `/nexus:init` |
| Onboard an existing repository | `/nexus-install:convert` | `$nexus:convert` | `/nexus:convert` |
| Create/calibrate `PRODUCT.md`, `DESIGN.md`, `SECURITY.md` | `/nexus-install:align` or `/nexus:align` | `$nexus:align` | `/nexus:align` |
| Draft a whole-initiative brief before planning | `/nexus:ideate` | `$nexus:ideate` | `/nexus:ideate` |
| Run the 5-Beat CWBS UI or live-data studio in `Design` space | `/nexus:design` | `$nexus:design` | `/nexus:design` |
| Stress-test an idea before starting a build | `/nexus:grill-me` | `$nexus:grill-me` | `/nexus:grill-me` |
| Plan, build, or resume a tracked feature | `/nexus:plan <build>` | `$nexus:plan <build>` | `/nexus:plan <build>` |
| Fold a finished build into `docs/` and land on `main` | `/nexus:decommission <build>` | `$nexus:decommission <build>` | `/nexus:decommission <build>` |
| Sync `docs/` notes after standalone work outside a build | `/nexus:adhoc` | `$nexus:adhoc` | `/nexus:adhoc` |
| Five-lens repo gardening (or `--report-only` audit) | `/nexus:maintain` | `$nexus:maintain` | `/nexus:maintain` |

## Team and PR workflow

- **Teammates cloning a Nexus repo:** Project-scoped `nexus@nexus` is already listed in `.claude/settings.json` (and
  rules are already generated in `.claude/rules/nexus/`, `.agents/rules/`, or `AGENTS.md`). Teammates only need
  `nexus-install` if they bootstrap brand-new repos.
- **Multi-harness teams:** Add a second harness to an initialized repo without touching `docs/_meta/` using
  `nexus init --add-harness <claude-code|codex|antigravity>`. Keep `.nexus/config.json` `"harnesses"` committed so
  `nexus docs generate` and decommission update every team harness together.
- **Branch-protected `main`:** During `/nexus:decommission <build>`, Step 6 supports a local-only PR handoff mode —
  instead of fast-forwarding `main`, the agent stops with the decommissioned branch cleanly committed so you can push
  and open a pull request through your normal review rules.
- **Offline CI (GitHub Actions):** Optional CI scaffolding uses the zero-dependency composite action in this
  repository (`northology/nexus/actions/docs-check@nexus--v<version>`), which runs the pre-built `docs-check.mjs`
  bundle directly with no `npm install` step.

## Verify the install

Restart your harness (or run `/reload-plugins` in Claude Code). Ask your agent to run `nexus doctor`, or invoke the
CLI directly via `node <plugin>/bin/nexus.mjs <command>` using your harness's installed plugin folder:

- **Claude Code:** `~/.claude/plugins/cache/nexus/nexus/<version>/` (and `nexus-install/<version>/`)
- **Codex:** `~/.codex/plugins/cache/nexus/nexus/<version>/`
- **Antigravity:** `~/.gemini/config/plugins/nexus/` (or `.agents/plugins/nexus/`)

| Command | Expected output |
|---|---|
| `nexus doctor` | Umbrella pass across Node, git, Superpowers anchors, plugin parity, wall, vault, and repo hygiene |
| `nexus doctor env` | Machine pre-flight check (Node 20+, git, Superpowers, Obsidian advisory, plugin version parity) |
| `nexus doctor guard` | Reports your harness, enforcement level, and `ok` for guard bundle and hook entry (or hookless on `nexus-install`) |
| `nexus doctor superpowers` | `All 18 anchors found.` |
| `nexus doctor docs` | Bundle runs, docs hook status, and vault registry class count + contract version |

## Updating

| Harness | Steps |
|---|---|
| **Claude Code** | `claude plugin marketplace update nexus`, update `nexus-install@nexus` and `nexus@nexus`, then `/reload-plugins` |
| **Codex** | `codex plugin marketplace upgrade nexus` (or rebuild from source), then remove and re-add `nexus@nexus` |
| **Antigravity** | Pull or rebuild, then re-run `agy plugin install <path>` (or refresh `.agents/plugins/nexus/` between phases) |

After upgrading, existing repos can pick up newer vault templates or managed charter blocks safely between builds with
`nexus docs upgrade --check` (and `nexus docs upgrade --sync-blocks` to refresh `<!-- nexus:start -->` blocks). Re-run
`nexus doctor` after upgrading nexus and `nexus doctor superpowers` after upgrading Superpowers.

## Uninstalling and ejecting

nexus stores everything in plain Git-committed Markdown and JSON, so leaving a repo carries zero lock-in:

1. **Uninstall the plugin from your harness:**
   - **Claude Code:** `/plugin uninstall nexus@nexus --scope project` (and optionally `/plugin uninstall nexus-install@nexus` at user scope).
   - **Codex:** `codex plugin remove nexus@nexus`.
   - **Antigravity:** `agy plugin uninstall nexus` (or remove `.agents/plugins/nexus/` if workspace-scoped).
2. **Optional repo cleanup (ejecting):**
   - Finish/decommission or abandon any open build **first** (so the cockpit is still running if you need to approve an
     `abandon-<build>` gate), and **then** run `nexus serve stop`.
   - Remove `.nexus/`, `.build/`, `.claude/rules/nexus/`, `.agents/rules/nexus-*.md`, `GEMINI.md` (if generated by
     nexus), optional `.githooks/pre-commit` (and `git config --unset core.hooksPath` if set by init),
     `.github/workflows/ci.yml` (if added by init), nexus lines in `.ignore`/`.gitignore`/`.gitattributes`, the
     `<!-- nexus:start --> ... <!-- nexus:end -->` block from `CLAUDE.md` / `AGENTS.md`, and the `nexus@nexus` /
     `extraKnownMarketplaces` entries in `.claude/settings.json`.
   - Keep `docs/` as-is — your architecture notes, Living Design Canon (`docs/design/`), decisions, issues, and build
     records remain ordinary readable Markdown, HTML, and JSON files with zero runtime dependency on nexus.

## Building from source (optional)

Pre-built packages are committed under `plugins/`, so building is only needed when developing or verifying
reproducibility. Requires Node.js 22.18+ and pnpm 11:

```bash
git clone https://github.com/northology/nexus.git
cd nexus
pnpm install
pnpm build
```

To test a local build in Claude Code without installing, launch `claude --plugin-dir <clone>/dist/nexus` (or
`dist/nexus-install`). To register your local clone as a marketplace serving rebuilt packages, copy all four `dist/*`
folders into `plugins/` and add `<clone>` as the marketplace:

```bash
node -e "for (const p of ['nexus', 'nexus-install', 'nexus-codex', 'nexus-antigravity']) require('fs').cpSync('dist/' + p, 'plugins/' + p, { recursive: true })"
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `node` not found or hooks fail | Install Node.js 20+ on the harness `PATH` and restart the harness. |
| Marketplace clone fails | Set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` if using HTTPS without an SSH key, or check your Git network access. |
| `pnpm install` blocks build script | Use pnpm 11 (which reads `pnpm-workspace.yaml`), or run `pnpm approve-builds` and allow `esbuild`. |
| `pnpm build` fails on `.ts` files | Dev/build scripts require Node.js 22.18+. |
| Guard fails to run | Run `nexus doctor guard` and rebuild or reinstall the plugin. |
| Protected writes succeed in Codex | Open `/hooks` in Codex and trust nexus's hooks. |
| `nexus doctor superpowers` fails | A Superpowers update changed a required prompt anchor; switch to a listed version (`7.0.0–7.0.2`) until nexus updates. |
| Cockpit port locked or won't open | Run `nexus serve stop`, then `nexus serve --open` and open the printed `localhost` URL. |
| Blank iframes over SSH tunnel / remote editor | Let the cockpit fall back to the same-origin sandboxed route, or pass `--asset-port <n>` if forwarding a second port. |

## Development setup

Requires Node.js 22.18+, pnpm 11, and Chromium (`pnpm exec playwright install chromium`) for end-to-end tests:

```bash
pnpm install
pnpm test        # unit and integration tests
pnpm typecheck   # TypeScript checks across root, cockpit, and e2e
pnpm e2e         # cockpit build + Playwright end-to-end and visual tests
pnpm build       # cockpit + all four packages in dist/
```
