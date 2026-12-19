# Contributing to nexus

Bug reports, ideas, and pull requests are welcome.

## Before opening a pull request

1. Open an issue first for larger changes so we can align on scope before you spend time building.
2. Keep nexus workstream-neutral: no organization-specific names, paths, or rules in source code or docs.
3. Run the verification suite locally (Node.js 22.18+ and pnpm 11):

```bash
pnpm test
pnpm typecheck
pnpm e2e
```

4. When reporting a bug in a build, include the output of `nexus phase status` and `nexus check`.

## Contributor License Agreement (CLA)

nexus is released as Fair Source software under [FSL-1.1-ALv2](LICENSE).

By submitting a pull request, patch, or other contribution to this repository, you confirm that:

1. You have the right to submit the contribution (including any employer approvals if required).
2. You retain copyright in your contribution, and you grant Brent Colman (and any successor entity or assign) a
   perpetual, worldwide, non-exclusive, irrevocable, royalty-free licence to use, reproduce, modify, distribute,
   sublicense, and relicense your contribution under FSL-1.1-ALv2, Apache 2.0, or any other licence — including
   commercial or proprietary terms for future releases.
3. Any release already published under FSL-1.1-ALv2 remains subject to its published terms and two-year conversion to
   Apache License 2.0.
