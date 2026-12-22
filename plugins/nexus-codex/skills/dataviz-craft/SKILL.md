---
name: dataviz-craft
description: Enforce Munzner encoding rigour, live-data verification, House Chart Primitive consistency, semantic colour separation, WCAG 2.2/CVD safety, and Kitchen Pass QA whenever building or auditing visualisations.
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Data Visualisation Craft Lens

Apply these encoding and truthfulness invariants whenever building, editing, or reviewing charts, dashboards, D3/SVG or
Canvas visualisations, small multiples, or maps (during `$nexus:plan`, `$nexus:design viz`, or ad-hoc data work).

## External Feeder, Living Canon & House Chart Specimen
- **Feeder seam:** If an external Data-Viz or Design MCP is available, query relevant idiom or craft references first;
  check repo-local `.nexus/config.json` `designReferences` if declared; fall back cleanly to the invariants below,
  `../../reference/design/dataviz-idioms.md`, and `../../reference/design/kit-and-verification.md`.
- **Defer to Living Canon & House Chart Primitive:** Anchor chart grounds, axes, rules, typography, and annotation text
  to the repo's `docs/design/` (`kit.html` House Chart Primitive Specimen, DTCG `tokens.json`) or `DESIGN.md` neutral
  tokens while keeping quantitative colour lanes strictly distinct.
- **No fake-art plates:** When editorial or map context needs organic textures or raster basemaps, ship them as real
  separated assets in `plates/` rather than fragile CSS hacks or bloated inline SVG illustrations.

## Munzner What / Why / How Against Real Data
- Inspect live data before committing to an idiom: measure cardinality, skew/outliers, zeros/nulls, temporal grain, and
  exact denominators. Never design around invented placeholder numbers.
- Match the encoding to the analytical task by perceptual rank (aligned position > length > slope > area > luminance):
  - High cardinality (>12 categories) -> sorted horizontal bars, Cleveland dot plots, or faceted small multiples.
  - Rank/period change -> slope charts, bump charts, or connected dot plots rather than cluttered grouped bars.
  - Distribution -> beeswarm/strip + median/IQR band, ridgelines, or ECDF instead of bare averages hiding spread.
  - Multi-series over time -> <=4 directly labelled lines or shared-scale small multiples (never tangled spaghetti lines
    or arbitrary dual Y-axes).

## Semantic Colour, WCAG 2.2 / CVD Safety & Honest Scales
- **One hue lane per unrelated variable:** Never reuse the same accent hue across adjacent charts to mean different
  variables or measures.
- **Never encode by hue alone:** Pair colour with position, shape, stroke dash/weight, solid vs hollow fills, or direct
  end-of-series labels so every chart survives Protanopia, Deuteranopia, Tritanopia, and Greyscale (`>=3:1` graphical
  mark contrast, `>=4.5:1` label contrast, `>=24×24px` interactive hit targets).
- **Direct labelling & collision avoidance:** Label series, thresholds, and standout points directly on the plot; avoid
  rotated axis labels, overlapping text, and eye ping-pong to distant legends.
- **Honest baselines & small-n care:** Start bar/length charts at zero; call out cropped domains on line/dot charts
  explicitly; show exact denominators, missingness, and small-`n` uncertainty clearly.

## Kitchen Pass & Two-Lens Pre-Ship Verification
Before handing off any chart or analytical surface, run the **3-dataset Kitchen Pass** (normal, extreme/outlier/long
labels, empty/missing/small-`n`) and inspect rendered captures across desktop and mobile widths from two angles:
1. **Editorial clarity:** Titles state the takeaway or measure cleanly, jargon is stripped for the target audience,
   units and time windows are unambiguous, and tooltips/empty states read plainly.
2. **Math, geometry & verification:** Figures reconcile against live source data and canonical denominators, marks and
   labels have zero overlap or clipping, zero private identifiers leak into static bundles, and locked studies pass
   `nexus design verify` (`visual-evidence.json`) alongside fresh unanchored Critic (`critic.json`) review.
