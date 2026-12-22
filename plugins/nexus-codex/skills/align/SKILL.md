---
name: align
description: "Scaffold baseline PRODUCT.md, DESIGN.md, and/or SECURITY.md alignment docs via a short per-domain interview. Start as $nexus:align from the repo root."
disable-model-invocation: true
argument-hint: "[product|design|security]"
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Align repository baseline documents

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
Reference templates live under `../../standard/templates/alignment/`.

1. **Check build state:** Run `nexus builds`. If a build is active, warn that root alignment docs listed in
   `.nexus/config.json` `staticRules` are protected by the build wall (requiring a permit gate before editing) and
   ask whether to continue or wait until the build closes.
2. **Pick domains & handle collisions:** Ask the user which root documents to create or calibrate — **Accept All** or
   any subset of `PRODUCT.md`, `DESIGN.md`, and `SECURITY.md` (use `$ARGUMENTS` if already named). Check the repo
   root before drafting: for each selected file that already exists, pause and ask per file:
   - **Skip** (preserve existing or external-tool canon untouched),
   - **Calibrate** (propose targeted updates preserving existing voice), or
   - **Replace** (draft fresh from the interview).
3. **Ground briefly first:** Read `README.md` and skim top-level repo layout so questions stay concrete and brief.
4. **Run focused sequential interviews (one domain at a time, 3-5 batched questions per domain):**
   - **`PRODUCT.md`** (`product-template.md`): problem and audience, surfaces/platform, tone plus explicit
     anti-references ("must never feel like"), and 3-5 tie-breaking principles.
   - **`DESIGN.md`** (`design-template.md`):
     1. First inspect `docs/design/` (`tokens.json`, `kit/`, `plates/`, `*.md`) when present. Keep root `DESIGN.md`
        as a concise cover/index/nav pointing into `docs/design/` (syncing the `<!-- nexus:design:start -->` …
        `<!-- nexus:design:end -->` block with `nexus design cover` instead of duplicating raw token hex tables).
     2. Ask: *"Starting fresh, or aligning to an existing design system / Figma?"*
        - **Existing code design system:** inspect live CSS variables, Tailwind config, component tokens, or W3C
          `tokens.json` first and interview only for gaps.
        - **Figma / external tool:** ingest user-exported tokens or `.scratch/design/references/` frames, or query a
          connected Figma MCP if available (zero external dependency required).
     3. Always ask explicitly: *"Include WCAG accessibility alignment requirements in `DESIGN.md`? (**Yes** /
        **No**)"* — include the WCAG section **only** when the user answers **Yes**; omit it cleanly on **No**.
     4. Gather visual north star, light/dark commitment, colour/type starting points, viewports, and visual don'ts.
   - **`SECURITY.md`** (`security-template.md`): data sensitivity tiers (including what is explicitly non-sensitive),
     auth boundaries, AI/LLM external processing rules, secret storage/hygiene, and incident response contacts.
5. **Draft & confirm:** Write each approved file (~60-140 lines) at the repo root.
6. **Wire `staticRules` & charter pointers (opt-in):**
   - Offer to register the created/updated root docs in `.nexus/config.json` `staticRules` (preserving all existing
     keys) so the cockpit displays them and the wall protects them during active builds.
   - Offer to add short pointer links in present repo charter files without touching any `<!-- nexus:start -->` block.
7. **Close cleanly (never auto-commit):** Report the exact files created or updated for the user to review and
   commit. End with an explicit reminder that these alignment files are an **initial living baseline** — review,
   adjust, and calibrate them routinely as the repository evolves.
