# nexus

A cockpit for planned builds with an AI agent, in Claude Code, Codex or Antigravity.

nexus keeps the record of a piece of work, called a build, in the repo under `.build/<build>/`. The record holds the
guardrails it follows, its decisions, open questions, issues and changes, and the specs and plans it works from. You
read that record and make the build's decisions in the cockpit, a page in your browser, while the agent does the
work. A wall stops the agent from changing your standing rules or the record behind your back.

This repository is the nexus plugin marketplace. It holds released versions only, one package per harness:
`plugins/nexus/` (Claude Code), `plugins/nexus-codex/` (Codex) and `plugins/nexus-antigravity/` (Antigravity). nexus is
developed elsewhere and each release is copied here.

- [Requirements](#requirements)
- [Install](#install)
- [Codex and Antigravity](#codex-and-antigravity)
- [Quick start](#quick-start)
- [Updating](#updating)
- [Health checks and troubleshooting](#health-checks-and-troubleshooting)
- [Uninstall](#uninstall)
- [Known issues](#known-issues)
- [Feedback](#feedback)

## Requirements

| Need | Why |
|---|---|
| Claude Code 2.1.288 or later, Codex, or Antigravity | the plugin's hooks and skills; Codex and Antigravity were proven on codex-cli 0.162.0 and agy 1.4.12 |
| Node.js 20 or later, as `node` on the PATH | the hooks, the CLI and the cockpit server run on it |
| git | each phase of a build works on its own branch, and the record is committed with the work |
| The [Superpowers](https://github.com/obra/superpowers) plugin | `/nexus:plan` runs planning through its brainstorming, plan-writing and execution skills |
| Read access to this repository | it's private; see below |

nexus is developed and tested on Windows. It handles macOS and Linux paths, but those platforms see less use. Please
report anything that breaks there.

Obsidian is optional. `/nexus:init` sets up a `docs/` vault that Obsidian opens well, but nexus doesn't need Obsidian
to run.

## Install

These steps are for Claude Code; Codex and Antigravity are [below](#codex-and-antigravity), after step 1.

### 1. Make sure git can reach this repository

Claude Code fetches the marketplace with your machine's own `git`, without prompting. You need a GitHub credential
that's already stored, using either of these:

- **HTTPS (simplest):** install the [GitHub CLI](https://cli.github.com/), then run `gh auth login` and
  `gh auth setup-git` once.
- **SSH:** a GitHub SSH key that works without a passphrase prompt, for example one loaded in `ssh-agent`.

If you have no GitHub SSH key, also set this environment variable for Claude Code. Without it, installs and updates
started from `/plugin` inside a session try SSH and fail:

```text
CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1
```

### 2. Install Superpowers, then nexus

In Claude Code:

```text
/plugin install superpowers@claude-plugins-official
/plugin marketplace add northology/nexus
```

Then, in each repo where you want to build with nexus, open Claude Code there and run:

```text
/plugin install nexus@nexus
```

Choose **project scope** when asked, so nexus is on only in the repos that use it. From a terminal the same step is
`claude plugin install nexus@nexus --scope project`.

### 3. Check it

Run `/reload-plugins` (or restart Claude Code). `/plugin` should list nexus. Ask Claude to run `nexus doctor guard`;
it should report that the guard bundle loads and the hook entry runs.

## Codex and Antigravity

nexus works the same way in both: the same commands, cockpit, gates and record. What differs is how it installs, how
you start its skills, and how far the wall holds. `nexus doctor guard` names the harness its package was built for and
says how strong the wall is there.

**Codex** (after [step 1](#1-make-sure-git-can-reach-this-repository)):

```text
codex plugin marketplace add northology/nexus
codex plugin add nexus@nexus
codex plugin marketplace add obra/superpowers
codex plugin add superpowers@superpowers-dev
```

Codex takes the Codex package, listed for it in `.agents/plugins/marketplace.json`. Then start `codex`, open `/hooks`
and trust each of nexus's three hooks: until you do, the wall and nexus's status line don't run. Turn on
`multi_agent = true` under `[features]` in Codex's `config.toml`, so Superpowers' spec check can send a subagent.
Start the skills as `$nexus:init`, `$nexus:plan`, `$nexus:adhoc`, `$nexus:audit` and `$nexus:decommission`. Codex
reads `AGENTS.md`, so `nexus init` puts its block there, and the vault's rules go into a generated section of that
block.

**Antigravity:** clone this repository, then install the package folder and Superpowers:

```text
agy plugin install <your clone>/plugins/nexus-antigravity
agy plugin install https://github.com/obra/superpowers
```

Start the skills as `/nexus:init`, `/nexus:plan`, `/nexus:adhoc`, `/nexus:audit` and `/nexus:decommission`.
`nexus init` writes its block to `AGENTS.md`, and the vault's rules go to `.agents/rules/nexus-<rule>.md`. There's no
automatic check of vault notes after a write here: run `nexus docs check` yourself. To update, pull your clone and
install the folder again.

When Antigravity runs without your global plugins, as under a GUI that gives it its own config home (T3 Code does),
install into the workspace instead: copy `plugins/nexus-antigravity/` to the repo's `.agents/plugins/nexus/` and
Superpowers to `.agents/plugins/superpowers/`, and git-ignore `.agents/plugins/`. Each must be a real copy, not a link
or a `.agents/plugins.json` entry. Copy again to update, between phases: during one, the wall refuses those writes.

A repo already set up from one harness takes another by running `nexus init` there, which adds only that harness's
`AGENTS.md` block. Claude Code's `nexus init` runs only on a new repo, so set up a repo that will use all three from
Claude Code first.

## Quick start

1. **Set up the repo once.** From the repo's root, run `/nexus:init`. It asks about the repo's components and what
   the docs should describe, then sets up the `docs/` vault and enables nexus for the repo.
2. **Start a build.** Run `/nexus:plan <build-name>` from a clean working tree. Claude creates the build's branch and
   its `.build/<build-name>/` folder, starts the cockpit and gives you its address.
3. **Answer the gates.** A gate is a decision Claude needs from you. Each phase of a build passes five of them, and
   you answer each in the cockpit:
   - **Guardrails:** the rules this build must follow. You accept or decline each.
   - **Scope:** what's in and out. You mark each row.
   - **Spec:** the design. You approve it or send it back with a note.
   - **Plan:** the implementation plan, and how it should run.
   - **Finish:** approving closes the phase out. Its work stays on its branch, and the next phase starts from there.

   Between gates Claude works. The cockpit updates live, with the plan's progress, the logs and the documents.
4. **Carry on or wrap up.** Another phase continues the same build with `/nexus:plan <build-name> <phase>`. When the
   build is done, `/nexus:decommission <build-name>` moves its lasting record into the repo and removes
   `.build/<build-name>/` in one commit, then fast-forwards `main` to it. Until then nothing reaches `main`, so builds
   in parallel worktrees don't move it under each other.

Commit `.build/` with the work: it is the record. Nothing is pushed for you.

Work done outside a build (a fix, an update, an iterative job) has no decommission to record it: finish it with
`/nexus:adhoc`, which updates the docs notes whose code changed and the month's change entries, then shows you the
diff.

To check the docs against the code from time to time, run `/nexus:audit`. It changes nothing. It reviews whether each
note still says what its code does, whether each open issue is still open, and whether the code follows the repo's
rules, and lists what no note covers. It brings back a report and an action list in `.scratch/audits/`, each finding
with the file and line or commit behind it, and you pick what to act on.

The cockpit's **Guidance** tab explains the rest: how a build flows, every view, every command and a glossary. The
same pages are in [`plugins/nexus/reference/guide/`](plugins/nexus/reference/guide/). `/nexus:grill-me` is there when
you want a plan or design questioned hard before you commit to it.

### The wall, in short

While a build is active, nexus refuses the agent's changes to your standing rules (`CLAUDE.md`, `AGENTS.md`,
`.claude/` settings and rules, memory, `.nexus/config.json`, and the rule files Codex and Antigravity load) and to the
build's own record. If you want a rule changed, the agent asks at a gate, and edits only after you approve. The wall
binds the agent only: you can always edit any file yourself.

## Updating

A new release shows up when its version number changes. To update, from a terminal in the repo:

```text
claude plugin marketplace update nexus
claude plugin update nexus@nexus
```

Or do both from the `/plugin` panel. Then run `/reload-plugins` and ask Claude to run `nexus doctor guard`. Builds in progress carry over.

To get updates automatically, open `/plugin`, go to **Marketplaces**, select `nexus` and choose
**Enable auto-update**. Background updates use the same stored git credential as the install.

After updating Superpowers, ask Claude to run `nexus doctor superpowers`. It checks that every passage of Superpowers
that nexus relies on is still there, and says what breaks if one moved.

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## Health checks and troubleshooting

| Check | What it tells you |
|---|---|
| `nexus doctor guard` | the wall's guard loads and its hook runs |
| `nexus doctor superpowers` | Superpowers still has every passage nexus relies on |
| `nexus check` | every file in the build matches its format |
| `nexus phase status` | the phase's gates and the step to pick up from |

| Symptom | What to do |
|---|---|
| `/plugin marketplace add` or an update fails to clone | check `gh auth status`, or your SSH key; without an SSH key, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` |
| Claude says a write was refused by the wall | the file is protected while a build is active. For a standing rule, ask for the change and approve the gate; the build's record changes only through nexus |
| Writes refused with "the guard couldn't run" | run `nexus doctor guard`, then reinstall the plugin |
| The cockpit can't reach the server | ask Claude to start it again (`nexus serve --open`); the page reconnects by itself |
| Specs or plans refused under `docs/superpowers/` | they belong in the build's `documents/`; run `nexus doctor superpowers` |

The plugin's own [README](plugins/nexus/README.md) has the full troubleshooting table and the optional
`.nexus/config.json` settings.

## Uninstall

From a terminal, in each repo that has it (or from the `/plugin` panel):

```text
claude plugin uninstall nexus@nexus --scope project
```

`claude plugin marketplace remove nexus` removes the marketplace and uninstalls nexus everywhere at once.
Uninstalling leaves your repos' `.build/` and `docs/` folders as they are.

## Known issues

- **The wall is weaker in Codex.** Codex calls its hooks a guardrail, not an enforcement boundary: until you trust
  nexus's hooks in `/hooks` they don't run, and when a hook fails (an error, a timeout or unreadable output) Codex lets
  the write through. nexus refuses only with an explicit deny, the one answer Codex holds to.
- **Codex on Windows:** if Codex's own sandbox can't set itself up, `workspace-write` sessions run read-only and
  `nexus init` can't write. Run that session with another sandbox mode, or set Codex's Windows sandbox up first.
- **Codex reads at most 32 KiB of `AGENTS.md`.** With many `always` rules in the vault, the generated section can
  push it past that. Since 1.4.1, `nexus docs generate` warns when it does and names the largest rules; shorten or
  scope those rules.
- **Antigravity's one-shot runs:** an `agy -p` run ends its background tasks when it finishes, the cockpit included.
  Start the cockpit yourself (`node <the plugin>/bin/nexus.mjs serve`) when you work that way.
- **Superpowers 7.0.0 can offer to skip its questions.** Its brainstorming skill opens by offering to skip straight to
  the work. Since 1.4.1, `/nexus:plan` tells it that skipping the questions still opens the scope and spec gates; on
  1.4.0, answer the questions or tell the agent to keep the gates.

## Feedback

Open an issue in this repository. Say what you ran, what you expected, and what happened. If it's about a build,
include the output of `nexus phase status` and `nexus check`.

## License

Shared privately; all rights reserved. See [LICENSE](LICENSE).
