---
name: dataviz-craft
description: Enforce Munzner encoding rigour, live-data verification, semantic colour separation, CVD safety, and chart readability whenever building or auditing visualisations.
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Data Visualisation Craft Lens

Apply these encoding and truthfulness invariants whenever building, editing, or reviewing charts, dashboards, D3/SVG or
Canvas visualisations, small multiples, or maps (during `/nexus:plan`, `/nexus:design viz`, or ad-hoc data work).

## External Feeder & Reference Seam
- **Feeder seam:** If an external Data-Viz or Design MCP is available, query relevant idiom or craft references first;
  check repo-local `.nexus/config.json` `designReferences` if declared; fall back cleanly to the invariants below and
  `../../reference/design/dataviz-idioms.md`.
- **Defer to repo `DESIGN.md`:** Anchor chart grounds, axes, rules, typography, and annotation text to the repository's
  `DESIGN.md` neutral tokens while keeping quantitative colour lanes strictly distinct.

## Munzner What / Why / How Against Real Data
- Inspect live data before committing to a chart idiom: check cardinality, skew/outliers, zeros/nulls, temporal grain,
  and exact denominators. Never design around invented placeholder numbers.
- Match the encoding to the analytical task using perceptual effectiveness (aligned position > length > slope > area >
  colour luminance):
  - High cardinality (>12 categories) -> sorted horizontal bars, Cleveland dot plots, or faceted small multiples.
  - Rank/period change -> slope charts, bump charts, or connected dot plots rather than cluttered grouped bars.
  - Distribution -> beeswarm/strip + median/IQR band, ridgelines, or ECDF instead of bare averages hiding spread.
  - Multi-series over time -> <=4 directly labelled lines or shared-scale small multiples (never tangled spaghetti lines
    or arbitrary dual Y-axes).

## Semantic Colour, CVD Safety & Honest Scales
- **One hue lane per unrelated variable:** Never reuse the same accent hue across adjacent charts to mean different
  variables or measures.
- **Never encode by hue alone:** Pair colour with position, shape, stroke dash/weight, solid vs hollow fills, or direct
  end-of-series labels so every chart stays readable under colour-vision deficiency (`>=3:1` graphical mark contrast,
  `>=4.5:1` label contrast).
- **Direct labelling & collision avoidance:** Label series, thresholds, and standout points directly on the plot; avoid
  rotated axis labels, overlapping text, and eye ping-pong to distant legends.
- **Honest baselines & small-n care:** Start bar/length charts at zero; call out cropped domains on line/dot charts
  explicitly; show exact denominators, missingness, and small-`n` uncertainty clearly.

## Two-Lens Pre-Ship Verification
Before handing off any chart or analytical surface, verify from two angles and inspect rendered screenshots at desktop
and mobile widths:
1. **Editorial clarity:** Titles state the takeaway or measure cleanly, jargon is stripped for the target audience,
   units and time windows are unambiguous, and tooltips/empty states read plainly.
2. **Math, geometry & privacy:** Figures reconcile against live source data and canonical denominators, bar/label
   geometry has zero overlap or clipping, and zero private identifiers or secrets leak into static chart bundles.
