# How it works

Six maps: how the parts fit together, then how a build moves in development, each followed by the same story in words.
You, the agent and nexus each have a part: you decide, the agent does the work, nexus keeps the record and the wall.
Before starting a build, you can also onboard a repo with `/nexus-install:init` or `/nexus-install:convert`, seed
alignment docs with `/nexus-install:align`, frame phases with `/nexus:ideate`, or run standalone studies with
`/nexus:design`.

## How the parts talk

```mermaid
flowchart TB
  you(["You"])
  cockpit["Cockpit, in your browser"]
  server["nexus server"]
  claude["The agent, with the nexus skills"]
  prompt["Prompt hook"]
  sp["Superpowers"]
  cli["nexus CLI"]
  wall["The wall"]
  build[(".build folder")]
  repo["Repo files"]

  you -->|"read, answer"| cockpit
  you -->|"chat"| claude
  cockpit <-->|"live, answers"| server
  prompt -->|"build state"| claude
  claude -->|"runs"| cli
  claude -->|"follows"| sp
  claude -->|"writes"| wall
  server <--> build
  cli <--> build
  sp -->|"specs, plans, ledger"| build
  wall -->|"allowed"| repo
```

You work in two places: the chat with the agent, and the cockpit. The agent changes the build only through the nexus
CLI, which checks every change against the build's formats. The cockpit's server reads the same folder and shows each
change as it lands; your answers go back through the server into the build, and nowhere else.

Planning itself is Superpowers' work: brainstorming, writing the spec and plan, and executing it. `/nexus:plan` wires
nexus around it, so the spec and plan land in the build's documents, each step ends at a gate, and execution's
rulings and deferred findings reach the logs. Three hooks keep the agent on track between prompts: the prompt hook
(UserPromptSubmit) tells the agent the build's state before each of your prompts, the wall (PreToolUse) stands in
front of every write, and the docs check (PostToolUse) checks each note the agent writes in a repo's `docs/` vault.

## A phase, start to close-out

```mermaid
flowchart TD
  start(["You: /nexus:plan build phase"]) --> setup["Agent: branch, build, cockpit"]
  subgraph planning ["Planning"]
    direction LR
    g1{{"You: guardrails gate"}} --> brain["Agent: brainstorm, concept rounds"]
    brain --> g2{{"You: scope gate"}}
  end
  subgraph plan ["Plan"]
    direction LR
    spec["Agent: writes the spec"] --> g3{{"You: spec gate"}}
    g3 --> writeplan["Agent: writes the plan"]
    writeplan --> g4{{"You: plan gate"}}
    g3 -.->|"sent back"| spec
    g4 -.->|"sent back"| writeplan
  end
  subgraph build ["Build"]
    direction LR
    exec["Agent: executes the plan"] --> ledger["nexus: imports the run's ledger"]
    ledger --> g5{{"You: finish gate"}}
    g5 -.->|"sent back"| exec
  end
  subgraph closeout ["Close-out"]
    close["nexus: records it; the work stays on the branch"]
  end
  setup --> planning
  planning --> plan
  plan --> build
  build -->|"approved"| closeout
```

You start a phase with `/nexus:plan <build> [phase]`. The agent checks the names you gave, creates the phase's branch,
starts the build (or its next phase) at the planning stage, and opens or reuses the cockpit. From there the phase passes
five gates, the six-sided steps on the map, and each is a decision only you make.

At the **guardrails gate** you accept, decline or mark for revision each rule the agent proposes for this phase. During
**brainstorming** the agent asks questions, logs what's open and what's settled, and shows you concept rounds when a
design choice is clearer seen than described. The **scope gate** lists the major pieces of the design, with any
conflicts marked on the row they affect; once you've marked them, the phase moves to the plan stage. The agent writes
the spec and asks you to approve it at the **spec gate**, then writes the implementation plan for the **plan gate**.

After the plan is approved the phase moves to the build stage, and the agent executes the plan (running Beat 4
Target-vs-Live `nexus design verify` and fresh unanchored Critic checkpoints when a design target exists). The run's
rulings and deferred findings are imported into the logs before it ends. At the **finish gate** you approve the phase's
end: nexus moves it to close-out and the work stays on its branch. The next phase branches from there, and the build
reaches `main` only when it's decommissioned (or via a protected-`main` PR). Sending a gate back, with a note, returns
the work to the step before it, and the agent reopens the gate as `-2`, then `-3`, when it's ready again. If a build
must pause or stop mid-flight, a cockpit-approved `pause-<phase>-<n>` or `abandon-<build>` gate handles it safely.

## A gate's round trip

```mermaid
sequenceDiagram
  participant C as Agent
  participant B as .build
  participant K as Cockpit
  participant Y as You
  C->>B: gate open
  B-->>K: gate shown, live
  K->>Y: the question
  Y->>K: your answer, once
  K->>B: answers saved
  B-->>C: reminder: answered
  C->>B: gate apply: logs updated
  C->>B: commit
```

Every decision in a build takes the same path. The agent writes a gate request (the question, its kind, and its rows,
options or the document to approve) and opens it with `nexus gate open`, which checks it before it goes anywhere. The
cockpit shows it in the Gate section within a moment, and the rail marks it as needing you.

You answer it once, in the cockpit. The answer is final for that gate; if something needs another look, the agent opens
a new round of it. Only the cockpit writes answers, and the wall refuses any other attempt, the agent's included.

Before your next prompt reaches the agent, the reminder tells it the gate is answered. The agent runs `nexus gate
apply`, which folds your answers into the logs (decisions, questions, a concept pick) and prints what changed, then
commits the build folder so the record travels with the branch. Guardrail marks are the exception: they stay in the
answers, which is where each guardrail's state is read from.

## Concept rounds

```mermaid
flowchart TD
  q["A design question"] --> pages["Agent: a page per option"]
  pages --> open["Agent: opens a round on the topic"]
  open --> you{"You compare the pages"}
  you -->|"pick one"| settled(["Topic settled, pick logged"])
  you -->|"combine several"| next["Next round: new pages"]
  you -->|"none of these"| next
  next --> open
```

Some questions are easier to answer by looking. When the agent reaches one, it names a topic for the question, writes
each option as a small HTML page or raster image, and opens a concept-pick gate: one round inside **Design › This
build** (with a quiet handoff card under `Build › Gate`). The cockpit shows each option live across `Single`, `Side by
side`, `Swipe`, `Light × Dark`, `Matrix` or `Sheet` and virtual viewports (`Fit | 1440 | 960 | 375 | More ▾`), with
where each option came from and optional visual pins attached to your vote.

If you pick one, the topic is settled and the pick goes into the decision log. If you'd rather combine several, or
none of them is right, your note and any pins go into the next round, which brings new pages on the same topic. Pages
never change once their round opens: the wall refuses edits to them, so what you saw is what was recorded. **Design ›
Chosen** keeps every round of a topic, with what was kept and what was dropped.

## The wall

```mermaid
flowchart TD
  write["The agent writes a file or runs a shell command"] --> loader{"Is there a .build<br/>folder near this work?"}
  loader -->|"no, and it isn't a shell command"| allow(["Allowed"])
  loader -->|"yes, or a shell command"| guard{"Does the guard run?"}
  guard -->|"no"| inprog{"Is a build in progress here?"}
  inprog -->|"yes"| refuse(["Refused, with the reason;<br/>nexus doctor guard says why"])
  inprog -->|"no"| allow
  guard -->|"yes"| target{"Does it touch a protected file<br/>while its build is active?"}
  target -->|"no"| allow
  target -->|"yes"| kind{"Is it a standing rule?"}
  kind -->|"no: the build's record"| refuse2(["Refused, naming the file and why"])
  kind -->|"yes"| permit{"Is there a permit you approved<br/>for this change, within 30 minutes?"}
  permit -->|"yes"| allow
  permit -->|"no"| refuse2
```

Before each of the agent's writes and shell commands, the harness runs the plugin's PreToolUse hook. A small loader goes
first: where there's no build folder anywhere near the work it lets the write through at once, so repos without a build
don't pay for the wall. Shell commands always go on to the guard, since they can name any path.

The guard works out every file the write or command would change, and refuses it when one is protected and its build is
active. Protected means your standing rules (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `.claude/settings*.json`,
`.claude/rules/`, memory, `.nexus/config.json` and every file its `staticRules` or `protect` lists, the docs vault
registry `docs/_meta/`, and the rule files Codex and Antigravity load: `AGENTS.override.md`, `GEMINI.md`,
`.agents/rules/`, `.agents/rules.json`, the older rule folders `.agent/rules/`, `_agents/rules/` and `_agent/rules/`,
`.agents/hooks.json`, the workspace plugins `.agents/plugins.json` and `.agents/plugins/`, `.codex/config.toml` and
their global copies) and the build's record: the gate answers, `build.json`, `plan.json`, `.build/*/change-queue.json`,
`pause-*.resumed.json`, concept pages whose round has opened, and `docs/superpowers/`, so specs and plans land in the
build. A review's answers (`.nexus/reviews/*.answers.json`) are protected while a build is active, not between builds,
and so is the repo's permanent record that decommission writes: `docs/governance/decisions.json`, `issues.json` and
`builds/`. A build's gate answers stay protected after its last phase closes, until decommission removes its folder, so
the decommission gate is answered only in the cockpit too. While a build is paused, normal code walls lift while
`build.json`, gate answers, `pause-*.resumed.json` and `change-queue.json` stay walled. Where part of a path can't be
known in advance, such as a variable, the guard judges the parts it can see.

A permit covers only standing rules. When you want one of them changed, the agent opens an approve gate with a
**permit** naming the file and the change. Once you approve, the agent has 30 minutes to make that change, then applies
the gate, which closes the permit. The build's own record never takes a permit: it changes only through nexus commands
and your answers in the cockpit. Nor does the repo's permanent record: it changes only at decommission.

If the guard itself can't run, for example after a broken plugin update, writes are refused where a build is in
progress. Where a build is paused or finished, so is any call that names its gate answers, `build.json`,
`change-queue.json` or a resume marker; everything else, and repos with no build, keeps working. `nexus doctor guard`
says what's wrong.

## Picking a phase back up

```mermaid
flowchart TD
  run(["You: /nexus:plan build"]) --> exists{"Build exists?"}
  exists -->|"no"| new["Start a new build"]
  exists -->|"yes"| clean{"Working tree clean?"}
  clean -->|"no"| ask["The agent asks you"]
  clean -->|"yes"| checkout["Check out its branch"]
  checkout --> serve["Start the cockpit"]
  serve --> status["nexus phase status"]
  status --> follow{"Its Next: line"}
  follow -->|"gate answered"| apply["nexus gate apply"]
  apply --> status
  follow -->|"a step"| step(["Back into the phase at that step"])
```

A session can end at any point in a phase: between gates, or while a gate waits for you. To pick it back up, run
`/nexus:plan <build>` again. The agent sees the build exists, makes sure the working tree is clean (and asks you if it
isn't), checks out the build's branch and starts or reuses the cockpit.

Then it runs `nexus phase status`, which lists the phase's gates and their state and ends with one `Next:` line: a
gate to answer, a gate to apply, or the `/nexus:plan` step to continue at. The agent follows it, applying any answered
gates and running the status again, until the line points into a step. Before brainstorming again, the agent reads the
decisions and questions already logged, so you aren't asked the same things twice. You can run `nexus phase status`
yourself at any time to see where a build stands.
