# The docs vault standard

A repo's `docs/` folder is its vault: the current-state record of what exists, what was decided and how to work on
it. nexus checks it against the registry in `docs/_meta/`.

## The registry

- `docs/_meta/classes/<name>.md`: one note per class. The frontmatter defines the class (`division`, `folder`,
  `produced`, `thing`, `statuses`, `archive`, `required`, `optional`); the first ` ```markdown ` fence in the body is
  the template for its notes.
- `docs/_meta/tags.md` (`vocabulary:`), `docs/_meta/components.md` (`components:`), `docs/_meta/contract.md`
  (`contract:`).
- `docs/_meta/views/<name>.md`: one note per declared view (a cockpit page from one data file); see `extending.md`.
- The registry is walled during a build: change it only through a permit.
- The standard is at contract 4. Contract 2 added the `report` class (archived reports); contract 3 added
  `build-record`, each build's final report kept as its lasting record in `governance/builds/`; contract 4 added
  `docs/_meta/templates/` (including `ideation-template.md`), `docs/dev/context/shared.md` hubs, retired the duplicate
  `decision` and `issue` Markdown classes for new repos (in favour of canonical `decisions.json` and `issues.json`),
  and added `nexus docs upgrade [root] [--sync-blocks] [--check]`. `docs upgrade` copies missing standard classes and
  templates and raises `contract.md` without changing or removing existing notes; `--sync-blocks` safely refreshes
  managed `<!-- nexus:start -->` blocks in charter files. It refuses while a build is active (or paused); decommission
  runs the vault upgrade for you, in its commit.
- The baseline ships in the plugin's `standard/` folder. A repo adds a class by adding a class note.

## Divisions

`dev/` (agent reference), `data/`, `governance/`, `documentation/` (for people), `design/` (Living Design Canon:
`kit/`, W3C DTCG `tokens.json`, `plates/`, and `design-note` docs surfaced read-only in Cockpit's Canon Workbench and
indexed into root `DESIGN.md` via `nexus design cover`), `superpowers/` (outside `archive/` is the landing zone
Superpowers writes to; it isn't checked).
`superpowers/archive/<build>/` holds each decommissioned build's specs, plans and reports by phase; its final
report becomes the build's record in `governance/builds/`. Repos add folders and classes inside them, never new
divisions. `assets/` folders hold files, never notes.

## Notes

Every note names its `class`. Thing classes (systems, datasets, pipelines, methods…) need a `source`, one note per
source. Only governance classes carry a `status`: decisions `accepted` (archive: `superseded`, `retired`), rules
`active` with a `tier` (archive: `retired`), issues `open` or `deferred`. Archive statuses sit under
`governance/archive/`. A resolved issue is deleted; its fix is a `fixes:` line in the change stream.

Typed links (`uses`, `feeds`, `supersedes`, `relates`) are quoted wikilinks with the full path from `docs/`:
`uses: ["[[data/datasets/event-log]]"]`. nexus reads them from the files itself; Obsidian still displays them, and
nexus doesn't depend on how.

No JavaScript query blocks (`dataviewjs`, `datacorejs`) and no Dataview inline fields in repo notes.

## Checking

- `nexus docs check [root] [--file <p>] [--stale] [--json]`: every note, or one; exit 1 on a blocking finding, 2
  when `--file` isn't a note in the vault.
- `nexus docs touched [root] [--since <ref>] [--json]`: the thing notes whose `source` covers a path changed since
  `<ref>` (by default the last commit to `docs/governance/change/`, else the commit that set the vault up), committed,
  uncommitted or untracked, and the changed paths no note covers; `docs/` and `.build/` are left out. Read-only.
- `/nexus:adhoc` is the sweep for work done outside a build, which has no decommission: it refuses while a build is
  active, runs `docs touched`, updates or creates those notes and the month's change entries, runs `docs generate`
  and `docs check`, and shows the diff. It writes no rule notes, `_meta/`, log entries or build records, and commits
  only when the user asks. No hook starts it; the `CLAUDE.md` block asks the agent to offer it.
- `nexus docs maintain [root] [--json]`: five-lens repository maintenance gather. It checks thing notes against live
  code (including uncovered files with built-in lockfile/minified/source-map and `auditIgnore` exclusions), open issues
  and active decisions (from JSON logs and legacy notes, with path probes and duplicate hints), active rules (with
  0-match and overlap hints), alignment canon docs (`PRODUCT.md`, `DESIGN.md`, `SECURITY.md`), unresolved links,
  generated drift, and pending idle Repo Change Queue items. Read-only.
- `/nexus:maintain` is the five-lens repository gardener, which the user starts when no build is active. It runs
  `docs maintain`, inspects each lens against `skills/maintain/reviewer.md` (with adversarial refutation of
  `contradicted`, `violates`, and `likely fixed` claims), and opens a permit-free `type: "maintain"` gate in the
  cockpit's Repo view (`--report-only` writes a read-only report under `.scratch/audits/<date>-maintain.md`).
- `nexus doctor docs`: the bundle, the hook and the registry.
- After each Write or Edit to a vault note, a PostToolUse hook reports findings: fix blocking ones before moving on.
- `bin/docs-check.mjs` runs the same check with no plugin, for pre-commit and CI.

## Setting a repo up

- `nexus init [root] [--answers <file>] [--with-obsidian-plugins] [--no-plugins] [--add-harness <harness>] [--check]`
  (or `/nexus-install:init` / `/nexus:init` / `$nexus:init`, which asks the Core + Optional Menu questions first). Once
  per repo: it writes `docs/_meta/` (with the answers' components, tags, and `templates/`), an empty `.gitkeep` in
  each class's `folder:`, clean base `docs/.obsidian/` settings (with the pinned plugin pack & Baseline theme opt-in
  via `--with-obsidian-plugins` or `nexus obsidian install`), `.nexus/config.json` (`harnesses[]`, `staticRules`,
  `protect`), `.nexus/init-answers.json`, `.gitattributes`, hardened `.gitignore`, `.ignore`, and only adds to
  `.claude/settings.json`, `CLAUDE.md`, `AGENTS.md`, and `GEMINI.md` without changing existing lines. `--add-harness`
  joins another harness without touching `docs/_meta/`. Everything is checked first; a conflict or failed download
  leaves the repo unchanged. For established repos, `nexus convert scan` and `nexus convert sanitize` back
  `/nexus-install:convert`.
- `nexus obsidian install [root] [--check]` downloads the pinned plugin and theme files a vault is missing, each
  checked by hash, and applies missing Obsidian pack config upgrades without replacing user-edited settings; it never
  replaces a file with different content. Use it after `init --no-plugins`, or on a clone that lost them.
- Two environment variables change where `init` and `obsidian install` read from, and both say so when set:
  `NEXUS_STANDARD_DIR` (another `standard/` folder) and `NEXUS_OBSIDIAN_MIRROR` (a local folder laid out as
  `<host>/<path>`, for offline installs; files are still checked against their pinned hashes).
- The answers file's `seeding:` lines are what the vault should describe from the start. `init` never writes them;
  `/nexus:plan` offers them to the repo's first build.

## Generated files

`nexus docs generate [root] [--check]` writes one active rule file per rule note for every harness declared in
`.nexus/config.json` `harnesses` (`.claude/rules/nexus/<note>.md` for Claude Code, `.agents/rules/nexus-<note>.md`
for Antigravity, and Codex's `AGENTS.md` rules slot; scoped rules carry `paths:` / `globs:`) and one hub per component
in `docs/dev/context/` (including `shared.md` when live non-rule `component: shared` notes exist on a componented
repo). Each carries a marker naming its source and a hash. Marked files whose source is gone are removed; an unmarked
file stops it. `--check` writes nothing and exits 1 on anything missing, stale, edited or orphaned. It runs at `init`,
after seeding and at decommission, never per write.

The checker blocks `generated-modified` (a marked file changed after nexus wrote it: regenerate, and edit the source
to change what it says), `class-file-name` (a class note not named `<name>.md`) and `archive-build-folder` (an archived
superpowers note outside the folder its `build:` names).
Views add `view-invalid` and `view-file-name` (block) and `view-data-missing` (warn).

## Decommission

Once a build's last phase is closed, `/nexus:decommission <build>` moves its record into the repo's permanent
record and removes `.build/<build>/`.

| Record | What it is | Where it goes |
|---|---|---|
| Rule | a guardrail, steering, a constraint | the user marks each accepted guardrail at the `decommission-<build>` gate (gates.md); accepted becomes a rule note |
| Decision | why the scope is what it is, and the run's implementation calls | the final report; those of note also `docs/governance/decisions.json` |
| Issue | a bug, a problem, a contradiction, something put off | open: `docs/governance/issues.json` and the final report; fixed: the final report |

The final report becomes the build's record, `docs/governance/builds/<build>.md` (class `build-record`): the
lasting account of the build, one hop from the current state. It carries `components` (the components the build
touched, whose hubs list it under Builds) and `nex-category: build-record`, which the shipped graph settings colour,
so records stand apart from current-state notes in Obsidian's graph. Its specs, plans, reports and audits stay in
the archive, which Obsidian and agent search pass over, and the record links each one.

Only decisions of note reach the decision log: those that affect future development, integration or systems, which
the agent lists in the draft's `decisions:`. Approvals (spec, plan, finish, permits) stay in the record as one line, and
every other decision stays in its Decisions section.

The two logs are one record each for the whole repo, kept as data so they can be searched and queried. Each is
`{ "entries": [...] }`; an entry is the build's log entry (`name`, `text`, `status`, `source`, `time`, `phase`) with
`build` added. A decommission replaces its own build's entries and leaves every other build's, except those its
final report says it settles: an earlier issue it fixed becomes `closed` with `closedBy`, an earlier decision it
replaced `superseded` with `supersededBy`.

The logs and `governance/builds/` are written only at decommission: during a build the wall protects them, without
permits, and the build logs what it finds in `.build/<build>/logs/`. Seeding, change entries and rule notes aren't
walled.

- `nexus decommission check <build>` refuses unless the build is closed, no other build is active, every gate is
  applied, the vault is one this nexus supports, it runs from the root of a git repository and the tree is clean
  outside the build folder, git ignores no file inside it, and git doesn't ignore `.claude/rules/nexus/`. It prints
  the build's `base` and `final` commits, candidate earlier-build resolutions, queued repo changes, and candidate
  Living Design Canon updates (`canon-update`).
- The agent drafts the final report in the build (with `decisions:` and, where the repo lists them, `components:`),
  opens the gate, then writes a rule note for each accepted row and the notes for what the build changed (thing
  notes and change entries).
- `nexus decommission apply <build>` first commits the build folder as it stands (`Record <build> before
  decommission`), so the gate's answers and the whole record stay in git history. Then, in one commit on the
  current branch (`Decommission <build>`): each brief, spec, plan, report and audit goes to
  `docs/superpowers/archive/<build>/` by phase, with `class` and `build` set and the files beside it; the build's
  `notes/`, non-reserved `.scratch/` files (excluding `.scratch/{ideation,design,audits,abandoned}/`), and the build's
  Superpowers run workspaces (`.superpowers/sdd/<workspace>/`, those whose ledger names one of the build's plans) are
  carried to `docs/superpowers/archive/<build>/_carried/`, a note as a `report` with its own frontmatter kept as a
  yaml block, and the carried scratch sources removed once the commit exists (hidden files are passed over; a file git
  still ignores at its new path and one over 5 MB stay where they are, and apply names them; a note the vault would
  block, such as one in an `assets/` folder, is carried as `.txt`); the final report becomes the build's record,
  linking every archived and carried file; the decisions of note, open issues, and accepted earlier-build
  `close-issue` / `supersede-decision` rows update the logs atomically; retired guardrails accept archived rule notes
  under `docs/governance/archive/rules/<name>.md`; the vault is upgraded if its contract is older; the rule files and
  hubs are generated for all configured harnesses; the vault is checked; and the build folder is removed. If anything
  fails, the decommission isn't committed and the build folder stays. It never merges, pushes or deletes a branch
  (Step 6 of `/nexus:decommission` also supports a local-only PR handoff for teams with branch-protected `main`).
