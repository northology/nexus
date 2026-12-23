# Security Policy

## Reporting a vulnerability

Please report security issues privately through **GitHub Private Vulnerability Reporting** on
[northology/nexus](https://github.com/northology/nexus/security/advisories/new) rather than opening a public issue.

Include the affected file or route, steps to reproduce, and any relevant harness/OS version. You can expect an
initial acknowledgement within 5 business days.

## Threat model and boundaries

- **Local-only cockpit:** `nexus serve` binds strictly to `127.0.0.1`, validates the `Host` header against loopback
  origins to block DNS rebinding, requires a per-run ephemeral `x-nexus-token` and same-origin JSON on every `POST`,
  and isolates concept, design, and Living Canon assets (`/_design/<slug>/`, `/_canon/{kit,plates}/`) on a separate
  asset port (`Service-Worker: script` refused with `403`, `frame-ancestors 'none'` on the cockpit, `linkRefusal` +
  `realpathSync` inside-repo containment on every file). Beat 5 `verify.liveUrl` previews allow loopback hosts only
  (`127.0.0.1`, `localhost`, `[::1]`, zero credentials) inside sandboxed `ConceptFrame`, and `nexus design verify`
  hashes declared repo-contained files purely in Node (`node:crypto`) without executing commands or spawning browsers.
- **Zero telemetry:** nexus sends no analytics, crash reports, or background network requests. The sole outbound HTTP
  requests are the strictly opt-in Obsidian plugin-pack downloads (`nexus init --with-obsidian-plugins` or `nexus
  obsidian install`), which check every downloaded file against a pinned SHA-256 hash before writing to disk.
- **What the build wall is (and is not):** The PreToolUse wall (`bin/guard.mjs`) is an agent-behaviour guardrail, not
  an OS sandbox. On Claude Code it fails closed while a build is active; on Codex and Antigravity, failing hooks
  currently fail open (see `reference/superpowers.md` for per-harness caveats).
