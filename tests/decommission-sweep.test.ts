import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { applyDecommission, gateProblems } from '../core/decommission/apply.ts';
import { DECISIONS_LOG, ISSUES_LOG, decommissionGateName } from '../core/decommission/paths.ts';
import { buildCommits } from '../core/decommission/record.ts';
import { sweepEarlierBuilds, sweepLines } from '../core/decommission/sweep.ts';
import { applyAnswers, openGate, submitAnswers } from '../core/gates.ts';
import { git } from '../core/git.ts';
import { vaultItems } from '../core/governance/vault.ts';
import { maintainVault } from '../core/vault/maintain.ts';
import { BUILD, draftReport, finishedBuild, prepareTemplate, put, ruleNote } from './decommission-helpers.ts';
import { NOW } from './helpers.ts';
import { STANDARD } from './vault-helpers.ts';

beforeAll(() => {
  prepareTemplate();
  prepareTemplate(true);
});
afterEach(() => vi.unstubAllEnvs());

const read = (root: string, rel: string): string => readFileSync(join(root, rel), 'utf8');
const json = (root: string, rel: string): { entries: Record<string, unknown>[] } => JSON.parse(read(root, rel)) as { entries: Record<string, unknown>[] };

describe('pre-decommission earlier-build sweep and grouped apply', () => {
  it('sweepEarlierBuilds finds open issues (JSON + legacy notes) and active decisions overlapping touched paths', () => {
    const { root, env } = finishedBuild();
    put(root, {
      [ISSUES_LOG]: JSON.stringify({
        entries: [
          { build: 'earlier-build', name: 'relay-glitch', text: 'src/relay.ts drops frames on cold start.', status: 'open', source: 'r', time: NOW },
          { build: 'earlier-build', name: 'unrelated-bug', text: 'src/other.ts leaks memory.', status: 'open', source: 'r', time: NOW },
          { build: 'earlier-build', name: 'already-closed', text: 'src/relay.ts fixed.', status: 'closed', closedBy: 'mid', source: 'r', time: NOW },
        ],
      }),
      [DECISIONS_LOG]: JSON.stringify({
        entries: [
          { build: 'earlier-build', name: 'relay-poll-mode', text: 'src/relay.ts polls every 5s.', status: 'accepted', source: 'r', time: NOW },
        ],
      }),
      'docs/governance/issues/legacy-relay-note.md': '---\nclass: issue\nstatus: open\nbuild: earlier-build\n---\n# Legacy relay\n\nFixes src/relay.ts crash.\n',
    });
    git(root, ['add', 'docs/governance'], { env });
    git(root, ['commit', '-q', '-m', 'seed earlier records'], { env });

    const res = sweepEarlierBuilds(root, BUILD, buildCommits(root, BUILD));
    expect(res.issues.map((i) => i.name)).toEqual(['legacy-relay-note', 'relay-glitch']);
    expect(res.decisions.map((d) => d.name)).toEqual(['relay-poll-mode']);
    const lines = sweepLines(res).join('\n');
    expect(lines).toContain('close-issue         relay-glitch (from earlier-build; touches src/relay.ts)');
    expect(lines).toContain('supersede-decision  relay-poll-mode (from earlier-build; touches src/relay.ts)');
  });

  it('fixes retire-at-decommission-blocked and atomically closes/supersedes earlier entries with vault/maintain round-trip (Review Focus #4)', () => {
    const { root, env } = finishedBuild();
    put(root, {
      [ISSUES_LOG]: JSON.stringify({
        entries: [
          { build: 'earlier-build', name: 'relay-glitch', text: 'src/relay.ts drops frames.', status: 'open', source: 'r', time: NOW },
          { build: 'earlier-build', name: 'keep-open-issue', text: 'src/relay.ts keep open.', status: 'open', source: 'r', time: NOW },
        ],
      }),
      [DECISIONS_LOG]: JSON.stringify({
        entries: [
          { build: 'earlier-build', name: 'relay-poll-mode', text: 'src/relay.ts polls.', status: 'accepted', source: 'r', time: NOW },
        ],
      }),
      'docs/governance/issues/legacy-relay-note.md': '---\nclass: issue\nstatus: open\nbuild: earlier-build\n---\n# Legacy relay\n\nFixes src/relay.ts.\n',
      'docs/governance/rules/old-rule-to-retire.md': ruleNote('Old active rule'),
      'docs/governance/rules/old-rule-to-keep.md': ruleNote('Old kept rule'),
    });
    git(root, ['add', 'docs/governance'], { env });
    git(root, ['commit', '-q', '-m', 'seed earlier governance'], { env });

    draftReport(root);
    const gate = decommissionGateName(BUILD);
    openGate(root, BUILD, {
      name: gate,
      step: 'decommission',
      type: 'mark-list',
      title: `Decommission ${BUILD}`,
      why: 'Grouped decommission test',
      document: `documents/reports/${BUILD} final report.md`,
      items: [
        { name: 'explicit-commits', text: 'Explicit commits', group: 'guardrail' },
        { name: 'no-network', text: 'No network', group: 'guardrail' },
        { name: 'retire-old-rule', text: 'Retire old-rule-to-retire', group: 'retire-guardrail', refName: 'old-rule-to-retire', refBuild: 'earlier-build' },
        { name: 'keep-old-rule', text: 'Keep old-rule-to-keep', group: 'retire-guardrail', refName: 'old-rule-to-keep', refBuild: 'earlier-build' },
        { name: 'close-relay-glitch', text: 'Close relay-glitch', group: 'close-issue', refName: 'relay-glitch', refBuild: 'earlier-build' },
        { name: 'close-legacy-note', text: 'Close legacy note', group: 'close-issue', refName: 'legacy-relay-note', refBuild: 'earlier-build' },
        { name: 'leave-open-issue', text: 'Leave keep-open-issue', group: 'close-issue', refName: 'keep-open-issue', refBuild: 'earlier-build' },
        { name: 'supersede-poll', text: 'Supersede relay-poll-mode', group: 'supersede-decision', refName: 'relay-poll-mode', refBuild: 'earlier-build' },
        { name: 'queued-change-one', text: 'Apply queued change', group: 'repo-change' },
      ],
    }, NOW);
    submitAnswers(root, BUILD, gate, {
      marks: {
        'explicit-commits': 'accepted',
        'no-network': 'declined',
        'retire-old-rule': 'accepted',
        'keep-old-rule': 'declined',
        'close-relay-glitch': 'accepted',
        'close-legacy-note': 'accepted',
        'leave-open-issue': 'declined',
        'supersede-poll': 'accepted',
        'queued-change-one': 'accepted',
      },
    }, NOW);
    applyAnswers(root, BUILD, gate, NOW);

    // retire-at-decommission-blocked fix: write accepted guardrail directly to archive/rules/ (retired in same decommission).
    put(root, {
      'docs/governance/archive/rules/explicit-commits.md': '---\nclass: rule\nstatus: retired\ntier: always\n---\n# Rule explicit-commits\n',
      'docs/governance/archive/rules/old-rule-to-retire.md': '---\nclass: rule\nstatus: retired\ntier: always\n---\n# Old active rule\n',
    });
    rmSync(join(root, 'docs/governance/rules/old-rule-to-retire.md'));

    expect(gateProblems(root, BUILD)).toEqual([]);
    const applied = applyDecommission(root, BUILD, { standard: STANDARD, env });
    expect(applied.closedIssues).toBe(2);
    expect(applied.supersededDecisions).toBe(1);
    expect(existsSync(join(root, 'docs/governance/issues/legacy-relay-note.md'))).toBe(false);
    expect(existsSync(join(root, 'docs/governance/rules/old-rule-to-keep.md'))).toBe(true);

    const issues = json(root, ISSUES_LOG).entries;
    expect(issues.find((e) => e['name'] === 'relay-glitch')).toMatchObject({ status: 'closed', closedBy: BUILD });
    expect(issues.find((e) => e['name'] === 'keep-open-issue')).toMatchObject({ status: 'open' });
    const decisions = json(root, DECISIONS_LOG).entries;
    expect(decisions.find((e) => e['name'] === 'relay-poll-mode')).toMatchObject({ status: 'superseded', supersededBy: BUILD });

    // Round-trip verification (Review Focus #4): vaultItems and maintainVault omit closed/superseded entries cleanly.
    const v = vaultItems(root);
    expect(v.found.some((f) => f.anchor === 'earlier-build:relay-glitch')).toBe(false);
    expect(v.found.some((f) => f.anchor === 'earlier-build:keep-open-issue')).toBe(true);
    expect(v.found.some((f) => f.anchor === 'earlier-build:relay-poll-mode')).toBe(false);

    const m = maintainVault(root);
    expect(m.issues.map((i) => i.name)).not.toContain('relay-glitch');
    expect(m.issues.map((i) => i.name)).not.toContain('legacy-relay-note');
    expect(m.issues.map((i) => i.name)).toContain('keep-open-issue');
    expect(m.decisions.map((d) => d.name)).not.toContain('relay-poll-mode');
  });

  it('allows a grouped mark-list decommission gate when accepted guardrails === 0 and non-guardrail rows exist', () => {
    const { root, env } = finishedBuild({ gateless: true });
    put(root, {
      [ISSUES_LOG]: JSON.stringify({
        entries: [{ build: 'earlier-build', name: 'relay-glitch', text: 'src/relay.ts drops frames.', status: 'open', source: 'r', time: NOW }],
      }),
    });
    git(root, ['add', 'docs/governance'], { env });
    git(root, ['commit', '-q', '-m', 'seed issue'], { env });
    draftReport(root);
    const gate = decommissionGateName(BUILD);
    openGate(root, BUILD, {
      name: gate,
      step: 'decommission',
      type: 'mark-list',
      title: `Decommission ${BUILD}`,
      why: 'Close earlier issue only',
      document: `documents/reports/${BUILD} final report.md`,
      items: [{ name: 'close-relay-glitch', text: 'Close relay-glitch', group: 'close-issue', refName: 'relay-glitch', refBuild: 'earlier-build' }],
    }, NOW);
    submitAnswers(root, BUILD, gate, { marks: { 'close-relay-glitch': 'accepted' } }, NOW);
    applyAnswers(root, BUILD, gate, NOW);
    expect(gateProblems(root, BUILD)).toEqual([]);
    const applied = applyDecommission(root, BUILD, { standard: STANDARD, env });
    expect(applied.closedIssues).toBe(1);
  });

  it('preserves historical closedBy/supersededBy and keeps legacy issue notes intact if checkVault fails (I2)', () => {
    const { root, env } = finishedBuild({ gateless: true });
    put(root, {
      [ISSUES_LOG]: JSON.stringify({
        entries: [
          { build: 'old-one', name: 'shared-slug', text: 'Already closed long ago.', status: 'closed', closedBy: 'old-two', source: 'r', time: NOW },
          { build: 'earlier-build', name: 'shared-slug', text: 'Still open in earlier-build.', status: 'open', source: 'r', time: NOW },
        ],
      }),
      'docs/governance/issues/legacy-retry.md': '---\nclass: issue\nstatus: open\n---\n# Legacy retry issue\n',
      'docs/dev/systems/broken-note.md': '---\nclass: system\nstatus: live\n---\n# Broken\nSee [[does-not-exist]]\n',
    });
    git(root, ['add', 'docs'], { env });
    git(root, ['commit', '-q', '-m', 'seed I2 scenario'], { env });
    draftReport(root);
    const gate = decommissionGateName(BUILD);
    openGate(root, BUILD, {
      name: gate,
      step: 'decommission',
      type: 'mark-list',
      title: `Decommission ${BUILD}`,
      why: 'Close issues',
      document: `documents/reports/${BUILD} final report.md`,
      items: [
        { name: 'close-shared', text: 'Close shared-slug', group: 'close-issue', refName: 'shared-slug' },
        { name: 'close-legacy-retry', text: 'Close legacy-retry', group: 'close-issue', refName: 'legacy-retry' },
      ],
    }, NOW);
    submitAnswers(root, BUILD, gate, { marks: { 'close-shared': 'accepted', 'close-legacy-retry': 'accepted' } }, NOW);
    applyAnswers(root, BUILD, gate, NOW);

    // First apply fails at checkVault (missing source / unresolved link) — legacy note MUST still exist for retry.
    expect(() => applyDecommission(root, BUILD, { standard: STANDARD, env })).toThrow(/checking the vault/);
    expect(existsSync(join(root, 'docs', 'governance', 'issues', 'legacy-retry.md'))).toBe(true);
    const issuesAfter = JSON.parse(readFileSync(join(root, ISSUES_LOG), 'utf8')) as { entries: Array<Record<string, unknown>> };
    expect(issuesAfter.entries.find((e) => e['build'] === 'old-one')?.['closedBy']).toBe('old-two');
    expect(issuesAfter.entries.find((e) => e['build'] === 'earlier-build')?.['closedBy']).toBe(BUILD);
  });
});
