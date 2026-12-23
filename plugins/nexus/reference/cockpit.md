# Cockpit

The cockpit is a local web app served by `nexus serve` at `http://127.0.0.1:4410/` (recorded in `.nexus/server.json`
so repeat invocations reuse the live server, and stopped with `nexus serve stop`). If that port is taken, it uses the
next free one and prints the address. It reads `.build/`, `.scratch/design/`, and the repo's standing instructions,
and writes only gate answers (including optional `concept-pick` `pins[]`), review/maintenance answers, staged Repo
Change Queue directions, and permit-free standalone design feedback in `.scratch/design/<slug>/feedback.json`.

## Navigation

1. **Rail categories:** Gate, Plan, Phases, Logs, Documents, Guidance. The **Build | Repo | Design** switch in the top
   bar moves between the active build, the repo's standing record ([Repo mode](#repo-mode)), and the unified **Design**
   studio (which holds both active-build concept rounds under `This build` and standalone studies under `Standalone`,
   `.scratch/design/<slug>/`). When a `concept-pick` round is open, the top-bar `Design` button shows a Signal-Red pip
   while viewing another space (`Build` or `Repo`), and the open round's rail row lights under `This build`;
   `Build › Gate` renders a quiet handoff card ("Open in Design Studio ↗") so the `Build` button never lights for the
   same round. The `Repo` button shows the same pip while a review or Maintenance gate is open and you are in another
   space. Pressing `[` (or the navigation toggle beside **nexus**) collapses or expands the left rail on desktop, and
   toggles the slide-over drawer below 768 px. Guidance is the guide for people using nexus, built into the cockpit from
   `reference/guide/`; it reads no build, so it has no count and stays reachable with no build, offline or while
   choosing a build (the rail then holds it alone). `?h=<heading slug>` opens a map, a command or a topic, or scrolls to
   a heading; one that has moved to another tab is followed there, and an unknown one shows the tab from its start. Maps
   and a document's **Open larger** share one canvas: drag or scroll moves, Ctrl and scroll zooms, and the panel beside
   it lists what the chosen step comes from and goes to.
2. **Sub-menu** along the top:
   - Logs: `decisions`, `issues`, `changes`, `questions`, `guardrails`.
   - Documents: `plans`, `specs`, `briefs`, `audits`, `reports`, `notes`.
   - Guidance: `overview` (Start here, the default), `flow` (How it works: the maps), `commands`,
     `reference` (the glossary, the wall, the hooks and how to declare a view). `views` still opens `reference`.

   **Unified Design studio.** Active-build concept review and standalone design studies share one two-group rail:
   - `This build` (when a build is open): open `concept-pick` rounds (`#/design/~round?round=<gate>`), `Chosen`
     (`#/design/~chosen`: one topic at a time, its pick, round lineage with kept/dropped thumbnails, and Refinements
     tagged with the topic in the selected phase; "Show all phases" brings earlier rounds back), and conditional
     `Loose pages` (`#/design/~loose`: build concept HTML pages not attached to any gate).
   - `Standalone`: studies under `.scratch/design/<slug>/` (`#/design/<slug>?file=<path>`), with optional `study.json`
     metadata (`stage`, `kit`, `plates` object map, `verify: { target, liveUrl? }`, `presets[]`, `pages[f].thumb`,
     Track B fields). Stage-aware studies show `StageBar` across `1 Brief & Anti-Rut · 2 Worlds · 3 Plates & Kit · 4
     Structural Proof · 5 Verify` plus `All` (CWBS Beat 3 spans tabs `3` `kit` and `4` `proof`, Beat 4 maps to tab
     `5 Verify`, and Beat 5 runs at `/nexus:decommission` and surfaces in `Canon`). When a study has open pins, its
     rail row shows a graphite `countLabel` (`<pages> · <N>p`), never Signal Red. Legacy `#/concepts*` links redirect
     to `#/design*`.

   **Studio stage & Craft QA.** Shared `<StudioStage />` and `<StudyFilmstrip />` (`Strip | List`, auto-switching to
   `List` above 4 pages) power open/answered rounds, loose pages, and standalone studies with:
   - Modes: `Single`, `Side by side`, `Swipe` (with `Swap A/B` and keyboard-accessible Reveal slider), `Light × Dark`
     (split or swipe), proportional `Matrix` (`1440 / 960 / 375`), and **Contact Sheet** (`Sheet`) for mixed-media
     worlds and study pages. Both sandboxed HTML iframes and native raster/image assets (`<img>`) render across every
     stage mode and support `PinOverlay`.
   - Viewports: `Fit | 1440 | 960 | 375`, plus `More ▾` (`1920`, `16:9` `1200×675`, `Letter` `816×1056`, and up to 4
     custom `study.json` presets from 240–3840 px), scaled with CSS transforms.
   - **Plates & Textures (`PlatesTray`):** Inspects separated `plates/` assets (declared in `study.json` as an object
     map keyed by relative path) on Light, Dark, and Checker backgrounds with provenance notes.
   - **Tab `5 Verify` & `<EvidenceCriticLedger />`:** Pairs the locked target against local `verify/` captures in
     `Swipe` (with an optional unpinned loopback-only `Live server` toggle when `verify.liveUrl` is set). Below the
     stage, read-only graphite `<EvidenceCriticLedger />` (`Read-only · does not approve gates`) displays SHA-256
     verification from `visual-evidence.json` and unanchored Critic findings from `critic.json` (`TYPE | MATERIAL |
     GROUND`, Nielsen `0–4`, `Strengths to protect`), using zero Signal Red.
   - Pure-browser QA overlays: Machado (2009) SVG colour-vision simulation (`Normal`, `Protanopia`, `Deuteranopia`,
     `Tritanopia`, `Greyscale`), virtual-viewport-scaled alignment grid (`Off`, `12-col`, `8px baseline`, `Safe area`),
     percentage-based Sync Scroll, `postMessage` Light/Dark theme sync (`{ type: 'nexus-theme' }` with `event.source`
     verification), scroll-preserving `?v=<mtimeMs>` live reload, optional Track B metadata strips, and **Open raw**
     (untouched unbridged bytes on the asset origin, or sandboxed `/api/design/<slug>/<path>` on single-port fallback).
   - **Canon & WCAG 2.1 Token Workbench.** Read-only split pane (`Tokens | Kit | Plates | DESIGN.md | PRODUCT.md |
     Brief | Refs`, docked right at `>=1600px` and collapsible below) resolving W3C DTCG 2025.10 `tokens.json` (or
     `DESIGN.md` fallback), click-to-copy hex or `var(--token)`, Light/Dark WCAG 2.1 contrast matrix, ad-hoc pair
     checker, type/spacing/radius specimens, Living Kit preview + Expand modal, and permanent Plates catalog from
     `docs/design/` (or `.nexus/config.json` `designCanon`). Clipboard copy only; never edits files.

   **Visual pin annotations & permit-free feedback queue.** In `Single`, `Side by side`, and `Light × Dark` split
   (omitted on `#/design/~loose` so every pin has a persistence target), toggle **Pin** mode (`P`) to drop flat
   graphite markers (`20×20px`, `5px` radius, `--ink`/`--sheet` with a `1px` `--sheet` halo) typed as `+ Keep`,
   `~ Tweak`, `! Fix`, or `? Question`. Pins scroll-anchor via `?nexus-bridge=1` (falling back to viewport-locked
   without the bridge) and list in the ruled feedback ledger below the stage with `Jump`, `Resolve`/`Reopen`,
   `Delete`, `Clear resolved`, two-step `Clear all`, **Copy feedback as prompt**, and clipboard-only **Stage
   direction** (standalone studies only). Standalone pins save permit-free to gitignored
   `.scratch/design/<slug>/feedback.json` and surface on every prompt via the `UserPromptSubmit` hook; open
   `concept-pick` round pins attach to `gate-answers.pins[]` and render read-only after voting.

   **Live craft telemetry & quiet runtime-error badge.** Opt-in `?nexus-bridge=1` GET HTML responses emit computed
   `fontFamily`, `fontSize`, resolved `bgHex`, and theme handshake (`theme: listener` / `theme: data-attr`) into a
   quiet mono strip below the stage, plus bounded runtime errors (`js`, `resource`, `rejection`, non-invasive
   `console.error`, capped at 25 with overflow note). The graphite error badge stays hidden at zero errors and expands
   to a ruled list with **Copy errors for agent**. Zero Signal Red appears on pins, telemetry, or runtime errors.

   **Studio keyboard shortcuts.** Press `?` (or the `?` toolbar button) for the hairline shortcut legend: `1–9` select
   item, `S` side by side, `W` swipe, `M` matrix, `O` contact sheet, `L` Light × Dark, `T` cycle theme, `P` toggle Pin
   mode, `G` cycle alignment grid, `V` cycle colour-vision simulation, `C` toggle Canon, `F` toggle Full view, `Esc`
   layered exit (legend → draft pin → Pin mode → Full view → compare). Shortcuts ignore editable targets and modifier
   combos, and leave `[` reserved for the rail toggle.
3. **View bar:** search, status toggles, match count, copy this view.

## View links

The view lives in the URL hash, so a link opens the cockpit at exactly that place:

```
#/<category>[/<sub-page>][?<params>]
```

| Param | Meaning | Example |
|---|---|---|
| `show` | statuses shown, comma-separated | `show=open,addressed` |
| `q` | search text | `q=replay` |
| `mode` | Plan's view: `list` (the default) or `board` | `mode=board` |
| `phase` | the phase shown in Logs, Documents, Gate, Plan and Design (`all` for every phase, except in Plan) | `phase=dashboard` |
| `tab` | the Gate tab to show when no gate is named (`guardrails`, `scope`, `spec`, `plan`, `finish`, `decommission`, `permits`, `other`) | `tab=finish` |
| `doc` | the open document, as a build-relative path | `doc=documents/specs/relay-rebuild-spec.md` |
| `task` | the task open in Plan, by its ID | `task=t-9c2e7b10` |
| `plan` | an earlier plan of the phase, shown read-only in Plan, by its ID | `plan=p-3f9a1c2e` |
| `round` | the concept round shown in `#/design/~round`, by its gate name: open, or answered and shown read-only (default: the oldest open round) | `round=legend-1` |
| `page` | a loose concept page in `#/design/~loose`, as a build-relative path | `page=concepts/scratch.html` |
| `topic` | the topic shown in `#/design/~chosen` (default: the most recently answered) | `topic=status-look` |
| `file` | the study page open in Design mode (`#/design/<slug>?file=<path>`) | `file=option-a.html` |

For example: `http://127.0.0.1:4410/#/logs/issues?show=open,addressed&q=replay`.

## Which file feeds which section

| Section | Files |
|---|---|
| Gate | `gates/*.json`, `gates/*.answers.json`, `build.json`. A decommission gate's tab, Decommission, shows only when the build has one, with its document (the draft final report) above its rows. |
| Plan | `plan.json` (tasks indexed at the plan gate, and the record kept at `nexus ledger import`); while a run is live, its ledger `.superpowers/sdd/*/progress.md` |
| Phases | `phases.json`: the build's planned phases in order, each numbered by its place; a build without one shows how to add it |
| Logs | `logs/decisions.json`, `logs/issues.json`, `logs/changes.json`, `logs/questions.json` |
| Design | Active-build `concept-pick` gates (`gates/*.json`, `gates/*.answers.json` including optional `pins[]`) and `concepts/**/*.html` (pages in no round show under `Loose pages`), plus standalone `.scratch/design/<slug>/` studies (optional `study.json`, `visual-evidence.json`, `critic.json`, and permit-free `feedback.json`) and read-only Living Canon under `docs/design/` (or `.nexus/config.json` `designCanon`). Gates sharing a `topic` are rounds of one topic. Every concept and study page renders in a sandboxed `<iframe>` from the asset origin (below) so fonts, modules and data beside it load (raster images render as native `<img>`). **Open raw** serves untouched unbridged bytes (`rel="noopener noreferrer"`), and a Markdown document's link to a concept page opens it in a new tab on the asset origin, sandboxed by that origin's CSP. |
| Documents | `documents/**`, `notes/**`: Markdown, `.csv`, list-of-objects `.json` and images, each shown by type, with a folder's images as one gallery; a table over 5 MB is named, not fetched |

## Repo mode

The **Build | Repo | Design** switch in the top bar moves between the build's record, the repo's standing instructions
(what an agent loads from the repo, the folders above it and the user's and managed settings to know how to work here),
and standalone design studies under `.scratch/design/<slug>/`. It is not everything a session loads (see
[What the inventory doesn't list](#what-the-inventory-doesnt-list)). A checkout with no build opens on Repo › Overview.
Each space keeps its own last route, and the open build travels with the switch, so a checkout with several builds
skips the picker on the way back.

The Repo rail:
- **Overview:** three counts (outside the record, recorded, this build) and every item, grouped by when it loads:
  always, path-scoped, on demand, or for this build; any item that couldn't be read, with its reason, above the rest;
  and a footnote naming what isn't listed. The rail counts the items outside the record.
- **Decisions, Rules, Issues:** the vault's governance records (`docs/governance/decisions.json` and `issues.json`
  indexed alongside legacy `.md` governance notes); Rules also holds generated rule files in `.claude/rules/nexus/` and
  `.agents/rules/`.
- **Instructions:** `CLAUDE.md`, `AGENTS.md`, and `GEMINI.md` files in the repo, the folders above it, the user's
  config folder and the managed-policy folder, with the files they import; and `.claude/rules/` files in the repo, the
  user's config folder and the folders above. An `AGENTS.md` that Claude Code won't load, because the repo or a folder
  above has a `CLAUDE.md`, says so in its row and the reader.
- **Memory:** Claude Code's memory for sessions in this repo (or in the folder `autoMemoryDirectory` names, from any
  settings scope), and for sessions launched from each folder above it. Like Claude Code, it keys the repo's memory by
  its git repository: a worktree or a subfolder shares the main checkout's (found from `.git`, its `gitdir:` and
  `commondir`, with no git process), and `CLAUDE_CODE_PROJECT_DIR_NAME` names the folder when it is set.
- **Guardrails:** the accepted guardrails of every active build, with a link across to Logs › Guardrails.
- **Views:** the repo's declared views, one tab each; [extending.md](extending.md) has a recipe for each type.
- **Guidance:** as on the Build side.

Each item has a record: `recorded` (a vault note), `generated` (a file nexus wrote from a note), `build` (an accepted
guardrail) or `outside` (anything else, such as a `CLAUDE.md`, a hand-written rules file or a memory). Search and the
record toggles filter the list. Pick an item and the reader opens beside the list: where it lives, when it loads,
whether it's recorded, then its text. An HTML comment in a standing-rule file (the reader, and the static rules under
Build › Guardrails) shows dimmed with a `comment` label, since it may still reach the agent; in a document it is hidden.
An item or view removed while it's open says it is no longer here. No section
shows an error for what a repo hasn't set up. With no `docs/` vault, Overview, Decisions, Rules, Issues and Views say
to run `nexus init`, since views are notes in the vault; a vault with no declared views says how to declare one; an
empty Memory or Guardrails section says what fills it, and any other empty section says it has nothing yet.

While a `review` or permit-free `maintain` gate is open (gates.md), a banner sits above every section but Views: what
it asks, how many rows wait, any row whose item left the list ("No longer listed"), the note and Submit. Review rows
show Keep, Revise and Remove with a note; Maintenance rows show Approve, Revise and Skip in the Maintenance panel
without granting wall permits. Marks lock while answers are sent and once they are sent. A review that can't be read is
named in a notice above the list; the rest still show. Quiet-by-default inline controls (`Revise`, `Remove`, and
`+ Suggest`) also let you stage directions into the permit-free **Repo Change Queue**
(`.build/<build>/change-queue.json` during a build, or gitignored `.nexus/change-queue.json` when idle) without ever
mutating vault files directly.

Changes show live: every 2 s, and at once on a file event under `docs/` or `.claude/`, the server compares the size and
time of every item, every view's note and data, and each build's guardrail log and gate files. Files in folders below
the repo root are found on a slower walk: about every 30 s, and when Repo mode opens more than 5 s after the last one.
A poll reads no file whose size and time haven't changed. `nexus governance list` prints the same inventory in a
terminal. The inventory reads the user's instructions and memory from `CLAUDE_CONFIG_DIR` (else `~/.claude`), memory
moved by `autoMemoryDirectory` from where that names, and never writes. A link to a network or device path, or to
another drive, is never followed: the item, folder or view data it leads to is named as a problem instead.

### What the inventory doesn't list

The inventory is what nexus can find from the repo root, not everything a session loads. It doesn't list:

- Output styles, context that hooks add, skill listings, `--append-system-prompt` and the managed `claudeMd` setting.

Files in folders below the repo root (`CLAUDE.md`, `CLAUDE.local.md`, `.claude/CLAUDE.md`, `AGENTS.md` and nested
`.claude/rules/`) are listed under their folder, each saying when Claude Code loads it. The project-instructions
setting is read from managed and user settings; a `--settings` file given at launch can't be seen, and the Overview
says which value it read and where. Its values are `claude-md-or-agents-md` (the default), `claude-md-and-agents-md`,
`claude-md` and `managed-only`; a file the value says Claude Code won't load shows as "not loaded".

The subfolder walk doesn't descend into `.git`, `node_modules`, `.build`, `.claude` folders, the vault's two archives
(`docs/governance/archive` and `docs/superpowers/archive`) or anything git ignores; a folder's own `.claude/rules/` is
read from the folder itself, and a git-ignored `CLAUDE.local.md` is still listed. It stops at 20,000 folders and names
that in the problems, so instruction files deeper than that aren't listed.

It doesn't apply `claudeMdExcludes` either: an excluded file still shows. For what one session actually loaded,
Claude Code's `/context` and `/memory` are the ground truth.

Repo routes:

```
#/repo/<section>?item=<id>&view=<name>&q=<text>&show=<records>
```

| Param | Meaning | Example |
|---|---|---|
| `item` | the item open in the reader, by its id | `item=3f9a1c2e7b10` |
| `view` | the view open in Views, by its name (default: the first) | `view=traffic-load` |
| `q` | search text | `q=wall` |
| `show` | records shown, comma-separated (all is the default; `-` shows none) | `show=outside,build` |
| `build` | the build kept from the Build side, so switching back skips the picker | `build=relay-rebuild` |

## API

Every error response is `{ "error": string }`. A path with a malformed percent escape gets 400. A build file path
whose decoded parts hold a slash, a backslash, `.` or `..`, or that reaches outside the build folder through a link,
gets 403.

| Route | Returns |
|---|---|
| `GET /api/health` | `{ ok: true, root, pid }`: live server health and canonical checkout root |
| `GET /api/design` | `{ studies, problems, canon }`: standalone studies under `.scratch/design/<slug>/` (including `stage` with nested `kit`, `plates`, `verify`, `verification`, and `unresolvedPins`) plus read-only `canon.{tokens,kit,plates,platesDir}` (`canon.tokens.tokens.source`: `'dtcg' \| 'design-md'`), `DESIGN.md` / `PRODUCT.md`, and configured `designReferences` |
| `GET /api/design/_canon/kit/<path>` | a read-only Living Design Canon Kit file from `docs/design/` (or `.nexus/config.json` `designCanon.kit`), checked with `linkRefusal()` and `realpathSync` containment, sandboxed on same-origin fallback |
| `GET /api/design/_canon/plates/<path>` | a read-only Living Design Canon plate image/SVG from `docs/design/plates/` (or `designCanon.plates`), checked with `linkRefusal()` and `realpathSync` containment, sandboxed |
| `GET /api/design/<slug>/feedback` | `{ version: 1, updated, pins }`: permit-free visual pin feedback from `.scratch/design/<slug>/feedback.json` (empty list when absent; 403 on link escape, 404 unknown slug) |
| `POST /api/design/<slug>/feedback` | `200 { version: 1, updated, pins }`: validates and saves visual pins permit-free into `.scratch/design/<slug>/feedback.json` (removes the file when `pins` is empty; CSRF token required, zero wall permits) |
| `GET /api/design/<slug>/<path>` | a standalone design study file, sandboxed on the cockpit origin (same-origin fallback when the asset port is unreachable); opt-in `?nexus-bridge=1` injects the studio telemetry/scroll/error bridge on GET HTML only |
| `GET /api/builds` | `{ root, builds: string[], paused: string[], assets: string or null }`: `paused` names the builds a cockpit answer paused; `assets` is the asset origin's base URL, ending in `/` |
| `GET /api/builds/<build>` | the build's snapshot (below) |
| `GET /api/builds/<build>/files/<path>` | the raw file, sandboxed (see below). Only under `documents/`, `notes/`, `files/` and `concepts/`; anything else gets 403. |
| `GET /api/rules/<index>` | a static rules file the repo's `.nexus/config.json` lists, by its position, sandboxed. Read-only; 404 for anything not listed. |
| `POST /api/builds/<build>/gates/<gate>/answers` | `201 { ok, answers }`. 400 if invalid, 404 if there's no such gate, 409 if already answered. |
| `GET /api/repo` | the repo snapshot: `{ inventory, views, problems }`, the standing instructions, the declared views and any view notes that can't be used |
| `GET /api/repo/items/<id>` | `{ item, text }`: one standing instruction and its text, by its 12-character id; 404 for any other id |
| `GET /api/repo/views/<name>` | `{ view, data, error }`: a declared view and its parsed data; a data problem is `error`, not a failure; 404 for an unknown view |
| `GET /api/repo/views/<name>/files/<n>` | a gallery view's image by its position, sandboxed; 404 off the list, 413 over 10 MB |
| `GET /api/queue` | `{ mode, build, file, queue }`: Repo Change Queue from `.build/<build>/change-queue.json` (build mode) or `.nexus/change-queue.json` (idle) |
| `POST /api/queue` | `200 { ok, mode, build, file, queue }`: saves user-staged Repo Change Queue directions (CSRF token required; never grants wall permits) |
| `GET /api/reviews` | `{ reviews, problems }`: each review's request, answers (or null), and opened and read times; `problems` names any review that can't be read |
| `POST /api/reviews/<name>/answers` | `201 { ok, answers }`, as for gate answers. 400 if invalid, 404 for no such review, 409 if already answered. |
| `GET /api/events` | Server-Sent Events: `event: change`, data `{ "build": string or null }` after a build changes, `{ "repo": true }` after the repo's standing instructions, views, queue or reviews do, or `{ "design": true }` after `.scratch/design/`, `docs/design/`, configured `designCanon`, canon files, or bounded `visual-evidence.json` external sources change. Refetch that snapshot. |

Every `/api/repo` route only reads, and needs no build: any method but GET or HEAD gets 405 ("The repo view is
read-only"). A view image is served from the file nexus checked, with `Content-Security-Policy: sandbox` and
`X-Content-Type-Options: nosniff`.

Reviews and the Repo Change Queue sit beside `/api/repo`, at `/api/reviews` and `/api/queue`, so `/api/repo` stays
read-only. Their only writes are review/maintenance answers (posted once, with the same checks as gate answers below)
and staged change-queue directions (token-checked, permit-free). Nothing else on the Repo side writes: the Repo view
and the Guardrails panel only read.

A POST body over the server's limit gets 413, for gate answers and review answers alike.

The answers body is `{ "marks": { "<item>": "accepted" | "revise" | "declined" }, "notes"?: { "<item>": string } }`,
`{ "choice": "<option>" }`, `{ "choices": ["<a1>", "<a2>", ...] }`, `{ "none": true, "note": string }`, or
`{ "decision": "approve" | "send-back" }`, plus an optional `"note"`. The server sets `gate` and `submitted`.

Only the cockpit can answer:
- POSTs must be sent with `content-type: application/json` (otherwise 415);
- an `Origin` header, if present, must be the server's own; `Origin: null`, which a sandboxed page sends, is
  refused (otherwise 403);
- every request must be addressed to `127.0.0.1` or `localhost` (otherwise 403);
- POSTs must carry the `x-nexus-token` header holding the token from `<meta name="nexus-token">` in the page the
  server served. The token changes each time the server starts (otherwise 403).

The server also keeps other pages from acting as the cockpit:
- **Build files are sandboxed.** Every `/api/builds/<build>/files/...` response (documents, notes, files, and concept
  pages when no asset origin is known) carries
  `Content-Security-Policy: sandbox allow-scripts allow-popups allow-forms` and `X-Content-Type-Options: nosniff`.
  A script in one still runs, but in an opaque origin: it can't read the cockpit page or its token, and
  anything it POSTs carries `Origin: null`, which answers refuse.
- **Concept and Design pages have their own origin.** `nexus serve` also starts a files-only asset listener on a
  second, free port (or `--asset-port <n>` when pinned for tunnels) of the same host, and names it as `assets` in
  `GET /api/builds`. It serves only `<assets><build>/concepts/<path>`, `<assets>_design/<slug>/<path>`,
  `<assets>_canon/kit/<path>`, `<assets>_canon/plates/<path>`, and `GET /_ping` (with `Access-Control-Allow-Origin:
  *`, so the client falls back cleanly to same-origin sandboxed routes
  when a single-port SSH tunnel or remote editor cannot reach the asset port; any other area 403, any other method 405,
  a host other than `127.0.0.1` or `localhost` 403, and a service worker's script request, `Service-Worker: script`,
  403, so no page can register a worker over the concept origin), with
  `Content-Security-Policy: sandbox allow-scripts allow-same-origin allow-forms allow-popups` and
  `X-Content-Type-Options: nosniff`. The cockpit loads concept pages from there, in
  `<iframe sandbox="allow-scripts allow-same-origin">`, so a page's fonts, `<script type="module">` imports and
  `fetch` of files beside it load. A page there still can't answer gates: its origin isn't the cockpit's, so answers
  refuse its `Origin`; it has no token; and the API sends no CORS headers, so it can't read the cockpit's responses.
  A frame on the cockpit's own origin is only ever given `sandbox="allow-scripts"`. The client re-reads `assets` on
  every `GET /api/builds`, so after a restart concept pages follow the new port.
- **The cockpit can't be framed.** Its pages carry `Content-Security-Policy: frame-ancestors 'none'` and
  `X-Frame-Options: DENY`, so no other page can wrap it and steer clicks.
- **Every HTML response from the cockpit origin is unframeable or sandboxed:** the cockpit's pages carry
  `frame-ancestors 'none'`, and build files and rules a `sandbox` CSP. A concept frame's sandbox is chosen from its
  first `src`, and a page can navigate its own frame, so this is what keeps a frame sent to the cockpit origin from
  holding the cockpit.

**After a server restart** the open tab keeps working without a reload. When its event stream reconnects, the
cockpit re-reads the token from `/`, and if an answer is still refused with `Answers must come from the cockpit
page` it re-reads the token once and sends the answer again. Marks and the note stay in place whenever sending
fails. Only an unreachable server counts as offline (the page retries every 3 s); any other error, such as a 404
or 500, is shown as it is and tried again on the next change event, not on a timer.

```ts
interface Snapshot {
  name: string;
  build: Build | null;                       // null if build.json is unreadable (see problems)
  logs: Record<'decisions' | 'issues' | 'changes' | 'questions' | 'guardrails', LogEntry[]>;
  plan: PlanFile | null;                     // plan.json: indexed plans and kept records (contracts.md)
  phases: PlannedPhase[] | null;             // phases.json, in order; null when there is none or it can't be used
  planProgress: Record<string, PlanProgress>; // per plan ID: source ledger | record | none, read, ledger, tasks, final
  gates: { name: string; request: GateRequest; answers: GateAnswers | null; read: string | null }[];
  guardrails: { entry, state, gate, decided }[];
  rules: { index, path, problem, revision }[]; // static rules files from .nexus/config.json
  files: Record<'documents' | 'notes' | 'files' | 'concepts', { path: string; size: number; modified: string }[]>;
  problems: { file: string; message: string }[]; // shown in the cockpit; never block the rest
}
```

The field-level shapes of `Build`, `LogEntry`, `GateRequest` and `GateAnswers` are in
[contracts.md](contracts.md).

## Diagrams in documents

Mermaid diagrams use three classes, which the cockpit themes:
- `done`: solid;
- `pending`: dashed;
- `needs`: signal red, for what's waiting on the user.

See [writing.md](writing.md).
