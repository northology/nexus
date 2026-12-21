# Design Process — Diverge, Compare, Converge

This card defines the procedural workflow for `/nexus:design`. It is a sequence of steps, not a template library: let the user's context, real data, and product canon earn the layout, typography, and colour world.

## 1. Two Modes Before Sketching

Inspect the repository before exploring aesthetics (`PRODUCT.md`, `DESIGN.md`, CSS/Tailwind tokens, component libraries, `.scratch/design/references/`, or optional user-installed design MCPs):

- **Divergent Mode (greenfield / no locked system):** Explore 2–3 genuinely distinct design schools, surface registers, type pairings, and colour atmospheres. Never produce three colour swaps of the same wireframe.
- **System-Constrained Mode (existing design system, `DESIGN.md`, or Figma spec):**
  - **Lock** existing colour tokens, typography scale, spacing tokens, and base component primitives (read from `DESIGN.md`, live CSS/Tailwind tokens, exported W3C JSON/PNGs in `.scratch/design/references/`, or a user-installed Figma MCP).
  - **Diverge only on open decisions:** layout architecture, information hierarchy, interaction density, workflow choreography, and data-visualisation idioms (Track B).
  - Build cockpit HTML studies using the repository's real CSS token values from Round 1 so prototypes read like the shipping product.

## 2. Surface Registers

Choose the register that matches the job before drafting structure:

| Register | Best For | Structural Shape | Motion & Chrome Stance |
|---|---|---|---|
| **Operational instrument** | Live monitoring, triage, act-now tools | Glanceable status, tight scan paths, abnormal states separated clearly | Flat at rest, restrained transitions (<=150ms), zero decorative choreography |
| **Analytical diagnostic** | Multi-view exploration, comparison, filtering | Decision- and filter-first workspace; dense tables, small multiples, honest denominators | High scanability, coordinated state, calm reading surfaces |
| **Focused narrative brief** | Single program, rollout, or executive impact brief | Linear arc (3s hook -> 30s hold -> 3m land); 3–5 core premises | One authored hero moment + one bespoke visual per beat |
| **Multi-thread anthology** | Broad annual review or portfolio across streams | Overarching thesis + chaptered visual atlas (4–8 themes) supporting skim and drill-down | Unified visual language with a clear orientation map up top |
| **Showcase / landing** | Public introduction, product or documentation front door | Clear proposition, focal visual proof, calm conversion or reading path | Strong typographic hierarchy, purposeful spacing, zero stock SaaS bloat |

## 3. Double Diamond Loop

1. **Frame (Problem space):**
   - Run the 4-axis context-of-use interview (`schools-and-registers.md`) and lock explicit **anti-references** ("feels wrong if it looks like...").
   - For Track B (Data Viz), interrogate live source data first (`dataviz-idioms.md`) — never sketch around fake numbers.
2. **Align on structure before styling:**
   - Pitch the information hierarchy, focal point, primary user action, and section/chapter map in plain language before writing CSS.
3. **Diverge into 2–3 real HTML studies:**
   - Build self-contained interactive HTML pages with real domain copy, real layout physics, and real typography (never `Lorem ipsum`).
   - Wire the cockpit theme listener so every study responds cleanly to the Light/Dark switch:
     ```html
     <script>
       window.addEventListener('message', (e) => {
         if (e.data && e.data.type === 'nexus-theme') {
           document.documentElement.dataset.theme = e.data.theme;
         }
       });
       window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
     </script>
     ```
4. **Visual self-critique before showing (`craft-floor.md`):**
   - Render and inspect screenshots at desktop (`1440px` / `1920px`) and target narrow/mobile (`960px` / `375px`) widths before presenting options. Fix collisions, clipping, contrast gaps, and boilerplate drifts first.
5. **Compare in the Cockpit:**
   - **Pre-build / standalone:** Place studies under `.scratch/design/<slug>/` (plus optional `study.json` metadata for Track B) and launch `nexus serve` so the user compares options in the **Design** space (`Single | Side by side | Swipe`, Virtual Viewport Switcher `Fit | 1440 | 960 | 375`, `Canon` split pane).
   - **Mid-build (active `.build/<name>/`):** Place option pages under `.build/<build>/concepts/<topic>/` and open a `concept-pick` gate with `"topic": "<topic>"` and `"source": "design"` on each option (plus optional `meta` for Track B). Never edit pages after a round opens; new rounds use new filenames.
6. **Converge, prune, and hand off:**
   - Record the user's pick or hybrid ("A's grid + B's ground and type"), prune discarded experiments cleanly once settled, and write a concise **Visual Direction & Token Brief** (Track A) or **Chart Spec** (Track B) beside the winning specimen.
   - Flag concrete token deltas to calibrate back into `DESIGN.md` (via permit gate if a build is active, or directly / via `/nexus:maintain` when idle).
   - When `/nexus:plan` starts a build, ingest the winning brief into `.build/<build>/documents/briefs/` and winning specimens into `concepts/`.
