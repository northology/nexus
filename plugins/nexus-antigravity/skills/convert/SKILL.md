---
name: convert
description: "Convert an existing or legacy repo to nexus in situ: pre-flight scan, core init, and gated code-verified vault seeding. Start as /nexus:convert from the repo root."
disable-model-invocation: true
argument-hint: "[repo root]"
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Convert an existing repository to nexus

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
This skill runs **in situ** — never clone or split the repository, and never delete legacy files before Step 2's
Disposition Ledger gate is approved in the cockpit.

1. **Environment & pre-flight scan:** Work from the repo root (argument or current folder). Run `nexus doctor env`
   (stop only on failing prerequisites) and `nexus convert scan --json`.
2. **Cleanliness & 3-way isolation choice:** If the working tree is dirty, stop and ask how to handle pending edits.
   Then present the upfront 3-way isolation choice (leaving worktree/branch creation to the user or harness):
   - **(1) New isolated worktree *(Recommended)*** — zero disruption to the main checkout, trivial to discard.
   - **(2) New branch in the current checkout** (e.g. `convert/nexus-onboarding`).
   - **(3) Direct on the current branch** — warn clearly before proceeding.
3. **Report scan findings & capture baseline:** Present the `convert scan` summary:
   - Existing doc directories, legacy `.md` count, and **Tier 1** (`< 250` docs, `0` code-coupled refs) vs **Tier 2**
     (`>= 250` docs or code-coupled refs).
   - Static-site generators (`mkdocs.yml`, VitePress, Docusaurus, Quartz): `docs/` stays canonical for nexus v2.0;
     warn never to clobber a published site before agreeing on moving or scoping its sources.
   - `.gitignore` trap hits (`logs`, `reports/`): propose minimal anchor fixes (e.g. `/logs/`, `/reports/`).
   - Code-coupled `docs/` references and existing charters / alignment docs.
   - Capture the repo's current test/lint/typecheck pass/fail IDs read-only (never dump shell env or credentials).
4. **Stage pre-existing non-vault `docs/` before `nexus init`:** `nexus init` refuses a populated `docs/` folder
   (and immediately runs `nexus docs check`). Before calling `init`, confirm how to stage any existing non-vault
   `docs/` folder:
   - If a static-site generator is present: stop and agree on relocating the published site first; never clobber it.
   - For internal dev `docs/` with `0` coupled refs: propose `git mv docs legacy-docs` (or a user-chosen folder) and
     record `"stagedDocsPath"` for Step 2 mining.
   - For Tier 2 (`coupledRefs > 0`): warn that moving `docs/` before repointing code can break tests/scripts; confirm
     whether to stage now or repoint in Step 2 Phase 1, and never move `docs/` without explicit user approval.
5. **Core scaffold (`nexus init`):** Confirm components (from `suggestedComponents`), starter tags (starting from
   `suggestedTags` as the `(Recommended)` 6–10 tag orthogonal set — `start-here`, detected stack/platform, and
   cross-cutting concerns orthogonal to `suggestedComponents`; demote `None` to an explicit opt-out since
   `docs/_meta/tags.md` is a strict closed vocabulary walled during builds), target harnesses (`claude-code`, `codex`,
   `antigravity`), optional Foundation Menu modules, and legacy doc policy (default: `discard-by-default` — "old docs
   are mines, not moves"). Write `.nexus/init-answers.json`, run `nexus init --answers .nexus/init-answers.json --check`,
   apply on approval, and apply approved `.gitignore` anchor fixes. Never auto-commit.
6. **Record handoff state:** Write gitignored `.nexus/convert-state.json` containing:
   `{ "version": 1, "build": null, "tier": <1|2>, "isolation": "<worktree|branch|direct>", "policy": "<policy>", "stagedDocsPath": "<path|null>", "scanSummary": { ... }, "baseline": { ... }, "modelTiers": null }`.
7. **Two-step handoff into Step 2 (Stages 2-6):** Ask the user to commit the scaffold if desired, start a fresh session (or restart Antigravity) so hooks bind cleanly, and then run `/nexus:plan <build>`
   (for example `/nexus:plan nexus-onboarding`) to run Conversion Setup, code-verified seeding, the Disposition Ledger
   gate, and cold-agent sufficiency. Stop here.
