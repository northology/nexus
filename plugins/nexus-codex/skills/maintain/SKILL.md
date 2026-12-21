---
name: maintain
description: "Five-lens repository gardener: check notes vs code, open issues, active decisions, rules/guardrails, alignment docs and idle Repo Change Queue items for drift, duplicates and conflicts, then open a permit-free cockpit Maintenance gate (or write a read-only --report-only snapshot). Replaces $nexus:audit. The user starts it as $nexus:maintain."
disable-model-invocation: true
argument-hint: "[--report-only] [governance | alignment | <component> ...]; from the repo's root"
allowed-tools: Bash(node "../../bin/nexus.mjs" *), Bash(git log *), Bash(git diff *), Bash(git show *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Maintain the repo vault and governance records

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).

`$nexus:maintain` is a five-lens gardener that replaces `$nexus:audit`. It checks notes against live code AND
governance records against each other (issues, decisions, rules, alignment docs, and idle Repo Change Queue items).
Nothing in `docs/`, governance logs, or alignment docs changes until the user approves items at a permit-free
Maintenance gate in the cockpit.

## 1. Gather
1. Run `nexus docs maintain --json` and save its output as `.scratch/audits/<yyyy-mm-dd>-maintain.json` (`-2`, `-3`
   for another run that day). It gathers thing notes vs git, uncovered files (respecting `.nexus/config.json`
   `auditIgnore` and built-in lockfile ignores), open issues and active decisions (JSON logs + legacy notes) with
   duplicate hints, active rules with 0-match and overlap hints, root alignment docs (`PRODUCT.md`, `DESIGN.md`,
   `SECURITY.md`), unresolved links, generated drift, and any pending idle `.nexus/change-queue.json` items.
2. Read `docs/_meta/components.md` and the hubs in `docs/dev/context/`. Slices are: each component (graph & notes),
   `governance` (issues, decisions, rules, pending idle queue), and `alignment` (root alignment docs, when present).
   If the user named specific slices, review only those.
3. Run `nexus builds`. If a build is active or paused, note it: run strictly read-only (`--report-only` behaviour)
   and log any urgent findings in the active build rather than mutating `docs/`.

## 2. Parallel read-only review & mandatory refutation
Give each slice the reviewer brief, `../../skills/maintain/reviewer.md`, and its slice of the gather
JSON. If you can start subagents, dispatch slices in parallel as read-only reviewers; otherwise follow the brief one
slice at a time.

Before surfacing findings to the user, run a refutation pass on every high-impact verdict (`contradicted`,
`violates`, `likely fixed`, `superseded`, `duplicate`, `conflict`): have a fresh reviewer (or yourself, rereading
only the cited lines and commits) try to prove it wrong. Drop any finding that doesn't survive, or downgrade it to
`can't tell` and say why.

## 3. Report & cockpit gate
Always write `.scratch/audits/<yyyy-mm-dd>-maintain.md` containing:
1. **Summary:** `head` commit, slices reviewed, and counts by lens and verdict.
2. **Findings:** grouped by lens (`issues`, `decisions`, `rules`, `graph`, `alignment`, `queue`), keeping `evidence`
   (`file:line` or commit hash) separate from `reading`.
3. **Checked and fine:** every note, issue, decision, rule and alignment doc that held.

- **If `--report-only` was passed, a build is active, or there are zero actionable findings:** show the summary and
  report path, then stop.
- **Otherwise (idle repo with actionable findings):** write a `type: "maintain"` gate request to
  `.scratch/audits/maintain-<yyyy-mm-dd>.request.json` and open it via `nexus review open <file>`:

```json
{
  "name": "maintain-<yyyy-mm-dd>",
  "type": "maintain",
  "title": "Repository maintenance (<yyyy-mm-dd>)",
  "why": "Approve actions to apply, Revise with a note to adjust, or Skip to leave untouched. Permit-free.",
  "items": [
    {
      "name": "<readable-slug>",
      "text": "<one-sentence proposed action and why>",
      "lens": "issues | decisions | rules | graph | alignment | queue",
      "action": "close-issue | dedupe-issue | retarget-issue | supersede-decision | dedupe-decision | flag-conflict | merge-rules | retire-rule | scope-rule | resolve-conflict | update-note | retire-note | add-note | fix-links | regenerate | calibrate-doc | apply-queue",
      "target": "<repo path or anchored JSON id, optional>",
      "evidence": "<file:line or commit hash>"
    }
  ]
}
```

Start `nexus serve --open` in the background if the cockpit isn't running, tell the user the Maintenance gate is
waiting in **Cockpit → Repo**, and stop until they submit their marks.

## 4. Apply approved actions only
Once answered, run `nexus review apply <name>` first (it prints `X approved, Y to revise, Z skipped` — zero wall
permits). Apply **only** `approved` rows (and `revise` rows whose note gives clear direction; leave `skipped` rows
untouched):
- **Issues (`close-issue`, `dedupe-issue`, `retarget-issue`):** update matching `docs/governance/issues.json` entry
  (`"status": "closed"`, `"closedBy": "maintain:<yyyy-mm-dd>"` + commit note), or delete legacy issue note with a
  `fixes:` line in its component's change stream.
- **Decisions (`supersede-decision`, `dedupe-decision`):** update matching `docs/governance/decisions.json` entry
  (`"status": "superseded"`, `"supersededBy": "maintain:<yyyy-mm-dd>"` or replacing slug).
- **Rules (`merge-rules`, `retire-rule`, `scope-rule`):** archive retired rules to `docs/governance/archive/rules/`
  (`status: retired`), update scoped `paths`, or merge duplicates in `docs/governance/rules/`.
- **Graph & notes (`update-note`, `retire-note`, `add-note`, `fix-links`):** update notes and add change-stream
  entries per `$nexus:adhoc` step 2.
- **Alignment docs (`calibrate-doc`):** apply only the specific drift lines approved by the user; never rewrite canon
  silently.
- **Queued changes (`apply-queue`):** once approved idle queue items are applied, clear `.nexus/change-queue.json`
  with `nexus queue clear`.
- Run `nexus docs generate` and `nexus docs check` and confirm zero blocking findings.

## 5. Handoff
Print a crisp summary of applied actions and the exact file paths changed so the user can review and commit them.
Never auto-commit or push, and never answer a gate yourself.
