import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInit, runObsidianInstall } from '../core/init/run.ts';
import { mirrorFetcher } from '../core/init/obsidian.ts';
import { EMPTY_ANSWERS } from '../core/init/answers.ts';
import { tempDir, treeHash } from './helpers.ts';
import { FAKE, testStandard } from './init-helpers.ts';

const run = (root: string, s: { standard: string; mirror: string }, more: { fetcher?: null; check?: boolean; withObsidianPlugins?: boolean } = {}) =>
  runInit(root, {
    standard: s.standard,
    answers: EMPTY_ANSWERS,
    fetcher: more.fetcher === null ? null : mirrorFetcher(s.mirror),
    check: more.check ?? false,
    ...(more.withObsidianPlugins !== undefined ? { withObsidianPlugins: more.withObsidianPlugins } : {}),
  });
const offline = async (): Promise<Uint8Array> => {
  throw new Error('no network expected');
};

describe('runInit', () => {
  it('defaults to Obsidian base/ only with zero network calls and no plugin configs', async () => {
    const s = testStandard();
    const root = tempDir('nexus-run-');
    const r = await runInit(root, { standard: s.standard, answers: EMPTY_ANSWERS, fetcher: offline, check: false });
    expect(r).toMatchObject({ written: true, downloads: null });
    expect(JSON.parse(readFileSync(join(root, 'docs/.obsidian/community-plugins.json'), 'utf8'))).toEqual([]);
    expect(JSON.parse(readFileSync(join(root, 'docs/.obsidian/appearance.json'), 'utf8'))['cssTheme']).toBe('');
    expect(existsSync(join(root, 'docs/.obsidian/plugins'))).toBe(false);
  });
  it('downloads the pinned files and layers pack/ when withObsidianPlugins is true', async () => {
    const s = testStandard();
    const root = tempDir('nexus-run-');
    const r = await run(root, s, { withObsidianPlugins: true });
    expect(r).toMatchObject({ written: true, downloads: 4 });
    expect(readFileSync(join(root, 'docs/.obsidian/plugins/alpha/main.js'), 'utf8')).toBe(FAKE.plugin['main.js']);
    expect(existsSync(join(root, 'docs/.obsidian/themes/Plain/theme.css'))).toBe(true);
    expect(JSON.parse(readFileSync(join(root, 'docs/.obsidian/appearance.json'), 'utf8'))['cssTheme']).toBe('Baseline');
    expect(existsSync(join(root, 'docs/.obsidian/plugins/hearth/data.json'))).toBe(true);
  });
  it('writes nothing when one download of many fails, and names it', async () => {
    const s = testStandard();
    rmSync(join(s.mirror, 'raw.githubusercontent.com'), { recursive: true });
    const root = tempDir('nexus-run-');
    const before = treeHash(root);
    const r = await run(root, s, { withObsidianPlugins: true });
    expect(r).toMatchObject({ written: false, unreachable: true });
    expect(r.plan.problems).toEqual([expect.stringMatching(/theme\.css couldn't be downloaded/), expect.stringMatching(/manifest\.json couldn't be downloaded/)]);
    expect(treeHash(root)).toBe(before);
  });
  it('checks the target before reaching the network', async () => {
    const s = testStandard();
    const blocked = tempDir('nexus-run-');
    await run(blocked, s, { withObsidianPlugins: true });
    const again = await runInit(blocked, { standard: s.standard, answers: EMPTY_ANSWERS, fetcher: offline, check: false, withObsidianPlugins: true });
    expect(again.plan.problems).toEqual(['docs/_meta/ already exists: this repo is already set up (init runs once per repo)']);
  });
  it('stops a second run with nothing changed', async () => {
    const s = testStandard();
    const root = tempDir('nexus-run-');
    await run(root, s, { withObsidianPlugins: true });
    const before = treeHash(root);
    const r = await run(root, s, { withObsidianPlugins: true });
    expect(r.written).toBe(false);
    expect(treeHash(root)).toBe(before);
  });
  it('--check writes nothing and counts the downloads', async () => {
    const s = testStandard();
    const root = tempDir('nexus-run-');
    const before = treeHash(root);
    expect(await run(root, s, { check: true, withObsidianPlugins: true })).toMatchObject({ written: false, downloads: 4 });
    expect(treeHash(root)).toBe(before);
  });
  it('--no-plugins writes everything but the downloads, without reading the pinned list', async () => {
    const s = testStandard();
    rmSync(join(s.standard, 'obsidian', 'plugins.json'));
    const root = tempDir('nexus-run-');
    expect(await run(root, s, { fetcher: null })).toMatchObject({ written: true, downloads: null });
    expect(existsSync(join(root, 'docs/.obsidian/plugins/alpha'))).toBe(false);
  });
});

describe('runObsidianInstall', () => {
  it('upgrades a base/ vault to pack/ (settings, plugin configs and downloads), preserving user-edited appearance.json', async () => {
    const s = testStandard();
    const clean = tempDir('nexus-run-');
    await runInit(clean, { standard: s.standard, answers: EMPTY_ANSWERS, fetcher: null, check: false });
    const res = await runObsidianInstall(clean, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false });
    expect(res).toMatchObject({ written: true, problems: [] });
    expect(JSON.parse(readFileSync(join(clean, 'docs/.obsidian/appearance.json'), 'utf8'))['cssTheme']).toBe('Baseline');
    expect((JSON.parse(readFileSync(join(clean, 'docs/.obsidian/community-plugins.json'), 'utf8')) as string[]).length).toBe(14);
    expect(existsSync(join(clean, 'docs/.obsidian/plugins/hearth/data.json'))).toBe(true);

    const edited = tempDir('nexus-run-');
    await runInit(edited, { standard: s.standard, answers: EMPTY_ANSWERS, fetcher: null, check: false });
    const customAppearance = JSON.stringify({ cssTheme: 'MyTheme', baseFontSize: 18 }, null, 2) + '\n';
    writeFileSync(join(edited, 'docs/.obsidian/appearance.json'), customAppearance);
    const resEdited = await runObsidianInstall(edited, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false });
    expect(resEdited).toMatchObject({ written: true, problems: [] });
    expect(readFileSync(join(edited, 'docs/.obsidian/appearance.json'), 'utf8')).toBe(customAppearance);
    expect((JSON.parse(readFileSync(join(edited, 'docs/.obsidian/community-plugins.json'), 'utf8')) as string[]).length).toBe(14);
    expect(existsSync(join(edited, 'docs/.obsidian/plugins/hearth/data.json'))).toBe(true);
  });
  it('fills in the plugins after --no-plugins, ending where a full run does', async () => {
    const s = testStandard();
    const full = tempDir('nexus-run-');
    await run(full, s, { withObsidianPlugins: true });
    const later = tempDir('nexus-run-');
    await run(later, s, { fetcher: null });
    expect(await runObsidianInstall(later, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false })).toMatchObject({ written: true, missing: expect.arrayContaining(['docs/.obsidian/plugins/alpha/main.js']) });
    for (const f of ['docs/.obsidian/plugins/alpha/main.js', 'docs/.obsidian/themes/Plain/theme.css']) {
      expect(readFileSync(join(later, f), 'utf8')).toBe(readFileSync(join(full, f), 'utf8'));
    }
  });
  it('leaves files with the pinned hash alone and refuses one with other content', async () => {
    const s = testStandard();
    const root = tempDir('nexus-run-');
    await run(root, s, { withObsidianPlugins: true });
    expect(await runObsidianInstall(root, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false })).toMatchObject({ written: false, missing: [], problems: [] });
    writeFileSync(join(root, 'docs/.obsidian/plugins/alpha/main.js'), 'mine');
    expect((await runObsidianInstall(root, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false })).problems).toEqual([
      "docs/.obsidian/plugins/alpha/main.js is there with other content; nexus won't replace it",
    ]);
  });
  it('reports planned pack config upgrades during --check without writing', async () => {
    const s = testStandard();
    const clean = tempDir('nexus-run-');
    await runInit(clean, { standard: s.standard, answers: EMPTY_ANSWERS, fetcher: null, check: false });
    const dry = await runObsidianInstall(clean, { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: true });
    expect(dry).toMatchObject({ written: false, problems: [] });
    expect(dry.missing.length).toBeGreaterThan(0);
    expect(dry.packUpgrades.length).toBeGreaterThan(0);
    expect(dry.packUpgrades).toContain('docs/.obsidian/appearance.json');
    expect(existsSync(join(clean, 'docs/.obsidian/plugins/hearth/data.json'))).toBe(false);
  });
  it('refuses a folder that is not a vault', async () => {
    const s = testStandard();
    expect((await runObsidianInstall(tempDir(), { standard: s.standard, fetcher: mirrorFetcher(s.mirror), check: false })).problems).toEqual([
      'docs/_meta/classes/ not found: run nexus init first',
    ]);
  });
});
