import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  applyDesignCover,
  DESIGN_COVER_END,
  DESIGN_COVER_START,
  designCoverWallRefusal,
  renderDesignCoverBlock,
  syncDesignCover,
} from '../core/design-cover.ts';
import { createBuild } from '../core/build.ts';
import { openGate, submitAnswers } from '../core/gates.ts';
import { pauseBuild } from '../core/lifecycle.ts';
import { main, type CliIO } from '../scripts/cli.ts';
import { finishPhase, NOW, tempDir } from './helpers.ts';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

function makeIo(cwd: string, now = NOW) {
  const out: string[] = [];
  const err: string[] = [];
  const value: CliIO = {
    cwd,
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    now: () => now,
    readStdin: async () => '',
    env: {},
  };
  return { value, out, err };
}

function seedFullCanon(root: string): void {
  mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
  mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
  mkdirSync(join(root, 'docs', 'design', 'assets'), { recursive: true });
  mkdirSync(join(root, 'docs', 'design', 'sub'), { recursive: true });
  writeFileSync(
    join(root, 'docs', 'design', 'tokens.json'),
    JSON.stringify(
      {
        color: {
          $type: 'color',
          ground: { $value: '#fbfaf7' },
          ink: { $value: '#1c1b18' },
        },
        typography: {
          $type: 'typography',
          body: { $value: { fontFamily: 'Inter, sans-serif', fontSize: '16px', lineHeight: 1.5 } },
          heading: { $value: { fontFamily: 'Newsreader, serif', fontSize: '28px', lineHeight: 1.2 } },
        },
        spacing: {
          $type: 'dimension',
          sm: { $value: { value: 8, unit: 'px' } },
          md: { $value: { value: 16, unit: 'px' } },
          lg: { $value: { value: 24, unit: 'px' } },
        },
        radius: {
          $type: 'dimension',
          sm: { $value: { value: 4, unit: 'px' } },
          md: { $value: { value: 8, unit: 'px' } },
        },
      },
      null,
      2,
    ),
    'utf8',
  );
  writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<!doctype html><title>Kit</title>', 'utf8');
  writeFileSync(join(root, 'docs', 'design', 'kit', 'README.md'), '# ignored kit note\n', 'utf8');
  writeFileSync(join(root, 'docs', 'design', 'plates', 'hero.png'), TINY_PNG);
  writeFileSync(join(root, 'docs', 'design', 'plates', 'grain.png'), TINY_PNG);
  writeFileSync(join(root, 'docs', 'design', 'plates', 'notes.md'), '# ignored plates note\n', 'utf8');
  writeFileSync(join(root, 'docs', 'design', 'assets', 'ignored.md'), '# ignored assets note\n', 'utf8');
  writeFileSync(join(root, 'docs', 'design', '.hidden.md'), '# ignored dotfile\n', 'utf8');
  writeFileSync(join(root, 'docs', 'design', 'editorial-system.md'), '# Editorial System\n', 'utf8');
  writeFileSync(join(root, 'docs', 'design', 'sub', 'motion.md'), '# Motion\n', 'utf8');
}

describe('renderDesignCoverBlock', () => {
  it('renders all four slots with pluralized counts and excludes kit/plates/assets/dotfiles from design notes', () => {
    const root = tempDir('nexus-cover-full-');
    seedFullCanon(root);
    const block = renderDesignCoverBlock(root);
    expect(block.trimEnd()).toBe(
      [
        DESIGN_COVER_START,
        '## Living Design Canon (`docs/design/`)',
        '- **Tokens (DTCG):** `docs/design/tokens.json` (2 colors · 2 type styles · 3 spacing · 2 radii)',
        '- **Living Primitive Kit:** `docs/design/kit/kit.html`',
        '- **Permanent Plates:** `docs/design/plates/` (2 assets)',
        '- **Design Notes:** `docs/design/editorial-system.md`, `docs/design/sub/motion.md`',
        DESIGN_COVER_END,
      ].join('\n'),
    );
  });

  it('uses clean singular counts and omits absent slots', () => {
    const root = tempDir('nexus-cover-singular-');
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(
      join(root, 'docs', 'design', 'tokens.json'),
      JSON.stringify({
        color: { $type: 'color', ink: { $value: '#111111' } },
        typography: { $type: 'typography', body: { $value: { fontFamily: 'Inter', fontSize: '14px' } } },
        spacing: { $type: 'dimension', base: { $value: { value: 8, unit: 'px' } } },
        radius: { $type: 'dimension', card: { $value: { value: 4, unit: 'px' } } },
      }),
      'utf8',
    );
    writeFileSync(join(root, 'docs', 'design', 'plates', 'only.png'), TINY_PNG);
    const block = renderDesignCoverBlock(root);
    expect(block.trimEnd()).toBe(
      [
        DESIGN_COVER_START,
        '## Living Design Canon (`docs/design/`)',
        '- **Tokens (DTCG):** `docs/design/tokens.json` (1 color · 1 type style · 1 spacing · 1 radius)',
        '- **Permanent Plates:** `docs/design/plates/` (1 asset)',
        DESIGN_COVER_END,
      ].join('\n'),
    );
  });

  it('emits one quiet line when all four slots are absent', () => {
    const root = tempDir('nexus-cover-empty-');
    const block = renderDesignCoverBlock(root);
    expect(block.trimEnd()).toBe(
      [
        DESIGN_COVER_START,
        '## Living Design Canon (`docs/design/`)',
        'No promoted Living Kit, DTCG tokens, plates, or design notes under `docs/design/` yet.',
        DESIGN_COVER_END,
      ].join('\n'),
    );
  });

  it('skips symlinks escaping docs/design/ when listing design notes', () => {
    const root = tempDir('nexus-cover-sym-');
    const outside = tempDir('nexus-cover-outside-');
    writeFileSync(join(outside, 'secret.md'), '# secret\n', 'utf8');
    mkdirSync(join(root, 'docs', 'design'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'valid.md'), '# valid\n', 'utf8');
    let linked = false;
    try {
      symlinkSync(join(outside, 'secret.md'), join(root, 'docs', 'design', 'escape.md'), 'file');
      linked = true;
    } catch {
      // Windows without Developer Mode may disallow file symlinks
    }
    const block = renderDesignCoverBlock(root);
    expect(block).toContain('`docs/design/valid.md`');
    if (linked) expect(block).not.toContain('escape.md');
  });
});

describe('syncDesignCover', () => {
  const sampleBlock = [
    DESIGN_COVER_START,
    '## Living Design Canon (`docs/design/`)',
    '- **Living Primitive Kit:** `docs/design/kit/kit.html`',
    DESIGN_COVER_END,
  ].join('\n');

  it('appends after a blank line when neither marker exists and preserves prose verbatim', () => {
    const current = '# Design\n\nHand-authored visual direction.\n';
    const res = syncDesignCover(current, sampleBlock);
    expect(res.status).toBe('add');
    expect(res.text).toBe(`# Design\n\nHand-authored visual direction.\n\n${sampleBlock}\n`);
  });

  it('returns present when the existing block matches', () => {
    const current = `# Design\n\n${sampleBlock}\n\n## Footer\n`;
    expect(syncDesignCover(current, `${sampleBlock}\n`)).toEqual({ status: 'present' });
  });

  it('updates strictly between markers and preserves surrounding prose, BOM, and CRLF', () => {
    const oldBlock = [DESIGN_COVER_START, 'old line', DESIGN_COVER_END].join('\r\n');
    const current = `\uFEFF# Design\r\n\r\nIntro prose.\r\n\r\n${oldBlock}\r\n\r\nFooter prose.\r\n`;
    const res = syncDesignCover(current, sampleBlock);
    expect(res.status).toBe('update');
    const expectedBlock = sampleBlock.replace(/\n/g, '\r\n');
    expect(res.text).toBe(`\uFEFF# Design\r\n\r\nIntro prose.\r\n\r\n${expectedBlock}\r\n\r\nFooter prose.\r\n`);
  });

  it('preserves BOM and CRLF when adding a new block', () => {
    const current = '\uFEFF# Design\r\n\r\nIntro prose.\r\n';
    const res = syncDesignCover(current, sampleBlock);
    expect(res.status).toBe('add');
    expect(res.text).toBe(`\uFEFF# Design\r\n\r\nIntro prose.\r\n\r\n${sampleBlock.replace(/\n/g, '\r\n')}\r\n`);
  });

  it.each([
    ['only start marker', `# Design\n\n${DESIGN_COVER_START}\nline\n`],
    ['only end marker', `# Design\n\nline\n${DESIGN_COVER_END}\n`],
    ['reversed markers', `# Design\n\n${DESIGN_COVER_END}\n${DESIGN_COVER_START}\n`],
    ['duplicate start markers', `${DESIGN_COVER_START}\n${DESIGN_COVER_START}\n${DESIGN_COVER_END}\n`],
    ['duplicate end markers', `${DESIGN_COVER_START}\n${DESIGN_COVER_END}\n${DESIGN_COVER_END}\n`],
  ])('returns conflict on malformed markers (%s)', (_label, current) => {
    const res = syncDesignCover(current, sampleBlock);
    expect(res.status).toBe('conflict');
    expect(res.reason).toBeTruthy();
    expect(res.text).toBeUndefined();
  });
});

describe('designCoverWallRefusal & applyDesignCover', () => {
  it('returns missing and never creates a bare DESIGN.md when absent', () => {
    const root = tempDir('nexus-cover-missing-');
    const res = applyDesignCover(root);
    expect(res).toEqual({
      status: 'missing',
      message: 'DESIGN.md does not exist (run /nexus:align first)',
      exitCode: 1,
    });
    expect(existsSync(join(root, 'DESIGN.md'))).toBe(false);
  });

  it('supports --check drift detection without writing, then updates and becomes idempotent', () => {
    const root = tempDir('nexus-cover-check-');
    seedFullCanon(root);
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n\nProse.\n', 'utf8');

    const checkAdd = applyDesignCover(root, { check: true });
    expect(checkAdd.status).toBe('add');
    expect(checkAdd.exitCode).toBe(1);
    expect(readFileSync(join(root, 'DESIGN.md'), 'utf8')).toBe('# Design\n\nProse.\n');

    const applied = applyDesignCover(root);
    expect(applied.status).toBe('add');
    expect(applied.exitCode).toBe(0);
    expect(readFileSync(join(root, 'DESIGN.md'), 'utf8')).toContain('## Living Design Canon (`docs/design/`)');

    const checkClean = applyDesignCover(root, { check: true });
    expect(checkClean.status).toBe('present');
    expect(checkClean.exitCode).toBe(0);

    // Mutate canon -> check reports update drift
    writeFileSync(join(root, 'docs', 'design', 'new-note.md'), '# New\n', 'utf8');
    const checkUpd = applyDesignCover(root, { check: true });
    expect(checkUpd.status).toBe('update');
    expect(checkUpd.exitCode).toBe(1);

    const appliedUpd = applyDesignCover(root);
    expect(appliedUpd.status).toBe('update');
    expect(appliedUpd.exitCode).toBe(0);
    expect(readFileSync(join(root, 'DESIGN.md'), 'utf8')).toContain('`docs/design/new-note.md`');
  });

  it('refuses writes during an active build when DESIGN.md is in staticRules or protect, unless a valid open permit exists', () => {
    const root = tempDir('nexus-cover-wall-');
    seedFullCanon(root);
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n\nOriginal.\n', 'utf8');
    mkdirSync(join(root, '.nexus'), { recursive: true });
    writeFileSync(join(root, '.nexus', 'config.json'), JSON.stringify({ staticRules: ['DESIGN.md'] }), 'utf8');
    createBuild(root, { name: 'demo', branch: 'build/demo', now: NOW });

    const now = new Date(NOW);
    const refusal = designCoverWallRefusal(root, now);
    expect(refusal).toMatch(/demo/);
    expect(refusal).toMatch(/DESIGN\.md/);

    // --check is read-only and still reports drift cleanly
    const chk = applyDesignCover(root, { check: true, now });
    expect(chk.status).toBe('add');
    expect(chk.exitCode).toBe(1);

    // Write without permit throws and leaves DESIGN.md untouched
    expect(() => applyDesignCover(root, { now })).toThrow(/DESIGN\.md/);
    expect(readFileSync(join(root, 'DESIGN.md'), 'utf8')).toBe('# Design\n\nOriginal.\n');

    // Permit for a different file does NOT unlock DESIGN.md
    openGate(
      root,
      'demo',
      {
        name: 'permit-product',
        type: 'approve',
        title: 'Edit PRODUCT.md',
        why: 'Update product doc',
        permit: { target: 'PRODUCT.md', change: 'edit' },
      },
      NOW,
    );
    submitAnswers(root, 'demo', 'permit-product', { decision: 'approve' }, NOW);
    expect(designCoverWallRefusal(root, new Date(now.getTime() + 60_000))).not.toBeNull();

    // Permit for DESIGN.md unlocks it within PERMIT_MINUTES
    openGate(
      root,
      'demo',
      {
        name: 'permit-design',
        type: 'approve',
        title: 'Sync DESIGN.md cover',
        why: 'Sync cover block',
        permit: { target: 'DESIGN.md', change: 'sync cover' },
      },
      NOW,
    );
    submitAnswers(root, 'demo', 'permit-design', { decision: 'approve' }, NOW);
    expect(designCoverWallRefusal(root, new Date(now.getTime() + 60_000))).toBeNull();
    // Expired permit (31 min later) is refused again
    expect(designCoverWallRefusal(root, new Date(now.getTime() + 31 * 60_000))).not.toBeNull();

    const applied = applyDesignCover(root, { now: new Date(now.getTime() + 60_000) });
    expect(applied.exitCode).toBe(0);
    expect(readFileSync(join(root, 'DESIGN.md'), 'utf8')).toContain(DESIGN_COVER_START);

    // Once present, running again without a valid permit (expired window) succeeds with zero write
    const noop = applyDesignCover(root, { now: new Date(now.getTime() + 45 * 60_000) });
    expect(noop.status).toBe('present');
    expect(noop.exitCode).toBe(0);
  });

  it('also walls DESIGN.md when configured via protect[] and unlocks when paused or finished', () => {
    const root = tempDir('nexus-cover-protect-');
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n', 'utf8');
    mkdirSync(join(root, '.nexus'), { recursive: true });
    writeFileSync(join(root, '.nexus', 'config.json'), JSON.stringify({ protect: ['DESIGN.md'] }), 'utf8');
    createBuild(root, { name: 'demo', branch: 'build/demo', now: NOW });

    const now = new Date(NOW);
    expect(designCoverWallRefusal(root, now)).not.toBeNull();

    // Pause build via approved pause gate -> wall lowers
    openGate(root, 'demo', { name: 'pause-demo-1', type: 'approve', title: 'Pause', why: 'Break' }, NOW);
    submitAnswers(root, 'demo', 'pause-demo-1', { decision: 'approve' }, NOW);
    pauseBuild(root, 'demo', 'pause-demo-1', NOW);
    expect(designCoverWallRefusal(root, now)).toBeNull();

    // Finish build in another repo -> wall lowers
    const root2 = tempDir('nexus-cover-finished-');
    writeFileSync(join(root2, 'DESIGN.md'), '# Design\n', 'utf8');
    mkdirSync(join(root2, '.nexus'), { recursive: true });
    writeFileSync(join(root2, '.nexus', 'config.json'), JSON.stringify({ staticRules: ['DESIGN.md'] }), 'utf8');
    createBuild(root2, { name: 'demo', phase: 'phase-1', branch: 'build/demo', now: NOW });
    finishPhase(root2, 'demo', 'phase-1');
    expect(designCoverWallRefusal(root2, now)).toBeNull();
  });

  it('allows write during an active build when DESIGN.md is neither in staticRules nor protect', () => {
    const root = tempDir('nexus-cover-unwalled-');
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n', 'utf8');
    createBuild(root, { name: 'demo', branch: 'build/demo', now: NOW });
    expect(designCoverWallRefusal(root, new Date(NOW))).toBeNull();
    expect(applyDesignCover(root, { now: new Date(NOW) }).exitCode).toBe(0);
  });

  it('refuses DESIGN.md symlink escaping outside the repository', () => {
    const root = tempDir('nexus-cover-escape-');
    const outside = tempDir('nexus-cover-escape-out-');
    const target = join(outside, 'DESIGN.md');
    writeFileSync(target, '# Outside\n', 'utf8');
    let linked = false;
    try {
      symlinkSync(target, join(root, 'DESIGN.md'), 'file');
      linked = true;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code !== 'EPERM' && code !== 'EACCES') throw e;
    }
    if (linked) {
      expect(() => applyDesignCover(root)).toThrow(/symbolic link; not followed|outside the repository/);
      expect(readFileSync(target, 'utf8')).toBe('# Outside\n');
    }
  });

  it('refuses in-repo symlink DESIGN.md -> CLAUDE.md during an active build (wall bypass prevention)', () => {
    const root = tempDir('nexus-cover-inrepo-sym-');
    const claudeFile = join(root, 'CLAUDE.md');
    writeFileSync(claudeFile, '# Standing rules\n', 'utf8');
    createBuild(root, { name: 'demo', branch: 'build/demo', now: NOW });

    let linked = false;
    try {
      symlinkSync(claudeFile, join(root, 'DESIGN.md'), 'file');
      linked = true;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code !== 'EPERM' && code !== 'EACCES') throw e;
    }
    if (linked) {
      expect(() => applyDesignCover(root, { now: new Date(NOW) })).toThrow(/DESIGN\.md: symbolic link; not followed/);
      expect(readFileSync(claudeFile, 'utf8')).toBe('# Standing rules\n');
    }

    // Junction symlink at DESIGN.md works even on unprivileged Windows and exercises the same lstatSync guard.
    const rootJunction = tempDir('nexus-cover-junction-');
    const targetDir = join(rootJunction, 'other');
    mkdirSync(targetDir, { recursive: true });
    symlinkSync(targetDir, join(rootJunction, 'DESIGN.md'), 'junction');
    expect(() => applyDesignCover(rootJunction, { now: new Date(NOW) })).toThrow(/DESIGN\.md: symbolic link; not followed/);
  });

  it('enforces DEFAULT_TARGETS in designCoverWallRefusal (defense-in-depth)', () => {
    const root = tempDir('nexus-cover-default-targets-');
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n', 'utf8');
    writeFileSync(join(root, 'CLAUDE.md'), '# Rules\n', 'utf8');
    createBuild(root, { name: 'demo', branch: 'build/demo', now: NOW });
    const now = new Date(NOW);

    // Even when DESIGN.md is unwalled, a resolved target matching DEFAULT_TARGETS (CLAUDE.md) is refused.
    expect(designCoverWallRefusal(root, now)).toBeNull();
    expect(designCoverWallRefusal(root, now, { target: join(root, 'CLAUDE.md') })).toMatch(/demo/);
    // Non-rules default targets (gate answers) are also refused even with no staticRules/protect config.
    expect(
      designCoverWallRefusal(root, now, { target: join(root, '.build', 'demo', 'gates', 'scope.answers.json') }),
    ).toMatch(/demo/);
  });

  it('fails closed during an active build on unreadable/malformed/invalid .nexus/config.json while allowing benign config warnings', () => {
    const now = new Date(NOW);

    // 1. Malformed JSON in .nexus/config.json -> fails closed
    const badJsonRoot = tempDir('nexus-cover-badjson-');
    writeFileSync(join(badJsonRoot, 'DESIGN.md'), '# Design\n', 'utf8');
    mkdirSync(join(badJsonRoot, '.nexus'), { recursive: true });
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), '{not valid json', 'utf8');
    createBuild(badJsonRoot, { name: 'demo', branch: 'build/demo', now: NOW });
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/\.nexus\/config\.json/);
    expect(() => applyDesignCover(badJsonRoot, { now })).toThrow(/\.nexus\/config\.json/);
    expect(readFileSync(join(badJsonRoot, 'DESIGN.md'), 'utf8')).toBe('# Design\n');

    // 2. Non-object JSON ([]) -> fails closed
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), '[]', 'utf8');
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/JSON object/);

    // 3. Invalid staticRules (non-array or glob pattern) -> fails closed
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), JSON.stringify({ staticRules: 'DESIGN.md' }), 'utf8');
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/staticRules/);
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), JSON.stringify({ staticRules: ['*.md'] }), 'utf8');
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/staticRules/);

    // 4. Invalid protect (non-array or .. entry) -> fails closed
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), JSON.stringify({ protect: 'DESIGN.md' }), 'utf8');
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/protect/);
    writeFileSync(join(badJsonRoot, '.nexus', 'config.json'), JSON.stringify({ protect: ['../DESIGN.md'] }), 'utf8');
    expect(designCoverWallRefusal(badJsonRoot, now)).toMatch(/protect/);

    // 5. .nexus junction pointing outside the repository -> fails closed
    const outsideNexus = tempDir('nexus-cover-outside-nexus-');
    writeFileSync(join(outsideNexus, 'config.json'), JSON.stringify({ staticRules: [] }), 'utf8');
    const escapedRoot = tempDir('nexus-cover-escaped-nexus-');
    writeFileSync(join(escapedRoot, 'DESIGN.md'), '# Design\n', 'utf8');
    symlinkSync(outsideNexus, join(escapedRoot, '.nexus'), 'junction');
    createBuild(escapedRoot, { name: 'demo', branch: 'build/demo', now: NOW });
    expect(designCoverWallRefusal(escapedRoot, now)).toMatch(/outside the repository/);

    // 6. Benign warnings (unknown key + invalid designCanon) still honour normal staticRules
    const benignRoot = tempDir('nexus-cover-benign-');
    writeFileSync(join(benignRoot, 'DESIGN.md'), '# Design\n', 'utf8');
    mkdirSync(join(benignRoot, '.nexus'), { recursive: true });
    writeFileSync(
      join(benignRoot, '.nexus', 'config.json'),
      JSON.stringify({
        unknownKey: true,
        designCanon: { kit: '../outside.html' },
        staticRules: ['PRODUCT.md'],
      }),
      'utf8',
    );
    createBuild(benignRoot, { name: 'demo', branch: 'build/demo', now: NOW });
    expect(designCoverWallRefusal(benignRoot, now)).toBeNull();

    writeFileSync(
      join(benignRoot, '.nexus', 'config.json'),
      JSON.stringify({
        unknownKey: true,
        designCanon: { kit: '../outside.html' },
        staticRules: ['DESIGN.md'],
      }),
      'utf8',
    );
    expect(designCoverWallRefusal(benignRoot, now)).toMatch(/protected by the build wall/);
  });
});

describe('CLI: nexus design cover', () => {
  it('supports nexus design cover [root] [--check] and refuses unknown subcommands', async () => {
    const root = tempDir('nexus-cover-cli-');
    seedFullCanon(root);
    writeFileSync(join(root, 'DESIGN.md'), '# Design\n\nBody.\n', 'utf8');

    const badSub = makeIo(root);
    expect(await main(['design', 'bogus'], badSub.value)).toBe(1);
    expect(badSub.err.join(' ')).toContain('nexus design cover [root] [--check]');

    const check1 = makeIo(root);
    expect(await main(['design', 'cover', '--check'], check1.value)).toBe(1);
    expect(check1.out.join(' ')).toContain('would add');

    const run1 = makeIo(root);
    expect(await main(['design', 'cover', root], run1.value)).toBe(0);
    expect(run1.out.join(' ')).toContain('Updated DESIGN.md cover block');

    const check2 = makeIo(root);
    expect(await main(['design', 'cover', '--check'], check2.value)).toBe(0);
    expect(check2.out.join(' ')).toContain('up to date');
  });

  it('exits 1 with stderr message on missing DESIGN.md, marker conflict, or build wall refusal', async () => {
    const missingRoot = tempDir('nexus-cover-cli-miss-');
    const missIo = makeIo(missingRoot);
    expect(await main(['design', 'cover', missingRoot], missIo.value)).toBe(1);
    expect(missIo.err.join(' ')).toContain('DESIGN.md does not exist');

    const conflictRoot = tempDir('nexus-cover-cli-conflict-');
    writeFileSync(join(conflictRoot, 'DESIGN.md'), `# Design\n${DESIGN_COVER_START}\n`, 'utf8');
    const confIo = makeIo(conflictRoot);
    expect(await main(['design', 'cover', conflictRoot], confIo.value)).toBe(1);
    expect(confIo.err.join(' ')).toContain('malformed');

    const walledRoot = tempDir('nexus-cover-cli-wall-');
    writeFileSync(join(walledRoot, 'DESIGN.md'), '# Design\n', 'utf8');
    mkdirSync(join(walledRoot, '.nexus'), { recursive: true });
    writeFileSync(join(walledRoot, '.nexus', 'config.json'), JSON.stringify({ staticRules: ['DESIGN.md'] }), 'utf8');
    createBuild(walledRoot, { name: 'demo', branch: 'build/demo', now: NOW });
    const wallIo = makeIo(walledRoot);
    expect(await main(['design', 'cover', walledRoot], wallIo.value)).toBe(1);
    expect(wallIo.err.join(' ')).toContain('DESIGN.md');
  });
});
