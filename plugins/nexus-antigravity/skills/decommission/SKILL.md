---
name: decommission
description: Move a finished nexus build's record into the repo's permanent record, archive its documents and keep its final report as the build's record, in one commit, then land the build on main. The user starts it as /nexus:decommission <build>.
disable-model-invocation: true
argument-hint: <build>, a build whose last phase is closed (its finish gate approved), e.g. relay-rebuild
allowed-tools: Bash(node "../../bin/nexus.mjs" *)
---
Paths in this skill that start with `../../` are relative to the folder holding this SKILL.md: resolve them from there.

# Decommission a build

Arguments: $ARGUMENTS

Run every command as `node "../../bin/nexus.mjs" <command>` (written `nexus <command>` below).
Add `--build <build>` to every other nexus command when the checkout holds more than one build.

During a build, `.build/<build>/` is the temporary record. Decommission moves it into the repo's permanent record
and removes the folder. It is a transfer, not a review of the build: the user decides one thing, which guardrails
become repo rules. Everything else moves on its own.

| Record | What it is | Where it goes |
|---|---|---|
| Rule | a guardrail, steering, a constraint | each accepted guardrail is a gate row; the user decides |
| Decision | why the scope is what it is, and the run's calls | the report; those of note also the decision log |
| Issue | a bug, a problem, a contradiction, something put off | open: the issues log and report; fixed: the report |
| Question | | stays with the build |

Decommission only the build the user named in this command. Formats are in
`../../reference/vault.md` ("Decommission") and `../../reference/gates.md`
("Decommission gates").

## 1. Check
1. Say which build you read from the arguments. With none, run `nexus builds` and ask which one. These steps call
   the repo's main branch `main`: where it has another name (`master`, say), use that name throughout.
2. Run `git merge-base --is-ancestor main HEAD`. If it fails, `main` has moved since this build branched (another
   build landed): run `git merge main` on this branch, then the full test suite. If the merge conflicts or the suite
   fails, stop and tell the user: nothing is decommissioned yet. This touches only this checkout.
3. Run `nexus decommission check <build>`. It refuses unless the build's last phase is closed with its finish
   approved, no other build is active, every gate is applied, the repo has a `docs/` vault this nexus supports, it
   runs from the root of a git repository, the tree is clean outside `.build/<build>/`, git ignores no file inside
   it, and git doesn't ignore `.agents/rules/`. If it names a problem, tell the user what it says and stop.
4. It prints the build's `base` and `final` commits, any **Candidate earlier-build resolutions** (open issues and
   active decisions whose paths or components overlap `<base>..<final>`), any **Queued repo changes** staged in
   `.build/<build>/change-queue.json`, and any **Candidate design canon updates** (build-branch canon edits or
   promotable Design Studio studies). `git diff --stat <base> <final>` is what the build changed. Verify every
   candidate earlier-build resolution against `<base>..<final>` before proposing it in step 3.

## 2. Draft the final report
Write `.build/<build>/documents/reports/<build> final report.md`, from the build's logs, gates, plan and documents.
It becomes the build's record in the vault: the lasting account of how and why. Its frontmatter carries two lists:

- `decisions: [...]`: the accepted decisions of note, those that affect future development, integration or systems.
  Only these go to the repo's decision log, and `decisions: []` is a choice. Approvals (spec, plan, finish, permits)
  never go there: apply adds them to the record as one line.
- `components: [...]`: the components the build touched, when the repo lists components. Their hubs link the record.

Then the report:

1. **Outcome:** per phase, its goal, what it delivered, and where the result differs from the approved plan.
2. **Guardrails:** every accepted guardrail, with its outcome filled in after the gate (step 4).
3. **Decisions:** under "To the decision log", the ones `decisions:` lists; under "Kept in this record", the other
   accepted decisions, by phase. The user sees the split on the gate.
4. **Issues:** first check `.build/<build>/logs/issues.json` for any open issue from an earlier phase that a later
   phase fixed, and mark it addressed (`nexus log status issues <name> addressed`) before drafting. Then list the
   remaining open issues (they go to the repo issues log) and the ones the build fixed.
5. **Earlier builds:** the entries earlier builds left in `docs/governance/issues.json` and `decisions.json` that this
   build settles: each issue it fixed and each decision it replaced, by name and build, with why. Step 4 changes
   them, so the user sees the list on the gate. Leave the section out when there are none.
6. **Need to know:** known limits, deliberate omissions and open risks.

## 3. The gate
Run `nexus guardrail list --accepted`. Every guardrail it prints is a row: never leave one out or sort them yourself.
When using grouped rows, mark them `"group": "guardrail"` (ungrouped rows default to `"guardrail"`). Tag each
guardrail row with `"bucket": "retain"` (lasting operational, architectural, or workflow invariants worth promoting
to permanent repo rules) or `"bucket": "point-in-time"` (temporary sprint or blast-radius guards that only existed to
bound this build's execution), keeping the `nexus guardrail list --accepted` order intact inside each bucket so the
cockpit splits them into two review slots without dropping or reordering any row. When this build also proposes
retiring an existing active repo rule (`"retire-guardrail"`), closing a verified earlier-build issue
(`"close-issue"`), superseding an earlier-build decision (`"supersede-decision"`), applying queued items from
`.build/<build>/change-queue.json` (`"repo-change"`), or promoting Living Design Canon assets (`"canon-update"`), add
those rows on the same gate with their typed `group` (and `refBuild` / `refName` for earlier-build entries). Write the
request to a scratch file in `.build/<build>/files/` and run `nexus gate open <file>`:

```json
{ "name": "decommission-<build>", "type": "mark-list", "step": "decommission", "title": "Decommission <build>",
  "why": "Mark each guardrail, earlier-build resolution, and queued repo change.",
  "document": "documents/reports/<build> final report.md",
  "items": [{ "name": "<the guardrail's name>", "text": "<the guardrail's text>",
              "group": "guardrail", "bucket": "retain" }] }
```

With no accepted guardrail and no sweep rows there are no rows, but the user still approves what the report moves:

```json
{ "name": "decommission-<build>", "type": "approve", "step": "decommission", "title": "Decommission <build>",
  "why": "Approving moves the build into the repo's record as its final report says. Send back to revise it.",
  "document": "documents/reports/<build> final report.md" }
```

If the cockpit isn't running, start `nexus serve --open` in the background and give the user the URL. Tell the user
the gate is waiting in the cockpit, then stop until they answer. When answers arrive, run
`nexus gate apply decommission-<build>` and read every row note. When an approve gate is sent back, revise the report
as its note says and open `decommission-<build>-2` (then `-3`) the same way.

| Mark | What you do |
|---|---|
| accepted | write its rule note (below) |
| revise | nothing: the report says it is undecided |
| declined | nothing: the report says it stayed with the build |

A rule note is `docs/governance/rules/<the guardrail's name>.md`, with `class: rule`, `status: active`,
`build: <build>` and `tier: always`, or `tier: scoped` with `paths` when the row note names paths. If an accepted
guardrail is already superseded and retired at the same decommission, write it directly to
`docs/governance/archive/rules/<the guardrail's name>.md` (`status: retired`). For an accepted `retire-guardrail`
row, move the existing rule note from `docs/governance/rules/<slug>.md` to `docs/governance/archive/rules/<slug>.md`
with `status: retired`.

## 4. Write what the build leaves behind
- The rule notes (and any archived `retire-guardrail` notes), from the table above.
- **Earlier builds' entries:** accepted `close-issue` and `supersede-decision` rows are written atomically by
  `nexus decommission apply` in step 5: an issue gets `"status": "closed"` and `"closedBy": "<build>"` (and any
  legacy `docs/governance/issues/*.md` note is deleted), and a decision gets `"status": "superseded"` and
  `"supersededBy": "<build>"`. Never edit those two JSON logs by hand while a build is active.
- **Queued repo changes:** carry out approved `repo-change` items. If an approved `repo-change` edits a file outside
  `docs/` (such as a repo instruction file), commit that edit explicitly on the build branch *before* step 5 so
  the `Decommission <build>` commit stays strictly `docs/` and generated rules.
- **Design canon updates:** carry out approved `canon-update` items. Promotions into `docs/design/` (`kit/`,
  `tokens.json`, `plates/`, `design-note`) are written here and land atomically inside `Decommission <build>` in
  step 5. If an approved `canon-update` also updates root `DESIGN.md` (`nexus design cover`) or a custom
  out-of-`docs/` `designCanon` path, commit that edit explicitly on the build branch *before* step 5 (with a permit
  gate if walled), or run `nexus design cover` once the build closes.
- **What changed:** create or update the note for each thing the build touched (system, integration, script,
  dataset, pipeline, method…, by the vault's classes), one note per `source`, and add one line per phase to each
  touched component's change stream for the month: `- yyyy-mm-dd · applied · <what> (<commit>)`.
- **The report:** fill in section 2 with each guardrail's outcome, link the notes you wrote using Obsidian wikilinks
  from `docs/` (for example `[[governance/rules/<slug>]]`, `[[dev/systems/<slug>]]`, `[[governance/change/<month>]]`),
  and finish the rest.
- **Verify vault links before apply:** run `nexus docs check` and resolve any blocking issue or broken link before
  step 5 (essential on harnesses without a post-write docs hook).

Write nothing else into `docs/`. Apply does the build's record, the archive, this build's log entries and the
generated files.

## 5. Apply
Run `nexus decommission apply <build>` with `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` and
`GIT_COMMITTER_EMAIL` set to the commit identity your instructions name, if they name one. A command with variables
in front of `node` falls outside this skill's pre-approved prefix, so expect a permission prompt for it.

It commits the build folder as it stands (`Record <build> before decommission`), so the gate's answers and the whole
record stay in git history. Then, in one commit, `Decommission <build>`, on the branch you are on:

- every brief, spec, plan, report and audit goes to `docs/superpowers/archive/<build>/`, by phase;
- the build's `notes/`, non-reserved `.scratch/` files (reserved `.scratch/{ideation,design,audits,abandoned}/` stay
  untouched across builds), and the build's Superpowers run workspaces (`.superpowers/sdd/`) are carried to the
  archive's `_carried/` folder, and the last two removed; a file git still ignores there, or one over 5 MB, stays and
  is named;
- the final report becomes the build's record, `docs/governance/builds/<build>.md` (`class: build-record`), with a
  line of the build's approvals and a link to every archived and carried file;
- the decisions `decisions:` lists go to `docs/governance/decisions.json` and every open issue to
  `docs/governance/issues.json`, each entry carrying the build's name;
- the vault is upgraded if its contract is older, the rule files and hubs are generated, and the vault is checked;
- `.build/<build>/` is removed.

If it stops, the decommission isn't committed and the build folder is in place. Fix what it names and run it again.
Report the commit to the user, and anything it printed. If it says the build folder is still held open, the
decommission is committed: tell the user, who removes it with `git clean -fd .build/<build>/` once nothing uses it
(never delete it yourself).

## 6. Land on main
Phases never merge on their own (`/nexus:plan` step 5), so this is where the build's work reaches `main`: by
fast-forward to the decommission commit. Never change the files of another checkout: with parallel worktrees, each
belongs to whoever works there.

1. Run `git worktree list --porcelain` and look for a worktree whose `branch` is `refs/heads/main`.
2. With none: `git fetch . HEAD:main`, a fast-forward that never switches branches.
3. With one: leave it alone. Tell the user the build is decommissioned on `<branch>`, and that `main` moves when they
   run `git merge --ff-only <branch>` in that checkout (name its path).
4. If the fast-forward is refused because it isn't one (`main` moved during the decommission), stop and tell the
   user: the decommission is committed on `<branch>`, not yet on `main`. If it's refused for any other reason, stop
   and tell the user what git said.
5. **Protected-`main` PR handoff (when `main` is branch-protected or the user requests a PR):** leave local `main`
   untouched, keep the decommission commit on `<branch>`, and print the branch name, commit hash, and exact push/PR
   commands for the user to run. Never push, run `gh pr create`, or touch another worktree without explicit approval.

Keep the build's branches: deleting them is the user's call.

## Rules
- Never answer a gate yourself by any means (an answers file, a request to the server): only the user answers, in the
  cockpit.
- Never delete `.build/<build>/` yourself, and never write `.agents/rules/nexus-*.md`, the archive, the build's record or
  this build's entries in the two logs: apply does all five. Earlier builds' entries change only as step 4 says.
- Never push or delete a branch, and never change the files of another checkout: decommission merges only as steps
  1 and 6 say, in this checkout.
