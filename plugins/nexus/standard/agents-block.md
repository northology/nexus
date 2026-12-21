<!-- nexus:start -->
## Docs vault (nexus)
- `docs/` is this repo's vault, the current-state record. Notes follow `docs/_meta/`; check with `nexus docs check`.
- Standing rules live in `docs/governance/rules/` and are generated via `nexus docs generate` for each harness in
  `.nexus/config.json` (`.agents/rules/nexus-*.md` in Antigravity, the section below in Codex): change the note and
  run `nexus docs generate`, never the generated output.
- `docs/dev/context/` holds generated hubs, one per component: start there.
- Past decisions, open issues and finished builds are in `docs/governance/decisions.json`, `issues.json` and
  `docs/governance/builds/`: read them before re-deciding.
- `.scratch/` is untracked scratch space: reserved folders (`.scratch/ideation/`, `.scratch/design/`,
  `.scratch/audits/`, `.scratch/abandoned/`) persist across builds; other `.scratch/` files are carried into the
  build's archive at decommission.
- After work outside a build that changes code the vault describes, offer `/nexus:adhoc` (or `$nexus:adhoc` in Codex)
  to bring its notes up to date.
- `nexus <command>` means `node ".agents/plugins/nexus/bin/nexus.mjs" <command>` (or your installed plugin's
  `bin/nexus.mjs` under `~/.gemini/config/plugins/nexus/bin/nexus.mjs` or `~/.codex/plugins/cache/*/nexus/*/bin/nexus.mjs`).
<!-- nexus:rules:start -->
<!-- nexus:rules:end -->
<!-- nexus:end -->
