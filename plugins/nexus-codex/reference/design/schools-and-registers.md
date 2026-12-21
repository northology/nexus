# Design Schools & Context-of-Use Framing

Design schools are tools in a kit, not team allegiances. Every school solves one class of problem well and fails predictably when used on the wrong surface. Ground every choice in ISO 9241-11's definition of context of use: **who is looking, doing what, in what conditions, and what does an error cost?**

## 1. The Four Axes

| Axis | One End | Other End | What It Changes |
|---|---|---|---|
| **Environment & device** | **Field / mobile:** glare, glance, touch, motion, constrained width | **Desk / studio:** seated, sustained attention, large monitor, pointer | Target size (`44px` touch vs compact desktop), contrast margin, density per glance |
| **Audience** | **Public / unfamiliar:** unknown readers, zero assumed jargon | **Internal / specialist:** daily users carrying learned conventions | Explicit plain labels and legends vs compact shorthand and dense tables |
| **Task** | **Operational:** monitoring, triage, act-now | **Analytical:** exploration, comparison, long-horizon synthesis | Single-glance summary and abnormal salience vs small multiples and rich tables |
| **Consequence of error** | **Missed alert:** late or missing action | **Misread trend:** judgment drifts over weeks | Redundancy (position + shape + word) vs honest scales, visible uncertainty, annotation room |

## 2. Structural DNA Cards (Use as Generative Lenses, Never Clones)

| School / Lens | Core Structural DNA | Excels At | Characteristic Failure Mode |
|---|---|---|---|
| **Swiss typographic grid** | Strict modular grid, hairline rules, disciplined grotesque + mono data pair, tight size scale, alignment over ornament | Information-heavy workspaces, planning tools, structured catalogues | Rigid or cold when reflowed poorly; can feel sterile on warm editorial topics |
| **Information-design minimalism** | High data-ink ratio, direct labels, tabular figures, sparklines/bullet bars over gauges, zero decorative fluff | Analytical dashboards, dense diagnostic views, comparative tables | Stripped so bare that first-time readers lose orientation or units |
| **Operator-console / HMI** | Calm neutral grey field at rest; colour reserved strictly for abnormal states; redundant shape + text + colour cues | Act-now operational monitoring, live telemetry, alert triage | Flat greyness feels austere for exploratory or public reading |
| **Editorial / folio** | Clear typographic hierarchy (display serif or crisp sans + generous measure `54-68ch`), deliberate whitespace, narrative pacing | Executive briefs, long-form reports, data stories, multi-chapter anthologies | Too slow for rapid scanning; breaks down when crammed with controls |
| **Professional instrument** | High-density panels, aligned readouts, monospace telemetry, keyboard-first workflows, split panes | Developer tools, financial/engineering consoles, power-user workbenches | Opaque to occasional users; overwhelming without clear focal hierarchy |
| **Public-sector plain clarity** | Plain language, high contrast, unmistakable form/focus states, generous spacing, zero cleverness | Public portals, forms, documentation, accessibility-critical workflows | Can under-serve dense specialist comparison when kept too sparse |
| **Scandinavian quiet craft** | Warm or cool tinted off-white grounds, soft structural hairlines, tactile restraint, first-class light and dark modes | Calm daily tools, knowledge workspaces, personal or team productivity apps | Low contrast if tinted greys drift too close together |
| **Utilitarian archival desk** | Index-card or ruled-sheet metaphors, crisp borders, metadata strips, print-inspired ledger structure | Research libraries, record browsers, review queues, audit logs | Looks dated if borders stack into nested boxes |
| **Cartographic / spatial sheet** | Map or diagram as primary canvas, floating minimal HUD controls, scale bars, clear figure-ground separation | Spatial tools, network topologies, architecture canvases, field planners | Controls obscure the canvas when chrome grows heavy |
| **Expressive / tactile print** | Bold display typography, asymmetrical pacing, strong colour blocking, curated texture or illustration | Launches, editorial showcases, brand-led storytelling, anthologies | Distracts from repeated daily tasks or subtle quantitative comparisons |

## 3. Blending Without Mud (Layer Governance)

Real products often combine two or three lenses. Keep them coherent by assigning **one lens per layer** and refusing leakage across boundaries:

- **Data layer** (charts, marks, tables): Information-design minimalism — zero decorative shadows, gradients, or brand clutter on data marks.
- **Layout layer** (grid, spacing, alignment): Swiss grid or Editorial pacing adapted cleanly to narrow viewports.
- **Status layer** (alerts, needs-action indicators): Operator-console discipline — reserve strong accent colour strictly for abnormal or action-required states.
- **Chrome layer** (overlays on maps/imagery, top navigation): Systematised controls; translucent or elevated surfaces allowed only sparingly over imagery, never behind data or status chips.
- **Narrative layer** (briefs, annotations, summaries): Editorial measure (`54-68ch`), scannable headings, plain wording.

## 4. Red Flags When Framing

- Choosing a school by fashion or team habit instead of the four axes.
- Putting translucent glass or soft shadows on glare-prone or decision-critical surfaces where contrast margins drop.
- Keeping identical content and swapping only colour themes between Round 1 options — true divergence changes hierarchy, density, or primary interaction model.
