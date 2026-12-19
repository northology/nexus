# Third-Party Notices and Acknowledgements

nexus ships pre-built CLI bundles (`plugins/*/bin/`) and cockpit assets (`plugins/*/cockpit/`) that incorporate
third-party open-source software and fonts. This file records their copyright notices and licences, along with adapted
skills and external tools referenced by nexus.

Regenerate this file after dependency changes with `pnpm notices`.

## Adapted skills

- **`skills/grill-me/`** — Adapted from Matt Pocock's `grilling` skill (https://github.com/mattpocock/skills),
  licensed under the **MIT License** (Copyright (c) 2026 Matt Pocock). Full licence text is included in
  `skills/grill-me/LICENSE`.

## Bundled fonts (SIL Open Font License 1.1)

The cockpit bundles webfont files for two open-source font families via Fontsource:

- **Schibsted Grotesk** — Copyright 2023 The Schibsted-Grotesk Project Authors
  (https://github.com/schibsted/schibsted-grotesk), licensed under **OFL-1.1**.
- **Fragment Mono** — Copyright 2022 The Fragment-Mono Project Authors
  (https://github.com/weiweihuanghuang/fragment-mono), licensed under **OFL-1.1**.

```text
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

## Direct bundled runtime dependencies

The CLI bundles (`bin/nexus.mjs`, `bin/guard-core.mjs`, `bin/docs-check.mjs`) and browser cockpit
(`cockpit/assets/`) directly bundle the following packages:

| Package | Version | Licence | Copyright / Author |
|---|---:|---|---|
| `ajv` | 8.20.0 | MIT | Copyright (c) 2015-2021 Evgeny Poberezkin |
| `yaml` | 2.9.1 | ISC | Copyright Eemeli Aro <eemeli@gmail.com> |
| `react` | 19.3.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `react-dom` | 19.3.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `react-markdown` | 10.1.0 | MIT | Copyright (c) Espen Hovlandsdal |
| `rehype-highlight` | 7.0.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `remark-gfm` | 4.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mermaid` | 12.0.0 | MIT | Copyright (c) 2014 - 2022 Knut Sveidqvist |
| `d3-array` | 3.2.4 | ISC | Copyright 2010-2023 Mike Bostock |
| `d3-scale` | 4.0.2 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-shape` | 3.2.0 | ISC | Copyright 2010-2022 Mike Bostock |
| `@fontsource/schibsted-grotesk` | 5.3.0 | OFL-1.1 | Copyright 2023 The Schibsted-Grotesk Project Authors (https://github.com/schibsted/schibsted-grotesk) |
| `@fontsource/fragment-mono` | 5.3.0 | OFL-1.1 | Copyright 2022 The Fragment-Mono Project Authors (https://github.com/weiweihuanghuang/fragment-mono) |

### Apache-2.0, MPL-2.0, and EPL-2.0 transitive components

Unmodified transitive components bundled through Mermaid and the cockpit Markdown/diagram stack:

- `@chevrotain/cst-dts-gen@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Package authors
- `@chevrotain/gast@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Package authors
- `@chevrotain/regexp-to-ast@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Package authors
- `@chevrotain/types@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Shahar Soel
- `@chevrotain/utils@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Shahar Soel
- `chevrotain@11.1.2` — **Apache-2.0** (https://github.com/Chevrotain/chevrotain) — Shahar Soel
- `dompurify@3.4.16` — **(MPL-2.0 OR Apache-2.0)** (https://github.com/cure53/DOMPurify) — Dr.-Ing. Mario Heiderich, Cure53 <mario@cure53.de> (https://cure53.de/)
- `elkjs@0.9.3` — **EPL-2.0** (https://github.com/kieler/elkjs) — Ulf Rüegg

- `dompurify` is dual-licensed `(MPL-2.0 OR Apache-2.0)` and is used under **Apache-2.0**.
- `elkjs` is licensed under **Eclipse Public License 2.0 (EPL-2.0)** and bundled unmodified from upstream source
  (https://github.com/kieler/elkjs).

## External tools and optional runtime downloads (not bundled)

These tools are **not** bundled or redistributed in nexus; users install them separately from their upstream projects:

- **Superpowers** (https://github.com/obra/superpowers, MIT) — separate agent plugin handling brainstorming,
  spec/plan authoring, and execution under `/nexus:plan`.
- **Node.js** (https://nodejs.org, MIT) — runtime prerequisite for the CLI, hooks, and local cockpit server.
- **Git** (https://git-scm.com, GPL-2.0) — prerequisite for branch isolation and build records.
- **Obsidian** (https://obsidian.md, proprietary) — optional viewer for the `docs/` vault (the Obsidian CLI is the
  only Obsidian dependency when using Obsidian features; the community plugins and theme below are not required for
  nexus to function). Running the optional `nexus obsidian install` helper downloads an author-recommended set of
  community plugins and theme for human browsing of the knowledge graph (directly from their upstream GitHub releases,
  pinned in `standard/obsidian/plugins.json`):

| Plugin / Theme | Version | Upstream repository |
|---|---:|---|
| `base-graph` | 0.2.5 | https://github.com/andyeveritt/obsidian-base-graph |
| `datacore` | 0.1.29 | https://github.com/blacksmithgu/datacore |
| `dataview` | 0.5.68 | https://github.com/blacksmithgu/obsidian-dataview |
| `extended-graph` | 2.7.6 | https://github.com/elsatam/obsidian-extended-graph |
| `folders2graph` | 1.2.0 | https://github.com/ratibus11/folders2graph |
| `hearth` | 3.3.0 | https://github.com/ondreu/Hearth |
| `notebook-navigator` | 3.4.3 | https://github.com/johansan/notebook-navigator |
| `obsidian-better-command-palette` | 0.17.1 | https://github.com/alexbieg/obsidian-better-command-palette |
| `obsidian-style-settings` | 1.0.9 | https://github.com/obsidian-community/obsidian-style-settings |
| `obsidian-vault-statistics-plugin` | 0.1.3 | https://github.com/bkyle/obsidian-vault-statistics-plugin |
| `omnisearch` | 1.31.0 | https://github.com/scambier/obsidian-omnisearch |
| `persistent-graph` | 0.3.2 | https://github.com/sanqui/obsidian-persistent-graph |
| `tag-wrangler` | 0.6.5 | https://github.com/pjeby/tag-wrangler |
| `terminal` | 3.27.2 | https://github.com/polyipseity/obsidian-terminal |
| **Theme:** Baseline | 4.0.0 | https://github.com/svnaxis/obsidian-baseline |

## Complete bundled runtime dependency inventory (235 packages)

| Package | Version | Licence | Copyright / Author |
|---|---:|---|---|
| `@antfu/install-pkg` | 2.1.0 | MIT | Copyright (c) 2021 Anthony Fu <https://github.com/antfu> |
| `@braintree/sanitize-url` | 7.1.2 | MIT | Copyright (c) 2017 Braintree |
| `@chevrotain/cst-dts-gen` | 11.1.2 | Apache-2.0 | Package authors |
| `@chevrotain/gast` | 11.1.2 | Apache-2.0 | Package authors |
| `@chevrotain/regexp-to-ast` | 11.1.2 | Apache-2.0 | Package authors |
| `@chevrotain/types` | 11.1.2 | Apache-2.0 | Shahar Soel |
| `@chevrotain/utils` | 11.1.2 | Apache-2.0 | Shahar Soel |
| `@fontsource/fragment-mono` | 5.3.0 | OFL-1.1 | Copyright 2022 The Fragment-Mono Project Authors (https://github.com/weiweihuanghuang/fragment-mono) |
| `@fontsource/schibsted-grotesk` | 5.3.0 | OFL-1.1 | Copyright 2023 The Schibsted-Grotesk Project Authors (https://github.com/schibsted/schibsted-grotesk) |
| `@iconify/types` | 2.0.0 | MIT | Copyright (c) 2021 - 2022 Vjacheslav Trushkin / Iconify OÜ |
| `@iconify/utils` | 3.1.7 | MIT | Copyright (c) 2021-PRESENT Vjacheslav Trushkin |
| `@mermaid-js/parser` | 2.0.0 | MIT | Copyright (c) 2023 Yokozuna59 |
| `@types/d3` | 7.4.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-array` | 3.2.2 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-axis` | 3.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-brush` | 3.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-chord` | 3.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-color` | 3.1.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-contour` | 3.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-delaunay` | 6.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-dispatch` | 3.0.7 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-drag` | 3.0.7 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-dsv` | 3.0.7 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-ease` | 3.0.2 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-fetch` | 3.0.7 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-force` | 3.0.10 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-format` | 3.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-geo` | 3.1.1 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-hierarchy` | 3.1.7 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-interpolate` | 3.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-path` | 3.1.1 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-polygon` | 3.0.2 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-quadtree` | 3.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-random` | 3.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-scale` | 4.0.9 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-scale-chromatic` | 3.1.0 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-selection` | 3.0.12 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-shape` | 3.2.0 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-time` | 3.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-time-format` | 4.0.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-timer` | 3.0.2 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-transition` | 3.0.9 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/d3-zoom` | 3.0.9 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/debug` | 4.1.13 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/estree` | 1.0.9 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/estree-jsx` | 1.0.5 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/geojson` | 7946.0.16 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/hast` | 3.0.5 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/mdast` | 4.0.4 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/ms` | 2.1.0 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/unist` | 2.0.11 | MIT | Copyright (c) Microsoft Corporation. |
| `@types/unist` | 3.0.3 | MIT | Copyright (c) Microsoft Corporation. |
| `@ungap/structured-clone` | 1.4.0 | ISC | Copyright (c) 2021, Andrea Giammarchi, @WebReflection; copyright notice and this permission notice appear in all copies. |
| `@upsetjs/venn.js` | 2.0.0 | MIT | Copyright (c) 2013 Ben Frederickson; Copyright (c) 2021 Samuel Gratzl |
| `ajv` | 8.20.0 | MIT | Copyright (c) 2015-2021 Evgeny Poberezkin |
| `bail` | 2.0.2 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `ccount` | 2.0.1 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `character-entities` | 2.0.2 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `character-entities-html4` | 2.1.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `character-entities-legacy` | 3.0.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `character-reference-invalid` | 2.0.1 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `chevrotain` | 11.1.2 | Apache-2.0 | Shahar Soel |
| `comma-separated-tokens` | 2.0.3 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `commander` | 7.2.0 | MIT | Copyright (c) 2011 TJ Holowaychuk <tj@vision-media.ca> |
| `commander` | 8.3.0 | MIT | Copyright (c) 2011 TJ Holowaychuk <tj@vision-media.ca> |
| `cose-base` | 1.0.3 | MIT | Copyright (c) 2019 - present, iVis@Bilkent. |
| `cose-base` | 2.2.0 | MIT | Copyright (c) 2019 - present, iVis@Bilkent. |
| `cytoscape` | 3.34.3 | MIT | Copyright (c) 2016-2026, The Cytoscape Consortium. |
| `cytoscape-cose-bilkent` | 4.1.0 | MIT | Copyright (c) 2016-2018, The Cytoscape Consortium. |
| `cytoscape-fcose` | 2.2.0 | MIT | Copyright (c) 2018 - present, iVis-at-Bilkent. |
| `d3` | 7.9.0 | ISC | Copyright 2010-2023 Mike Bostock |
| `d3-array` | 2.12.1 | BSD-3-Clause | Copyright 2010-2020 Mike Bostock |
| `d3-array` | 3.2.4 | ISC | Copyright 2010-2023 Mike Bostock |
| `d3-axis` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-brush` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-chord` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-color` | 3.1.0 | ISC | Copyright 2010-2022 Mike Bostock |
| `d3-contour` | 4.0.2 | ISC | Copyright 2012-2023 Mike Bostock |
| `d3-delaunay` | 6.0.4 | ISC | Copyright 2018-2021 Observable, Inc.; Copyright 2021 Mapbox |
| `d3-dispatch` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-drag` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-dsv` | 3.0.1 | ISC | Copyright 2013-2021 Mike Bostock |
| `d3-ease` | 3.0.1 | BSD-3-Clause | Copyright 2010-2021 Mike Bostock; Copyright 2001 Robert Penner |
| `d3-fetch` | 3.0.1 | ISC | Copyright 2016-2021 Mike Bostock |
| `d3-force` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-format` | 3.1.2 | ISC | Copyright 2010-2026 Mike Bostock |
| `d3-geo` | 3.1.1 | ISC | Copyright 2010-2024 Mike Bostock; Copyright 2008-2012 Charles Karney |
| `d3-hierarchy` | 3.1.2 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-interpolate` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-path` | 1.0.9 | BSD-3-Clause | Copyright 2015-2016 Mike Bostock |
| `d3-path` | 3.1.0 | ISC | Copyright 2015-2022 Mike Bostock |
| `d3-polygon` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-quadtree` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-random` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-sankey` | 0.12.3 | BSD-3-Clause | Copyright 2015, Mike Bostock |
| `d3-scale` | 4.0.2 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-scale-chromatic` | 3.1.0 | ISC | Copyright 2010-2024 Mike Bostock; Copyright 2002 Cynthia Brewer, Mark Harrower, and The Pennsylvania State University |
| `d3-selection` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-shape` | 1.3.7 | BSD-3-Clause | Copyright 2010-2015 Mike Bostock |
| `d3-shape` | 3.2.0 | ISC | Copyright 2010-2022 Mike Bostock |
| `d3-time` | 3.1.0 | ISC | Copyright 2010-2022 Mike Bostock |
| `d3-time-format` | 4.1.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-timer` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-transition` | 3.0.1 | ISC | Copyright 2010-2021 Mike Bostock |
| `d3-zoom` | 3.0.0 | ISC | Copyright 2010-2021 Mike Bostock |
| `dagre-d3-es` | 7.0.14 | MIT | Copyright (c) 2022-2024 Thibaut Lassalle, David Newell, Alois Klink, Sidharth Vinod and dagre-es contributors |
| `dayjs` | 1.11.23 | MIT | Copyright (c) 2018-present, iamkun |
| `debug` | 4.4.3 | MIT | Copyright (c) 2014-2017 TJ Holowaychuk <tj@vision-media.ca>; Copyright (c) 2018-2021 Josh Junon |
| `decode-named-character-reference` | 1.3.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `delaunator` | 5.1.0 | ISC | Copyright (c) 2026, Mapbox |
| `dequal` | 2.0.3 | MIT | Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (lukeed.com) |
| `devlop` | 1.1.0 | MIT | Copyright (c) 2023 Titus Wormer <tituswormer@gmail.com> |
| `dompurify` | 3.4.16 | (MPL-2.0 OR Apache-2.0) | Dr.-Ing. Mario Heiderich, Cure53 <mario@cure53.de> (https://cure53.de/) |
| `elkjs` | 0.9.3 | EPL-2.0 | Ulf Rüegg |
| `es-toolkit` | 1.52.0 | MIT | Copyright (c) 2024 Viva Republica, Inc. |
| `escape-string-regexp` | 5.0.0 | MIT | Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com) |
| `estree-util-is-identifier-name` | 3.0.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `extend` | 3.0.2 | MIT | Copyright (c) 2014 Stefan Thomas |
| `fast-deep-equal` | 3.1.3 | MIT | Copyright (c) 2017 Evgeny Poberezkin |
| `fast-uri` | 3.1.8 | BSD-3-Clause | Copyright (c) 2011-2021, Gary Court until https://github.com/garycourt/uri-js/commit/a1acf730b4bba3f1097c9f52e7d9d3aba8cdcaae; Copyright ... |
| `hachure-fill` | 0.5.2 | MIT | Copyright (c) 2023 Preet Shihn |
| `hast-util-is-element` | 3.0.0 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `hast-util-to-jsx-runtime` | 2.3.6 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `hast-util-to-text` | 4.0.2 | MIT | Copyright (c) 2019 Titus Wormer <tituswormer@gmail.com> |
| `hast-util-whitespace` | 3.0.0 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `highlight.js` | 11.11.2 | BSD-3-Clause | Copyright (c) 2006, Ivan Sagalaev. |
| `html-url-attributes` | 3.0.1 | MIT | Copyright (c) Titus Wormer |
| `iconv-lite` | 0.6.3 | MIT | Copyright (c) 2011 Alexander Shtuchkin |
| `import-meta-resolve` | 4.2.0 | MIT | Copyright (c) Titus Wormer <mailto:tituswormer@gmail.com>; Copyright Node.js contributors. All rights reserved. |
| `inline-style-parser` | 0.2.7 | MIT | Copyright (c) 2012 TJ Holowaychuk <tj@vision-media.ca> |
| `internmap` | 1.0.1 | ISC | Copyright 2021 Mike Bostock |
| `internmap` | 2.0.3 | ISC | Copyright 2021 Mike Bostock |
| `is-alphabetical` | 2.0.1 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `is-alphanumerical` | 2.0.1 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `is-decimal` | 2.0.1 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `is-hexadecimal` | 2.0.1 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `is-plain-obj` | 4.1.0 | MIT | Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com) |
| `json-schema-traverse` | 1.0.0 | MIT | Copyright (c) 2017 Evgeny Poberezkin |
| `katex` | 0.16.47 | MIT | Copyright (c) 2013-2020 Khan Academy and other contributors |
| `khroma` | 2.1.0 | MIT | Copyright (c) 2019-present Fabio Spampinato, Andrew Maney |
| `layout-base` | 1.0.2 | MIT | Copyright (c) 2019 iVis@Bilkent |
| `layout-base` | 2.0.1 | MIT | Copyright (c) 2019 iVis@Bilkent |
| `lodash-es` | 4.17.23 | MIT | Copyright OpenJS Foundation and other contributors <https://openjsf.org/>; Copyright and related rights for sample code are waived via CC... |
| `lodash-es` | 4.18.1 | MIT | Copyright OpenJS Foundation and other contributors <https://openjsf.org/>; Copyright and related rights for sample code are waived via CC... |
| `longest-streak` | 3.1.0 | MIT | Copyright (c) 2015 Titus Wormer <mailto:tituswormer@gmail.com> |
| `lowlight` | 3.3.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `markdown-table` | 3.0.4 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `marked` | 16.4.2 | MIT | Copyright (c) 2018+, MarkedJS (https://github.com/markedjs/); Copyright (c) 2011-2018, Christopher Jeffrey (https://github.com/chjj/) |
| `mdast-util-find-and-replace` | 3.0.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-from-markdown` | 2.0.3 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm` | 3.1.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm-autolink-literal` | 2.0.1 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm-footnote` | 2.1.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm-strikethrough` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm-table` | 2.0.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-gfm-task-list-item` | 2.0.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-mdx-expression` | 2.0.1 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-mdx-jsx` | 3.2.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-mdxjs-esm` | 2.0.1 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-phrasing` | 4.1.0 | MIT | Copyright (c) 2017 Titus Wormer <tituswormer@gmail.com>; Copyright (c) 2017 Victor Felder <victor@draft.li> |
| `mdast-util-to-hast` | 13.2.1 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-to-markdown` | 2.1.3 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `mdast-util-to-string` | 4.0.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `mermaid` | 12.0.0 | MIT | Copyright (c) 2014 - 2022 Knut Sveidqvist |
| `micromark` | 4.0.3 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-core-commonmark` | 2.0.4 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm` | 3.0.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-autolink-literal` | 2.1.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-footnote` | 2.1.0 | MIT | Copyright (c) 2021 Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-strikethrough` | 2.1.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-table` | 2.1.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-tagfilter` | 2.0.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `micromark-extension-gfm-task-list-item` | 2.1.0 | MIT | Copyright (c) 2020 Titus Wormer <tituswormer@gmail.com> |
| `micromark-factory-destination` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-factory-label` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-factory-space` | 2.1.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-factory-title` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-factory-whitespace` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-character` | 2.1.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-chunked` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-classify-character` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-combine-extensions` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-decode-numeric-character-reference` | 2.0.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-decode-string` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-edit-map` | 1.0.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-encode` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-html-tag-name` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-normalize-identifier` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-resolve-all` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-sanitize-uri` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-subtokenize` | 2.1.0 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-symbol` | 2.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `micromark-util-types` | 2.0.3 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `ms` | 2.1.3 | MIT | Copyright (c) 2020 Vercel, Inc. |
| `package-manager-detector` | 1.8.0 | MIT | Copyright (c) 2020-PRESENT Anthony Fu <https://github.com/antfu> |
| `parse-entities` | 4.0.2 | MIT | Copyright (c) Titus Wormer <mailto:tituswormer@gmail.com> |
| `path-data-parser` | 0.1.0 | MIT | Copyright (c) 2020 Preet Shihn |
| `points-on-curve` | 0.2.0 | MIT | Copyright (c) 2020 Preet Shihn |
| `points-on-path` | 0.2.1 | MIT | Copyright (c) 2020 Preet |
| `property-information` | 7.2.0 | MIT | Copyright (c) Titus Wormer <mailto:tituswormer@gmail.com> |
| `react` | 19.3.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `react-dom` | 19.3.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `react-markdown` | 10.1.0 | MIT | Copyright (c) Espen Hovlandsdal |
| `rehype-highlight` | 7.0.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `remark-gfm` | 4.0.1 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `remark-parse` | 11.0.0 | MIT | Copyright (c) 2014 Titus Wormer <tituswormer@gmail.com> |
| `remark-rehype` | 11.1.2 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `remark-stringify` | 11.0.0 | MIT | Copyright (c) 2014 Titus Wormer <tituswormer@gmail.com> |
| `require-from-string` | 2.0.2 | MIT | Copyright (c) Vsevolod Strukchinsky <floatdrop@gmail.com> (github.com/floatdrop) |
| `robust-predicates` | 3.0.3 | Unlicense | Vladimir Agafonkin |
| `roughjs` | 4.6.6 | MIT | Copyright (c) 2019 Preet Shihn |
| `rw` | 1.3.3 | BSD-3-Clause | Copyright (c) 2014-2016, Michael Bostock |
| `safer-buffer` | 2.1.2 | MIT | Copyright (c) 2018 Nikita Skovoroda <chalkerx@gmail.com> |
| `scheduler` | 0.28.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `space-separated-tokens` | 2.0.2 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `stringify-entities` | 4.0.4 | MIT | Copyright (c) 2015 Titus Wormer <mailto:tituswormer@gmail.com> |
| `style-to-js` | 1.1.21 | MIT | Copyright (c) 2020 Menglin "Mark" Xu <mark@remarkablemark.org> |
| `style-to-object` | 1.0.14 | MIT | Copyright (c) 2017 Menglin "Mark" Xu <mark@remarkablemark.org> |
| `stylis` | 4.4.0 | MIT | Copyright (c) 2016-present Sultan Tarimo |
| `tinyexec` | 1.3.1 | MIT | Copyright (c) 2024 Tinylibs |
| `trim-lines` | 3.0.1 | MIT | Copyright (c) 2015 Titus Wormer <mailto:tituswormer@gmail.com> |
| `trough` | 2.2.0 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `ts-dedent` | 2.3.0 | MIT | Copyright (c) 2018 Tamino Martinius |
| `unified` | 11.0.5 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-find-after` | 5.0.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-is` | 6.0.1 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-position` | 5.0.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-stringify-position` | 4.0.0 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-visit` | 5.1.0 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `unist-util-visit-parents` | 6.0.2 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
| `uuid` | 14.0.2 | MIT | Copyright (c) 2010-2020 Robert Kieffer and other contributors |
| `vfile` | 6.0.3 | MIT | Copyright (c) 2015 Titus Wormer <tituswormer@gmail.com> |
| `vfile-message` | 4.0.3 | MIT | Copyright (c) Titus Wormer <tituswormer@gmail.com> |
| `yaml` | 2.9.1 | ISC | Copyright Eemeli Aro <eemeli@gmail.com> |
| `zwitch` | 2.0.4 | MIT | Copyright (c) 2016 Titus Wormer <tituswormer@gmail.com> |
