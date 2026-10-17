# nexus

A cockpit for planned builds with Claude Code.

nexus keeps the record of a piece of work, called a build, in the repo under `.build/<build>/`. The record holds the
guardrails it follows, its decisions, open questions, issues and changes, and the specs and plans it works from. You
read that record and make the build's decisions in the cockpit, a page in your browser, while Claude does the work.
A wall stops Claude from changing your standing rules or the record behind your back.

This repository is the nexus plugin marketplace. It holds released versions only; nexus is developed elsewhere and
each release is copied here.

- [Requirements](#requirements)
- [Install](#install)
- [Quick start](#quick-start)
- [Updating](#updating)
- [Health checks and troubleshooting](#health-checks-and-troubleshooting)
- [Uninstall](#uninstall)
- [Known issues](#known-issues)
- [Feedback](#feedback)

## Requirements

| Need | Why |
|---|---|
| Claude Code 2.1.288 or later | the plugin's hooks and skills |
| Node.js 20 or later, as `node` on the PATH | the hooks, the CLI and the cockpit server run on it |
| git | each phase of a build works on its own branch, and the record is committed with the work |
| The [Superpowers](https://github.com/obra/superpowers) plugin | `/nexus:plan` runs planning through its brainstorming, plan-writing and execution skills |
| Read access to this repository | it's private; see below |

nexus is developed and tested on Windows. It handles macOS and Linux paths, but those platforms see less use. Please
report anything that breaks there.

Obsidian is optional. `/nexus:init` sets up a `docs/` vault that Obsidian opens well, but nexus doesn't need Obsidian
to run.

## Install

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
   - **Finish:** approving merges the phase's branch into `main` and closes the phase out.

   Between gates Claude works. The cockpit updates live, with the plan's progress, the logs and the documents.
4. **Carry on or wrap up.** Another phase continues the same build with `/nexus:plan <build-name> <phase>`. When the
   build is done, `/nexus:decommission <build-name>` moves its lasting record into the repo and removes
   `.build/<build-name>/` in one commit.

Commit `.build/` with the work: it is the record. Nothing is pushed for you.

The cockpit's **Guidance** tab explains the rest: how a build flows, every view, every command and a glossary. The
same pages are in [`plugins/nexus/reference/guide/`](plugins/nexus/reference/guide/). `/nexus:grill-me` is there when
you want a plan or design questioned hard before you commit to it.

### The wall, in short

While a build is active, nexus refuses Claude's changes to your standing rules (`CLAUDE.md`, `AGENTS.md`,
`.claude/` settings and rules, memory, `.nexus/config.json`) and to the build's own record. If you want a rule
changed, Claude asks at a gate, and edits only after you approve. The wall binds Claude only: you can always edit any
file yourself.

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
| Specs or plans refused under `docs/superpowers/` | they belong in the build's `documents/`; run `nexus doctor superpowers` (see [Known issues](#known-issues)) |

The plugin's own [README](plugins/nexus/README.md) has the full troubleshooting table and the optional
`.nexus/config.json` settings. In 1.3.1 its Install section describes installing from a local folder; the steps
above replace it.

## Uninstall

From a terminal, in each repo that has it (or from the `/plugin` panel):

```text
claude plugin uninstall nexus@nexus --scope project
```

`claude plugin marketplace remove nexus` removes the marketplace and uninstalls nexus everywhere at once.
Uninstalling leaves your repos' `.build/` and `docs/` folders as they are.

## Known issues

- **Superpowers 7.0.0** rewrote two passages of its brainstorming skill that nexus 1.3.1 relies on, and
  `nexus doctor superpowers` reports them missing. Until a nexus release catches up, `/nexus:plan` may lose two
  overrides. Specs may head for `docs/superpowers/specs/`, where the wall refuses them, and the visual companion may
  offer choices outside the cockpit. If that happens, tell Claude to keep specs in the build's `documents/specs/` and
  to put choices to you as cockpit gates.

## Feedback

Open an issue in this repository. Say what you ran, what you expected, and what happened. If it's about a build,
include the output of `nexus phase status` and `nexus check`.

## License

Shared privately; all rights reserved. See [LICENSE](LICENSE).
