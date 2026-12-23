import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { readSnapshot } from '../../core/snapshot.ts';
import { COMMANDS, commandName } from '../../scripts/commands.ts';
import { firstSentence, GUIDE_PAGES, guideActor, guideEntries, guidePage, guidePlace, keepBuildInLinks, mapSize, searchEntries, splitMap, type GuidePage } from '../../cockpit/src/lib/guidance.ts';
import { railItems } from '../../cockpit/src/lib/rail.ts';
import { formatHash, parseHash } from '../../cockpit/src/lib/route.ts';
import { exampleRepo } from '../helpers.ts';

const page = (name: GuidePage) => readFileSync(new URL(`../../reference/guide/${name}.md`, import.meta.url), 'utf8');
const IDS: Record<GuidePage, string[]> = {
  overview: [...guideEntries(page('overview'), 2), ...guideEntries(page('overview'), 3)].map((e) => e.id),
  flow: guideEntries(page('flow'), 2).map((e) => e.id),
  commands: guideEntries(page('commands'), 3).map((e) => e.id),
  reference: guideEntries(page('reference'), 3).map((e) => e.id),
};

describe('Guidance', () => {
  it('routes #/guidance and its sub-pages, keeping a heading', () => {
    expect(parseHash('#/guidance')).toMatchObject({ category: 'guidance', sub: null });
    expect(parseHash('#/guidance/commands?h=phase-status')).toMatchObject({ category: 'guidance', sub: 'commands', params: { h: 'phase-status' } });
    expect(formatHash({ category: 'guidance', sub: 'commands', params: { h: 'phase-status' } })).toBe('#/guidance/commands?h=phase-status');
  });
  it('falls back to the first tab for a missing or unknown sub-page, and follows a renamed one', () => {
    expect(guidePage(null)).toBe('overview');
    expect(guidePage('flow')).toBe('flow');
    expect(guidePage('views')).toBe('reference');
    expect(guidePage('nope')).toBe('overview');
    expect(GUIDE_PAGES.map((p) => p.label)).toEqual(['Start here', 'How it works', 'Commands', 'Reference']);
  });
  it('keeps the chosen build on the guide links, so a checkout with several builds stays on its build', () => {
    const text = 'See [phase status](#/guidance/commands?h=phase-status) and [the wall](#/guidance/flow).';
    expect(keepBuildInLinks(text, 'relay-rebuild')).toBe(
      'See [phase status](#/guidance/commands?build=relay-rebuild&h=phase-status) and [the wall](#/guidance/flow?build=relay-rebuild).',
    );
    expect(keepBuildInLinks(text, null)).toBe(text);
  });
  it('sits last in the rail, never counted and never needing you', () => {
    const items = railItems(readSnapshot(exampleRepo(), 'relay-rebuild'));
    expect(items.at(-1)).toEqual({ category: 'guidance', label: 'Guidance', count: '', needs: false, cells: [] });
  });
});

describe('a guide page split at its headings', () => {
  const md = '# Page\n\nIntro.\n\n## One\n\nLead.\n\n### A\n\nText a.\n\n#### Deeper\n\n```\n### not a heading\n```\n\n### B\n\nText b.\n\n## Two\n\n### C\n\nText c.\n';
  it('gives its sections, each with everything under it', () => {
    expect(guideEntries(md, 2).map((e) => [e.id, e.title])).toEqual([['one', 'One'], ['two', 'Two']]);
    expect(guideEntries(md, 2)[0]?.text).toContain('### A');
  });
  it('gives its entries under their group, moving deeper headings up and leaving code alone', () => {
    const entries = guideEntries(md, 3);
    expect(entries.map((e) => [e.group, e.title])).toEqual([['One', 'A'], ['One', 'B'], ['Two', 'C']]);
    expect(entries[0]?.text).toBe('Text a.\n\n### Deeper\n\n```\n### not a heading\n```');
  });
  it('lists every command once, with no trace of the generated index', () => {
    const entries = guideEntries(page('commands'), 3);
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    for (const c of COMMANDS) expect(entries.map((e) => e.title)).toContain(commandName(c));
    expect(entries.filter((e) => e.text.includes('generated:commands:start') || e.text.includes('**Builds and phases:**'))).toEqual([]);
  });
});

describe('the maps', () => {
  const maps = guideEntries(page('flow'), 2).map((e) => ({ ...e, ...splitMap(e.text) }));
  it('each come with a diagram and the same story in words', () => {
    expect(maps.map((m) => [m.title, mapSize(m.code)])).toEqual([
      ['How the parts talk', '10 steps'],
      ['A phase, start to close-out', '13 steps'],
      ["A gate's round trip", '8 messages'],
      ['Concept rounds', '6 steps'],
      ['The wall', '10 steps'],
      ['Picking a phase back up', '11 steps'],
    ]);
    for (const m of maps) {
      expect(m.words, m.title).not.toContain('```');
      expect(m.words.split(/\s+/).length, m.title).toBeGreaterThan(40);
    }
  });
  it('say in plain words who acts at a step', () => {
    expect(guideActor('You: scope gate')).toBe('You decide or start this step');
    expect(guideActor('nexus: records it')).toBe('nexus does this');
    expect(guideActor('Agent: writes the spec')).toBe('The agent does this');
    expect(guideActor('Does the guard run?')).toBe('A check: the answer picks the path');
    expect(guideActor('Refused')).toBe('A step on the way');
  });
});

describe('finding something in the guide', () => {
  const entries = guideEntries(page('commands'), 3);
  it('groups everything while nothing is typed', () => {
    expect(searchEntries(entries, ' ').map((g) => g.heading).slice(0, 3)).toEqual(['In general', 'Typed in the chat', 'Builds and phases']);
  });
  it('puts names that match before entries that only mention the words', () => {
    const [named, mentions] = searchEntries(entries, 'gate apply');
    expect(named).toMatchObject({ heading: 'Name matches', entries: [{ title: 'gate apply' }] });
    expect(mentions?.heading).toBe('Mentions');
    expect(searchEntries(entries, 'zzz')).toEqual([]);
  });
  it('sums a part up in its first sentence, without its Markdown', () => {
    expect(firstSentence('`.build/<build>/` holds **everything**. More.\n\nNext.')).toBe('.build/<build>/ holds everything.');
    for (const e of guideEntries(page('overview'), 3)) expect(firstSentence(e.text).length, e.title).toBeLessThan(110);
  });
});

describe('where an address lands', () => {
  it('opens the heading on its tab, and only the tab when it is unknown or missing', () => {
    expect(guidePlace('commands', 'phase-status', IDS)).toEqual({ page: 'commands', id: 'phase-status' });
    expect(guidePlace('commands', 'nope', IDS)).toEqual({ page: 'commands', id: null });
    expect(guidePlace(null, null, IDS)).toEqual({ page: 'overview', id: null });
  });
  it('follows links saved before the tabs were reorganised', () => {
    expect(guidePlace('overview', 'glossary', IDS)).toEqual({ page: 'reference', id: 'glossary' });
    expect(guidePlace('overview', 'how-the-parts-talk', IDS)).toEqual({ page: 'flow', id: 'how-the-parts-talk' });
    expect(guidePlace('views', 'table', IDS)).toEqual({ page: 'reference', id: 'table-view' });
    expect(guidePlace('views', null, IDS)).toEqual({ page: 'reference', id: null });
  });
  it('every link inside the guide lands on a heading that exists', () => {
    for (const p of GUIDE_PAGES) {
      for (const m of page(p.key).matchAll(/\]\((#\/guidance[^)\s]*)\)/g)) {
        const route = parseHash(m[1] ?? '');
        const h = route.params['h'] ?? null;
        expect(guidePlace(route.sub, h, IDS), `${p.key}: ${m[1]}`).toEqual({ page: route.sub, id: h });
      }
    }
  });
});
