# Design Schools, Surface Profiles & Anti-Rut Framing

Design schools are tools in a kit, not team allegiances. Ground every aesthetic decision in ISO 9241-11 context of use: **who is looking, doing what, in what conditions, and what does an error cost?**

## 1. Surface Profile Switch (Linked to ISO 9241-11)

Pick the governing Surface Profile in Beat 1 before sketching; it sets density, target-size floor, and typographic pacing across the four ISO 9241-11 axes:

| Surface Profile | Typical Context | Density & Scale | Target & Contrast Floor |
|---|---|---|---|
| **Desk** | Seated specialist/analyst console, pointer + large monitor | Compact, high-scanability grids, tabular numerals, tight panel rhythm | WCAG 2.2 AA `24px` target floor (`2.5.8`); calm neutral grounds |
| **Field** | Tablet, vehicle cab, outdoor glare, touch, motion, glance | Low-clutter high-salience cards, explicit visual grouping, redundant cues | `44px` working touch floor (`2.5.5`); elevated contrast margins |
| **Editorial** | Executive brief, report, documentation, public narrative | Expressive display scale, generous `54-68ch` prose measure, tactile pacing | Clean reading contrast; deliberate whitespace over dense chrome |

| ISO 9241-11 Axis | One End | Other End | What It Changes |
|---|---|---|---|
| **Environment & device** | Field / glare / touch / narrow width | Desk / seated / wide monitor / pointer | `44px` vs `24px` targets, contrast headroom, glance density |
| **Audience** | Public / unfamiliar (zero jargon) | Internal / specialist (daily shorthand) | Plain explicit labels and legends vs compact specialist density |
| **Task** | Operational (monitor, triage, act-now) | Analytical (explore, compare, synthesize) | Single-glance abnormal salience vs small multiples and tables |
| **Consequence of error** | Missed alert (late or skipped action) | Misread trend (slow judgment drift) | Redundant position+shape+word cues vs honest scales and uncertainty |

## 2. Anti-Rut Lock Protocol

Before generating any Beat 2 visual or HTML sketch, record three explicit bans in `brief.md` so exploration does not collapse into generic defaults:

1. **Ban the category default:** Name the cliché layout/look this domain always produces (e.g., "generic SaaS sidebar + 4 KPI cards").
2. **Ban its predictable opposite:** Name the kneejerk reaction people reach for next (e.g., "neon cyberpunk dark mode" or "sterile blank white minimal").
3. **Ban overused AI attractors unless earned:** Explicitly ban default gradient blobs, purple/cyan glow palettes, and default generic display/sans pairings unless the domain genuinely calls for them.
4. **Keep one quiet Category Standard exit door:** Among the 5–7 Beat 2 worlds, include **one** restrained, impeccably crafted conventional option so choosing familiarity is a deliberate user decision rather than inertia.

## 3. Structural DNA Cards (Generative Lenses, Never Clones)

| School / Lens | Core Structural DNA | Excels At | Characteristic Failure Mode |
|---|---|---|---|
| **Swiss typographic grid** | Modular grid, hairline rules, disciplined grotesque + mono pair, alignment over ornament | Information-heavy workspaces, structured catalogues | Rigid or cold when reflowed poorly |
| **Information-design minimalism** | High data-ink ratio, direct labels, tabular figures, sparklines/bullet bars over gauges | Analytical dashboards, dense diagnostic comparisons | Stripped so bare first-time readers lose orientation |
| **Operator-console / HMI** | Calm neutral field at rest; accent reserved strictly for abnormal states; redundant cues | Live telemetry, operational monitoring, alert triage | Austere for exploratory or public storytelling |
| **Editorial / folio** | Expressive display/body contrast, `54-68ch` measure, deliberate whitespace, paced chapters | Executive briefs, long-form reports, anthologies | Too slow for rapid triage; breaks when crammed |
| **Professional instrument** | High-density aligned readouts, mono telemetry, keyboard-first split panes | Developer, engineering, and financial workbenches | Opaque to occasional users without focal hierarchy |
| **Public-sector plain clarity** | Plain language, high contrast, unmistakable form/focus states, zero cleverness | Public portals, forms, accessibility-critical flows | Under-serves dense specialist comparison if too sparse |
| **Scandinavian quiet craft** | Soft tinted off-white/charcoal grounds, subtle hairlines, first-class light and dark modes | Calm daily workspaces, knowledge and team tools | Low contrast if tinted greys drift too close |
| **Utilitarian archival desk** | Ruled-sheet or index-card structure, crisp borders, metadata strips, ledger discipline | Research libraries, review queues, audit logs | Looks dated when borders stack into nested boxes |
| **Cartographic / spatial sheet** | Map or diagram as primary canvas, minimal HUD controls, clear figure-ground separation | Spatial tools, network topologies, field planners | Heavy chrome obscures the canvas |
| **Expressive / tactile print** | Bold display type, asymmetrical pacing, strong colour blocking, real plates/textures | Launches, editorial showcases, brand-led stories | Distracts from repeated daily quantitative tasks |

## 4. Blending Without Mud (Layer Governance)

Assign **one lens per layer** and block leakage across boundaries:

- **Data layer** (charts, marks, tables): Information-design minimalism — zero decorative shadows, gradients, or brand clutter on marks.
- **Layout layer** (grid, spacing, rhythm): Swiss grid or Editorial pacing adapted cleanly across viewports.
- **Status layer** (alerts, needs-you indicators): Operator-console discipline — reserve strong signal colour strictly for abnormal or action-required states.
- **Chrome layer** (navigation, map HUDs): Systematised Kit controls; translucency only sparingly over imagery, never behind data or status chips.
- **Narrative layer** (briefs, annotations): Editorial measure (`54-68ch`), scannable headings, plain wording.

## 5. Framing Red Flags

- Picking a school from fashion instead of the Surface Profile and ISO 9241-11 axes.
- Placing soft glass or faint borders on `Field` glare-prone or decision-critical surfaces.
- Producing Beat 2 options that share one wireframe and only swap colours — true divergence changes hierarchy, material world, density, or primary interaction.
