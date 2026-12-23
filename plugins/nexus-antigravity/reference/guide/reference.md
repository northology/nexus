# Reference

## Words

### Glossary

- **Agent:** the AI model working in your session, which writes the build's files and asks you at gates.
- **Harness:** the tool the agent runs in, which loads nexus's skills and runs its hooks: Claude Code, Codex, and
  Antigravity.
- **Build:** a piece of work nexus keeps the record of, in `.build/<build>/`, with its own branch per phase.
- **Phase:** one stretch of a build's work, from planning to close-out. A build can have several, one after another;
  the Phases tab lists the ones planned, numbered in order, and renumbers them when one is split or dropped.
- **Stage:** where a phase is: planning, plan, build or close-out.
- **Gate:** a decision the agent needs from you, answered once in the cockpit: approve, mark-list, concept-pick,
  review or maintain.
- **Step:** one of the five points every phase passes, each with its gate: guardrails, scope, spec, plan and finish.
  A build has one more after its last phase: decommission.
- **Guardrail:** a rule the build holds to, in force once you accept it at a gate.
- **Permit:** your approval, at a gate, for one change to a standing rule file; it lasts 30 minutes and covers that
  file. A review row you mark Revise or Remove is a permit for its file too (Maintenance gates and the Repo Change
  Queue never grant permits).
- **Round:** one concept-pick gate. A topic may take several rounds before it's settled.
- **Topic:** the question a concept round settles, such as how the status page should look; its rounds share it.
- **Ledger:** the progress file an execution run keeps; `nexus ledger import` copies its rulings and findings into the
  logs and keeps its task record.
- **Close-out:** the last stage of a phase, reached once you approve the finish gate; the wall comes down (all but
  `build.json`, the change queue, resume markers and your gate answers) and the work stays on its branch. Only
  `nexus phase start` leaves it.
- **Decommission:** moving a finished build's record into the repo's `docs/` vault, in one commit, then landing the
  build on `main` (or stopping cleanly on the branch for a protected-`main` PR). You answer one grouped gate on the
  final report: mark which guardrails become repo rules and approve any earlier-build closures, supersessions, queued
  repo adjustments or Living Design Canon (`canon-update`) promotions (or approve the report when there are no rows).
- **Review:** a gate on the Repo view's items (memory, rules, instruction files): keep, revise or remove each one.

## The wall

### Protected files

The wall refuses changes to these while a build is active.

#### Your standing rules

One change goes through with a permit you approve at a gate.

- `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `.claude/settings*.json`, `.claude/rules/` and memory
- `.nexus/config.json` and every file its `staticRules` or `protect` lists, such as `PRODUCT.md`, `DESIGN.md` and
  `SECURITY.md`
- The docs vault registry, `docs/_meta/`
- The rule files Codex and Antigravity load: `AGENTS.override.md`, `GEMINI.md`, `.agents/rules/`,
  `.agents/rules.json`, the older rule folders `.agent/rules/`, `_agents/rules/` and `_agent/rules/`,
  `.agents/hooks.json`, the workspace plugins `.agents/plugins.json` and `.agents/plugins/`, `.codex/config.toml` and
  their global copies

#### The build's own record

Never takes a permit. It changes only through nexus commands and your answers in the cockpit.

- Gate answers, `build.json`, `plan.json`, `.build/*/change-queue.json` and `pause-*.resumed.json`
- Concept pages already shown to you
- `docs/superpowers/`, so specs and plans land in the build instead

#### The repo's permanent record

Changes only at decommission.

- `docs/governance/decisions.json`, `issues.json` and `builds/`

#### A review's answers

Changes only through your answers in the cockpit.

- `.nexus/reviews/*.answers.json`

### Hooks

#### The UserPromptSubmit hook

It runs before each of your prompts reaches the agent, and adds the active build's state: its phase and stage, how
many guardrails are accepted, and any gates you've answered. With or without a build, it also names each review you've
answered that the agent hasn't applied. It also surfaces any unresolved standalone design pins in
`.scratch/design/<slug>/feedback.json`, and when idle surfaces pending Repo Change Queue items. It never blocks a
prompt.

#### The PreToolUse hook

It is the wall. It runs before each of the agent's writes and shell commands, and refuses writes to protected files
while a build is active, a review's answers and `staticRules` files among them. A build's gate answers stay refused
until decommission removes the build. A permit you approve at a gate lets through one change to a standing rule file,
such as `CLAUDE.md`; the build's own record never takes a permit.

#### The PostToolUse hook

It checks a note in a repo's `docs/` vault after the agent writes it, against the vault's class notes in
`docs/_meta/`, and tells the agent what to fix. It never undoes a write, and it stays silent outside a vault.

The project plugin registers all three hooks; `nexus-install` ships hookless by design.

## Views

### Declaring a view

Add a page to the cockpit's Repo mode with one registry note: a note in `docs/_meta/views/` that names a view type
nexus ships and the data file it reads. The page shows under Repo › Views. Nothing from the repo runs in the cockpit:
it reads the data file inside the repo and draws it with its own renderers.

Views need a nexus vault: run `nexus init` first. The cockpit reads view notes only from a vault's registry, so
without `docs/_meta/classes/` no view shows, and the Views section says to set the repo up.

- Write `docs/_meta/views/<name>.md`. The registry is walled during a build, so a view changes through a permit.
- `name` is lowercase words joined by hyphens, and the note is `<name>.md`. `title` is the tab label.
- `data` is a path from the repo root, outside `docs/`. An absolute path, a `..` segment, or a path into `docs/` or
  `.git/` is refused. The cockpit checks the real path again when it reads the file, and refuses and names a link
  that leads out of the repo.
- `component` (optional) names the component the view belongs to; it must be registered in
  `docs/_meta/components.md`.
- A note is invalid when its frontmatter can't be read or breaks the schema, when it has `table:` or `chart:` options
  on the wrong type, for a chart view without `chart:`, for an unregistered `component`, and for a name another view
  already has.
- The note's body is the description shown above the view.
- Data files and Markdown are read up to 5 MB, and images up to 10 MB. A larger file is named, not read.

### Table view

```yaml
---
name: traffic-load
title: Traffic load
type: table
data: data/out/traffic-load.csv
table:
  columns: [region, requests, errors]
  sort: { column: requests, dir: desc }
---
```

Reads `.csv` (a header row) or `.json` (a list of objects). It reads up to 10,000 rows and names the total when there
are more. Sort on any column and search every row; the cockpit draws the first 1,000 rows of what you sorted or
searched, and says so. `columns` picks the columns and their order, and `sort` the starting sort.

### Markdown view

```yaml
---
name: runbook
title: Runbook
type: markdown
data: reports/runbook.md
---
```

A rendered page, Mermaid diagrams included. Links to other files show as text, and only web and `mailto:` links open.
No Markdown image loads: an outside one shows as a link to it, and a local one as its alt text. Only the images a
Mermaid diagram names may load.

### Chart view

```yaml
---
name: lag-trend
title: Lag trend
type: chart
data: data/out/lag.csv
chart: { kind: line, x: day, y: [north, south] }
---
```

`kind` is `bar`, `line`, `area` or `scatter`; `y` names one column or several, one series each, all numeric. Series
take six colours that stay apart for colour-blind readers; past six, lines dash and scatter points change marker, and
a bar chart draws six series and names the rest. Bar and area charts include zero on the y-axis; with a numeric `x`,
a line, area or scatter chart names the rows with no `x` value. Focus the chart and use the arrow keys, Home, End, Page
Up and Page Down to read its values.

### Gallery view

```yaml
---
name: screens
title: Screens
type: gallery
data: data/screens
---
```

A folder's images (PNG, JPEG, GIF, WebP, AVIF, SVG), by name; or a `.json` list of `{ "file", "caption" }`, with each
`file` relative to the list's folder. Click an image for a large view; the arrow keys step through them and Escape
closes it. An image refused for leaving the repo is named.

Boards are JSON Canvas files in the docs/ vault, opened in Obsidian.

### Checking a view

[`nexus docs check`](#/guidance/commands?h=docs-check) checks every view note. `view-invalid` (a note that can't be read
or breaks a rule under "Declaring a view") and `view-file-name` (a note not named `<name>.md`) block;
`view-data-missing` warns, since a pipeline may write the data later, and the view says the file doesn't exist yet until
it does.

## Builds

### Files in a build

The build's Documents section shows `.csv`, list-of-objects `.json` and images in `documents/` and
`notes/` with the same renderers, with no declaration. A folder's images are one gallery entry, and a table
over 5 MB is named rather than fetched. Charts need a declaration, since they name their columns.
