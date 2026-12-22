# Design Process — Five-Beat CWBS Funnel

This card defines the procedural workflow for `/nexus:design`. Load sibling cards lazily by beat (`schools-and-registers.md`, `craft-floor.md`, `dataviz-idioms.md`, `kit-and-verification.md`). Let real context, live data, and proven code earn the design system — never invent boilerplate upfront.

## 1. Three Starting Modes

Inspect the repo before exploring aesthetics (`PRODUCT.md`, `DESIGN.md`, `docs/design/`, live CSS/Tailwind tokens, `.scratch/design/references/`):

- **Divergent (greenfield / no locked system):** Run Beats 1–5 from scratch. Explore genuinely distinct cultural and material worlds before writing component code.
- **System-Constrained (existing design system, `DESIGN.md`, or external spec):** Lock existing tokens and base primitives; diverge only on open layout, hierarchy, density, interaction, or chart idioms (Track B). Prototype with real repo tokens from Beat 2/3 onward.
- **Canon Evolution (mature `docs/design/` Living Canon):** Start from the live `kit.html`, `tokens.json`, and permanent `plates/` as the baseline; open a study only for new surfaces, structural shifts, or chart specimens, then promote deltas at Beat 5.

## 2. Five-Beat CWBS Funnel & Cockpit `StageBar`

CWBS Beats 1–5 map onto the Cockpit's five `StageBar` study tabs (`1 Brief & Anti-Rut · 2 Worlds · 3 Plates & Kit · 4 Structural Proof · 5 Verify`). Beat 3 spans tabs `3` (`stage: "kit"`) and `4` (`stage: "proof"`); Beat 4 maps to tab `5` (`stage: "verify"`); Beat 5 runs during `/nexus:decommission` and lives in the `Canon` workbench.

| CWBS Beat | Cockpit Tab / Home | Primary Output |
|---|---|---|
| **1. Frame & Anti-Rut** | `1 Brief & Anti-Rut` (`brief`) | `brief.md` with Surface Profile, 4-axis framing, Anti-Rut bans, and Track B live-data probe. Zero visuals; zero boilerplate `DESIGN.md`. |
| **2. World Shotgun** | `2 Worlds` (`worlds`) | 5–7 distinct cultural/material worlds + 1 quiet **Category Standard** exit door (`worlds/`). Pure rasters when harness image-gen exists; honest fallback to lightweight coded first-viewport sketches when absent. |
| **3. Funnel into Code** | `3 Plates & Kit` (`kit`) → `4 Structural Proof` (`proof`) | Separated `plates/` assets + Stylized Primitive Kit (`kit.html`, DTCG `tokens.json`) → Structural Proofs (`proofs/*.html`) + ~150-word Direction Contract. |
| **4. Verify & Kitchen Pass** | `5 Verify` (`verify`) | Target-vs-Live comparison, 3-dataset Kitchen Pass, hash-locked `visual-evidence.json` (`nexus design verify`), and fresh unanchored Critic (`critic.json`). |
| **5. Distill Living Canon** | `/nexus:decommission` + `Canon` | Distill `DESIGN.md` **last** from proven code; promote Living Canon (`docs/design/{kit,tokens.json,plates}`) via `canon-update` + `nexus design cover`. |

## 3. Beat Exit Criteria & Bans

| Beat | Must Be True to Advance | Hard Ban |
|---|---|---|
| **Beat 1** | Surface Profile (`Desk`/`Field`/`Editorial`), anti-references, and live-data stats (Track B) agreed. | No visuals, no CSS, no pre-written boilerplate `DESIGN.md`. |
| **Beat 2** | User picks a world or explicit hybrid from genuinely distinct directions (not colour swaps). | No jumping straight to full-app layouts or pretending CSS approximations are painted worlds. |
| **Beat 3** | Every `plates/` asset exists standalone; `kit.html` + `tokens.json` render all real controls; `proofs/*.html` compose purely from Kit + Plates. | No faking painted/organic plates in CSS/SVG; no bespoke inline controls bypassing the Kit. |
| **Beat 4** | `nexus design verify` exits `0`; 3-dataset QA clean; unanchored Critic verdict reviewed by user. | No coercing `blocked` checks to `pass`; Critic never writes `visual-evidence.json` or approves gates. |
| **Beat 5** | Promoted Canon passes containment checks; `DESIGN.md` cover synced via `nexus design cover`. | Never mutate walled `DESIGN.md` during an active build without an approved permit gate. |

## 4. Surface Registers

| Register | Best For | Structural Shape | Motion & Chrome Stance |
|---|---|---|---|
| **Operational instrument** | Live monitoring, triage, act-now tools | Glanceable status, tight scan paths, abnormal states isolated | Flat at rest, `<=150ms` transitions, zero ornament |
| **Analytical diagnostic** | Multi-view exploration, comparison, filtering | Filter-first workspace, dense tables, small multiples, honest denominators | High scanability, coordinated state, calm grounds |
| **Focused narrative brief** | Single rollout or executive impact brief | Linear arc (3s hook → 30s hold → 3m land); 3–5 premises | One authored hero moment + one bespoke visual per beat |
| **Multi-thread anthology** | Annual review or multi-stream portfolio | Overarching thesis + chaptered visual atlas (4–8 themes) | Unified grammar with a clear top orientation map |
| **Showcase / landing** | Public front door, product or docs entry | Clear proposition, focal proof, calm reading/conversion path | Strong type hierarchy, purposeful space, zero SaaS bloat |

## 5. Direction Contract (~150 Words, Internal Only)

Draft once Beat 3 converges and store beside the study (never copy manifesto prose into shipping DOM or user-facing copy):

```text
THESIS: <one-sentence aesthetic and functional bet>
OWN-WORLD: <cultural/material reference world and why it fits this domain>
STORY: <what the user feels and understands in the first 3 seconds>
FIRST VIEWPORT: <focal element, density, and immediate primary action>
SIGNATURE MECHANISM: <one earned structural/interactive detail that carries identity>
ANTI-GOALS: <named category defaults, opposites, and attractors explicitly banned>
```

## 6. Cockpit Presentation & Theme Sync

- **Standalone (pre-build / idle):** Author under `.scratch/design/<slug>/` with stage-aware `study.json` (`kit-and-verification.md`) and run `nexus serve` to compare in the **Design** space (`Single | Side by side | Swipe`, viewport switcher, `StageBar`, `Canon` split pane).
- **Active build (`.build/<name>/`):** Place round pages under `.build/<build>/concepts/<topic>/` and open a `concept-pick` gate (`"topic": "<topic>"`, `"source": "design"`, optional `meta` for Track B). Never edit pages after a round opens; new rounds use new filenames.
- **Theme sync:** Wire this listener in every interactive HTML study so the Cockpit Light/Dark toggle works cleanly:
  ```html
  <script>
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'nexus-theme') document.documentElement.dataset.theme = e.data.theme;
    });
    window.parent.postMessage({ type: 'nexus-theme-ready' }, '*');
  </script>
  ```
