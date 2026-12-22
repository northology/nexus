import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyDecommission, gateProblems } from '../core/decommission/apply.ts';
import { canonCandidateLines, detectCanonCandidates } from '../core/decommission/canon.ts';
import { decommissionGateName } from '../core/decommission/paths.ts';
import { buildCommits } from '../core/decommission/record.ts';
import { applyAnswers, openGate, submitAnswers } from '../core/gates.ts';
import { git } from '../core/git.ts';
import { checkVault } from '../core/vault/check.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { BUILD, draftReport, finishedBuild, prepareTemplate, put, ruleNote } from './decommission-helpers.ts';
import { NOW, tempDir } from './helpers.ts';
import { note, STANDARD } from './vault-helpers.ts';

beforeAll(() => {
  prepareTemplate();
  prepareTemplate(true);
});
afterEach(() => vi.unstubAllEnvs());

const PNG_1X1 = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000020001e221bc330000000049454e44ae426082',
  'hex',
);

describe('detectCanonCandidates and canonCandidateLines', () => {
  it('returns empty candidates and "none" line when no design canon files or promotable studies exist', () => {
    const { root } = finishedBuild();
    const res = detectCanonCandidates(root, BUILD, buildCommits(root, BUILD));
    expect(res).toEqual({ buildFiles: [], studies: [] });
    expect(canonCandidateLines(res)).toEqual(['Candidate design canon updates: none']);
  });

  it('detects build-branch diffs touching docs/design/**, root DESIGN.md, and configured designCanon paths', () => {
    const { root, env } = finishedBuild();
    put(root, {
      '.nexus/config.json': JSON.stringify({
        designCanon: {
          kit: 'custom/canon/kit.html',
          tokens: 'custom/canon/tokens.json',
          plates: 'custom/plates',
        },
      }),
      'DESIGN.md': '# Design\n',
      'docs/design/tokens.json': '{"color":{"ground":{"$type":"color","$value":"#faf9f6"}}}\n',
      'docs/design/kit/kit.html': '<!doctype html><h1>Kit</h1>\n',
      'custom/canon/kit.html': '<!doctype html><h1>Custom Kit</h1>\n',
      'custom/canon/tokens.json': '{"color":{"ink":{"$type":"color","$value":"#141414"}}}\n',
      'custom/plates/hero.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n',
      'src/unrelated.ts': 'export const ok = true;\n',
    });
    git(root, ['add', '.nexus/config.json', 'DESIGN.md', 'docs/design', 'custom', 'src/unrelated.ts'], { env });
    git(root, ['commit', '-q', '-m', 'touch canon files'], { env });

    const res = detectCanonCandidates(root, BUILD, buildCommits(root, BUILD));
    expect(res.buildFiles).toEqual([
      { kind: 'build-diff', path: 'custom/canon/kit.html' },
      { kind: 'build-diff', path: 'custom/canon/tokens.json' },
      { kind: 'build-diff', path: 'custom/plates/hero.svg' },
      { kind: 'build-diff', path: 'DESIGN.md' },
      { kind: 'build-diff', path: 'docs/design/kit/kit.html' },
      { kind: 'build-diff', path: 'docs/design/tokens.json' },
    ].sort((a, b) => a.path.localeCompare(b.path)));
    expect(res.studies).toEqual([]);

    const lines = canonCandidateLines(res);
    expect(lines[0]).toBe('Candidate design canon updates (6):');
    expect(lines).toContain('  canon-update  DESIGN.md (modified in build)');
    expect(lines).toContain('  canon-update  docs/design/tokens.json (modified in build)');
    expect(lines).toContain('  canon-update  custom/plates/hero.svg (modified in build)');
  });

  it('detects promotable .scratch/design/<slug>/ studies with kit, tokens, and plates, ignores flat studies, and refuses escaping symlinks', () => {
    const { root } = finishedBuild();
    // Study with kit + tokens + plates
    put(root, {
      '.scratch/design/zeta-board/kit.html': '<!doctype html><h1>Kit</h1>\n',
      '.scratch/design/zeta-board/tokens.json': '{"color":{"ground":{"$type":"color","$value":"#ffffff"}}}\n',
    });
    mkdirSync(join(root, '.scratch', 'design', 'zeta-board', 'plates'), { recursive: true });
    writeFileSync(join(root, '.scratch', 'design', 'zeta-board', 'plates', 'hero.png'), PNG_1X1);

    // Study with only tokens.json
    put(root, {
      '.scratch/design/alpha-tokens/index.html': '<!doctype html><h1>Sketch</h1>\n',
      '.scratch/design/alpha-tokens/tokens.json': '{"color":{"ink":{"$type":"color","$value":"#111111"}}}\n',
    });

    // Legacy flat study with no kit, tokens, or plates -> omitted
    put(root, {
      '.scratch/design/flat-only/option-a.html': '<!doctype html><h1>Flat</h1>\n',
    });

    // Study with symlinked tokens.json pointing outside slug -> tokens ignored
    const outside = tempDir('nexus-outside-tokens-');
    const outsideTokens = join(outside, 'tokens.json');
    writeFileSync(outsideTokens, '{"color":{"bad":{"$type":"color","$value":"#ff0000"}}}\n');
    put(root, { '.scratch/design/escape-study/index.html': '<!doctype html><h1>Escape</h1>\n' });
    let symlinkCreated = false;
    try {
      symlinkSync(outsideTokens, join(root, '.scratch', 'design', 'escape-study', 'tokens.json'), 'file');
      symlinkCreated = true;
    } catch {
      // Windows without Developer Mode / symlink privilege: skip symlink assertion gracefully
    }

    const res = detectCanonCandidates(root, BUILD, buildCommits(root, BUILD));
    expect(res.buildFiles).toEqual([]);
    expect(res.studies).toEqual([
      { kind: 'study', slug: 'alpha-tokens', artifacts: ['tokens'] },
      { kind: 'study', slug: 'zeta-board', artifacts: ['kit', 'plates', 'tokens'] },
    ]);
    if (symlinkCreated) {
      expect(res.studies.some((s) => s.slug === 'escape-study')).toBe(false);
    }

    expect(canonCandidateLines(res)).toEqual([
      'Candidate design canon updates (2):',
      '  canon-update  .scratch/design/alpha-tokens/ (tokens)',
      '  canon-update  .scratch/design/zeta-board/ (kit, plates, tokens)',
    ]);
  });
});

describe('decommission check CLI output for canon candidates', () => {
  it('prints "Candidate design canon updates: none" when no candidates exist', async () => {
    const { root, env } = finishedBuild();
    const out: string[] = [];
    const err: string[] = [];
    const io: CliIO = { cwd: root, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env };
    expect(await main(['decommission', 'check', BUILD], io)).toBe(0);
    expect(err).toEqual([]);
    expect(out).toContain('Candidate design canon updates: none');
    expect(out.indexOf('Candidate design canon updates: none')).toBeGreaterThan(
      out.findIndex((l) => l.startsWith('Candidate earlier-build resolutions')),
    );
    expect(out.indexOf('Candidate design canon updates: none')).toBeLessThan(
      out.findIndex((l) => l.includes('can be decommissioned')),
    );
  });

  it('prints detected build-diff and study candidates right after sweep and queued repo changes', async () => {
    const { root, env } = finishedBuild();
    put(root, {
      '.gitignore': '.scratch/\n',
      'DESIGN.md': '# Design System\n',
      '.scratch/design/studio-round/kit.html': '<!doctype html><h1>Kit</h1>\n',
    });
    git(root, ['add', '.gitignore', 'DESIGN.md'], { env });
    git(root, ['commit', '-q', '-m', 'add DESIGN.md and ignore .scratch'], { env });

    const out: string[] = [];
    const err: string[] = [];
    const io: CliIO = { cwd: root, out: (l) => out.push(l), err: (l) => err.push(l), now: () => NOW, readStdin: async () => '', env };
    expect(await main(['decommission', 'check', BUILD], io)).toBe(0);
    expect(err).toEqual([]);
    expect(out).toContain('Candidate design canon updates (2):');
    expect(out).toContain('  canon-update  DESIGN.md (modified in build)');
    expect(out).toContain('  canon-update  .scratch/design/studio-round/ (kit)');
  });
});

describe('atomic docs/design/** decommission with typed canon-update rows', () => {
  it('commits docs/design/kit/kit.html, tokens.json, plates/hero.png, and system.md atomically inside Decommission <build> with zero checkVault blocks', () => {
    const { root, env } = finishedBuild();
    draftReport(root);
    const gate = decommissionGateName(BUILD);
    openGate(
      root,
      BUILD,
      {
        name: gate,
        step: 'decommission',
        type: 'mark-list',
        title: `Decommission ${BUILD}`,
        why: 'Promote guardrails and Living Canon artifacts.',
        document: `documents/reports/${BUILD} final report.md`,
        items: [
          { name: 'explicit-commits', text: 'Promote explicit-commits rule', group: 'guardrail' },
          { name: 'no-network', text: 'Leave no-network behind', group: 'guardrail' },
          { name: 'promote-living-canon', text: 'Promote Living Kit, DTCG tokens, hero plate, and design note into docs/design/', group: 'canon-update' },
          { name: 'skip-draft-study', text: 'Skip exploratory study draft', group: 'canon-update' },
        ],
      },
      NOW,
    );
    submitAnswers(
      root,
      BUILD,
      gate,
      {
        marks: {
          'explicit-commits': 'accepted',
          'no-network': 'declined',
          'promote-living-canon': 'accepted',
          'skip-draft-study': 'declined',
        },
      },
      NOW,
    );
    applyAnswers(root, BUILD, gate, NOW);

    // Step 4: author accepted rule note AND promoted docs/design/** Living Canon artifacts.
    put(root, {
      'docs/governance/rules/explicit-commits.md': ruleNote('Rule explicit-commits'),
      'docs/design/kit/kit.html': '<!doctype html><html lang="en"><body><h1>Living Kit</h1></body></html>\n',
      'docs/design/tokens.json': JSON.stringify({ color: { ground: { $type: 'color', $value: '#faf9f6' } } }, null, 2) + '\n',
      'docs/design/system.md': note({ class: 'design-note', component: 'shared' }, '# Editorial System\n\nPrimary design note.\n'),
    });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'plates', 'hero.png'), PNG_1X1);

    expect(gateProblems(root, BUILD)).toEqual([]);
    const applied = applyDecommission(root, BUILD, { standard: STANDARD, env });
    expect(applied.commit).toBeTruthy();
    expect(git(root, ['log', '-1', '--format=%s'])).toBe(`Decommission ${BUILD}`);
    expect(git(root, ['status', '--porcelain'])).toBe('');
    expect(existsSync(join(root, '.build', BUILD))).toBe(false);

    const committedFiles = git(root, ['show', '--name-only', '--format=', 'HEAD']).split('\n').filter(Boolean);
    expect(committedFiles).toContain('docs/design/kit/kit.html');
    expect(committedFiles).toContain('docs/design/tokens.json');
    expect(committedFiles).toContain('docs/design/plates/hero.png');
    expect(committedFiles).toContain('docs/design/system.md');
    expect(readFileSync(join(root, 'docs', 'design', 'plates', 'hero.png'))).toEqual(PNG_1X1);

    const blocks = checkVault(root).findings.filter((f) => f.level === 'block');
    expect(blocks).toEqual([]);
  });

  it('allows a canon-update-only grouped mark-list decommission gate when accepted guardrails === 0', () => {
    const { root, env } = finishedBuild({ gateless: true });
    draftReport(root);
    const gate = decommissionGateName(BUILD);
    openGate(
      root,
      BUILD,
      {
        name: gate,
        step: 'decommission',
        type: 'mark-list',
        title: `Decommission ${BUILD}`,
        why: 'Promote Living Canon only.',
        document: `documents/reports/${BUILD} final report.md`,
        items: [{ name: 'promote-tokens', text: 'Promote docs/design/tokens.json', group: 'canon-update' }],
      },
      NOW,
    );
    submitAnswers(root, BUILD, gate, { marks: { 'promote-tokens': 'accepted' } }, NOW);
    applyAnswers(root, BUILD, gate, NOW);

    put(root, {
      'docs/design/tokens.json': '{"color":{"ink":{"$type":"color","$value":"#141414"}}}\n',
    });

    expect(gateProblems(root, BUILD)).toEqual([]);
    applyDecommission(root, BUILD, { standard: STANDARD, env });
    expect(git(root, ['show', '--name-only', '--format=', 'HEAD']).split('\n')).toContain('docs/design/tokens.json');
    expect(git(root, ['status', '--porcelain'])).toBe('');
  });
});
