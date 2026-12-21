---
name: nexus
description: Run a build through the nexus cockpit. Start a build folder, keep its logs and guardrails, open review gates for the user, apply their answers, and keep specs, plans and reports in the build's documents area. Use when starting or steering a multi-step build, when the user mentions nexus, the cockpit, a gate, a guardrail or a .build/ folder, or when a hook reports gate answers waiting.
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# nexus

nexus keeps one build's in-flight material in `.build/<name>/` and shows it in a local cockpit that the user
keeps open beside the terminal. You write the files, and the user reviews at gates. A build runs as one or more
phases, and each phase goes planning → plan → build → close-out.

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
Add `--build <name>` when a checkout holds more than one build.

## Planning
The user starts planning with `/nexus:plan <build> [phase]`, which runs Superpowers' brainstorming and planning
inside the build: follow that skill, and never edit a Superpowers file. When `/nexus:<skill>` arrives as plain text,
use `../../skills/<skill>/SKILL.md`
(init, align, convert, ideate, design, plan, adhoc, maintain, decommission, grill-me).

## While a phase is active
- Record items as they come up: `nexus log add questions <name> --text "<one sentence>" --status exploring --source "chat 11:20"`.
  Settled items go in `decisions`, problems in `issues`, scope or plan changes in `changes`. nexus tags each by phase.
- New rules, guards or assumptions are guardrails:
  `nexus guardrail propose <name> --text "…" --source "…" --raised-by <user|agent>`. One applies only once the
  user accepts it at a gate; `withdraw` is for proposals. Never write a rule into memory, AGENTS.md or `.agents/rules/`.
- Check `nexus governance list` first: cite a recorded item that says the rule; if only outside items do, propose it.
- Paste `nexus guardrail list --accepted` into every subagent's brief.
- Whenever you'd give the user options shown visually (layouts, mockups, directions), from `/nexus:design`, a
  companion screen or your own drafts, they go through a concept-pick round: one page per option in
  `concepts/<topic>/`, a `topic` on the gate and a `source` on each option (`design`, `superpowers` or `self`).
  Text-only choices stay in the terminal. Never change a page after its round opens. A page may load images, fonts,
  scripts and data placed beside it in its topic folder; a new round gets new pages and new asset files, never edits
  to an opened round's assets (read-only reuse of untouched earlier assets is fine). When `nexus gate apply`'s
  `Next:` line says to open the next round, do it on the same topic (`../../reference/gates.md`). A
  settled concept-pick round is the user's recorded approval for that direction round, and "none of these" asks for a
  fresh round. Live refinement is only for tuning a chosen concept after its round is settled; never open a separate
  browser tab just to present options. When the user accepts a live refinement on a chosen concept, record it:
  `nexus log add changes <entry-name> --topic <topic> --status applied --text "<what changed>" --source "live <time>"`,
  where `<topic>` is the gate's `topic`, which defaults to the gate's name when it has none.
- Specs/plans: `documents/specs|plans/<phase>/`; briefs/audits/reports: `documents/briefs|audits|reports/`; scratch:
  `files/` (`../../reference/writing.md`).
- Planned phases go only in `.build/<name>/phases.json`, in order: add, split, reorder or drop them there.
- After a Superpowers run, before deleting its workspace: `nexus ledger import <progress.md>`.
- `nexus plan` shows tasks/progress (name tasks by title). After hand-editing JSON: `nexus check`.

## The wall
While a phase is active, a hook refuses writes to permanent rules (AGENTS.md, GEMINI.md, `.agents/rules/`, `.agents/hooks.json`, `.agents/plugins/`, `~/.gemini/config/`,
`.nexus/config.json`, `docs/_meta/`, and other harnesses' rule files) plus `staticRules`, to
`build.json` (`nexus stage`/`phase` only), `docs/superpowers/`, a concept page once its round has opened, review
answers, and the repo record; `gates/*.answers.json` stay walled until decommission removes the build.
`pause-*.resumed.json` and `change-queue.json` stay walled too. For a permanent-rule change, open an approve gate with
a `permit` naming the file and change; edit only after approval (within 30 minutes), then apply.

## Gates
1. Write the request JSON to a scratch file (see `../../reference/gates.md`), then run
   `nexus gate open <file>`.
2. Tell the user the gate is waiting in the cockpit, then stop and wait.
3. When answers arrive (the hook or the user tells you), run `nexus gate apply <gate>`, act on what it prints, and
   commit the build folder. For an approved permit gate, make the change first, then apply; that closes the permit.

Never answer a gate yourself by any means (an answers file, a request to the server): only the user answers, in the
cockpit. Read `notes/` at every gate.
- Reviews of the Repo view's items (`nexus review open`, in `.nexus/reviews/`) are gates too; see `gates.md`.

## Finishing a phase
- Approving the gate `finish-<phase>` authorizes close-out (`/nexus:plan` step 5), which is one-way. The phase stays
  on its branch: nothing merges into `main` until `/nexus:decommission`.
- The next phase starts with `/nexus:plan <build> <phase>`, in the same build.
- Pause or abandon mid-build only after cockpit-approved `pause-<phase>-<n>` or `abandon-<build>` gates
  (`nexus pause`/`resume`/`abandon`; see `/nexus:plan`).
- `/nexus:decommission <build>` writes a closed build into `docs/`; never delete `.build/<name>/` yourself.

## Reference
- `../../reference/contracts.md` (files/fields), `gates.md` (gates, guardrails, permits), `cockpit.md`
- `../../reference/writing.md` (documents), `extending.md` (tools), `vault.md` (vault/init/generate)
- `../../reference/superpowers.md` (Superpowers hooks, anchors, and known wall gaps)
