# Contracts

Everything about a build lives in `.build/<name>/` at the repo root, committed on the build's branch. The
JSON Schemas in `../schemas/` are the source of truth. The tables below are generated from them (`pnpm contracts`),
so edit the schemas, not the tables.

## The writing rule

- The cockpit writes only `gates/<gate>.answers.json`, once per gate, and `.nexus/reviews/<name>.answers.json`,
  once per review.
- The agent writes everything else, using the `nexus` command where one exists.
- After editing any JSON by hand, run `nexus check`.

## Folder

```
.build/<name>/
├── build.json
├── logs/        decisions.json, issues.json, changes.json, questions.json
├── plan.json
├── phases.json  the planned phases, in order (optional)
├── gates/       <gate>.json and <gate>.answers.json
├── concepts/    concept HTML pages for concept-pick gates
├── documents/   plans/, specs/, audits/, reports/ (markdown)
├── notes/       the user's notes and the agent's working prose (markdown)
└── files/       scratch and iterative build files
```

## Names and times

- **Names** are readable: lowercase letters and numbers, starting with a letter, in words joined by hyphens, with
  at least three letters in a row (`relay-rebuild`, `spec-review`, `phase-2`). Coded IDs like `d01` are rejected.
- **Times** are ISO 8601. nexus writes them in UTC (`2026-10-02T20:16:29Z`); any explicit offset is also
  accepted. The cockpit shows them in its display zone.

A complete, valid example build is in [examples/.build/relay-rebuild/](examples/.build/relay-rebuild/build.json).

## .nexus/reviews/ (in the repo, written by nexus review open)

Reviews of what the Repo view lists, with or without a build. They aren't committed: `nexus review open` writes a
`.gitignore` of `*` in the folder, since a review can name and quote personal memory files.

- `<name>.json`: the request, in the gate request format with `"type": "review"`. It takes no `options`, `step`,
  `log`, `permit`, `topic` or `document`. Each row adds `item` (the inventory id `nexus governance list --json`
  prints) and `target` (that item's `location`, exactly as the inventory lists it).
- `<name>.answers.json`: written only by the cockpit, once. `marks` takes the gate values: `accepted` is Keep,
  `revise` is Revise, `declined` is Remove. The server stamps `targets`, the files each row's mark may
  change, when at least one row still has a file to change (a row whose item left the list has none).
- `index.json`: `{ "<name>": { "opened": time, "read": time or null } }`; `nexus review apply` sets `read`. `index`
  can't be a review's name.

<!-- generated:contracts:start -->

## build.json

The build's identity, stage and gate bookkeeping.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | readable name | yes | Same as the folder name. |
| `stage` | `planning` / `plan` / `build` / `close-out` | yes | Where the build is. |
| `branch` | string | yes | The git branch the build lives on. |
| `summary` | string | yes | One line on what the build delivers. |
| `created` | time | yes | When the build started. |
| `phase` | readable name | no | The current phase. Builds made before phases have neither field and read as one phase named after the build. |
| `phases` | list of object (fields below) | no | Every phase so far, in order. The stage belongs to the last one. |
| `gates` | map of name → object (fields below) | yes | Every gate opened, by gate name. |
| `paused` | object (fields below) | no | Present only while the build is paused via an approved pause-<phase>-<n> gate with no resumed marker. |
| `pauses` | list of object (fields below) | no | Completed pause/resume history, in order. |

Each `gates` entry holds `opened` (time) and `read` (time, or null until `gate apply` runs).

Each `phases` entry:

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | readable name | yes | The phase's name; also names its finish gate. |
| `branch` | string | yes | The git branch the phase works on. |
| `started` | time | yes | When the phase started. |
| `finished` | time or null | yes | When the phase finished, or null while it is active. |

## logs/<log>.json

Each log file is `{ "entries": [ ... ] }`, and every entry has these fields:

| Field | Type | Required | Notes |
|---|---|---|---|
| `phase` | readable name | no | The phase it belongs to; nexus fills it in. |
| `name` | readable name | yes | Unique within its log. |
| `text` | string | yes | The entry itself, in one sentence. |
| `status` | string | yes | Allowed values depend on the log (table below). |
| `source` | string | yes | Where it came from: "chat 11:20", "scope gate", a test. |
| `quote` | string | no | Optional words from the source. |
| `note` | string | no | Optional short note. |
| `commit` | string | no | Optional commit hash, mainly for the change log. |
| `raisedBy` | `user` / `claude` / `agent` | no | Who raised it: the user, the agent running the build, or a helper agent (a subagent, advisor or workflow). Required for guardrails. |
| `task` | string | no | The plan task this entry came from, set by `nexus ledger import`. |
| `topic` | readable name | no | The concept topic a live-mode refinement belongs to; Concepts › Chosen lists it. |
| `time` | time | yes | When it was recorded. |

Statuses per log, for a build's own record. A docs vault's repo-level statuses are set by its class notes (see vault.md):

| Log | Statuses |
|---|---|
| `decisions` | `accepted` / `declined` |
| `issues` | `open` / `addressed` / `closed` |
| `changes` | `applied` / `reverted` |
| `questions` | `exploring` / `revise` / `answered` |
| `guardrails` | `proposed` / `withdrawn` |

Guardrails also require `raisedBy`. Whether one is accepted or declined is never stored: it comes from the answers of gates with `"log": "guardrails"` (see gates.md).

## gates/<gate>.json (written by the agent)

Written by the agent. mark-list, review and maintain need items, concept-pick needs options (2+), approve has neither.

| Field | Type | Required | Notes |
|---|---|---|---|
| `phase` | readable name | no | The phase it belongs to; nexus fills it in. |
| `step` | `guardrails` / `scope` / `spec` / `plan` / `finish` / `decommission` | no | Which standard step this gate is: one of a phase's five, or decommission, after a build's last phase. The cockpit files the gate under that tab; nexus checks the gate fits the step. |
| `name` | readable name | yes | Same as the file name. |
| `type` | `mark-list` / `concept-pick` / `approve` / `review` / `maintain` | yes | What the user does. review and maintain live in .nexus/reviews/ and open with nexus review open. |
| `title` | string | yes | Shown as the gate's heading. |
| `why` | string | yes | One line on what to do and why. |
| `topic` | readable name | no | concept-pick only: the question this round belongs to. Gates with the same topic are its rounds, in the order they opened. |
| `opened` | time | yes | When the gate opened. |
| `items` | list of object (fields below) | no | mark-list and review rows. |
| `options` | list of object (fields below) | no | concept-pick choices. |
| `document` | string | no | Optional Markdown document the review is about: shown beside an approve gate, or above a mark-list's rows. A decommission gate's document is the draft final report, in documents/reports/. |
| `log` | `guardrails` | no | Set on mark-list gates that decide guardrails. Their marks stay in the answers file and decide each guardrail's state; applying them changes no log. |
| `permit` | object (fields below) | no | Approve gates only. Approving lets the agent change one protected file for 30 minutes, until the gate is applied. |

Each item (mark-list, review):

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | readable name | yes | Unique within the gate. |
| `text` | string | yes | The point to mark. |
| `source` | string | no | Where it came from, e.g. "chat 11:20". |
| `quote` | string | no | Shown when the user opens the row. |
| `conflicts` | list of string | no | Accepted items, guardrails or documents this row conflicts with. The cockpit shows them on the row. |
| `item` | string | no | review only: the inventory id of the item the row is about. |
| `target` | string | no | review (required, exact inventory location) or maintain (optional repo path or anchored log id). |
| `lens` | `issues` / `decisions` / `rules` / `graph` / `alignment` / `queue` | no | maintain only: which gardening lens produced this finding. |
| `action` | `close-issue` / `dedupe-issue` / `retarget-issue` / `supersede-decision` / `dedupe-decision` / `flag-conflict` / `merge-rules` / `retire-rule` / `scope-rule` / `resolve-conflict` / `update-note` / `retire-note` / `add-note` / `fix-links` / `regenerate` / `calibrate-doc` / `apply-queue` | no | maintain only: the proposed maintenance action. |
| `evidence` | string | no | maintain only: concise file:line, commit hash, or quote backing the finding. |
| `group` | `guardrail` / `retire-guardrail` / `close-issue` / `supersede-decision` / `repo-change` / `canon-update` | no | decommission mark-list only: partitions rows into typed approval groups with worded buttons and closure safety. |
| `bucket` | `retain` / `point-in-time` | no | decommission guardrail rows only: pre-groups accepted guardrails into lasting operational/architectural rules (retain) versus build-scoped or sprint blast-radius guards (point-in-time). |
| `refBuild` | readable name | no | decommission retire-guardrail, close-issue or supersede-decision rows: the earlier build that owns the referenced entry. |
| `refName` | readable name | no | decommission retire-guardrail, close-issue or supersede-decision rows: the original entry slug when the row name is disambiguated across builds. |
| `retire` | `true` | no | guardrails gates only: accepting the row retires the accepted guardrail it names. |

Each option (concept-pick):

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | readable name | yes | Unique within the gate. |
| `label` | string | yes | The option's title. |
| `source` | `self` / `design` / `superpowers` / `impeccable` | no | What produced the option (design, superpowers, or self; impeccable kept for legacy gates). |
| `page` | string | yes | The concept page (HTML or raster image: .html, .png, .jpg, .jpeg, .webp), a path inside the build such as concepts/quiet-board.html or concepts/worlds/w1.png. |
| `meta` | object (fields below) | no | Optional design or data-visualization study metadata (Track B idiom, task, sample size, data source). |

Option metadata (`meta`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `track` | `ui` / `viz` | no | Which design studio track produced the option. |
| `idiom` | string | no | Chart or layout idiom name (e.g. slope-chart, dot-plot). |
| `task` | string | no | Primary analytical or user task. |
| `n` | string or number | no | Sample size or row count shown in the study. |
| `source` | string | no | Dataset or sample source label. |

The permit (approve gates only):

| Field | Type | Required | Notes |
|---|---|---|---|
| `target` | string | yes | The protected file, relative to the repo root or absolute, e.g. CLAUDE.md. |
| `change` | string | yes | One sentence on the change, shown above the approve button. |

## gates/<gate>.answers.json (written only by the cockpit)

Written only by the cockpit, once per gate. Exactly one of marks, choice, choices, none or decision.

| Field | Type | Required | Notes |
|---|---|---|---|
| `gate` | readable name | yes | The gate answered. |
| `submitted` | time | yes | Set by the server. |
| `marks` | map of name → `accepted` / `revise` / `declined` | no | mark-list: one mark per item name. |
| `choice` | readable name | no | concept-pick: the option name. |
| `choices` | list of readable name | no | concept-pick: combine these options in the next round. |
| `none` | `true` | no | concept-pick: none of these; the note says what was missing. |
| `decision` | `approve` / `send-back` | no | approve gates. |
| `note` | string | no | Optional note from the user. |
| `notes` | map of name → string | no | mark-list only: optional notes from the user, by row name. Applying copies each into the note of the log entry its row creates. |
| `log` | `guardrails` | no | Stamped by the server from the gate request: this gate decided guardrails. |
| `texts` | map of name → string | no | Stamped by the server: each row's text exactly as the user saw it. |
| `permit` | object (fields below) | no | Stamped by the server from an approve gate's permit, exactly as the user saw it. |
| `targets` | map of name → list of string | no | Stamped by the server on review answers: the files each row's mark may change, exactly as the user saw them. |
| `pins` | list of pin (fields below) | no | concept-pick only: optional visual review pins attached to the vote. |

The stamped permit (approve gates with a permit only):

| Field | Type | Required | Notes |
|---|---|---|---|
| `target` | string | yes | The protected file the user approved a change to. |
| `change` | string | yes | The one-sentence change, as the user saw it. |

Each pin in `pins` (concept-pick only):

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Stable pin identifier inside the feedback list. |
| `page` | string | yes | Relative HTML page path inside the build. |
| `viewport` | string | yes | Viewport preset key when the pin was dropped (e.g. fit, 1440, 375). |
| `theme` | `light` / `dark` | yes | Active preview theme when the pin was dropped. |
| `xPct` | number | yes | Horizontal coordinate as a percentage of the frame width. |
| `yPct` | number | yes | Vertical coordinate as a percentage of the frame height. |
| `scrollY` | number | no | Optional iframe scroll offset in pixels when captured via the opt-in bridge. |
| `docH` | number | no | Optional iframe document height in pixels when captured via the opt-in bridge. |
| `kind` | `keep` / `tweak` / `fix` / `question` | yes | Pin review intent. |
| `note` | string | yes | Reviewer note for the agent. |
| `created` | time | yes | When the pin was created. |
| `resolved` | boolean | no | Whether the pin has been marked resolved (omitted when false). |

## plan.json

The tasks of each approved plan, indexed when its plan gate is applied, and the record kept when its run's ledger is imported. Only nexus commands write it.

Each entry in `plans`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Opaque; never shown. |
| `phase` | readable name | yes | The phase the plan belongs to. |
| `gate` | readable name | yes | The plan gate that approved it. |
| `document` | string | yes | The plan document, relative to the build folder. |
| `title` | string | yes | The document's first # heading, or its file name. |
| `indexed` | time | yes | When the tasks were indexed. |
| `tasks` | list of object (fields below) | yes | The plan's `### Task <N>: <title>` headings, in document order. |
| `record` | null or record (fields below) | yes | Kept by `nexus ledger import`: each task's outcome when the run's ledger was imported. Null until then. |

Each task:

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Opaque; never shown. |
| `number` | integer | yes | The plan's task number; only joins ledger lines, never shown. |
| `title` | string | yes | How the task is named everywhere a person reads. |
| `steps` | integer | yes | Checkbox steps under the heading. |

When `record` is set:

| Field | Type | Required | Notes |
|---|---|---|---|
| `imported` | time | yes | When `nexus ledger import` kept this record. |
| `ledger` | string | yes | The ledger it was imported from: relative to the repo root, or absolute when it sits outside it. |
| `tasks` | map of name → object (fields below) | yes | Each plan task's outcome, by task ID. |
| `final` | object (fields below) | yes | Counts from the final review. |

Each task in `record.tasks`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `state` | `done` / `incomplete` | yes | `done` once the ledger has the task's completion line. |
| `commits` | string or null | yes | The commit range on the completion line. |
| `note` | string or null | no | The note on the task's completion line, such as its test command or review result. |
| `parked` | integer | yes | How many findings were parked for later. |
| `fixRounds` | list of fix round (fields below) | yes | Each fix round the task's review needed. |

Final review counts:

| Field | Type | Required | Notes |
|---|---|---|---|
| `rulings` | integer | yes | Rulings made in the final review. |
| `minors` | integer | yes | Minor findings the final review deferred. |

Each fix round:

| Field | Type | Required | Notes |
|---|---|---|---|
| `round` | integer | yes | The fix round's number, from 1. |
| `addressed` | integer | yes | Findings this round fixed. |
| `open` | integer | yes | Findings still open after it. |
| `findings` | string or null | yes | What the round's findings were, as the ledger says. |
| `commits` | string or null | yes | The round's commit range. |

## phases.json (optional)

The build's planned phases, in order: the list ideation lays out, kept current as phases are added, split, reordered or dropped. The agent edits it; the cockpit's Phases tab shows it, numbering each phase by its place.

Each entry in `phases`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | readable name | yes | The phase's name, as `nexus phase start` would take it. |
| `description` | string | yes | What the phase delivers, in a sentence or two. |

## .nexus/config.json (in the repo, optional)

Where the repo's standing rules live, and extra files to protect during a build.

| Field | Type | Required | Notes |
|---|---|---|---|
| `staticRules` | list of string | no | Markdown files holding the repo's and workspace's standing rules, relative to the repo root or absolute, no globs. The cockpit shows them read-only, and repo-local entries are protected by the wall during active builds. |
| `protect` | list of string | no | Extra files to protect during a build: globs relative to the repo root, starting with ~/, or absolute. Added to the defaults; a repo can't remove a default. |
| `harnesses` | list of `claude-code` / `codex` / `antigravity` | no | Agent harnesses configured in this repository. Used by docs generate and decommission to update every harness's generated rules. |
| `auditIgnore` | list of string | no | Extra path globs ignored from uncovered-file coverage in nexus docs maintain (added to built-in lockfile and minified bundle ignores). |
| `designReferences` | list of string | no | Optional repo-relative folders or files holding local visual or chart reference specimens for /nexus:design and craft lenses. Checked with linkRefusal and inside-repo containment. |
| `designCanon` | object (fields below) | no | Optional repo-relative overrides for permanent Living Canon paths (defaults to docs/design/ when omitted). |

## .nexus/init-answers.json (written by nexus init)

What nexus init was told when it set the repo up, kept as the record of setup.

| Field | Type | Required | Notes |
|---|---|---|---|
| `answers` | `1` | yes | The answers file's format version. |
| `components` | list of string | yes | The repo's components, written to docs/_meta/components.md. |
| `tags` | list of string | yes | Starter tags, written to docs/_meta/tags.md. |
| `seeding` | list of object (fields below) | no | What already exists that the vault should describe: each a what and a where. Optional; defaults to empty. |
| `harnesses` | list of `claude-code` / `codex` / `antigravity` | no | Agent harnesses configured for this repository. |
| `modules` | object (fields below) | no | Optional repository foundation modules scaffolded during init. |

## change-queue.json (Repo Change Queue)

User-staged directions on Repo view items: stored in .build/<build>/change-queue.json during a build (walled) or gitignored .nexus/change-queue.json when idle. Never grants wall permits.

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | `1` | yes | Queue schema version. |
| `updated` | time | yes | When the queue was last saved. |
| `items` | list of queue item (fields below) | yes | Queued user directions for the agent. |

Each item in `items` (`note` required when `action` is `revise` or `suggest`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Stable item identifier inside the queue. |
| `action` | `revise` / `remove` / `suggest` | yes | User direction on the item. |
| `section` | `decisions` / `issues` / `rules` / `memory` | yes | Repo section this direction belongs to. |
| `targetId` | string | no | Inventory id of an existing item (revise or remove). |
| `location` | string | no | Display location of an existing item (revise or remove). |
| `title` | string | yes | Item title or suggested heading. |
| `note` | string | yes | User direction (required for revise and suggest; optional for remove). |
| `created` | time | yes | When the item was staged. |

## .scratch/design/<slug>/feedback.json (Design feedback)

User-placed visual review pins for a standalone design study. Written only via CSRF-checked cockpit endpoints into gitignored .scratch/design/<slug>/feedback.json; never mutates study HTML or vault files, and never grants wall permits.

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | `1` | yes | Design feedback schema version. |
| `updated` | time | yes | When the feedback file was last saved. |
| `pins` | list of pin (fields below) | yes | Visual review pins placed on study pages. |

Each pin in `pins`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Stable pin identifier inside the feedback list. |
| `page` | string | yes | Relative HTML page path inside the study or build. |
| `viewport` | string | yes | Viewport preset key when the pin was dropped (e.g. fit, 1440, 375). |
| `theme` | `light` / `dark` | yes | Active preview theme when the pin was dropped. |
| `xPct` | number | yes | Horizontal coordinate as a percentage of the frame width. |
| `yPct` | number | yes | Vertical coordinate as a percentage of the frame height. |
| `scrollY` | number | no | Optional iframe scroll offset in pixels when captured via the opt-in bridge. |
| `docH` | number | no | Optional iframe document height in pixels when captured via the opt-in bridge. |
| `kind` | `keep` / `tweak` / `fix` / `question` | yes | Pin review intent. |
| `note` | string | yes | Reviewer note for the agent. |
| `created` | time | yes | When the pin was created. |
| `resolved` | boolean | no | Whether the pin has been marked resolved (omitted when false). |

## .scratch/design/<slug>/visual-evidence.json (Visual evidence receipt)

Hash-locked visual verification receipt tying a locked design target, implementation source files, and captured live renders to deterministic SHA-256 digests and declared check outcomes.

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | `1` | yes | Schema version (always 1). |
| `capturedAt` | time | yes | When the live renders and source hashes were captured (ISO 8601 UTC). |
| `summary` | string | no | Optional short summary of the verification pass. |
| `target` | evidence file (fields below) | no | Optional locked design target artifact (repo-relative path + SHA-256). |
| `sources` | list of evidence file (fields below) | yes | Implementation source, style, token, and asset files hashed at capture time. |
| `captures` | list of evidence capture (fields below) | yes | Captured live-build render files (.png, .jpg, .jpeg, .webp, or frozen .html) hashed at capture time. |
| `checks` | list of evidence check (fields below) | no | Optional declared visual, interaction, and motion verification checks. |

Each file in `target` and `sources`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `path` | string | yes | Repo-relative POSIX path to the hashed file. |
| `sha256` | string (SHA-256 hex digest) | yes | Lowercase 64-character hex SHA-256 digest of the file bytes at capture time. |
| `label` | string | no | Optional human-readable label. |

Each capture in `captures`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `path` | string | yes | Repo-relative POSIX path to the captured render. |
| `sha256` | string (SHA-256 hex digest) | yes | Lowercase 64-character hex SHA-256 digest of the capture bytes. |
| `label` | string | no | Optional capture label (e.g. 'Desktop 1440 Light'). |
| `viewport` | string | no | Optional viewport tag (e.g. '1440x900', '375x812'). |
| `theme` | `light` / `dark` | no | Optional theme captured. |
| `route` | string | no | Optional app route or state identifier. |

Each check in `checks` (`note` required when `status` is `fail` or `blocked`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Short stable check identifier. |
| `kind` | `visual` / `interaction` / `motion` | yes | Verification check category. |
| `status` | `pass` / `fail` / `blocked` / `skipped` | yes | Observed check outcome; blocked checks are never coerced to pass. |
| `label` | string | no | Optional human-readable check title. |
| `note` | string | no | Outcome detail (required when status is fail or blocked). |

## .scratch/design/<slug>/critic.json (Unanchored design critic)

Structured unanchored review pass recorded beside visual-evidence.json. Strictly read-only in the Cockpit; never grants approval or wall permits.

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | `1` | yes | Schema version (always 1). |
| `reviewedAt` | time | yes | When the unanchored Critic pass completed (ISO 8601 UTC). |
| `disposition` | `recapture` / `rebuild` / `fix` / `ship` | yes | Mechanical Critic recommendation (never substitutes for user gate approval). |
| `summary` | string | yes | Concise overall verdict from inspecting the renders. |
| `evidenceSha256` | string | no | Optional SHA-256 digest of visual-evidence.json inspected by this Critic pass, used to detect stale critiques after new captures. |
| `axes` | object (fields below) | yes | Core Beat 4 craft fidelity rows. |
| `findings` | list of critic finding (fields below) | yes | Nielsen 0-4 severity findings from the Critic pass. |
| `keep` | list of keep strength (fields below) | yes | Named strengths to protect during polish passes (Lerman CRP). |

Core craft axes (`axes`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `type` | axis row (fields below) | yes |  |
| `material` | axis row (fields below) | yes |  |
| `ground` | axis row (fields below) | yes |  |

Each axis row:

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | `pass` / `drift` / `fail` / `blocked` | yes | Axis conformance state. |
| `note` | string | yes | Specific observation for this axis. |

Each finding in `findings`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Short finding identifier. |
| `severity` | integer | yes | Nielsen severity scale: 0 note, 1 cosmetic, 2 minor, 3 major, 4 catastrophic. |
| `category` | `type` / `material` / `ground` / `layout` / `interaction` / `accessibility` / `data` / `plate` / `other` | yes | Defect domain. |
| `title` | string | yes | Short finding headline. |
| `detail` | string | yes | Observed visual or functional evidence. |
| `target` | string | no | Optional capture, element, or file path referenced. |

Each strength in `keep`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | Strength that must be preserved across fix rounds. |
| `detail` | string | no | Optional explanation of why it works. |

## docs/_meta/views/<name>.md (a declared view)

A page the cockpit shows from one data file in the repo, declared in docs/_meta/views/. The note's body describes it. These fields are the note's frontmatter (see extending.md for a recipe per type).

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | Lowercase words joined by hyphens; the note is <name>.md. |
| `title` | string | yes | The tab label in the cockpit. |
| `type` | `table` / `markdown` / `chart` / `gallery` | yes | One of the view types nexus ships. |
| `data` | string | yes | The data file (or, for a gallery, a folder) as a path from the repo root, outside docs/. |
| `component` | string | no | A registered component the view belongs to. |
| `table` | object (fields below) | no | Table options. |
| `chart` | object (fields below) | no | Chart options: required for a chart view. |

Table options (`table`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `columns` | list of string | no | Which columns to show, in order. |
| `sort` | object (fields below) | no | The starting sort. |

The starting sort (`table.sort`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `column` | string | yes | The column to sort by, by name. |
| `dir` | `asc` / `desc` | no | Ascending unless desc. |

Chart options (`chart`):

| Field | Type | Required | Notes |
|---|---|---|---|
| `kind` | `bar` / `line` / `area` / `scatter` | yes | The kind of chart. |
| `x` | string | yes | The column along the x-axis. |
| `y` | string or list of string | yes | The column, or columns, drawn as series. |

<!-- generated:contracts:end -->
