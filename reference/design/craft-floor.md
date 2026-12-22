# Visual Craft Floor & Kitchen Pass QA

This card sets the baseline craft floor for `/nexus:design` and `ui-craft`. It never prescribes a single aesthetic — it eliminates generic boilerplate defects, enforces real asset discipline, and requires multi-state pixel verification before showing work.

## 1. Hard Anti-Boilerplate Bans & Plate-vs-Code Law

Reject these generic default scaffolds unless explicitly mandated by a locked system:

- **Plate-vs-Code Law:** Painted, photographic, or organic textures, backgrounds, and illustrations ship as real standalone assets under `plates/` (declared in `study.json` or `docs/design/plates/`). **Never** approximate painted or organic artwork with CSS `clip-path` polygons, stacked gradients, or oversized inline SVGs.
- **No identical icon + big-number KPI card grids** repeating four identical bordered boxes across the top of a page.
- **No uppercase `01 / SECTION` eyebrow kickers** (CSS `text-transform: uppercase` or hand-typed ALL-CAPS mono labels) stacked above headings.
- **No nested cards inside cards** or heavy drop shadows doing the work of spacing, alignment, and 1px hairlines.
- **No pure `#000000` on `#FFFFFF` extremes** for sustained reading surfaces; use intentional tinted grounds and softened dark surfaces.
- **No decorative gradient text, one-sided accent stripes, or emoji standing in for crisp icons.**
- **No unstyled browser-default controls** (`<select>`, checkboxes, range sliders, scrollbars) clashing with the Kit.
- **No `Lorem ipsum` or fake round numbers** — use realistic domain strings, authentic edge-case lengths, and sampled real figures.

## 2. Typography, Measure & Rhythm

- **Disciplined type scale:** Define 4–6 intentional steps and build hierarchy through weight, spacing, and alignment rather than ad-hoc pixel sizes.
- **Readable measure:** Cap body prose at `54-72ch` (`line-height: 1.5-1.65`); let tables, code, and charts expand cleanly across the grid.
- **Tabular numerals:** Apply `font-variant-numeric: tabular-nums` (or a crisp monospace face) on counts, timestamps, metrics, and aligned columns.
- **Consistent spacing scale:** Derive gaps and padding from one rhythm (`4 / 8 / 12 / 16 / 24 / 32 / 48px`) and group related items tighter than separate sections.

## 3. WCAG 2.2 Contrast, Target & Motion Floor

Defer to repo `DESIGN.md` and `docs/design/tokens.json` first whenever working inside a repository with an established canon, and never round contrast ratios upward (e.g., `4.46:1` fails `4.5:1`):

| WCAG 2.2 Check | Minimum Floor | Enforcement Detail |
|---|---|---|
| **Text contrast (`1.4.3`)** | `>=4.5:1` body/label; `>=3:1` large (`>=18px` bold / `>=24px`) | Verified unrounded in both light and dark themes |
| **Non-text contrast (`1.4.11`)** | `>=3:1` against adjacent grounds | Input borders, focus rings, active indicators, and chart marks |
| **Text spacing (`1.4.12`)** | Unclipped at `1.5×` line, `2×` paragraph, `0.12em` letter, `0.16em` word | Containers expand cleanly with zero text overlap or truncation |
| **Focus not obscured (`2.4.11`)** | Visible `:focus-visible` indicator | Sticky headers, toolbars, and drawers never cover focused controls |
| **Target size (`2.5.8` / `2.5.5`)** | `>=24×24px` **Desk** (`2.5.8`); `>=44×44px` **Field**/touch (`2.5.5`) | Mobile inputs `>=16px` font size; zero unintended horizontal overflow |
| **Reduced motion (`2.3.3`)** | Honour `prefers-reduced-motion: reduce` | Remove non-essential motion; keep operational transitions `<=150-200ms` |

## 4. Kitchen Pass — 3-Dataset QA & Kit Conformance

Never declare a study, proof, or live page ready from source code alone. Render and inspect real captures across states before handing to the user or the unanchored Critic (`kit-and-verification.md`):

1. **Three-dataset walkthrough:** Render and inspect every view against three concrete data shapes:
   - **Normal data:** Realistic everyday labels, counts, timestamps, and chart density.
   - **Extreme data:** 60-character labels, high row/series volume, extreme numeric outliers, and dense wrapping edge cases.
   - **Empty & error states:** Zero-row tables, missing or suppressed metrics, failed fetches, and degraded loading states.
2. **Multi-viewport & theme pass:** Inspect desktop (`1440px` / `1920px`) and narrow/mobile (`960px` / `375px`), in both light and dark themes when supported.
3. **Typography & readability stress:** Confirm headlines wrap cleanly, focal hierarchy reads in under 3 seconds, and WCAG `1.4.12` text-spacing stress causes zero clipping.
4. **Kit, Token & Plate conformance:**
   - **Zero bespoke control drift:** Every filter, `<select>`, dropdown, button, chip, and input matches the Beat 3 `kit.html` primitives and `tokens.json` tokens — no one-off inline overrides.
   - **Every declared plate rendered:** Every asset in `plates/` (and `study.json` `"plates"`) renders cleanly with zero broken paths, harsh alpha halos, `bgHint` mismatches, or distorted aspect ratios.
5. **Collisions, focus & runtime cleanliness:** Confirm zero overlapping axis labels/annotations, zero sticky-bar occlusion of `:focus-visible` (`2.4.11`), zero unintended horizontal scrollbars, zero console errors, and zero failed local requests.
6. **Fix before handoff:** Resolve every defect caught in the Kitchen Pass before hashing `visual-evidence.json`, invoking the unanchored Critic, or opening a user review gate.
