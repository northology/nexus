---
name: ui-craft
description: Enforce bespoke UI layout, typography, contrast, Living Primitive Kit fidelity, anti-fake-art plates, and Kitchen Pass verification whenever building or editing frontend interfaces.
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# UI Craft Lens

Apply these craft invariants whenever implementing, redesigning, or auditing frontend interfaces, components,
dashboards, or layouts (during `$nexus:plan` execution, `$nexus:design`, or standalone UI edits).

## External Feeder, Living Canon & Primitive Kit First
- **Feeder seam:** If an external Design MCP (such as `ui-skills`) is available, query 1–2 targeted craft topics first;
  check repo-local `.nexus/config.json` `designReferences` if declared; fall back cleanly to the invariants below,
  `../../reference/design/craft-floor.md`, and `../../reference/design/kit-and-verification.md`.
- **Defer to Living Canon & Primitive Kit:** When `docs/design/` (`kit.html`, `tokens.json`, `plates/`), `DESIGN.md`,
  or existing CSS/Tailwind tokens exist, reuse their tokens and Kit primitives before introducing new controls or styles.
  Distill `DESIGN.md` last from proven code — never author upfront boilerplate.

## Hard Anti-Boilerplate & Anti-Fake-Art Floor
- Never fake photographic, painted, textured, or organic imagery with CSS `clip-path`, layered gradients, or oversized
  inline SVG — ship real separated assets under `plates/` (inspected on Light/Dark/Checker in `PlatesTray`).
- Never default to identical icon + big-number KPI card grids or nested bordered cards when spacing, alignment, and 1px
  hairlines carry the structure cleaner.
- Never place uppercase `01 / SECTION` eyebrow kickers above headings, or use decorative gradient text, one-sided accent
  stripes, or emoji standing in for crisp icons.
- Never use pure `#000000` on `#FFFFFF` for sustained reading surfaces; use tinted neutral ladders in light and dark.
- Never leave browser-default form controls (`<select>`, checkboxes, range inputs, scrollbars) unstyled, and never ship
  `Lorem ipsum` or copy internal Direction Contract prose into shipping DOM.

## Typography, Measure & Spatial Rhythm
- Keep a tight, intentional type scale (4–6 steps); establish hierarchy via weight, alignment, and spacing rather than
  ad-hoc pixel sizes.
- Cap body prose measure at `54–72ch` (`line-height: 1.5–1.65`) while letting tables, code, and diagrams use full width.
- Use `font-variant-numeric: tabular-nums` (or a monospace data face) for counts, timestamps, metrics, and aligned
  numeric columns — never for body prose or headings.
- Keep spacing consistent (`4 / 8 / 12 / 16 / 24 / 32 / 48px`) and make inner gaps tighter than outer section gaps.

## WCAG 2.2 Floor, Accessibility & Motion
- Meet WCAG 2.2 AA contrast (`>=4.5:1` body/label text, `>=3:1` large text and non-text borders/marks/focus rings) in
  both light and dark themes.
- Enforce `>=24×24px` minimum pointer target size (WCAG 2.5.8), `>=40–44px` mobile touch height, `>=16px` mobile input
  font size, zero horizontal overflow (`<=640px`), and non-obscured `:focus-visible` states (WCAG 2.4.11).
- Pair colour status with text or shape, and honour `prefers-reduced-motion: reduce` (keep operational transitions
  `<=150–200ms`).

## Kitchen Pass & Target-vs-Live Verification
- Never declare a UI change finished from code alone. Run the **3-dataset Kitchen Pass** (normal, extreme/long strings,
  empty/error) and visually inspect desktop (`1440px` / `1920px`) and narrow/mobile (`960px` / `375px`) captures across
  Light × Dark with zero console errors.
- When a locked design target or `study.json` exists, verify Kit/Token/Plate conformance, record a hash-locked
  `visual-evidence.json` verified via `nexus design verify`, and honour fresh unanchored Critic (`critic.json`)
  findings without coercing `blocked` checks to `pass`.
