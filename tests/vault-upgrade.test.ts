import { describe, it, expect } from 'vitest';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { applySyncBlocks, applyUpgrade, planSyncBlocks, planUpgrade, upgradeRefusal } from '../core/vault/upgrade.ts';
import { openGate, submitAnswers } from '../core/gates.ts';
import { pauseBuild } from '../core/lifecycle.ts';
import { finishPhase } from './helpers.ts';
import { checkVault } from '../core/vault/check.ts';
import { readRegistry } from '../core/vault/registry.ts';
import { CONTRACT_VERSION } from '../core/vault/types.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { EXAMPLES, NOW, tempDir, treeHash } from './helpers.ts';
import { STANDARD, vaultRepo } from './vault-helpers.ts';

const CONTRACT_1 = '---\ncontract: 1\n---\n# Contract\n\nThe version of the vault standard this vault follows.\n';

/** A vault as an older nexus left it: contract 1 and no report class. Extra files are written after the report class is removed. */
function olderVault(files: Record<string, string> = {}): string {
  const root = vaultRepo({ 'docs/_meta/contract.md': CONTRACT_1 }, 'clean');
  rmSync(join(root, 'docs', '_meta', 'classes', 'report.md'));
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  return root;
}

function io(cwd: string) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = { cwd, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env: {} };
  return { value, out, err };
}

const CONTRACT_2 = CONTRACT_1.replace('contract: 1', 'contract: 2');
const CONTRACT_3 = CONTRACT_1.replace('contract: 1', 'contract: 3');

describe('planUpgrade', () => {
  it('supports contract 4 and adds standard templates when upgrading from contract 3', () => {
    expect(CONTRACT_VERSION).toBe(4);
    const root = vaultRepo({ 'docs/_meta/contract.md': CONTRACT_3 }, 'clean');
    rmSync(join(root, 'docs', '_meta', 'templates'), { recursive: true, force: true });
    const plan = planUpgrade(root, STANDARD);
    expect(plan.problems).toEqual([]);
    expect(plan.adds.map((a) => a.path)).toEqual(['docs/_meta/templates/ideation-template.md']);
    expect(plan.contract).toEqual({ from: 3, to: 4 });
    applyUpgrade(root, plan);
    expect(checkVault(root).findings).toEqual([]);
  });
  it('leaves an existing customised template untouched during upgrade', () => {
    const root = vaultRepo({
      'docs/_meta/contract.md': CONTRACT_3,
      'docs/_meta/templates/ideation-template.md': '# Custom Ideation\n',
    }, 'clean');
    const plan = planUpgrade(root, STANDARD);
    expect(plan.adds.map((a) => a.path)).not.toContain('docs/_meta/templates/ideation-template.md');
    expect(plan.contract).toEqual({ from: 3, to: 4 });
    applyUpgrade(root, plan);
    expect(readFileSync(join(root, 'docs', '_meta', 'templates', 'ideation-template.md'), 'utf8')).toBe('# Custom Ideation\n');
  });
  it('brings a contract-2 vault to 4 by adding the build-record class', () => {
    const root = vaultRepo({ 'docs/_meta/contract.md': CONTRACT_2 }, 'clean');
    rmSync(join(root, 'docs', '_meta', 'classes', 'build-record.md'));
    const plan = planUpgrade(root, STANDARD);
    expect(plan.adds.map((a) => a.path)).toEqual(['docs/_meta/classes/build-record.md']);
    expect(plan.contract).toEqual({ from: 2, to: 4 });
  });
  it('lists the missing standard class and the contract, and writes nothing', () => {
    const root = olderVault();
    const before = treeHash(root);
    const plan = planUpgrade(root, STANDARD);
    expect(plan.problems).toEqual([]);
    expect(plan.adds.map((a) => a.path)).toEqual(['docs/_meta/classes/report.md']);
    expect(plan.adds[0]?.data).toBe(readFileSync(join(STANDARD, 'classes', 'report.md'), 'utf8'));
    expect(plan.contract).toEqual({ from: 1, to: 4 });
    expect(treeHash(root)).toBe(before);
  });
  it('has nothing to do for a vault at the supported contract', () => {
    expect(planUpgrade(vaultRepo({}, 'clean'), STANDARD)).toEqual({ adds: [], contract: null, problems: [] });
  });
  it('leaves a class the vault already has, edited or not, out of the plan', () => {
    const root = olderVault({ 'docs/_meta/classes/report.md': readFileSync(join(STANDARD, 'classes', 'report.md'), 'utf8').replace('An archived report', 'Our reports') });
    expect(planUpgrade(root, STANDARD).adds).toEqual([]);
  });
  it('adds a missing contract.md from the standard', () => {
    const root = vaultRepo({}, 'clean');
    rmSync(join(root, 'docs', '_meta', 'contract.md'));
    const plan = planUpgrade(root, STANDARD);
    expect(plan.adds.map((a) => a.path)).toEqual(['docs/_meta/contract.md']);
    expect(plan.contract).toEqual({ from: null, to: 4 });
  });
  it('refuses a vault newer than this nexus, a contract.md it cannot read, and a folder with no vault', () => {
    expect(planUpgrade(vaultRepo({ 'docs/_meta/contract.md': '---\ncontract: 5\n---\n' }, 'clean'), STANDARD)).toEqual({ adds: [], contract: null, problems: ['this vault follows contract 5; this nexus supports 4. Update nexus.'] });
    expect(planUpgrade(vaultRepo({ 'docs/_meta/contract.md': '---\ncontract: one\n---\n' }, 'clean'), STANDARD).problems).toEqual(["docs/_meta/contract.md can't be read; fix it before upgrading"]);
    expect(planUpgrade(tempDir(), STANDARD).problems).toEqual(['docs/_meta/classes/ not found: run nexus init first']);
  });
});

describe('applyUpgrade', () => {
  it('adds the class and raises the number, keeping the rest of contract.md', () => {
    const root = olderVault();
    const decision = readFileSync(join(root, 'docs', '_meta', 'classes', 'decision.md'), 'utf8');
    const issue = readFileSync(join(root, 'docs', '_meta', 'classes', 'issue.md'), 'utf8');
    applyUpgrade(root, planUpgrade(root, STANDARD));
    expect(readFileSync(join(root, 'docs', '_meta', 'classes', 'report.md'), 'utf8')).toBe(readFileSync(join(STANDARD, 'classes', 'report.md'), 'utf8'));
    expect(readFileSync(join(root, 'docs', '_meta', 'contract.md'), 'utf8')).toBe(CONTRACT_1.replace('contract: 1', 'contract: 4'));
    // Legacy decision/issue classes remain untouched by add-only upgrade.
    expect(readFileSync(join(root, 'docs', '_meta', 'classes', 'decision.md'), 'utf8')).toBe(decision);
    expect(readFileSync(join(root, 'docs', '_meta', 'classes', 'issue.md'), 'utf8')).toBe(issue);
    const { registry, findings } = readRegistry(join(root, 'docs'));
    expect(findings).toEqual([]);
    expect(registry.contract).toBe(4);
    expect(registry.classes.has('report')).toBe(true);
    expect(planUpgrade(root, STANDARD)).toEqual({ adds: [], contract: null, problems: [] });
  });
  it('never overwrites a file that appeared after the plan was made', () => {
    const root = olderVault();
    const plan = planUpgrade(root, STANDARD);
    writeFileSync(join(root, 'docs', '_meta', 'classes', 'report.md'), 'mine\n');
    expect(() => applyUpgrade(root, plan)).toThrow('docs/_meta/classes/report.md appeared since the plan was made; nothing was changed');
    expect(readFileSync(join(root, 'docs', '_meta', 'classes', 'report.md'), 'utf8')).toBe('mine\n');
    expect(readFileSync(join(root, 'docs', '_meta', 'contract.md'), 'utf8')).toBe(CONTRACT_1);
  });
  it('writes nothing when any one add has appeared, not just the first', () => {
    const root = olderVault();
    rmSync(join(root, 'docs', '_meta', 'classes', 'rule.md'));
    const plan = planUpgrade(root, STANDARD);
    expect(plan.adds.map((a) => a.path)).toEqual(['docs/_meta/classes/report.md', 'docs/_meta/classes/rule.md']);
    writeFileSync(join(root, 'docs', '_meta', 'classes', 'rule.md'), 'mine\n');
    const before = treeHash(root);
    expect(() => applyUpgrade(root, plan)).toThrow(/rule\.md appeared since the plan was made/);
    expect(treeHash(root)).toBe(before);
  });
  it('removes the adds already written when a later write fails', () => {
    const root = olderVault();
    rmSync(join(root, 'docs', '_meta', 'classes', 'rule.md'));
    const plan = planUpgrade(root, STANDARD);
    const before = treeHash(root);
    // The same path twice passes the up-front check; the exclusive create stops the second.
    plan.adds.push({ path: plan.adds[0]!.path, data: 'again\n' });
    expect(() => applyUpgrade(root, plan)).toThrow(/report\.md appeared since the plan was made/);
    expect(treeHash(root)).toBe(before);
  });
  it('keeps a trailing comment on the contract line and leaves a body line alike alone', () => {
    const text = '---\ncontract: 1 # set by nexus\n---\n# Contract\n\ncontract: 1\n';
    const root = olderVault({ 'docs/_meta/contract.md': text });
    applyUpgrade(root, planUpgrade(root, STANDARD));
    expect(readFileSync(join(root, 'docs', '_meta', 'contract.md'), 'utf8')).toBe('---\ncontract: 4 # set by nexus\n---\n# Contract\n\ncontract: 1\n');
  });
  it('keeps a leading byte-order mark and accepts a 1.0 number', () => {
    for (const [text, want] of [
      ['﻿---\ncontract: 1\n---\n# Contract\n', '﻿---\ncontract: 4\n---\n# Contract\n'],
      ['---\ncontract: 1.0\n---\n# Contract\n', '---\ncontract: 4\n---\n# Contract\n'],
    ] as const) {
      const root = olderVault({ 'docs/_meta/contract.md': text });
      const plan = planUpgrade(root, STANDARD);
      expect(plan.problems).toEqual([]);
      applyUpgrade(root, plan);
      expect(readFileSync(join(root, 'docs', '_meta', 'contract.md'), 'utf8')).toBe(want);
    }
  });
  it('plans a problem, and writes nothing, when the contract line cannot be rewritten', () => {
    for (const fm of ['"contract": 1']) {
      const root = olderVault({ 'docs/_meta/contract.md': `---\n${fm}\n---\n# Contract\n\ncontract: 1\n` });
      const before = treeHash(root);
      const plan = planUpgrade(root, STANDARD);
      expect(plan.problems).toEqual(['docs/_meta/contract.md has no contract: line to raise; fix it before upgrading']);
      expect(() => applyUpgrade(root, plan)).toThrow(/no contract: line to raise/);
      expect(treeHash(root)).toBe(before);
    }
  });
  it('treats a class under a different file name as present', () => {
    const root = olderVault({ 'docs/_meta/classes/reports.md': readFileSync(join(STANDARD, 'classes', 'report.md'), 'utf8') });
    expect(planUpgrade(root, STANDARD).adds).toEqual([]);
  });
  it('refuses a plan with problems', () => {
    const root = tempDir();
    expect(() => applyUpgrade(root, planUpgrade(root, STANDARD))).toThrow(/not found/);
  });
});

describe('upgradeRefusal', () => {
  it('names an active build, and is null with none', () => {
    const root = olderVault();
    expect(upgradeRefusal(root)).toBeNull();
    cpSync(join(EXAMPLES, '.build'), join(root, '.build'), { recursive: true });
    expect(upgradeRefusal(root)).toMatch(/build "relay-rebuild" is active/);
  });
});

describe('nexus docs upgrade', () => {
  it('--check lists what it would add and writes nothing', async () => {
    const root = olderVault();
    const before = treeHash(root);
    const t = io(root);
    expect(await main(['docs', 'upgrade', '--check'], t.value)).toBe(0);
    expect(t.out).toEqual(['  add      docs/_meta/classes/report.md', '  contract 1 → 4', 'nexus docs upgrade --check: 1 to add; nothing written']);
    expect(treeHash(root)).toBe(before);
  });
  it('upgrades, then says there is nothing left to do', async () => {
    const root = olderVault();
    const t = io(root);
    expect(await main(['docs', 'upgrade'], t.value)).toBe(0);
    expect(t.out.at(-1)).toBe('nexus docs upgrade: 1 added; the vault follows contract 4');
    expect(existsSync(join(root, 'docs', '_meta', 'classes', 'report.md'))).toBe(true);
    const again = io(root);
    expect(await main(['docs', 'upgrade', root], again.value)).toBe(0);
    expect(again.out).toEqual(['nexus docs upgrade: the vault already follows contract 4']);
  });
  it('refuses during an active build, and a newer vault, writing nothing', async () => {
    const root = olderVault();
    cpSync(join(EXAMPLES, '.build'), join(root, '.build'), { recursive: true });
    const before = treeHash(join(root, 'docs'));
    const t = io(root);
    expect(await main(['docs', 'upgrade'], t.value)).toBe(1);
    expect(t.err.join('\n')).toMatch(/build "relay-rebuild" is active/);
    expect(treeHash(join(root, 'docs'))).toBe(before);
    const newer = io(vaultRepo({ 'docs/_meta/contract.md': '---\ncontract: 5\n---\n' }, 'clean'));
    expect(await main(['docs', 'upgrade'], newer.value)).toBe(1);
    expect(newer.err).toEqual(['nexus docs upgrade: this vault follows contract 5; this nexus supports 4. Update nexus.']);
  });
  it('says "none" for a vault with no contract.md, and prints only after the write', async () => {
    const root = vaultRepo({}, 'clean');
    rmSync(join(root, 'docs', '_meta', 'contract.md'));
    const t = io(root);
    expect(await main(['docs', 'upgrade'], t.value)).toBe(0);
    expect(t.out).toEqual(['  add      docs/_meta/contract.md', '  contract none → 4', 'nexus docs upgrade: 1 added; the vault follows contract 4']);
  });
  it('--check also names the active-build refusal, and still writes nothing', async () => {
    const root = olderVault();
    cpSync(join(EXAMPLES, '.build'), join(root, '.build'), { recursive: true });
    const before = treeHash(root);
    const t = io(root);
    expect(await main(['docs', 'upgrade', '--check'], t.value)).toBe(0);
    expect(t.out[0]).toBe('  add      docs/_meta/classes/report.md');
    expect(t.out.join('\n')).toMatch(/blocked  build "relay-rebuild" is active/);
    expect(t.out.at(-1)).toBe('nexus docs upgrade --check: 1 to add; nothing written');
    expect(treeHash(root)).toBe(before);
  });
  it('writes nothing and prints no add lines when the contract line cannot be rewritten', async () => {
    const root = olderVault({ 'docs/_meta/contract.md': '---\n"contract": 1\n---\n' });
    const before = treeHash(root);
    const t = io(root);
    expect(await main(['docs', 'upgrade'], t.value)).toBe(1);
    expect(t.out).toEqual([]);
    expect(t.err).toEqual(['nexus docs upgrade: docs/_meta/contract.md has no contract: line to raise; fix it before upgrading']);
    expect(treeHash(root)).toBe(before);
  });
  it('names upgrade among the docs sub-commands', async () => {
    const t = io(tempDir());
    expect(await main(['docs', 'lint'], t.value)).toBe(1);
    expect(t.err.join('\n')).toMatch(/docs upgrade \[root\] \[--check\]/);
  });
});

describe('nexus docs upgrade --sync-blocks (Review Focus #5)', () => {
  it('syncs CLAUDE.md and AGENTS.md preserving BOM, CRLF, surrounding prose, and Codex nested rules body, while skipping GEMINI.md', async () => {
    const root = vaultRepo({}, 'clean');
    const claudeBefore = '\uFEFF# My Repo\r\n\r\n<!-- nexus:start -->\r\nold 1.4 block\r\n<!-- nexus:end -->\r\n\r\n## User Footer\r\n';
    const agentsBefore = '# Agents\n\n<!-- nexus:start -->\nold agents block\n<!-- nexus:rules:start -->\n- Rule Alpha\n- Rule Beta\n<!-- nexus:rules:end -->\n<!-- nexus:end -->\n\n## Extra\n';
    const geminiBefore = '@[Repo rules](./CLAUDE.md)\n';
    writeFileSync(join(root, 'CLAUDE.md'), claudeBefore);
    writeFileSync(join(root, 'AGENTS.md'), agentsBefore);
    writeFileSync(join(root, 'GEMINI.md'), geminiBefore);

    // --check writes nothing
    const beforeHash = treeHash(root);
    const dry = io(root);
    expect(await main(['docs', 'upgrade', '--sync-blocks', '--check'], dry.value)).toBe(0);
    expect(dry.out.join('\n')).toContain('0 to add, 2 to sync; nothing written');
    expect(treeHash(root)).toBe(beforeHash);

    // Real sync
    const run = io(root);
    expect(await main(['docs', 'upgrade', '--sync-blocks'], run.value)).toBe(0);
    expect(run.out.at(-1)).toContain('2 synced');

    const claudeAfter = readFileSync(join(root, 'CLAUDE.md'), 'utf8');
    expect(claudeAfter.startsWith('\uFEFF# My Repo\r\n\r\n<!-- nexus:start -->\r\n')).toBe(true);
    expect(claudeAfter.endsWith('<!-- nexus:end -->\r\n\r\n## User Footer\r\n')).toBe(true);
    expect(claudeAfter).not.toContain('old 1.4 block');

    const agentsAfter = readFileSync(join(root, 'AGENTS.md'), 'utf8');
    expect(agentsAfter.startsWith('# Agents\n\n<!-- nexus:start -->\n')).toBe(true);
    expect(agentsAfter.endsWith('<!-- nexus:end -->\n\n## Extra\n')).toBe(true);
    expect(agentsAfter).toContain('<!-- nexus:rules:start -->\n- Rule Alpha\n- Rule Beta\n<!-- nexus:rules:end -->');
    expect(agentsAfter).not.toContain('old agents block');

    // GEMINI.md untouched
    expect(readFileSync(join(root, 'GEMINI.md'), 'utf8')).toBe(geminiBefore);

    // Second run reports current
    const again = io(root);
    expect(await main(['docs', 'upgrade', '--sync-blocks'], again.value)).toBe(0);
    expect(again.out.at(-1)).toContain('managed blocks are current');
  });

  it('fails closed with zero writes on malformed nexus or nested Codex rules markers', async () => {
    const root = vaultRepo({}, 'clean');
    const claudeValid = '# Valid\n\n<!-- nexus:start -->\nold\n<!-- nexus:end -->\n';
    const agentsBroken = '# Broken\n\n<!-- nexus:start -->\nold\n<!-- nexus:rules:start -->\nmissing end\n<!-- nexus:end -->\n';
    writeFileSync(join(root, 'CLAUDE.md'), claudeValid);
    writeFileSync(join(root, 'AGENTS.md'), agentsBroken);

    const plan = planSyncBlocks(root, STANDARD);
    expect(plan.problems.length).toBe(1);
    expect(plan.problems[0]).toMatch(/AGENTS\.md.*malformed Codex rules markers/);
    expect(() => applySyncBlocks(root, plan)).toThrow(/malformed/);
    // Zero writes to CLAUDE.md too!
    expect(readFileSync(join(root, 'CLAUDE.md'), 'utf8')).toBe(claudeValid);

    const cli = io(root);
    expect(await main(['docs', 'upgrade', '--sync-blocks'], cli.value)).toBe(1);
    expect(readFileSync(join(root, 'CLAUDE.md'), 'utf8')).toBe(claudeValid);

    // Duplicate nexus:start also fails closed
    writeFileSync(join(root, 'AGENTS.md'), '<!-- nexus:start -->\na\n<!-- nexus:end -->\n<!-- nexus:start -->\nb\n<!-- nexus:end -->\n');
    expect(planSyncBlocks(root, STANDARD).problems[0]).toMatch(/malformed nexus block markers/);

    // Stray Codex rules markers outside nexus:start..end also fail closed (M2)
    writeFileSync(join(root, 'AGENTS.md'), '<!-- nexus:start -->\na\n<!-- nexus:end -->\n<!-- nexus:rules:start -->\nstray\n<!-- nexus:rules:end -->\n');
    expect(planSyncBlocks(root, STANDARD).problems[0]).toMatch(/stray Codex rules markers/);
  });

  it('refuses --sync-blocks whenever any build exists (active, paused, or close-out)', async () => {
    // Active build
    const active = vaultRepo({}, 'clean');
    cpSync(join(EXAMPLES, '.build'), join(active, '.build'), { recursive: true });
    writeFileSync(join(active, 'CLAUDE.md'), '<!-- nexus:start -->\nold\n<!-- nexus:end -->\n');
    expect(await main(['docs', 'upgrade', '--sync-blocks'], io(active).value)).toBe(1);

    // Paused build
    const paused = vaultRepo({}, 'clean');
    cpSync(join(EXAMPLES, '.build'), join(paused, '.build'), { recursive: true });
    openGate(paused, 'relay-rebuild', { name: 'pause-replay-1', type: 'approve', title: 'Pause', why: 'Break' }, NOW);
    submitAnswers(paused, 'relay-rebuild', 'pause-replay-1', { decision: 'approve' }, NOW);
    pauseBuild(paused, 'relay-rebuild', 'pause-replay-1', NOW);
    expect(planSyncBlocks(paused, STANDARD).problems[0]).toMatch(/--sync-blocks only runs when no build exists/);

    // Close-out build
    const closed = vaultRepo({}, 'clean');
    cpSync(join(EXAMPLES, '.build'), join(closed, '.build'), { recursive: true });
    finishPhase(closed);
    expect(planSyncBlocks(closed, STANDARD).problems[0]).toMatch(/--sync-blocks only runs when no build exists/);
  });
});
