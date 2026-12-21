---
name: ideate
description: "Run a brief whole-initiative concepting interview and draft an ideation brief in .scratch/ideation/ before /nexus:plan starts. Start as /nexus:ideate [topic]."
disable-model-invocation: true
argument-hint: "[topic-or-slug] [--out <path>]"
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Ideate a whole initiative before planning

Arguments: $ARGUMENTS

This command runs **before** any build starts: never create a git branch, touch `.build/`, or launch the cockpit.
Its output is an ideation brief saved to `.scratch/ideation/<slug>.md` (or `--out <path>` if given).

1. **Ground briefly first:** Skim `docs/dev/context/` hubs (if present) and root `PRODUCT.md`, `DESIGN.md`, or
   `SECURITY.md` (if present) so proposed phases match real repository components and constraints.
2. **Keep the right altitude:** Stay at the whole-initiative layer — goal and why, core concept and key features,
   in-scope vs out-of-scope boundaries, rough 2-5 phase breakdown, non-negotiable constraints, and top unknowns.
   Stop short of file-level architecture, schemas, API contracts, or implementation task lists: defer those to
   Superpowers brainstorming inside `/nexus:plan`.
3. **Run 2-3 short batched interview rounds** (5-10 minutes total, grouping related questions rather than asking one
   field at a time).
4. **Draft pinned strictly to the standard template:** Read `docs/_meta/templates/ideation-template.md` (falling back
   to `../../standard/templates/ideation-template.md` if the repo is not initialized yet) and fill
   every section cleanly:
   - `## 1. Goal & Why`
   - `## 2. Core Concept, Key Features & Components`
   - `## 3. Scope Boundaries` (In scope / Out of scope)
   - `## 4. Proposed Phases` (one bullet per phase in execution order, with clear exit criteria to seed `phases.json`)
   - `## 5. Constraints & Non-Negotiables` (do not repeat repo standing rules)
   - `## 6. Open Questions & Unknowns`
   - `## 7. Context & References`
5. **Save and hand off:** Write the brief to `.scratch/ideation/<slug>.md` (lowercase hyphenated slug, or `--out`).
   Print a crisp summary and the ready-to-run launch command:
   `/nexus:plan <build> <phase-1>` referencing `.scratch/ideation/<slug>.md`.
