# Start here

## What nexus is

nexus is a local browser cockpit and knowledge-graph workflow for AI-assisted builds. While the agent works on a
build, nexus keeps the build's record in the repo under `.build/<build>/`: the guardrails it holds to, the decisions
made, the open questions, the issues found, the changes made after review, and the briefs, specs and plans it follows.
You read that record in the cockpit, a page in your browser, and you make the build's decisions there, at gates.

The point is that the decisions and rules of a piece of work stay visible and reviewable, rather than living in a chat
that scrolls away. The agent does the work; you decide at the gates; nexus keeps the record, and the wall that stops the
record and your standing rules from being changed behind your back.

A build runs in phases. Each phase goes from planning to a plan, then to building, and ends in close-out, once you
approve its finish; its work stays on its branch until the build is decommissioned. The same build can carry on with
another phase, branching from the last one and keeping everything recorded so far.

## Your first build

1. **Set the repo up, once**

   In the agent's chat, run `/nexus-install:init` in a new repo, or `/nexus-install:convert` in an existing one.

   [What setup adds](#/guidance/commands?h=nexus-installinit)

2. **Start the build**

   Run `/nexus:plan <build>`. The agent creates the branch, starts the record and opens the cockpit.

   [See the whole phase as a map](#/guidance/flow?h=a-phase-start-to-close-out)

3. **Answer five gates**

   Guardrails, scope, spec, plan and finish. Nothing moves past a gate until you decide.

   [Follow one gate there and back](#/guidance/flow?h=a-gates-round-trip)

4. **Fold it into the repo**

   After the last phase, run `/nexus:decommission <build>`. You approve the final report, and the record lands in
   `docs/` in one commit.

   [What decommission moves](#/guidance/commands?h=nexusdecommission)

## When something waits on you

Red means one thing here: an item needs your answer. Look for it beside Gate in the menu, or as a dot on Design or Repo.
Open the gate, answer it and submit. Your next message in the chat tells the agent it's answered.

Coming back after a break? Run `/nexus:plan <build>` again and the agent finds its place.

[See how a phase is picked back up](#/guidance/flow?h=picking-a-phase-back-up)

## The parts

### The build folder

`.build/<build>/` holds everything nexus knows about a build. That's `build.json` (its phase, stage and branch), the
logs, the gates and your answers, the documents (briefs, specs, plans, audits, reports, notes) and the concept pages.
It's committed with the work, so the record travels with the branch.

### Phases and stages

A phase is one stretch of work with its own branch. Within a phase the stage says where the work
is: planning (guardrails, brainstorming and scope), plan (the spec and the implementation plan), build (execution) and
close-out (finished: you approved it at the finish gate; its branch holds the work until decommission).

### Gates

A gate is a decision the agent needs from you. The agent opens it, the cockpit shows it, and you answer it
once. There are five kinds: approve (approve or send back, with a note), mark-list (mark each row: accept, decline,
revise), concept-pick (pick one of several designs, combine some, or say none of these), review (keep, revise or
remove each of the Repo view's items) and maintain (approve, revise or skip proposed repo maintenance actions without
granting wall permits). Five standard gates mark the steps of every phase: guardrails, scope, spec, plan and finish;
cockpit-authorised `pause-<phase>-<n>` and `abandon-<build>` approve gates let you pause or abandon a build safely.

### Guardrails and the wall

A guardrail is a rule this build holds to, such as "add no new runtime dependencies". The agent or you propose one; it
applies only once you accept it at a gate. The wall is a check that runs before each of the agent's writes and refuses
changes to protected files while a build is active.

Your gate answers and change-queue files stay protected until decommission removes the build; pausing a build lowers
normal code walls while keeping build and gate records walled. A permit covers only standing rules: when you want one
changed, the agent asks at a gate with a permit, and edits only after you approve. The rest changes only through nexus
commands and your answers in the cockpit.

[See every protected file](#/guidance/reference?h=protected-files)

### The cockpit

The cockpit is a page in your browser, served on this machine only. Start or reuse it with `nexus serve` (recorded in
`.nexus/server.json`, stopped with `nexus serve stop`). Its top bar switches between three spaces: **Build** (Gate,
Plan, Phases, Logs, Documents, Guidance), **Repo** (standing instructions, rules, JSON decisions/issues, views,
Maintenance gates and the permit-free Repo Change Queue), and **Design** (active-build concept rounds under `This
build`, stage-aware mixed-media studies under `Standalone` `.scratch/design/`, read-only 7-tab Living Canon Workbench,
and Target-vs-Live verification). Press `[` to collapse the left rail on desktop; narrow viewports (`375px` portrait
mobile over SSH tunnels or remote editors) switch to a drawer and stacked touch controls. It updates live as the repo
or build changes.

### Concept rounds and design studies

Some questions are clearer shown than told. For how a page, visual world or chart should look, the agent opens an
active-build `concept-pick` round (HTML or raster options) in `Design › This build`, or a 5-Beat standalone study via
`/nexus:design` (`1 Brief & Anti-Rut · 2 Worlds · 3 Plates & Kit · 4 Structural Proof · 5 Verify`). You compare
options across `Single | Side by side | Swipe | Light × Dark | Matrix | Sheet` and virtual viewports (`Fit | 1440 |
960 | 375 | More ▾`), check CVD and alignment grids, inspect `plates/` over Light/Dark/Checker grounds, drop
scroll-anchored visual pins (`+ Keep`, `~ Tweak`, `! Fix`, `? Question`), inspect read-only Living Canon (`Tokens |
Kit | Plates | DESIGN.md | PRODUCT.md | Brief | Refs`), and verify live builds against locked targets with SHA-256
`visual-evidence.json` receipts and a read-only graphite Critic ledger.

### The logs

Four logs keep the build's record. They hold decisions (accepted, declined), questions (exploring, revise, answered),
issues (open, addressed, closed) and changes (applied, reverted). Your gate answers feed them, and so does
the agent as the work goes.
