---
name: design
description: Run a procedural UX/UI or live-data visualisation concepting studio in the nexus cockpit, pre-build or mid-build, with divergent HTML comparison and craft self-critique.
disable-model-invocation: true
argument-hint: "[ui|viz] [topic-or-slug]"
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Nexus Design Studio

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
`$nexus:design` is a procedural creative and data-visualisation studio — never a template sorter. Let context of use,
real data, and repo canon earn every layout, type scale, and chart idiom.

## Step 0: Detect Context, References & Track
1. Check whether a build is active (`nexus builds`) and inspect existing repo canon (`PRODUCT.md`, `DESIGN.md`,
   CSS/Tailwind tokens, component libraries, and `.scratch/design/references/`).
2. **Feeder seam (optional external provider -> local refs -> built-in cards):**
   - If an external Design or Data-Viz MCP server (such as `ui-skills` or a configured design reference provider) is
     available in the active harness, query it purposefully for targeted specimens or idiom guidance first.
   - Check `.nexus/config.json` `designReferences` (if configured) for curated inside-repo specimens; never follow
     paths or links outside the repository.
   - Read the compact built-in reference cards lazily as needed from `../../reference/design/`:
     `design-process.md`, `schools-and-registers.md`, `dataviz-idioms.md`, and `craft-floor.md`.
3. **Choose Mode:**
   - **Divergent Mode** (greenfield / no locked visual system): explore 2–3 genuinely distinct design schools, grids,
     typography pairings, and colour atmospheres.
   - **System-Constrained Mode** (existing `DESIGN.md`, CSS/Tailwind tokens, exported W3C tokens/PNGs in
     `.scratch/design/references/`, or a user-installed Figma MCP): lock existing colour, type, spacing, and base
     component tokens; diverge only on layout architecture, information hierarchy, interaction density, and Track B
     chart idioms. Build prototypes with the repo's real token values from Round 1.
4. **Route Track:** If `$ARGUMENTS` names `ui` or `viz`, start there; otherwise ask concisely whether this session is
   **Track A (UI & Surface Direction Studio)** or **Track B (Data Visualisation Study Lab)**.

## Track A — UI & Surface Direction Studio
1. **Context-of-Use & Anti-Reference Interview (`schools-and-registers.md`):**
   - Frame the surface on the 4 axes: environment/device (field vs desk), audience (public vs internal specialist),
     task (operational act-now vs analytical explore/compare), and consequence of error (missed alert vs misread trend).
   - Pick the surface register (`design-process.md`) and lock explicit anti-references ("feels wrong if it looks like…").
2. **Align on Structure Before Styling:**
   - Propose 2–3 genuinely divergent structural lenses (never 3 colour swaps of one wireframe) and confirm information
     hierarchy, focal point, and primary user action in plain words before writing CSS.
3. **Build 2–3 Self-Contained Interactive HTML Studies:**
   - Use realistic domain copy, authentic edge-case lengths, and real typography (never `Lorem ipsum`).
   - Wire the cockpit theme listener so every study flips cleanly with the Cockpit Light/Dark toggle:
     ```html
     <script>
       window.addEventListener('message', (e) => {
         if (e.data && e.data.type === 'nexus-theme') document.documentElement.dataset.theme = e.data.theme;
       });
       window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
     </script>
     ```
4. **Visual Self-Critique Before Showing (`craft-floor.md`):**
   - Inspect rendered screenshots at desktop (`1440px` / `1920px`) and narrow/mobile (`960px` / `375px`), light and
     dark. Enforce the craft floor: no generic icon+KPI card grids, no uppercase `01 / SECTION` kickers, no pure
     `#000`/`#fff` reading grounds, no unstyled native controls, verified text/non-text contrast and zero clipping.
   - Be honest in your handoff and `concept-pick` gate `why`: state the structural divergence axes between options and
     explicitly list which viewports and themes were visually verified (or state `"not visually checked"` if no
     browser/screenshot runner was available).
5. **Present in the Cockpit:**
   - **Pre-build / standalone:** Write pages under `.scratch/design/<slug>/` (plus optional UTF-8 no-BOM `study.json`
     shaped `{ "title", "track": "ui"|"viz", "idiom"?, "task"?, "n"?, "source"?, "presets"?: [{ "label", "width",
     "height" }], "pages": { "a.html": { "label", "thumb"?, ... } } }`), start `nexus serve --open` if not already
     running, and direct the user to the Cockpit **Design** space (`Single | Side by side | Swipe | Light × Dark |
     Matrix`, `Fit | 1440 | 960 | 375 | More ▾`, CVD/grid overlays, and the read-only **Canon & WCAG 2.1 Token
     Workbench**).
     - `presets[]` accepts up to 4 custom presets (label 1–24 chars, integer width/height 240–3840 px) alongside the
       built-in `1920`, `16:9` (`1200×675`), and `Letter` (`816×1056`) entries under `More ▾`.
     - `pages[f].thumb` accepts an inside-slug `.png`, `.jpg`, `.jpeg`, `.webp`, or `.svg` preview image so the
       filmstrip can show static thumbnails instead of live 1280×800 iframes (above 4 pages, it defaults to `List`).
   - **Mid-build (active `.build/<name>/`):** Write pages under `.build/<build>/concepts/<topic>/` and open a
     `concept-pick` gate (`../../reference/gates.md`) with `"topic": "<topic>"` and
     `"source": "design"` on each option. Never edit a page after its round opens; a new round gets new filenames.
     Open rounds appear inside **Design › This build** (`#/design/~round`) with a handoff card under `Build › Gate`.
6. **Iterate on Visual Pins & Telemetry Signals:**
   - **Opt-in studio bridge (`?nexus-bridge=1`):** Cockpit previews automatically load HTML studies with
     `?nexus-bridge=1` (while `Open raw ↗` always serves untouched bytes). The bridge reports live scroll position,
     computed typography & background telemetry (`fontFamily`, `fontSize`, `bgHex`, `theme: listener` vs `data-attr`),
     and bounded runtime errors (`js`, `resource`, `rejection`, non-invasive `console.error`, capped at 25). When a
     user pastes runtime errors copied from the quiet graphite badge, fix them in the study HTML and reload.
   - **Standalone visual pin feedback (`.scratch/design/<slug>/feedback.json`):** Reviewers drop scroll-anchored
     pins (`+ Keep`, `~ Tweak`, `! Fix`, `? Question`) in **Pin** mode (`P`). Unresolved pins persist permit-free
     and surface automatically via `UserPromptSubmit` on every prompt (active build or idle), or via the user's
     1-click **Copy feedback as prompt**. Address each pin cleanly and report changes so the user can resolve or
     clear pins in Design Studio (never delete or overwrite `feedback.json` silently).
   - **Active-build round pins (`gate-answers.pins[]`):** Pins dropped during an open `concept-pick` round attach to
     the vote and print in `nexus gate apply` output under `Pins:`. Read them alongside any vote note before opening
     the next round or implementing the pick.
7. **Converge & Hand Off:**
   - Once the user picks a direction or hybrid, prune discarded variants and save a concise **Visual Direction & Token
     Brief** beside the winning specimen (in `.scratch/design/<slug>/` pre-build for `$nexus:plan` ingestion, or in
     `.build/<build>/documents/briefs/` mid-build). The user can also click **Stage direction** on standalone studies
     to copy a clipboard-only Markdown direction brief (with active view, canon docs, and open pins) straight into
     `$nexus:plan`. Do not link transient `.build/<build>/concepts/...` HTMLs with relative Markdown links inside
     `documents/briefs/` (they break after decommission); reference the direction by name/token spec instead. Flag
     concrete token deltas to calibrate into `DESIGN.md`.

## Track B — Data Visualisation Study Lab
1. **Interrogate Live Data First (`dataviz-idioms.md`):**
   - Run a read-only probe against real data (DuckDB, Polars, CSV, JSON, Parquet, or API sample) to measure
     cardinality, skew/outliers, zeros/nulls, temporal grain, and exact denominators. Zero fake placeholder numbers.
   - State the domain situation, **what** (data abstraction), and **why** (exact analytical task).
2. **Propose 3–4 Genuinely Distinct Idioms:**
   - Choose 3–4 perceptually valid encodings matched to the measured data shape (not 3 variations of one bar chart).
3. **Render Interactive HTML Chart Studies on Real Sampled Data:**
   - Build real interactive studies (real tooltips, hover states, and real label-collision exposure) with the cockpit
     `postMessage` theme listener above.
   - **Single-port remote/tunnel compatibility:** Inline the sampled JSON/JS dataset directly inside each study HTML so
     studies render reliably even under single-port SSH/tunnel fallback (`sandbox="allow-scripts"` opaque origins block
     relative `fetch('./data.csv')`). Use `nexus serve --asset-port <n>` when large multi-file fetches are required.
   - Record study metadata in `.scratch/design/<slug>/study.json` (pre-build) or `options[].meta` on the `concept-pick`
     gate (mid-build): `{ "track": "viz", "idiom": "...", "task": "...", "n": ..., "source": "..." }`.
4. **Self-Critique, Polish & Chart Spec Handoff:**
   - Verify semantic colour separation (one hue lane per unrelated measure), CVD-safe secondary encoding, direct
     labelling, honest zero/scale rules, and responsive behaviour. Freeze the winning HTML specimen + **Chart Spec**
     for `$nexus:plan` or direct implementation.
