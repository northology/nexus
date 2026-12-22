# Data Visualisation Idioms, Rigour & Chart Specimens

This card guides Track B (`/nexus:design viz`) and `dataviz-craft`. Never jump straight to default bar or line charts on fake numbers. Follow Munzner's Nested Model from the outside in, then lock a shared House Chart Primitive Specimen in Beat 3.

## 1. Munzner's Four-Level Nested Model

Each outer level constrains every level inside it; polishing inner chrome never rescues an upstream mistake:

| Level | Question | Threat to Validity | Plain-Language Failure |
|---|---|---|---|
| **1. Domain situation** | Who are the readers and what real decision are they making? | Wrong problem | "They don't do that." |
| **2. Data & task abstraction** | **What** attributes/scales exist, and **why** are they looking? | Wrong abstraction | "You're showing the wrong metric or grain." |
| **3. Encoding & interaction idiom** | **How** are marks, channels, and interactions chosen? | Wrong idiom | "The chart obscures the pattern." |
| **4. Algorithm** | How is layout/aggregation computed cleanly and fast? | Wrong algorithm | "Too slow, cluttered, or numerically broken." |

## 2. Live-Data Probe Checklist (Before Proposing Idioms)

Run a read-only probe against real data (DuckDB, Polars, CSV, JSON, Parquet, or API sample) and record:

- **Cardinality:** Exact counts of categories, series, and rows (`n`). High cardinality (>12 categories or >5 overlapping lines) breaks naive bar/line charts.
- **Distribution & skew:** Min, median, p90/p99, max, heavy tails, extreme outliers, and zero-inflation.
- **Missingness & denominators:** Nulls, suppressed cells, small-`n` instability, rate denominators, and timezone/date boundaries.
- **Temporal grain:** Irregular vs regular intervals, seasonality, gaps, and span length.

## 3. Task -> Candidate Idiom Chooser (Propose 3–4 Distinct Idioms)

Rank visual channels by perceptual accuracy (aligned position > length > angle/slope > area > colour luminance/saturation):

| Analytical Task | Strong Candidate Idioms (Pick 3–4 Distinct Ones) | Avoid / Watch Out |
|---|---|---|
| **Ranking / magnitude** | Sorted horizontal bar; Cleveland dot plot; lollipop; bullet graph (target + range) | Vertical bars with rotated labels; 3D bars; truncated zero-baseline bars |
| **Rank / before-after** | Slope chart (2 periods); bump chart (3+ periods); dumbbell dot plot; small-multiple deltas | Grouped side-by-side bars hiding direction of change |
| **Distribution & spread** | Beeswarm / jittered strip + median/IQR; ridgeline / small-multiple histograms; ECDF; box + raw points | Bare bar of averages hiding bimodal spread or outliers |
| **Change over time** | Multi-series line (<=4 lines, direct labels); small-multiple lines on shared Y; area band with uncertainty; calendar heatmap | Spaghetti charts (>5 lines); arbitrary dual Y-axes |
| **Part-to-whole** | 100% stacked horizontal bar; Marimekko (two dimensions); treemap (deep hierarchy); waffle grid (small counts) | Pies/donuts with >4 slices or unlabeled wedges |
| **Correlation / multi-var** | Scatterplot with marginals; hexbin / 2D density (large `n`); small-multiple scatter (SPLOM); parallel coordinates | Overplotted opaque dots at high `n` without binning |
| **Flow & hierarchy** | Sankey / alluvial (conserved volume); icicle / indented tree; chord (symmetric pairwise only) | Hairball node-link graphs with unbundled edges |
| **Spatial concentration** | Choropleth (rates/normalised per capita); proportional symbols; hex-bin / dot-density; cartogram | Raw-count choropleths mirroring population density |

## 4. Semantic Colour, CVD Safety & Scale Integrity

- **Strict semantic colour separation:** Assign one hue lane per unrelated variable across a dashboard or report; never reuse the same accent hue for two unrelated concepts in adjacent charts.
- **CVD-safe secondary encoding:** Never rely on hue alone. Pair colour with position, shape, solid vs hollow/dashed stroke, pattern, or direct end-of-series labels (`>=3:1` mark contrast, `>=4.5:1` text contrast).
- **Direct labelling first:** Label series, key points, and thresholds directly on the plot where space permits to avoid eye ping-pong to distant legends.
- **Honest scales & baselines:** Bar lengths always start at zero. Zoomed line/dot ranges must signal the cropped domain clearly; never hide denominators, exclusions, or small-`n` volatility.
- **Single-port study compatibility:** Inline sampled JSON/JS data constants directly inside Cockpit HTML studies so they render identically over single-port SSH/remote tunnels (`sandbox="allow-scripts"` blocks relative `fetch('./data.csv')`). Use `nexus serve --asset-port <n>` only when large multi-file fetches are explicitly required.

## 5. House Chart Primitive Specimen (Beat 3 Kit & Living Canon)

When Track B converges, contribute a **House Chart Primitive Specimen** into Beat 3 `kit.html` (and promote it into `docs/design/kit/` at Beat 5) so every chart across a multi-view app shares one grammar:

- **Core canonical marks:** Include live specimens for a **bar from zero**, a **direct-labelled line**, and a **sorted dot / small-multiple** panel wired to `tokens.json` axis, gridline, and tabular-numeral tokens.
- **Tooltip & callout anatomy:** Standardise value precision, denominator/unit display, sample size (`n`), and pointer/keyboard focus behaviour in one specimen.
- **Semantic hue lanes & CVD check:** Document the locked categorical/diverging/sequential palettes beside a secondary-encoding proof (stroke dash, marker shape, direct label) verified in light and dark modes under deuteranopia/protanopia/tritanopia simulation.
- **Zero per-chart drift:** Beat 4 Kitchen Pass verifies every view inherits these house chart primitives instead of inventing ad-hoc axes, legends, or colours.
