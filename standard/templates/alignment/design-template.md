# DESIGN

> Initial living baseline. Review, adjust, and calibrate tokens and rules against shipped UI as the project evolves.

## 1. Overview & Visual Direction
- **North star:** <aesthetic direction and visual reference points>
- **Surface register:** <operational tool, editorial brief, analytical workspace, etc.>
- **Theme commitment:** <light, dark, or light + dark with switch>

## 2. Colour System
- **Neutral ramp:** <background, surface, border, primary ink, muted ink — or "calibrate on first UI build">
- **Accent & semantic roles:** <primary accent, success, warning, error/signal discipline>
- **Contrast rules:** <minimum contrast targets for body text, controls, and data series>

## 3. Typography
- **Font roles:** <sans/serif/mono families and fallbacks>
- **Scale & hierarchy:** <heading, body, label, and caption sizes/weights>
- **Numeric discipline:** <tabular numerals, monospace alignment for IDs and figures>

## 4. Layout, Density & Viewports
- **Grid & spacing rhythm:** <spacing unit, container widths, reading measure>
- **Supported viewports:** <desktop, narrow split-pane, tablet, mobile targets>

## 5. Elevation, Shapes & Motion
- **Surfaces & borders:** <flat/ruled vs layered elevation, corner radii>
- **Motion restraint:** <transition timings, easing, and when animation is prohibited>

## 6. Components & Data Visualisation
- **Recurring primitives:** <buttons, tables, forms, cards, navigation patterns>
- **Charts & maps (if applicable):** <direct labelling, legend restraint, legibility rules>

<!-- Include Section 7 ONLY when the user selects Yes to WCAG accessibility alignment. -->
## 7. Accessibility & WCAG Alignment
- **Conformance target:** WCAG 2.1/2.2 AA
- **Contrast:** `4.5:1` minimum for body text; `3:1` minimum for large text and UI controls
- **Colour vision:** never rely on colour alone to convey state, severity, or series identity
- **Keyboard & focus:** full keyboard reachability and clear visible focus indicators on every control
- **Semantics & motion:** proper landmarks and `aria` labels; honour `prefers-reduced-motion: reduce`

## 8. Do's and Don'ts
- **Do:** <concrete testable rule>
- **Don't:** <concrete testable visual anti-pattern>
