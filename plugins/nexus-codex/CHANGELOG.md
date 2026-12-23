# Changelog

nexus follows semantic versioning.

## 2.3.0 (2026-12-23)

A new look for the cockpit, Guidance rebuilt around maps you can move around in, and every open issue settled (no
breaking changes).

- **The Daylight look:** the cockpit is now one softly lit sheet on a quieter ground, in light and dark, with a calm
  accent for where you are and what you can press. Red still means one thing: something waits on you. A red number now
  always says how many items wait. The README banners, logos and browser-tab icon match.
- **Guidance rebuilt:** four tabs, *Start here*, *How it works*, *Commands* and *Reference*. The diagrams are maps to
  drag, zoom and follow step by step, by mouse, touch or keyboard, with the same story in words beside each. Commands and
  Reference are a searchable list with one entry open at a time. Links to the old *Views* page open Reference.
- **Keyboard and screen readers:** tabs and the pin composer's kinds move by arrow key, the shortcut legend keeps Tab
  inside it, a study's pin count is read once in words, and messages about copied feedback are announced.
- **Several builds in one checkout:** the build picker marks paused builds, `GET /api/builds` lists them under `paused`,
  and Design says to choose a build when none is open.
- **Design Studio fixes:**
  - After Back, a topic in *Chosen* shows its own page, and a full-page view closes when its topic changes.
  - *Verify* names a declared target it can't show; before, another page stood in for it.
  - Pin feedback accepts everything its schema allows (up to 1 MiB) and refuses two new pins with one id, and a long
    note scrolls inside the frame.
  - The alignment grid lies inside the frame's border and follows the theme.
- **Limits and safety:** the `designReferences` walk stops after 256 checks for each entry, and the preview bridge goes
  silent after its error limit and can't be broken by what a page logs.
- **Docs corrected:** the guide and cockpit reference now say exactly when a review's answers are protected (while a
  build is active), and `SECURITY.md` names both ways the optional Obsidian plugin download can start.

## 2.2.0 (2026-12-22)

5-Beat Creative Work Breakdown Structure (CWBS) mixed-media Design Studio, `docs/design/` Living Canon with W3C DTCG
2025.10 tokens and managed `DESIGN.md` cover sync, Target-vs-Live verification (`visual-evidence.json`, `nexus design
verify`, and read-only unanchored Critic ledger), plus five field workflow hardening fixes (no breaking changes).

- **5-Beat CWBS Mixed-Media Design Studio (`design-studio-v3`):** Rebuilt `/nexus:design` around the 5-Beat funnel
  (`1 Brief & Anti-Rut · 2 Worlds · 3 Plates & Kit · 4 Structural Proof · 5 Verify`), with stage-aware `study.json`,
  zero-dependency `core/image-meta.ts` (PNG/JPEG/WebP/SVG dimensions), mixed-media HTML + raster rendering across
  `<ViewportFrame />`, `<SwipeStage />`, `<PinOverlay />`, `<StudyFilmstrip />`, `<ConceptThumb />`, and
  `concept-pick` options, hairline `<StageBar />`, `<ContactSheet />` (`Sheet`, shortcut `O`), `<PlatesTray />`
  (`Auto | Light | Dark | Check`), cross-beat `<FeedbackLedger />`, and `reference/design/kit-and-verification.md`.
- **Living Design Canon (`docs/design/`), DTCG 2025.10 Tokens & Managed `DESIGN.md` Cover:** Added cycle-safe W3C DTCG
  2025.10 token parsing (`core/dtcg.ts`) with CSS-safety validation and `DESIGN.md` fallback, `docs/design/` canon
  discovery (`kit/`, `tokens.json`, `plates/`) with optional `designCanon` overrides, upgraded read-only 7-tab
  `<CanonPane />` (`Tokens | Kit | Plates | DESIGN.md | PRODUCT.md | Brief | Refs`) with Kit Expand modal and hoisted
  `<CvdFilterDefs />`, `nexus design cover` managed root `DESIGN.md` cover sync (`core/design-cover.ts`), and atomic
  `canon-update` decommission rows (`core/decommission/canon.ts`).
- **Beat 4/5 Target-vs-Live Verification & Read-Only Critic Ledger:** Added `schemas/visual-evidence.schema.json`,
  `schemas/design-critic.schema.json`, pure-Node SHA-256 verifier (`core/visual-evidence.ts`), `nexus design verify`,
  Beat 5 `5 Verify` Target-vs-Live `Swipe` pairing with optional unpinned loopback `Live server` toggle, and read-only
  graphite `<EvidenceCriticLedger />` (`TYPE | MATERIAL | GROUND` axes, `S4–S0` severities, `Strengths to protect`,
  zero Signal Red, strictly separated from human pins and approvals), plus Beat 4 checkpoints in `/nexus:plan`.
- **Field Workflow Hardening (5 Fixes):**
  - *Orthogonal starter tags:* `core/convert/scan.ts` now emits `suggestedTags` from real repo signals (excluding
    `suggestedComponents`), and `/nexus:init` + `/nexus:convert` recommend a tailored 6–10 tag orthogonal starter set
    (`start-here`, stack/platform, cross-cutting concerns) instead of defaulting to `None`.
  - *Phase gate sequencing lock:* `core/gates.ts` (`openGate`) refuses opening `scope`, `spec`, `plan`, or `finish`
    while an earlier standard phase gate in the same phase is still open or answered-but-unapplied.
  - *Hookless `/nexus:plan` fail-fast:* Step 1 checks `nexus doctor guard` and `nexus doctor superpowers` before
    branching or `nexus new`, stopping with install/reload guidance instead of running hookless.
  - *Harness-symmetric hook activation parity:* `scripts/harness-wording.ts` and `INSTALL.md` now give each harness its
    exact hook-binding step (Claude Code `/reload-plugins`, Antigravity fresh session/restart, Codex `/hooks` trust).
  - *Decommission guardrail pre-grouping:* Added optional `"bucket": "retain" | "point-in-time"` on decommission
    guardrail rows in `schemas/gate-request.schema.json`, `GateView`, and `/nexus:decommission` to separate
    **Recommended for retention** from **Build-scoped / point-in-time** guards while keeping every row markable.

## 2.1.0 (2026-12-21)

Unified Design Studio, pure-browser Craft QA modes, upgraded Canon & WCAG 2.1 Token Workbench, Visual Pin Annotations,
permit-free Design Feedback Queue, and opt-in bridge Craft Telemetry & Runtime Error signals (no breaking changes).

- **Unified Design Studio IA (`Build › Concepts` retired):** Retired `Build › Concepts` (`ConceptsView.tsx` &
  `ConceptRound.tsx` deleted; legacy `#/concepts*` routes redirect to `#/design*`), wired active-build context into
  top-level **Design** with a two-group rail (`This build`: open rounds, `Chosen` lineage/refinements, conditional
  `Loose pages`; `Standalone`: `.scratch/design/<slug>/` studies with graphite `<pages> · <N>p` pin counts), added a
  single-home TopBar `Design` Signal-Red pip for open `concept-pick` rounds, and replaced inline round voting in
  `Build › Gate` with a lightweight `<ConceptGateCard />` handoff card (`Open in Design Studio ↗`).
- **Shared `<StudioStage />`, `<StudyFilmstrip />` & Craft QA modes:** Unified standalone studies, `~round`, and
  `~loose` behind one stage with `Strip | List` filmstrip (auto-`List` at `>4` pages, optional `study.json`
  `pages[f].thumb` poster thumbnails), built-in `More ▾` viewport presets (`1920`, `16:9` `1200×675`, `Letter`
  `816×1056`) plus custom `study.json` `presets[]`, `Light × Dark` split/swipe (even on single-page studies),
  proportionally weighted `Responsive Matrix` (`1440 + 960 + 375`), Machado 2009 SVG `CVD + Greyscale` simulator,
  virtual-viewport-scaled `Alignment Grid`, percentage-based Sync Scroll, and `?v=<mtimeMs>` scroll-preserving reload.
- **Upgraded Read-Only `Canon` & WCAG 2.1 Token Workbench:** Full `DESIGN.md` frontmatter token parsing (`colors`,
  `typography`, `spacing`, `rounded` + CSS `--var` fallback), `Tokens | DESIGN.md | PRODUCT.md | Brief | Refs`
  switcher wiring `resolveDesignReferences()` and study-local `.md` briefs, Light/Dark WCAG 2.1 contrast matrix
  (alpha-composited with palette-aware swatch grouping), click-two-swatches ad-hoc pair checker, live type/spacing
  specimens, and click-to-copy `#hex` / `var(--token)`.
- **Visual Pin Annotations & Permit-Free Design Feedback Queue:** Added `ViewportFrame`-hosted scroll-anchored
  `<PinOverlay />` (`P` mode, Swiss flat `20×20px` graphite markers, `+`/`~`/`!`/`?` kinds, viewport-locked fallback),
  ruled `<FeedbackLedger />` (`Jump`, `Resolve`/`Reopen`, `Delete`, inline two-step `Clear all`, `Copy feedback as
  prompt`, clipboard-only `Stage direction`), `schemas/design-feedback.schema.json`, CSRF-checked
  `GET`/`HEAD`/`POST /api/design/:slug/feedback` writing strictly to `.scratch/design/<slug>/feedback.json` (zero wall
  permits; deleted when empty), optional `pins[]` on `schemas/gate-answers.schema.json` with read-only replay on
  answered rounds and `nexus gate apply` pin output, and fail-silent `UserPromptSubmit` surfacing in `hooks/hook.ts`
  (both idle and active build).
- **Opt-In Bridge Telemetry, Quiet Runtime Error Badge & Studio Shortcuts:** Added `server/bridge.ts` strictly on
  opt-in `?nexus-bridge=1` GET HTML requests (`<= 5 MiB`; `Open raw` and unparameterised URLs stream untouched bytes),
  providing scroll anchoring/sync, Shadow-DOM-safe `Escape` forwarding, eager `<CraftTelemetryStrip />` (`fontFamily`,
  `fontSize`, `bgHex`, `theme: listener` / `data-attr`), and non-invasive bounded runtime error capture (25-error cap +
  overflow sentinel, graphite-only badge + `Copy errors for agent`), plus studio keyboard shortcuts
  (`1–9, S, W, M, L, T, P, G, V, C, F, Esc, ?`) with a hairline `?` `<ShortcutLegend />`.

## 2.0.0 (2026-12-20)

Major architecture, onboarding, three-space cockpit, governance lifecycle, and Design Studio release (vault contract 4).

- **Four-package distribution & modular onboarding:** Claude Code splits into a hookless, zero-overhead user installer
  (`nexus-install`: `/nexus-install:init`, `/nexus-install:convert`, `/nexus-install:align`) alongside project-scoped
  `nexus`, while Codex (`nexus-codex`) and Antigravity (`nexus-antigravity`) ship unified packages. Added modular Core +
  Optional Menu `nexus init` (`--add-harness`, `base/` vs opt-in `pack/` Obsidian split), in-situ `/nexus-install:convert`
  (`nexus convert scan`/`sanitize`), `/nexus-install:align` (`PRODUCT.md`, `DESIGN.md`, `SECURITY.md` walled via
  `staticRules`), `/nexus:ideate` (`documents/briefs/`), composite GitHub CI action (`actions/docs-check/action.yml`),
  and umbrella `nexus doctor` / `nexus doctor env`.
- **Three-space responsive cockpit (`Build | Repo | Design`) & Repo Change Queue:** Added collapsible navigation rail
  (` [ `), `375px` portrait mobile layout, Signal-Red reclamation, standalone `/_design/<slug>/<file>` serving with
  automatic single-port SSH tunnel / remote-editor fallback (`GET /_ping`), `.nexus/server.json` reuse and Windows-safe
  `nexus serve stop`, permit-free Repo Change Queue (`POST /api/queue`, `nexus queue list/clear`), anchored JSON
  indexing of `decisions.json`/`issues.json`, and symmetric `research` → `revise` gate mark contract rename.
- **Governance lifecycle & safe escape hatches:** Replaced `/nexus:audit` (`docs audit`) cleanly with five-lens
  `/nexus:maintain` (`nexus docs maintain`) backed by a permit-free `type: "maintain"` cockpit gate and `auditIgnore`.
  Added cockpit-authorised `nexus pause` / `resume` / `abandon` (walled `.resumed.json` anti-replay, `.nexus/abandoned/`,
  suffix-preserving branch renames), pre-decommission earlier-build sweeps with grouped Decommission gates and atomic
  JSON closures/supersessions (`retire-at-decommission-blocked` fixed), local-only protected-`main` PR handoff, and
  fail-closed `nexus docs upgrade --sync-blocks`.
- **Nexus Design Studio & `.impeccable/` sunset:** Added `/nexus:design` (Track A UI Studio & Track B live-data Study
  Lab), agent-callable `ui-craft` and `dataviz-craft` lenses, four workstream-neutral lazy `reference/design/` cards,
  shared Virtual Viewport Switcher (`Fit | 1440 | 960 | 375`), `ConceptFrame` `postMessage` theme sync, `Open raw`,
  `Swap A/B`, read-only `PRODUCT.md | DESIGN.md` `Canon` split pane (`>=1600px`) with `watchDesign` SSE,
  `designReferences[]` config, Direction C SVG brand kit, and `.impeccable/` retirement.
- **Superpowers compatibility:** Supported Superpowers versions are now `7.0.0`, `7.0.1`, and `7.0.2` (`6.4.1` retired).

### Breaking changes & upgrading from 1.4.x

- **Gate mark contract rename:** The `research` mark decision was renamed to `revise` across gate schemas, CLI, and
  cockpit (`Keep | Revise | Remove`). Finish or decommission any in-flight 1.4.x build before upgrading to 2.0.0.
- **`/nexus:audit` / `nexus docs audit` removed:** Replaced cleanly by `/nexus:maintain` (`nexus docs maintain`).
- **Superpowers 6.4.1 retired:** Upgrade Superpowers to `7.0.0`, `7.0.1`, or `7.0.2`.
- **Claude Code two-plugin split:** Install `nexus-install@nexus` at user scope for repo onboarding
  (`/nexus-install:init`, `/nexus-install:convert`, `/nexus-install:align`), and keep `nexus@nexus` enabled per repo
  in `.claude/settings.json`. Existing 1.4.x repos can upgrade their vault and charter blocks with
  `nexus docs upgrade --sync-blocks` and add `"harnesses"` to `.nexus/config.json`.
- **`.impeccable/` retired:** Replaced by built-in `/nexus:design`, `ui-craft`, and `dataviz-craft` skills.

## 1.4.8 (2026-12-11)

Harness compatibility update for Antigravity 1.5.29 and Claude Code 2.1.346 (no build-record format changes).

- **Antigravity hook `cwd`:** Resolve relative `run_command` paths from hook `cwd` first (falling back to
  `workspacePaths[0]`) for multi-root and subfolder sessions.
- **Antigravity fail-open docs & rule-size warning:** Document Antigravity 1.5.25+ fail-open hook behaviour, note
  subfolder `AGENTS.md` loading, and warn in `nexus docs generate` when a rule file exceeds 24,000 bytes.
- **Claude Code `Monitor` & foreground skills:** Guard `Monitor` commands alongside `Bash`/`PowerShell`, and set
  `background: false` on `/nexus:plan`, `/nexus:init`, and `/nexus:decommission`.

## 1.4.7 (2026-11-25)

Read-only vault audit against the repository (no build-record format changes).

- **`nexus docs audit`:** Compares vault notes against source commits, lists uncovered files/folders, checks open
  issues and scoped rules, and flags link or generated-file drift.
- **`/nexus:audit`:** Reviews each component (in parallel subagents where supported), double-checks high-impact
  findings, and writes an evidence-backed report and action list to `.scratch/audits/<date>-audit.md` without editing
  files.

## 1.4.6 (2026-11-25)

Outside-of-build vault maintenance and archival of phase handoff notes (no build-record format changes).

- **`/nexus:adhoc` and `nexus docs touched`:** Detect vault notes whose backing code changed outside a build, update
  those notes and monthly change logs, validate the vault, and show the diff (never commits automatically).
- **Archive phase handoffs on decommission:** Carry `.build/<build>/notes/`, `.scratch/`, and matching Superpowers run
  workspaces into `docs/superpowers/archive/<build>/_carried/` during decommission, and preserve execution workspaces
  after `nexus ledger import`.

## 1.4.5 (2026-11-21)

Antigravity and Codex polish plus upfront vault layout (no build-record format changes).

- **Vault folders at init:** `nexus init` seeds `.gitkeep` placeholders in each note class folder so agents place notes
  consistently from the first commit.
- **Antigravity & workspace plugins:** Unwrap prompt reminders into Antigravity system messages, guard
  `.agents/plugins/` and `.agents/plugins.json`, search workspace Superpowers copies first, and document workspace
  installs for isolated GUIs.
- **Harness-aware wording & checks:** Tailor skill text per harness, make `nexus doctor docs` harness-aware, enforce
  one open concept round per topic at a time, and register `northology/nexus` in `.claude/settings.json` during init.

## 1.4.4 (2026-11-17)

- **Preserve active task plan:** Approving a task-less document at a `plan`-step gate no longer replaces the phase's
  active implementation plan in the cockpit.
- **Superpowers 7.0.2:** Ignore line-wrapping differences in `nexus doctor superpowers` and support 7.0.2's
  builder-check wording.

## 1.4.3 (2026-11-10)

- **Branch-isolated phases:** Approving a finish gate closes the phase on its own branch instead of fast-forwarding
  `main`, preventing parallel worktree conflicts; `/nexus:decommission` now merges and lands the completed build on
  `main`.
- **Dark-theme dropdowns:** Fix light-on-white dropdown menus in the cockpit's dark theme.

## 1.4.2 (2026-11-09)

- **Explicit Retire / Keep controls:** Guardrail retirement rows use dedicated **Retire** / **Keep** buttons (`X`/`K`)
  so habitual accept keystrokes cannot retire a rule by mistake.
- **Full-width gate documents:** Attached specs, plans, and reports span the gate view with a right-hand table of
  contents at 1200px+.

## 1.4.1 (2026-11-03)

Remediation release with guardrail retirement and multi-harness hardening (1.4.0 records stay compatible).

- **Guardrail retirement:** Support `"retire": true` rows on guardrails gates to mark accepted guardrails `retired`
  while preserving audit history.
- **Multi-harness guard & caps:** Handle non-JSON Antigravity hook payloads safely, cover Codex `container.exec`,
  protect legacy `.agent/rules/` and `_agent*/rules/` paths, and warn when `AGENTS.md` exceeds Codex's 32 KiB limit.
- **Superpowers 7 & Repo view fixes:** Keep scope/spec gates active when Superpowers 7 skips questions, harden anchor
  validation, allow Repo review submission from card footers, and clean up test temp folders automatically.

## 1.4.0 (2026-11-02)

First multi-harness release adding Codex and Antigravity packages alongside Claude Code.

- **Three packages from one source:** `pnpm build` produces `dist/nexus/`, `dist/nexus-codex/`, and
  `dist/nexus-antigravity/` with harness-specific manifests, hooks, and skill rewrites.
- **Per-harness guard & vault generation:** Add Codex `apply_patch` / PowerShell and Antigravity hook adapters using
  explicit deny responses, protect Codex/Antigravity config paths, write Antigravity rules to `.agents/rules/` and
  Codex rules into `AGENTS.md`, and show harness-specific instruction files in the Repo view.
- **Superpowers 7.0.1:** Support per-anchor file paths for `references/fix-loop.md` and locate plugins per harness.

## 1.3.2 (2026-10-20)

- **Superpowers 7.0.0 support:** Add multi-version anchors (6.4.1 and 7.0.0) and integrate 7.0.0's builder-check
  questions into the spec gate.
- **Harness-neutral copy:** Replace Claude-specific phrasing across the cockpit, CLI, hooks, and docs with "the agent"
  and "the harness".

## 1.3.1 (2026-10-15)

- **Guard & CLI hardening:** Cover `docs/_meta/` and permanent governance files in the broken-guard fallback, keep
  finished build answers protected until decommission, reject unknown CLI flags, and validate build names.
- **Decommission & cockpit fixes:** Prevent decision overwrites on name collision, handle locked `.build/` folders
  gracefully after commit, lock gate inputs during submit, and stop prompting for `nexus ledger import` after import.

## 1.3.0 (2026-10-14)

- **Phases tab:** Track and display planned phases in `.build/<build>/phases.json`, auto-renumbering when phases split
  or drop.
- **Neutral Guidance copy:** Update Guidance pages and glossary to use "agent" and "harness" terminology, and fix anchor
  scrolling below diagrams.

## 1.2.0 (2026-10-14)

- **Build records (vault contract 3):** Save each build's final report as `docs/governance/builds/<build>.md`, add a
  Builds section to component hubs, and log only curated decisions of note into `docs/governance/decisions.json`.
- **Decommission-only governance writes:** Protect permanent governance files during builds, close fixed issues and
  supersede old decisions at decommission, and always present a decommission gate even with zero guardrails.

## 1.1.0 (2026-10-14)

- **Decommission & Reviews:** Add `/nexus:decommission <build>` to migrate finished builds into the `docs/` vault in
  one commit, plus Repo view reviews (`Keep` / `Adjust` / `Remove`) with per-row permits.
- **Guard & vault updates:** Close copy/glob/`cd` guard bypasses, add `report` class (vault contract 2) and
  `nexus docs upgrade`, and expand repo instruction inventory.

## 1.0.0 (2026-10-06)

First official release published as `nexus@nexus`: build cockpit, gates, Superpowers integration, concept rounds,
pre-write guard, and Guidance tab.

## 0.1.0 (2026-10-02 to 2026-10-06)

Initial trial builds (`claude --plugin-dir`): `.build/` phase workflow, approve/mark-list/concept-pick gates, live
light/dark cockpit, PreToolUse guard, and `nexus doctor` checks.
