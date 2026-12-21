# Visual Craft Floor & Self-Critique Checklist

This card sets the baseline craft floor for `/nexus:design` and `ui-craft`. It does not dictate a fixed style or palette — it eliminates generic boilerplate defects and enforces pixel verification before showing work.

## 1. Hard Anti-Boilerplate Bans

Reject these generic default scaffolds unless explicitly required by an existing design system:

- **No identical icon + big-number KPI card grids** repeating the same bordered box four times across the top of a page.
- **No uppercase `01 / SECTION` eyebrow kickers** (whether CSS `text-transform: uppercase` or hand-typed ALL-CAPS monospace labels) stacked above headings.
- **No nested cards inside cards** or heavy drop shadows doing the job that spacing, alignment, and 1px hairlines should do.
- **No pure `#000000` on `#FFFFFF` extremes** for sustained reading surfaces; use tinted neutral grounds and softened dark-mode surfaces.
- **No decorative gradient text, one-sided accent stripes, or emoji standing in for crisp icons.**
- **No unstyled browser-default controls** (`<select>`, checkboxes, range sliders, scrollbars) clashing with the surrounding visual system.
- **No `Lorem ipsum` or placeholder numbers** in concept studies — use realistic domain strings, authentic edge-case lengths, and real sampled figures.

## 2. Typography, Measure & Rhythm

- **Intentional type scale:** Define a small, disciplined set of sizes (typically 4–6 steps) and establish hierarchy through weight, spacing, and alignment rather than inventing one-off pixel sizes.
- **Readable measure:** Cap body prose at `54-72ch` (`line-height: 1.5-1.65`). Let tables, code blocks, and charts expand cleanly across the available grid.
- **Tabular numerals for data:** Apply `font-variant-numeric: tabular-nums` (or a crisp monospace face) on counts, timestamps, metrics, and aligned numeric columns so digits scan vertically.
- **Consistent spacing rhythm:** Derive gaps and padding from a clear scale (`4 / 8 / 12 / 16 / 24 / 32 / 48px`) and group related items tighter than separate sections.

## 3. Colour, Contrast & Accessibility Floor

- **Defer to repo `DESIGN.md` tokens first** whenever working inside a repository that defines them.
- **Text contrast:** Meet WCAG AA `>=4.5:1` for normal body/label text and `>=3:1` for large text (`>=18px` bold / `>=24px`) in both light and dark themes.
- **Non-text contrast:** Ensure input borders, focus rings, active indicators, and chart marks reach `>=3:1` against adjacent grounds.
- **Focus visibility:** Every interactive element keeps an unmistakable `:focus-visible` indicator; never strip outlines without a stronger replacement.
- **Touch & mobile hygiene:** On narrow/touch viewports (`<=640px`), give interactive controls comfortable hit areas (`>=40-44px` height), set form inputs to `>=16px` font size to avoid mobile zoom, and guarantee zero unintended horizontal overflow.
- **Motion discipline:** Respect `prefers-reduced-motion: reduce` by eliminating non-essential transitions and animations. Keep operational UI transitions brisk (`<=150-200ms`) and functional.

## 4. Look Before Showing (Visual Self-Critique)

Never declare a study, page, or component ready from source code alone. Render and inspect real screenshots before presenting:

1. **Multi-viewport pass:** Inspect both wide desktop (`1440px` / `1920px`) and narrow/mobile (`960px` / `375px`), in both light and dark themes when supported.
2. **Composition & alignment:** Check headline wrapping, column alignment, whitespace balance, and whether the focal point reads in under 3 seconds.
3. **Collisions & clipping:** Check axis labels, direct chart annotations, legend overlap, truncated titles, sticky bar overlaps, and zero horizontal scrollbars.
4. **Runtime cleanliness:** Confirm zero console errors, zero failed local asset requests, and clean empty/loading/error states.
5. **Fix on the first pass:** Resolve every visible flaw caught by the inspection before handing the study or UI to the user.
