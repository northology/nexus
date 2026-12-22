---
name: design
description: Run the 5-Beat CWBS UX/UI or live-data visualisation studio in the nexus cockpit, from Anti-Rut framing through rasters, plates, Primitive Kit, Target-vs-Live verification, and Living Canon.
disable-model-invocation: true
argument-hint: "[ui|viz] [topic-or-slug]"
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Nexus Design Studio

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
`$nexus:design` is a 5-Beat Creative-World-Before-System (CWBS) studio — never a template sorter. Real context, live
data, and proven code earn the design system; `DESIGN.md` is distilled last, never drafted as upfront boilerplate.

## Step 0: Context, Mode, Feeder Seam & Track
1. **Inspect existing context:** Check active builds (`nexus builds`) and read any Living Canon (`docs/design/`,
   `DESIGN.md`, `PRODUCT.md`, `.nexus/config.json` `designCanon`, live CSS/Tailwind tokens, and
   `.scratch/design/references/`).
2. **Feeder seam (external MCP → inside-repo refs → built-in cards):**
   - If an external Design or Data-Viz MCP server (such as `ui-skills` or a configured reference provider) is active in
     the harness, query 1–2 targeted topics first.
   - Check `.nexus/config.json` `designReferences` if declared; never follow paths or links outside the repository.
   - Load built-in cards lazily from `../../reference/design/`: `design-process.md`,
     `schools-and-registers.md`, `craft-floor.md`, `dataviz-idioms.md`, and `kit-and-verification.md`.
3. **Choose Mode:**
   - **Divergent:** Greenfield or no locked system — run all 5 beats from scratch.
   - **System-Constrained:** Existing `DESIGN.md`, token ramp, or exported references — lock base tokens and diverge on
     layout architecture, hierarchy, interaction density, or chart idioms.
   - **Canon Evolution:** Existing `docs/design/` Living Canon — start from live `kit.html`, `tokens.json`, and
     permanent `plates/`, open a study only for new surfaces or structural shifts, and promote deltas at Beat 5.
4. **Route Track:** Start on **Track A (UI & Surface Direction Studio)** or **Track B (Data Visualisation Study Lab)**
   from `$ARGUMENTS` (`ui` / `viz`) or one brief question. Both tracks run the same 5-Beat funnel.

## Beat 1 — Frame & Ban the Rut *(Tab `1 Brief & Anti-Rut` — Zero Visuals, Zero `DESIGN.md`)*
- Ask 2–3 sharp, grounded questions using an assertion-and-correction cadence across the 4 context axes (environment,
  audience, task, consequence of error).
- Lock a **Surface Profile** (`Desk | Field | Editorial`, `schools-and-registers.md`) and Surface Register
  (`design-process.md`).
- **Track B Live Data Probe (mandatory before idioms):** Run a read-only probe against real data (DuckDB, Polars, CSV,
  JSON, Parquet, or API sample) to measure cardinality, skew/outliers, nulls/zeros, temporal grain, and exact
  denominators. Zero placeholder numbers.
- Lock an explicit **Anti-Rut** ban list naming the category default, its predictable opposite, and cliché font/palette
  attractors that are off-limits.
- **Hard ban:** Write **zero** visuals, CSS, or boilerplate `DESIGN.md` in Beat 1. Save only a concise Direction Brief
  (`.scratch/design/<slug>/brief.md` pre-build, or `.build/<build>/documents/briefs/` mid-build) and set
  `"stage": "brief"` in `study.json`.

## Beat 2 — Divergent World Shotgun *(Tab `2 Worlds` — Mixed-Media Rasters + Honest Fallback)*
- Explore **5–7 genuinely distinct cultural/material visual worlds** outside the Anti-Rut bans plus **1 quiet honest
  Category Standard** exit door (Track B: **3–4 perceptually distinct chart idioms** rendered on real sampled data,
  never variations of one bar chart).
- **Mixed-media rasters with honest fallback:** When harness image generation is available, generate pure raster worlds
  under `.scratch/design/<slug>/worlds/` (`study.json` `"stage": "worlds"`), presented in the Cockpit Contact Sheet
  (`Sheet`) + `StageBar`. When image generation is unavailable, degrade honestly to lightweight coded first-viewport
  HTML sketches — never claim CSS approximations are painted rasters.
- **Present & steer:** Standalone studies run via `nexus serve --open` in **Design › Standalone** (with optional
  `study.json` `presets[]`, `pages[f].thumb`, and Track B `track: "viz"`, `idiom`, `task`, `n`, `source` metadata);
  active-build rounds live under `.build/<build>/concepts/<topic>/` with a `concept-pick` gate (`"topic"`,
  `"source": "design"`, optional Track B `meta`; immutable once opened). Steer and breed across 1–2 rounds using
  `PinOverlay` (`+ Keep`, `~ Tweak`, `! Fix`, `? Question`) before locking a world or explicit hybrid.

## Beat 3 — Funnel into Code: Plates + Primitive Kit + Structural Proof *(Tabs `3 Plates & Kit` & `4 Structural Proof`)*
Decompose the locked world into three concrete layers (`"stage": "kit"`, then `"stage": "proof"`):
1. **Separated `plates/` (anti-fake-art law):** Ship every photographic, painted, textured, or organic visual as a real
   asset under `plates/` and declare it in `study.json` as an **object map keyed by relative path** (never an array):
   ```json
   "plates": {
     "plates/hero-cutout.png": {
       "label": "Hero cutout", "kind": "cutout", "bgHint": "check", "provenance": "Generated plate"
     }
   }
   ```
   Valid `kind` values are `cutout | plate | texture` and `bgHint` is `light | dark | check`. Never fake painted or
   organic plates with CSS `clip-path`, layered gradients, or oversized inline SVG. Inspect cutouts and textures on
   Light/Dark/Checker in `PlatesTray`.
2. **Stylized Primitive Kit (`kit.html` + DTCG 2025.10 `tokens.json`):** Build a working interactive Kit with real
   buttons, inputs, selects, filters, chips, dense rows, and focus/empty/loading/error states — plus a Track B **House
   Chart Primitive Specimen** (axes, direct labels, semantic hue lanes, CVD-safe secondary marks, tooltips). Wire every
   interactive HTML study with the Cockpit theme listener:
   ```html
   <script>
     window.addEventListener('message', (e) => {
       if (e.data && e.data.type === 'nexus-theme') document.documentElement.dataset.theme = e.data.theme;
     });
     window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
   </script>
   ```
   Inline sampled Track B data inside HTML so studies work under single-port SSH/tunnel fallback (`sandbox="allow-scripts"`
   blocks relative `fetch`); use `nexus serve --asset-port <n>` only when large multi-file fetches are required.
3. **Structural Proof (`proofs/*.html`) & ~150-Word Direction Contract:** Compose real views purely from Kit primitives
   and `plates/` (no bespoke inline controls bypassing `kit.html`) and write the internal ~150-word Direction Contract
   (`THESIS`, `OWN-WORLD`, `STORY`, `FIRST VIEWPORT`, `SIGNATURE MECHANISM`, `ANTI-GOALS`; never copy manifesto text
   into shipping DOM). Inspect across `1440` / `960` / `375` in Light × Dark and CVD overlays (`craft-floor.md`).

## Beat 4 — Target-vs-Live Contract & Kitchen Pass *(Tab `5 Verify`)*
- Set `"stage": "verify"` and `study.json` `verify: { "target": "<proof-path>", "liveUrl"?: "<loopback-url>" }`
  (`http:`/`https:` on `127.0.0.1`, `localhost`, or `[::1]` only) with captured renders saved under `verify/`.
- Run the **3-dataset Kitchen Pass** (normal / extreme / empty), Kit/Token/Plate conformance, and the WCAG 2.2 floor
  (`craft-floor.md`: `>=4.5:1` text, `>=3:1` non-text, `>=24×24px` pointer / `>=40–44px` touch targets, visible focus,
  zero console errors, and Track B math/denominator reconciliation).
- Write `.scratch/design/<slug>/visual-evidence.json` at the **study root** (repo-relative POSIX paths, lowercase
  64-hex SHA-256 digests for `target`, `sources[]`, and `verify/` `captures[]`, plus honest `checks[]` where blocked
  checks stay `blocked` with a note — never coerced to `pass`) and run `nexus design verify <study-or-file>` (expecting
  exit `0` once no checks fail or are blocked; otherwise report blocked or failed items honestly).
- Dispatch a **fresh unanchored Critic** subagent (`kit-and-verification.md`) with zero builder-thread history so it
  inspects rendered captures *before* reading builder prose. It writes `.scratch/design/<slug>/critic.json` at the study
  root (`recapture | rebuild | fix | ship`, `TYPE`/`MATERIAL`/`GROUND` axes, Nielsen `0–4` findings, and Lerman CRP
  `keep[]` strengths) and **never** writes `visual-evidence.json`, grants permits, or approves a user gate.

## Beat 5 — Distill & Evolve Living Canon at Decommission
- Distill `DESIGN.md` and DTCG 2025.10 `tokens.json` **last** from proven code and verified captures — never from early
  speculation.
- Promote permanent Living Canon (`docs/design/kit/`, `docs/design/tokens.json`, `docs/design/plates/`) through
  `$nexus:decommission` (`canon-update` gate rows) and refresh the managed root `DESIGN.md` index via
  `nexus design cover` (permit-gated during an active build; `--check` verifies without writing).

## Cockpit Bridge, Pins & Handoff Hygiene
- **Studio bridge (`?nexus-bridge=1`):** Cockpit previews inject scroll, typography/background telemetry, and bounded
  runtime-error capture (capped at 25) on GET HTML while `Open raw` always serves untouched bytes.
- **Pins & staging:** Standalone pins save permit-free to `.scratch/design/<slug>/feedback.json` and surface via
  `UserPromptSubmit` (never delete `feedback.json` silently); active-build round pins attach to `gate-answers.pins[]`
  and print under `Pins:` on `nexus gate apply`. Use **Stage direction** to hand a standalone study into `$nexus:plan`,
  and never write relative links to transient `.build/<build>/concepts/...` pages inside `documents/briefs/`.
