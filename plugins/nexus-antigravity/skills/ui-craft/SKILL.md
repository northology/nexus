---
name: ui-craft
description: Enforce bespoke UI layout, typography, contrast, token fidelity, and visual self-critique invariants whenever building or editing frontend interfaces.
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# UI Craft Lens

Apply these craft invariants whenever implementing, redesigning, or auditing frontend interfaces, components,
dashboards, or layouts (during `/nexus:plan` execution, `/nexus:design`, or standalone UI edits).

## External Feeder & Repo Canon First
- **Feeder seam:** If an external Design MCP (such as `ui-skills`) is available, query 1–2 targeted craft topics first;
  check repo-local `.nexus/config.json` `designReferences` if declared; fall back cleanly to the built-in invariants
  below and `../../reference/design/craft-floor.md`.
- **Defer to repo `DESIGN.md`:** When `DESIGN.md` or existing CSS/Tailwind design tokens exist in the repository, honour
  their colour ramp, type scale, spacing rhythm, radius limits, and state grammar before introducing any new token.

## Hard Anti-Boilerplate Floor
- Never default to identical icon + big-number KPI card grids or nested bordered cards when spacing, alignment, and 1px
  hairlines carry the structure cleaner.
- Never place uppercase `01 / SECTION` eyebrow kickers above headings.
- Never use pure `#000000` on `#FFFFFF` for sustained reading surfaces; use tinted neutral ladders in both light and
  dark themes.
- Never use decorative gradient text, one-sided accent stripes, or emoji standing in for crisp icons.
- Never leave browser-default form controls (`<select>`, checkboxes, range inputs, scrollbars) unstyled against the
  surrounding visual system.
- Never ship `Lorem ipsum` or placeholder copy in interactive studies or UI states.

## Typography, Measure & Spatial Rhythm
- Keep a tight, intentional type scale (4–6 steps); establish hierarchy via weight, alignment, and spacing rather than
  ad-hoc pixel sizes.
- Cap body prose measure at `54–72ch` (`line-height: 1.5–1.65`) while letting tables, code, and diagrams use full grid
  width.
- Use `font-variant-numeric: tabular-nums` (or a monospace data face) for counts, timestamps, metrics, and aligned
  numeric columns — never for body prose or headings.
- Keep spacing consistent (`4 / 8 / 12 / 16 / 24 / 32 / 48px`) and make inner gaps tighter than outer section gaps.

## Contrast, Accessibility & Motion
- Meet WCAG AA contrast (`>=4.5:1` body/label text, `>=3:1` large text and non-text borders/marks/focus rings) in both
  light and dark themes.
- Preserve unmistakable `:focus-visible` states on every interactive control and pair colour state with text or shape.
- On mobile/narrow viewports (`<=640px`), guarantee zero horizontal overflow, `>=40–44px` touch control height, and
  `>=16px` input font size to prevent mobile auto-zoom.
- Respect `prefers-reduced-motion: reduce` by removing non-essential transitions and animations; keep operational UI
  transitions crisp (`<=150–200ms`).

## Mandatory Look Before Done
- Never declare a UI change finished from code alone. Render the live surface and visually inspect screenshots across
  desktop (`1440px` / `1920px`) and narrow/mobile (`960px` / `375px`) viewports (light + dark where supported), checking
  composition, wrapping, alignment, overflow, and zero console errors — fixing first-pass flaws before reporting done.
