# Commands

Every nexus command runs as `node <plugin folder>/bin/nexus.mjs <command>`, written `nexus <command>` on this page.
Most of the time the agent runs them for you as a build moves along; the ones you're likeliest to type yourself are
`builds`, `phase status`, `serve` and the `doctor` checks. `nexus --help` prints the short list.

## Not typed in a terminal

- **`/nexus-install:init`** *(or `/nexus:init` / `$nexus:init`)* sets a new repo up once: its `docs/` vault, base
  Obsidian settings, multi-harness charters, optional modules, and `nexus@nexus` enabled in `.claude/settings.json`.
- **`/nexus-install:convert`** *(or `/nexus:convert` / `$nexus:convert`)* scans an existing repo, scaffolds nexus, and
  guides a cockpit-gated conversion build to seed a verified `docs/` vault from live code.
- **`/nexus-install:align`** *(or `/nexus:align` / `$nexus:align`)* runs focused interviews to create or calibrate
  living `PRODUCT.md`, `DESIGN.md` (with managed `nexus design cover` indexing into `docs/design/`), and `SECURITY.md`
  baselines walled via `staticRules`.
- **`/nexus:ideate [topic]`** drafts a whole-initiative brief in `.scratch/ideation/` to seed `phases.json` and travel
  in `documents/briefs/` before `/nexus:plan` starts.
- **`/nexus:design [ui|viz] [topic]`** runs the 5-Beat CWBS studio across Track A UI and Track B live-data studies
  under `.scratch/design/` (mixed-media rasters & HTML, `PlatesTray`, Living Primitive Kit + DTCG tokens,
  scroll-anchored visual pins, Target-vs-Live `nexus design verify`, and fresh unanchored Critic reviews) in the
  Cockpit `Design` space. Agent-callable `ui-craft` and `dataviz-craft` lenses carry those standards into
  implementation.
- **`/nexus:plan <build> [phase]`** is a slash command you type in the agent's chat. It starts a build, or picks an
  existing one back up, and walks it through planning: guardrails, brainstorm and scope, spec, plan, execution and
  finish, with a gate for you at each step.
- **`/nexus:decommission <build>`** is a slash command too. Once a build's last phase is closed, the agent drafts
  the build's final report and opens one grouped gate on it: you mark which guardrails become repo rules, approve any
  earlier-build closures, supersessions, queued repo changes or Living Design Canon (`canon-update`) promotions, or
  approve the report when there are no rows. Then everything lands in the repo's `docs/` in one commit.
- **`/nexus:adhoc`** brings the `docs/` vault up to date after work done outside a build: the agent updates the notes
  whose code changed (from `docs touched`) and the month's change entries, then shows you the diff.
- **`/nexus:maintain`** is a five-lens repository gardener (replacing `/nexus:audit`). From `docs maintain`, the agent
  checks notes against live code, open issues and active decisions for staleness or duplicates, active rules for
  overlap or 0-match paths, alignment docs for drift, and pending idle Repo Change Queue items. With `--report-only`
  it writes a read-only report under `.scratch/audits/`; otherwise it opens a permit-free Maintenance gate in the
  cockpit's Repo view so you approve, revise, or skip each action.
- **`/nexus:grill-me`** stress-tests an idea, design, or plan before committing to it.
- **The UserPromptSubmit hook** runs before each of your prompts reaches the agent, and adds the active build's state:
  its phase and stage, how many guardrails are accepted, and any gates you've answered. With or without a build, it
  also names each review you've answered that the agent hasn't applied. It also surfaces any unresolved standalone
  design pins in `.scratch/design/<slug>/feedback.json`, and when idle surfaces pending Repo Change Queue items. It
  never blocks a prompt.
- **The PreToolUse hook** is the wall. It runs before each of the agent's writes and shell commands, and refuses writes
  to protected files while a build is active, a review's answers and `staticRules` files among them. A build's gate
  answers stay refused until decommission removes the build. A permit you approve at a gate lets through one change to
  a standing rule file, such as `CLAUDE.md`; the build's own record never takes a permit.
- **The PostToolUse hook** checks a note in a repo's `docs/` vault after the agent writes it, against the vault's class
  notes in `docs/_meta/`, and tells the agent what to fix. It never undoes a write, and it stays silent outside a vault.

The project plugin registers all three hooks; `nexus-install` ships hookless by design.

<!-- generated:commands:start -->
- **Builds and phases:** [builds](#/guidance/commands?h=builds) · [new](#/guidance/commands?h=new) · [phase start](#/guidance/commands?h=phase-start) · [phase status](#/guidance/commands?h=phase-status) · [stage](#/guidance/commands?h=stage) · [pause](#/guidance/commands?h=pause) · [resume](#/guidance/commands?h=resume) · [abandon](#/guidance/commands?h=abandon) · [decommission check](#/guidance/commands?h=decommission-check) · [decommission apply](#/guidance/commands?h=decommission-apply)
- **Repo setup:** [init](#/guidance/commands?h=init) · [convert scan](#/guidance/commands?h=convert-scan) · [convert sanitize](#/guidance/commands?h=convert-sanitize) · [obsidian install](#/guidance/commands?h=obsidian-install) · [docs generate](#/guidance/commands?h=docs-generate) · [docs upgrade](#/guidance/commands?h=docs-upgrade) · [design cover](#/guidance/commands?h=design-cover) · [governance list](#/guidance/commands?h=governance-list)
- **Logs and guardrails:** [log add](#/guidance/commands?h=log-add) · [log status](#/guidance/commands?h=log-status) · [guardrail propose](#/guidance/commands?h=guardrail-propose) · [guardrail withdraw](#/guidance/commands?h=guardrail-withdraw) · [guardrail list](#/guidance/commands?h=guardrail-list)
- **Gates:** [gate open](#/guidance/commands?h=gate-open) · [gate apply](#/guidance/commands?h=gate-apply) · [queue list](#/guidance/commands?h=queue-list) · [queue clear](#/guidance/commands?h=queue-clear) · [review open](#/guidance/commands?h=review-open) · [review apply](#/guidance/commands?h=review-apply) · [review list](#/guidance/commands?h=review-list)
- **Plans and ledgers:** [ledger import](#/guidance/commands?h=ledger-import) · [plan](#/guidance/commands?h=plan) · [plan index](#/guidance/commands?h=plan-index)
- **Diagnostics:** [check](#/guidance/commands?h=check) · [doctor](#/guidance/commands?h=doctor) · [doctor env](#/guidance/commands?h=doctor-env) · [doctor guard](#/guidance/commands?h=doctor-guard) · [doctor superpowers](#/guidance/commands?h=doctor-superpowers) · [doctor docs](#/guidance/commands?h=doctor-docs) · [docs check](#/guidance/commands?h=docs-check) · [docs touched](#/guidance/commands?h=docs-touched) · [docs maintain](#/guidance/commands?h=docs-maintain) · [design verify](#/guidance/commands?h=design-verify)
- **Serving and hooks:** [serve](#/guidance/commands?h=serve) · [serve stop](#/guidance/commands?h=serve-stop) · [hook](#/guidance/commands?h=hook) · [guard](#/guidance/commands?h=guard)

## Builds and phases

### builds

```
nexus builds
```

Lists every build in the checkout's .build/ folder, one line each, with its current phase, its stage, whether it is still active or finished, and the branch it works on.

**When:** You want to see what builds a repo holds, or which one is still running.

**Example:**

```bash
nexus builds
```

### new

```
nexus new <name> [--summary <text>] [--branch <name>] [--phase <name>] [--check]
```

Creates the build folder .build/<name>/ with its first phase at the planning stage, recording the branch it works on (the current one unless you name another). A build name is at most 48 characters, so every gate it opens fits, and a name the repo's record already holds for a decommissioned build is refused, since its decommission would replace that record. --check validates the name and options without creating anything.

**When:** At the start of a piece of work. /nexus:plan runs it for you when you name a build that doesn't exist yet.

**Example:**

```bash
nexus new landing-card --summary "A card for the landing page"
```

### phase start

```
nexus phase start <name> [--branch <b>] [--check]
```

Opens the build's next phase at the planning stage, recording the branch it works on (the current one unless you name another). The current phase has to be in close-out first; the logs and documents of earlier phases stay where they are.

**When:** A phase has finished and the same build carries on with more work. /nexus:plan runs it for you on the phase's new build/<build>-<phase> branch.

**Example:**

```bash
nexus phase start phase-2
```

### phase status

```
nexus phase status [--build <b>]
```

Lists the current phase's five steps, each with its gate and that gate's state (not opened, open, answered or applied, and whether it was approved or sent back), and ends with a Next: line saying exactly what to do: answer a gate, apply one, or continue at a /nexus:plan step. It reads the build and changes nothing.

**When:** You come back to a build after a break, or a session ended between gates.

**Example:**

```bash
nexus phase status --build landing-card
```

### stage

```
nexus stage <planning|plan|build|close-out>
```

Moves the current phase to a stage: planning (guardrails, brainstorm and scope), plan (the spec and the implementation plan), build (execution) or close-out (finished). Close-out is refused until you approve the phase's finish gate, and it is one-way: only nexus phase start leaves it. The cockpit and the per-prompt reminder follow the stage.

**When:** The agent runs it as the phase moves along; you rarely need it yourself.

**Example:**

```bash
nexus stage build
```

### pause

```
nexus pause [--build <b>] [--gate <name>]
```

Pauses an active build once the user approves a numbered pause-<phase>-<n> approve gate in the cockpit. Lowering the wall relaxes ordinary repo/docs edits while keeping gate answers, resumed markers and change-queue files walled. Without --gate, picks the highest-numbered approved un-resumed pause gate for the current phase.

**When:** You need to step out of an active build temporarily to work on unrelated changes without abandoning it.

**Example:**

```bash
nexus pause --build landing-card
```

### resume

```
nexus resume [--build <b>]
```

Resumes a paused build: writes the walled .build/<build>/gates/<gate>.resumed.json marker so the old pause approval can never be replayed, appends the cycle to build.pauses, and restores the build wall immediately.

**When:** Returning to work on a paused build.

**Example:**

```bash
nexus resume --build landing-card
```

### abandon

```
nexus abandon <build> [--gate <name>]
```

Requires an approved abandon-<build> cockpit gate. Moves .build/<build>/ to gitignored .nexus/abandoned/<build>-<date>/, leaves docs/governance/ untouched, and renames local build/<build>* branches to abandoned/<build>-<date>[-<suffix>] so /nexus:plan cannot accidentally resume them.

**When:** Walking away from a mis-seeded or cancelled build without writing anything into the permanent record.

**Example:**

```bash
nexus abandon landing-card
```

### decommission check

```
nexus decommission check <build>
```

Checks that a build can be decommissioned: its last phase closed with the finish gate approved, no other build active, every gate applied, a vault this nexus supports, run from the root of a git repository, a clean tree outside the build folder, no file git ignores inside it (decommission removes the folder) and .claude/rules/nexus/ not ignored by git (the generated rule files land there). It prints the build's base and final commits, whose difference is what the build changed, and writes nothing.

**When:** At the start of /nexus:decommission.

**Example:**

```bash
nexus decommission check relay-rebuild
```

### decommission apply

```
nexus decommission apply <build>
```

Needs the decommission gate applied: a mark-list with a row for every accepted guardrail or, for a build with none, an approve gate the user approved; a rule note for each row you accepted, and the final report drafted in the build, listing its decisions of note (and, where the repo lists components, the ones it touched). It first commits the build folder as it stands, so the gate's answers and the whole record stay in git history. Then, in one commit on the current branch: the build's briefs, specs, plans, reports and audits go to docs/superpowers/archive/<build>/, its notes/, .scratch/ and its Superpowers run workspaces are carried to the archive's _carried/ folder (the scratch sources are removed after the commit; a file git still ignores there, or one over 5 MB, stays and is named), its final report to docs/governance/builds/<build>.md as the build's record, its decisions of note to docs/governance/decisions.json and its open issues to docs/governance/issues.json, the vault is upgraded if it is older, rule files and hubs are generated, the vault is checked, and .build/<build>/ is removed. If a step fails, the decommission isn't committed and the build folder stays. If something holds the build folder open once the commit exists, apply says so and leaves the folder for git clean -fd. It never merges, pushes or deletes a branch. Commits use git's identity, or GIT_AUTHOR_* and GIT_COMMITTER_* when set.

**When:** After the user answers the decommission gate and the agent has written the rule notes. /nexus:decommission runs it.

**Example:**

```bash
nexus decommission apply relay-rebuild
```

## Repo setup

### init

```
nexus init [root] [--answers <file>] [--with-obsidian-plugins] [--no-plugins] [--add-harness <harness>] [--check]
```

Sets a repo up with the docs vault standard, base Obsidian settings, multi-harness charters (CLAUDE.md, AGENTS.md, GEMINI.md), .nexus/config.json, .gitattributes, hardened .gitignore, .ignore, README.md, .env.example, and optional stack/CI/licence/hygiene modules from an answers file. It only adds to shared files, never changing or removing an existing line or key, and stops with nothing written on any conflict. --check prints the plan; --with-obsidian-plugins opts in to downloading the pinned Obsidian plugin pack and Baseline theme (--no-plugins skips downloads even if obsidianPack is set in answers); --add-harness adds another harness to an initialized repo without touching docs/_meta/.

**When:** Once on a new repo, or with --add-harness to join another harness. /nexus-install:init (or /nexus:init / $nexus:init) runs the interview and executes it for you.

**Example:**

```bash
nexus init --answers .nexus/init-answers.json
```

### convert scan

```
nexus convert scan [root] [--json]
```

Inspects an existing repository read-only before onboarding: git branch, cleanliness and worktree state, existing docs/ folders and static-site generators (MkDocs, VitePress, Docusaurus, Quartz), .gitignore trap probes against .build/ and archive paths, code-coupled docs/ references across source, tests and CI, existing charter and alignment files, stack signals, candidate components, and Tier 1 vs Tier 2 conversion sizing.

**When:** At the start of /nexus-install:convert (or /nexus:convert) on an established repository.

**Example:**

```bash
nexus convert scan --json
```

### convert sanitize

```
nexus convert sanitize <src> <dest> --build <name> [--json]
```

Copies a legacy markdown file or directory tree into the vault archive, fencing any foreign YAML frontmatter into a yaml code block, rewriting bare leading horizontal rules to ***, and falling back to .txt when a note contains blocked JS query blocks, sits in assets/, or carries a generated marker. Both source and destination are checked to stay strictly inside the repo.

**When:** During /nexus-install:convert Step 2 when archiving explicitly retained legacy markdown files before retirement.

**Example:**

```bash
nexus convert sanitize legacy-docs/guide.md docs/superpowers/archive/repo-seed/guide.md --build repo-seed
```

### obsidian install

```
nexus obsidian install [root] [--check]
```

Downloads the pinned plugin and theme files missing from an initialized vault's docs/.obsidian/, each checked against its pinned hash, and applies missing Obsidian pack config upgrades without replacing user-edited settings. A pinned file already there with the pinned hash is left alone; one with other content stops it, and nothing is replaced. --check says what downloads and pack config updates are planned.

**When:** After nexus init --no-plugins once you are online, or on a clone whose plugin files went missing.

**Example:**

```bash
nexus obsidian install
```

### docs generate

```
nexus docs generate [root] [--check]
```

Writes the vault's generated files: one rule file per active rule note (scoped rules load only on their paths) where the harness reads them (.claude/rules/nexus/ in Claude Code, .agents/rules/nexus-*.md in Antigravity, a section of AGENTS.md's nexus block in Codex), and one hub per component in docs/dev/context/. Each carries a marker naming its source and a hash, so hand edits show. Marked files whose source is gone are removed; a file without a marker stops it. In Codex it warns when AGENTS.md would pass the 32 KiB Codex reads, naming the largest rules, and still writes it. --check writes nothing and exits 1 when anything is missing, stale, edited or orphaned.

**When:** After setting a repo up, after seeding, at decommission, or when CI says the hubs are behind.

**Example:**

```bash
nexus docs generate --check
```

### docs upgrade

```
nexus docs upgrade [root] [--check] [--sync-blocks]
```

Brings a vault set up by an older nexus up to the contract this nexus supports: it copies in each standard class note and standard template under docs/_meta/templates/ that the vault lacks, and sets docs/_meta/contract.md to the supported number. Pass --sync-blocks (when no build exists in .build/) to refresh existing <!-- nexus:start --> ... <!-- nexus:end --> blocks in CLAUDE.md and AGENTS.md while preserving Codex nested <!-- nexus:rules:start/end --> bodies, EOL, BOM and surrounding prose (failing closed on malformed markers and skipping files without markers such as GEMINI.md). --check previews without writing.

**When:** docs check warns that the vault follows an older contract, or after upgrading nexus to refresh managed charter blocks outside a build.

**Example:**

```bash
nexus docs upgrade --sync-blocks --check
```

### design cover

```
nexus design cover [root] [--check]
```

Updates or appends the <!-- nexus:design:start --> ... <!-- nexus:design:end --> Living Design Canon index block in root DESIGN.md from the repo's W3C DTCG tokens, Living Primitive Kit, permanent plates, and design notes under docs/design/ (or configured designCanon paths), preserving BOM, line endings, and all prose outside the markers. Refuses to create a bare DESIGN.md (author it first via /nexus:align), refuses malformed markers, and honours the active-build wall and open permits during builds. --check writes nothing and exits 1 on drift, missing DESIGN.md, or malformed markers.

**When:** After promoting Living Design Canon assets into docs/design/, or during /nexus:align to keep root DESIGN.md pointing into docs/design/.

**Example:**

```bash
nexus design cover --check
```

### governance list

```
nexus governance list [root] [--json] [--outside]
```

Lists the standing instructions an agent can load from the repo, grouped by when it loads: the vault's decisions, active rules and open issues, generated rule files, CLAUDE.md and AGENTS.md files here and in the folders above, hand-written .claude/rules/ files, Claude Code's memory for this repo, and the active build's accepted guardrails. Each line says whether it is in the repo's record. --outside lists only what isn't and says so in the count line; --json prints the inventory as JSON and honours --outside. It also lists CLAUDE.md, CLAUDE.local.md, AGENTS.md and .claude/rules/ files in folders below the repo root, which Claude Code loads when it works there (it skips .git, node_modules, .build, the vault archives and what git ignores, except CLAUDE.local.md). Not listed: output styles, context hooks add, skill listings, --append-system-prompt and the managed claudeMd setting; claudeMdExcludes isn't applied, so an excluded file still shows. Claude Code's /context and /memory are the ground truth for one session.

**When:** Before proposing a rule or guardrail, to see what already says it; or to find instructions that never made it into the record.

**Example:**

```bash
nexus governance list --outside
```

## Logs and guardrails

### log add

```
nexus log add <log> <name> --text <t> --status <s> --source <src> [--note <n>] [--quote <q>] [--commit <c>] [--topic <t>]
```

Adds an entry to one of the build's four logs: decisions, questions, issues or changes. Each entry has a short name, one sentence of text, a status from that log's list, and where it came from. A quote keeps your own words; a commit or a topic ties a change to the work it belongs to.

**When:** Something worth keeping comes up: a decision, an open question, a problem, or a change made after review.

**Example:**

```bash
nexus log add questions card-width --text "Should the card fill the column on phones?" --status exploring --source "chat 11:20"
```

### log status

```
nexus log status <log> <name> <status>
```

Moves an existing log entry to another status from its log's list, for example a question from exploring to answered, or an issue from open to closed.

**When:** An entry's state changes: a question is settled or an issue is dealt with.

**Example:**

```bash
nexus log status issues focus-ring closed
```

### guardrail propose

```
nexus guardrail propose <name> --text <t> --source <src> --raised-by <user|claude|agent> [--quote <q>] [--note <n>]
```

Proposes a guardrail: a rule the build has to keep, such as "no new dependencies". A proposal does nothing until you accept it at a gate; after that it is in force, shown in the cockpit's guardrails log and listed for the agent by guardrail list --accepted.

**When:** You or the agent want a rule written down for the rest of the build.

**Example:**

```bash
nexus guardrail propose no-new-deps --text "Add no new runtime dependencies" --source "chat 09:40" --raised-by user
```

### guardrail withdraw

```
nexus guardrail withdraw <name>
```

Takes back a guardrail that is proposed, or one the user declined. An accepted guardrail can't be withdrawn; changing one goes through a gate.

**When:** A proposal turns out to be wrong or unneeded before anyone has accepted it.

**Example:**

```bash
nexus guardrail withdraw no-new-deps
```

### guardrail list

```
nexus guardrail list [--accepted]
```

Lists the build's guardrails with their state: proposed, accepted, declined or withdrawn. The state comes from your gate answers, so it can't be set by hand. --accepted shows only the rules in force.

**When:** You want to check which rules the build is holding to.

**Example:**

```bash
nexus guardrail list --accepted
```

## Gates

### gate open

```
nexus gate open <request.json>
```

Checks a gate request (the question, its kind, its options or rows) and opens it in the build's gates/ folder, where the cockpit shows it for you to answer. A request that doesn't validate is refused with the reasons.

**When:** The agent runs it whenever it needs a decision from you; you answer in the cockpit.

**Example:**

```bash
nexus gate open scope-phase-1.request.json
```

### gate apply

```
nexus gate apply <gate>
```

Reads the answers you gave in the cockpit and records them: rows go to the decision log or open questions, a concept pick becomes a decision, an approval is logged. A guardrail gate's answers file is its record, and a decommission gate logs one entry listing its marks. It prints what changed and, for a concept round, whether its topic is settled or the Next: round to open.

**When:** The agent runs it after you answer a gate; you rarely need it yourself.

**Example:**

```bash
nexus gate apply scope-phase-1
```

### queue list

```
nexus queue list [--build <name>] [--idle] [--json]
```

Reads the Repo Change Queue: .build/<build>/change-queue.json when a build exists (including close-out) or gitignored .nexus/change-queue.json when idle. Pass --build <name> to target a specific build or --idle to inspect .nexus/change-queue.json explicitly. --json prints the full queue state.

**When:** Reviewing user-staged directions from the cockpit Repo view before acting on them or decommissioning.

**Example:**

```bash
nexus queue list --json
```

### queue clear

```
nexus queue clear
```

Removes the idle .nexus/change-queue.json file after the agent and user have handled its directions. Never touches a build-scoped .build/<build>/change-queue.json, which is walled until decommission.

**When:** After applying or discussing idle Repo Change Queue items.

**Example:**

```bash
nexus queue clear
```

### review open

```
nexus review open <request.json>
```

Opens a review in .nexus/reviews/: each row names one item the Repo view lists (a memory, a rule file, a CLAUDE.md), by its id and location, and the cockpit shows Keep, Revise and Remove on that item's card. It works with or without a build; the folder is ignored by git, since a review can name personal memory.

**When:** You want to tidy memory or rule files: the agent opens the review, you mark it in the Repo view, the agent makes each change.

**Example:**

```bash
nexus review open tidy-memory.json
```

### review apply

```
nexus review apply <name>
```

Prints how many rows were kept, revised and removed, then each Revise or Remove row with its file and note, and marks the review applied, which closes the permits it opened during a build. The agent runs it after making each change: Revise follows its row note, Remove deletes the file.

**When:** The agent runs it after making the changes you marked.

**Example:**

```bash
nexus review apply tidy-memory
```

### review list

```
nexus review list
```

Lists each review in .nexus/reviews/ with its state (waiting, answered or applied) and title.

**When:** You want to see which reviews are open or waiting for the agent.

**Example:**

```bash
nexus review list
```

## Plans and ledgers

### ledger import

```
nexus ledger import <progress.md>
```

Reads the progress ledger an execution run keeps and adds its rulings to the decision log and its deferred minors to the issues log, skipping any already there. It also keeps the run's task record, so the Plan section shows which tasks finished.

**When:** At the end of an execution run, before the finish gate.

**Example:**

```bash
nexus ledger import .superpowers/sdd/2026-10-06-card-plan/progress.md
```

### plan

```
nexus plan [--phase <name>]
```

Prints the approved implementation plan for the current phase (or the one you name): each task by title, and whether it is pending, in progress or done.

**When:** You want the plan's progress in the terminal rather than the cockpit.

**Example:**

```bash
nexus plan --phase phase-1
```

### plan index

```
nexus plan index <gate>
```

Reads the plan an approved plan gate points to and records its tasks, so the Plan section can track them. Plans approved now are indexed when the gate is applied; this is for older ones.

**When:** A build's plan was approved before nexus tracked plans, and the Plan section is empty.

**Example:**

```bash
nexus plan index plan-phase-1
```

## Diagnostics

### check

```
nexus check
```

Reads every file in the build folder against its schema and prints each problem with the file it is in. It exits with an error when anything is wrong, so it works in scripts too.

**When:** The cockpit shows a problem banner, or after editing build files by hand.

**Example:**

```bash
nexus check
```

### doctor

```
nexus doctor [--json]
```

Runs the umbrella diagnostic suite: Node 20+, git, Superpowers anchors, Obsidian advisory, Claude Code plugin version parity, the wall guard bundle (or hookless status in nexus-install), docs vault machinery and git repo hygiene. Warnings never fail the exit code; any failing check exits 1. --json prints a structured report.

**When:** After installing or updating nexus, or at the end of /nexus-install:init.

**Example:**

```bash
nexus doctor --json
```

### doctor env

```
nexus doctor env [--json] [--path <dir>]
```

Checks the machine environment before setting up a repo: Node.js >= 20, git on PATH, Superpowers install and anchors (honouring CLAUDE_CONFIG_DIR and CODEX_HOME), optional Obsidian CLI/plugin presence, and version parity between nexus-install and nexus in Claude Code's cache. --json prints a structured report.

**When:** At the start of /nexus-install:init, or on a new machine.

**Example:**

```bash
nexus doctor env
```

### doctor guard

```
nexus doctor guard
```

First names the harness this copy of nexus was built for and how far its wall holds there. Then loads the guard the wall runs and runs the hook entry once, and says whether each works and, if not, why. In Claude Code, when the guard can't run, writes are refused in repos with a build in progress, so this is the first thing to check.

**When:** Writes are refused with a message that the guard couldn't run, or after updating the plugin.

**Example:**

```bash
nexus doctor guard
```

### doctor superpowers

```
nexus doctor superpowers [--path <dir>]
```

Checks that the installed Superpowers skills still contain each line nexus depends on, and names any that moved and what that breaks. Supported: 7.0.0, 7.0.1 and 7.0.2. With several installed, only the newest is checked, since that is the one the harness loads. --path points at a Superpowers folder other than the installed one.

**When:** After every Superpowers update.

**Example:**

```bash
nexus doctor superpowers
```

### doctor docs

```
nexus doctor docs
```

Checks that the docs-check bundle runs, that the PostToolUse hook is registered to run it after each write, and that the repo's docs/_meta/ registry reads, with its class count and contract. It checks the machinery, not the notes: docs check does that.

**When:** After installing or updating the plugin, or when the vault hook stops reporting.

**Example:**

```bash
nexus doctor docs
```

### docs check

```
nexus docs check [root] [--file <p>] [--stale] [--json]
```

Checks every note in the repo's docs/ vault against the class notes in docs/_meta/classes/: where it sits, its status, source, component, tags and links. Blocking findings exit 1; warnings never fail. --file reports one note (judged against the whole vault), --stale compares thing notes with their source's git history, and --json prints the report for CI. Outside a vault it checks nothing and exits 0.

**When:** Before committing documentation, on main, in CI, or when the hook reports a finding you want to see in full.

**Example:**

```bash
nexus docs check --stale
```

### docs touched

```
nexus docs touched [root] [--since <ref>] [--json]
```

Compares the repo with a starting commit (committed and uncommitted changes, untracked files included, leaving out docs/ and .build/) and lists each thing note whose source covers a changed path, with the paths and how each changed (A, M or D), then the changed paths no note covers. It starts from --since, or else the last commit to the change stream (docs/governance/change/), or else the commit that set the vault up. It reads git and the vault and writes nothing.

**When:** Before recording work done outside a build in the vault; /nexus:adhoc runs it for you.

**Example:**

```bash
nexus docs touched --since main~5
```

### docs maintain

```
nexus docs maintain [root] [--json]
```

Gathers the five-lens repository maintenance report read-only: each thing note vs its source and git history, uncovered files (excluding built-in lockfiles/minified bundles and .nexus/config.json auditIgnore globs), open issues and active decisions across both JSON logs and legacy notes with duplicate hints, active rules with zero-match and overlap hints, root alignment docs (PRODUCT.md, DESIGN.md, SECURITY.md), unresolved links, generated drift, and any pending idle Repo Change Queue items. Replaces docs audit.

**When:** As a routine repository gardening pass; /nexus:maintain runs it, reviews each lens, and opens a permit-free Maintenance gate.

**Example:**

```bash
nexus docs maintain --json
```

### design verify

```
nexus design verify <study-or-file> [--json]
```

Verifies a hash-locked visual-evidence.json receipt deterministically using pure-Node SHA-256 hashing without executing commands or spawning browsers. Accepts either a standalone study slug under .scratch/design/<slug>/ or any repo-contained path to visual-evidence.json, checks every declared target, source, and capture file inside the repository, reports missing files, symlink escapes, hash mismatches, and failed or blocked checks honestly, and validates any sibling critic.json alongside it. Exits 0 only when the receipt is valid with every hash matching, zero failed or blocked checks, and any sibling critic.json structurally valid.

**When:** After capturing live renders or before opening a review gate, to verify source, target, and capture integrity.

**Example:**

```bash
nexus design verify hero-study --json
```

## Serving and hooks

### serve

```
nexus serve [--port <n>] [--asset-port <n>] [--open] [--cockpit <dir>]
```

Starts the cockpit server on this machine only, at http://127.0.0.1:4410/ unless you pick a port, and records its coordinates in gitignored .nexus/server.json so a second `nexus serve` reuses the live instance for this checkout. Pass --asset-port <n> to pin the concept/design asset listener for single-port tunnels, --open to open your browser, or --cockpit to serve a cockpit build from another folder.

**When:** Opening the cockpit or pinning the asset port for an SSH tunnel or remote editor.

**Example:**

```bash
nexus serve --open
```

### serve stop

```
nexus serve stop
```

Reads .nexus/server.json, verifies the live server at that port belongs to this checkout, stops it cleanly, and removes .nexus/server.json (clearing stale records without touching servers from other checkouts).

**When:** Stopping the cockpit cleanly before decommissioning or freeing its port.

**Example:**

```bash
nexus serve stop
```

### hook

```
nexus hook
```

The per-prompt hook. The harness runs it before each of your prompts reaches the agent, and it adds the active build's state: its phase and stage, how many guardrails are accepted, and any gates you've answered. With or without a build, it also names each review you've answered that the agent hasn't applied. It never blocks a prompt.

**When:** Never by hand: the plugin registers it.

**Example:**

```bash
nexus hook < hook-input.json
```

### guard

```
nexus guard
```

The wall. The harness runs it before each of the agent's writes and shell commands, and it refuses writes to protected files while a build is active: standing rules (CLAUDE.md, AGENTS.md, settings, rules, memory, the nexus config, the docs vault registry in docs/_meta/), the build's record (gate and review answers, build.json, plan.json, opened concept pages, docs/superpowers) and the repo's permanent record that decommission writes (docs/governance/decisions.json, issues.json and builds/). A permit you approve lets through one change to a standing rule; neither record ever takes one.

**When:** Never by hand: the plugin registers it, through a small loader. Use doctor guard to check it.

**Example:**

```bash
nexus guard < hook-input.json
```
<!-- generated:commands:end -->
