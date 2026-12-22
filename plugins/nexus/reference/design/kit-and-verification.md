# Kit, Plates, Tokens & Visual Verification Contracts

Operational reference for Beat 3–5 artifacts, Cockpit `StageBar` conventions, Living Design Canon paths, and deterministic verification (`nexus design verify` + unanchored Critic).

## 1. Stage-Aware Study Layout & `StageBar` Mapping

Standalone studies live under `.scratch/design/<slug>/` with an optional `study.json` manifest:

- **Folder conventions:** `brief.md` (Beat 1 brief & Anti-Rut), `worlds/` (Beat 2 rasters or coded sketches), `plates/` (Beat 3 standalone images/textures/cutouts), `kit.html` + `tokens.json` (Beat 3 Primitive Kit & DTCG tokens), `proofs/` (Beat 3 structural HTML proofs), `verify/` (Beat 4 captured live renders/snapshots), and study-root `visual-evidence.json` + `critic.json` (Beat 4 verification receipt and unanchored Critic findings).
- **`study.json` stage & verify fields:** `stage` is one of `brief | worlds | kit | proof | verify`; `kit` names the Kit HTML file (default `kit.html`); `verify: { target, liveUrl? }` pins the locked target inside the slug and an optional loopback-only preview URL (`http:`/`https:` on `127.0.0.1`, `localhost`, or `[::1]`, zero embedded credentials).
- **CWBS → Cockpit `StageBar` mapping:** Cockpit displays 5 study tabs (`1 Brief & Anti-Rut · 2 Worlds · 3 Plates & Kit · 4 Structural Proof · 5 Verify`) plus `All`. CWBS Beat 3 spans tabs `3` (`stage: "kit"`) and `4` (`stage: "proof"`); CWBS Beat 4 maps to tab `5 Verify` (`stage: "verify"`); CWBS Beat 5 runs at `/nexus:decommission` and surfaces in the `Canon` workbench.

## 2. Plates Object Map & Living Design Canon

On-disk `study.json` `"plates"` is strictly an **object map keyed by slug-relative path** — **never an array**. Example `study.json` excerpt:

```json
{
  "stage": "verify",
  "kit": "kit.html",
  "plates": {
    "plates/hero-cutout.png": {
      "label": "Hero cutout",
      "kind": "cutout",
      "bgHint": "check",
      "provenance": "Generated plate — transparent foreground"
    }
  },
  "verify": {
    "target": "proofs/overview.html",
    "liveUrl": "http://127.0.0.1:4173/"
  }
}
```

- Valid plate fields: `kind` is `cutout | plate | texture`; `bgHint` is `light | dark | check`; `provenance` is a 1–240 char note. `.svg` artwork belongs in `plates/`, never `pages`.
- **Living Design Canon (`docs/design/`):** Promoted permanent canon lives at `docs/design/kit/kit.html` (or `docs/design/kit.html`), `docs/design/tokens.json`, and `docs/design/plates/` (with optional `docs/design/plates/plates.json` or fallback `docs/design/plates.json`). Repos may override slots via `.nexus/config.json` `"designCanon": { "kit", "tokens", "plates" }`, strictly checked with `linkRefusal()` and inside-repo `realpathSync` containment.
- **Root `DESIGN.md` cover sync:** Run `nexus design cover [--check]` to update or audit the managed `<!-- nexus:design:start --> ... <!-- nexus:design:end -->` index block in root `DESIGN.md`. It preserves all outside prose and honours the active-build wall and open permits.

## 3. W3C DTCG 2025.10 Tokens (`tokens.json`)

- Organise `tokens.json` in three layers — **Primitive** (raw ramps/steps) → **Semantic** (surface, ink, accent, status, data roles) → minimal **Component** overrides — using `$type`, `$value`, and `$description`.
- Use safe `{group.token}` alias references across layers (no CSS injections or cyclic aliases) and keep **Theme × Mode** (`light` / `dark`) cleanly separated.
- When `tokens.json` is absent, the Cockpit falls back cleanly to `DESIGN.md` frontmatter and CSS custom-property tokens.

## 4. Visual Evidence Receipt (`visual-evidence.json`) & `nexus design verify`

Record a hash-locked receipt at the study root (`.scratch/design/<slug>/visual-evidence.json`, or any repo-contained path with a sibling `critic.json`; schema `visual-evidence.schema.json`) before opening a verification or finish gate:

- **Required fields:** `version: 1`, `capturedAt` (ISO 8601 UTC), `sources[]` (`1..200` repo-relative implementation/style/token/plate files), `captures[]` (`1..50` captured renders with optional `viewport`, `theme`, `route`), optional `target`, and optional `checks[]`.
- **Integrity rules:** Every path is repo-relative POSIX inside the repo (no `.git`, no symlink escapes) paired with its lowercase 64-hex SHA-256 digest.
- **Honest checks:** Each entry in `checks[]` declares `id`, `kind` (`visual | interaction | motion`), and `status` (`pass | fail | blocked | skipped`). `fail` and `blocked` **require** a non-empty `note` — **never coerce a blocked check to `pass`**.
- **Deterministic CLI:** Run `nexus design verify <study-or-file> [--json]` (pure-Node SHA-256 hashing; spawns zero browsers or shell commands). Accepts either a `.scratch/design/<slug>/` study slug or any repo-contained path to `visual-evidence.json`.
- **Exit contract:** Exits `0` **only** when the receipt is valid, every `target`/`sources`/`captures` hash matches disk, zero checks are `fail` or `blocked`, and any sibling `critic.json` is structurally valid. Otherwise exits `1` and reports exact stale, missing, refused, or failed items.

## 5. Unanchored Critic Protocol (`critic.json`)

- **Fresh dispatch:** Launch a brand-new Critic subagent with zero build-thread history or builder rationale in its initial prompt. Give it the locked target, captured renders (`verify/`), and `brief.md` constraints so it judges pixels **before** reading builder prose.
- **Structured output (`.scratch/design/<slug>/critic.json` beside `visual-evidence.json`, schema `design-critic.schema.json`):** Record `version: 1`, `reviewedAt`, `disposition`, `summary`, optional `evidenceSha256` (SHA-256 of `visual-evidence.json` to flag stale critiques), `axes: { type, material, ground }` (each `{ status: pass|drift|fail|blocked, note }`), Nielsen `0–4` `findings[]` (`0` note → `4` catastrophic), and Lerman CRP `keep[]` strengths that fix passes must protect.
- **Dispositions:**
  - `recapture` — captures are missing, broken, cropped, or stale against `evidenceSha256`.
  - `rebuild` — structural, Kit, or Plate divergence requires re-laying out the surface.
  - `fix` — direction holds, but targeted Nielsen findings need a polish pass while preserving `keep[]`.
  - `ship` — target fidelity, axes, and Kitchen Pass checks hold; ready for the user's review gate.
- **Read-only wall boundary:** Critic cards render in Cockpit using graphite tokens only (zero Signal Red). The Critic is strictly advisory — it **never** writes `visual-evidence.json`, **never** grants wall permits, and **never** approves a user gate.
