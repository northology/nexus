# SECURITY

> Initial living baseline. Review, adjust, and calibrate boundaries as data sources, auth, and deployments change.

## 1. Data Classification & Sensitivity
- **Public / Non-sensitive (explicitly permitted):** <datasets, docs, or configs safe to share or log>
- **Internal:** <operational metadata, schemas, or internal identifiers>
- **Confidential / Restricted (PII / PHI / secrets):** <sensitive fields requiring strict handling>

## 2. Authentication & Access Boundaries
- **Public surfaces:** <routes, docs, or endpoints accessible without sign-in>
- **Authenticated / gated surfaces:** <identity provider, roles, and server-side enforcement rules>

## 3. AI / LLM & External Processing Rules
- **Approved models & routes:** <which tools or providers may receive repo code or sample data>
- **Redaction & local-only rules:** <data classes that must never leave local or approved environments>

## 4. Secret Management & Git Hygiene
- **Credential storage:** <secret manager, vault, or local `.env` conventions>
- **Never-commit rules:** <tokens, keys, `.env`, service-account files; pre-commit or CI checks>
- **Rotation cadence:** <expected rotation schedule and ownership>

## 5. Query, Input & Dependency Safety
- **Input & query boundaries:** <parameterized queries, schema validation, path containment>
- **Output & dependency hygiene:** <notebook/log scrubbing, lockfiles, vulnerability audits>

## 6. Incident Response
1. Stop active writes or deployments immediately.
2. Notify the repository owner and security contact.
3. Scrub leaked secrets from logs, caches, and Git history where required.
4. Rotate every exposed credential or token.
5. Record the root cause and preventive guardrail in the repository's governance log.
