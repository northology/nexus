# Data Visualisation Idioms & Encoding Rigour

This card guides Track B (`/nexus:design viz`) and `dataviz-craft`. Never jump straight to default bar or line charts on fake numbers. Follow Munzner's Nested Model from the outside in.

## 1. Munzner's Four-Level Nested Model

Each outer level constrains every level inside it. Polishing an inner level (smooth animations, clever tooltips) never fixes a mistake upstream:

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
- **Temporal grain:** Irregular vs regular intervals, seasonality, gaps, and range length.

## 3. Task -> Candidate Idiom Chooser (Propose 3–4 Distinct Idioms)

Select perceptually distinct candidates tailored to the measured data shape (Cleveland & McGill / Munzner effectiveness ranking: aligned position > length > angle/slope > area > colour luminance/saturation):

| Analytical Task | Strong Candidate Idioms (Pick 3–4 Distinct Ones) | Avoid / Watch Out |
|---|---|---|
| **Ranking / magnitude comparison** | Sorted horizontal bar; Cleveland dot plot; lollipop chart; bullet graph (with target/range) | Vertical bars with rotated labels; 3D bars; truncated zero-baseline bars |
| **Rank change / before-after** | Slope chart (2 periods); bump chart (3+ periods); dumbbell / connected dot plot; small-multiple delta bars | Grouped side-by-side bars that hide direction of change |
| **Distribution & spread** | Beeswarm / jittered strip + median/IQR band; ridgeline / small-multiple histograms; ECDF; box + raw points overlay | Bare bar of averages hiding bimodal spread or outliers |
| **Change over time** | Clean multi-series line (<=4 lines, direct labels); small-multiple lines on shared Y; horizon/area band with uncertainty; calendar/temporal heatmap | Spaghetti charts (>5 tangled lines); dual Y-axes with arbitrary scales |
| **Part-to-whole composition** | 100% stacked horizontal bar; Marimekko (when two dimensions matter); treemap (deep hierarchy); waffle grid (small counts) | Pies/donuts with >4 slices or unlabeled wedges |
| **Correlation & multivariate** | Scatterplot with marginal distributions; hexbin / 2D density (large `n`); small-multiple scatter (SPLOM); parallel coordinates | Overplotted opaque dots at high `n` without binning or transparency |
| **Flow & hierarchy** | Sankey / alluvial diagram (conserved volume); icicle / indented tree; chord diagram (symmetric pairwise only) | Hairball node-link graphs with unbundled edges |
| **Spatial concentration** | Choropleth (rates/normalised per capita, never raw counts); proportional symbols; hex-bin / dot-density; cartogram | Raw-count choropleths that just mirror population density |

## 4. Semantic Colour, CVD Safety & Scale Integrity

- **Strict semantic colour separation:** Assign one hue lane per unrelated variable across a dashboard or report. Never reuse the same accent hue to mean two different concepts in adjacent charts.
- **CVD-safe secondary encoding:** Never rely on hue alone. Pair colour with position, shape, solid vs hollow/dashed stroke, pattern, or direct end-of-series labels. Test contrast (`>=3:1` for graphical marks, `>=4.5:1` for text).
- **Direct labelling first:** Label series, key points, and thresholds directly on the plot wherever space permits; avoid forcing eye ping-pong to distant legends.
- **Honest scales & baselines:** Bar lengths always start at zero. Line/dot charts that zoom into a narrow range must signal the cropped domain clearly. Never hide denominators, exclusions, or small-`n` volatility.
- **Single-port study compatibility:** When building Track B HTML studies for the Cockpit, inline sampled JSON/JS data constants directly inside the HTML so studies render identically over single-port SSH/remote tunnels (`sandbox="allow-scripts"` blocks relative `fetch('./data.csv')`). Use `nexus serve --asset-port <n>` only when large multi-file fetches are explicitly required.
