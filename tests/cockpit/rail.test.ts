import { describe, it, expect } from 'vitest';
import { readSnapshot } from '../../core/snapshot.ts';
import type { DesignStudy } from '../../core/types.ts';
import { designRailItems, lastWrite, railItems } from '../../cockpit/src/lib/rail.ts';
import { exampleRepo } from '../helpers.ts';

describe('rail', () => {
  const s = readSnapshot(exampleRepo(), 'relay-rebuild');
  const item = (c: string) => {
    const found = railItems(s).find((i) => i.category === c);
    if (!found) throw new Error(`no rail item ${c}`);
    return found;
  };
  it('lists the six sections in order without Concepts', () => {
    expect(railItems(s).map((i) => i.label)).toEqual(['Gate', 'Plan', 'Phases', 'Logs', 'Documents', 'Guidance']);
    expect(railItems(s).find((i) => i.label === 'Concepts')).toBeUndefined();
  });
  it('shows no planned phases yet, then counts them, one cell each, without reading which have run', () => {
    expect(item('phases')).toMatchObject({ count: '—', needs: false, cells: [] });
    const started = s.build?.phases?.[0]?.name ?? 'replay';
    const phases = [{ name: started, description: 'Started.' }, { name: 'later-phase', description: 'Not yet.' }];
    expect(railItems({ ...s, phases }).find((i) => i.category === 'phases')).toMatchObject({ count: '2', needs: false, cells: ['on', 'on'] });
  });
  it('counts open gates in red', () => {
    expect(item('gate')).toMatchObject({ count: '2', needs: true, cells: ['need', 'need', 'on'] });
  });
  it('shows no plan yet', () => {
    expect(item('plan')).toMatchObject({ count: '—', needs: false, cells: [] });
  });
  it('counts open questions and open issues without red', () => {
    expect(item('logs')).toMatchObject({ count: '3', needs: false });
  });
  it('flags a document attached to an open gate', () => {
    expect(item('documents')).toMatchObject({ count: '1', needs: true });
    expect(item('documents').cells).toContain('need');
  });
  it('finds the most recent write', () => {
    expect(lastWrite(s)).not.toBeNull();
  });
});

describe('designRailItems', () => {
  const s = readSnapshot(exampleRepo(), 'relay-rebuild');
  const study: DesignStudy = {
    slug: 'card-study',
    files: [
      { path: 'a.html', modified: '2026-10-05T10:00:00Z' },
      { path: 'b.html', modified: '2026-10-05T10:00:00Z' },
    ],
    updated: '2026-10-05T10:00:00Z',
  };

  it('emits This build (open rounds in red, Chosen, conditional Loose pages) and Standalone groups', () => {
    const open = s.gates.find((g) => g.name === 'look');
    if (!open) throw new Error('no look gate');
    const chosenGate = {
      ...open,
      name: 'palette-1',
      request: { ...open.request, name: 'palette-1', topic: 'palette', title: 'Palette' },
      answers: { gate: 'palette-1', submitted: '2026-10-02T19:00:00Z', choice: 'quiet-board' },
    };
    const withAll = {
      ...s,
      gates: [...s.gates, chosenGate],
      files: {
        ...s.files,
        concepts: [...s.files.concepts, { path: 'concepts/scratch.html', size: 10, modified: '2026-10-02T19:00:00Z' }],
      },
    };
    const items = designRailItems([study], withAll);
    expect(items).toEqual([
      {
        category: 'design',
        sub: '~round',
        params: { round: 'look' },
        group: 'This build',
        label: open.request.title,
        count: String(open.request.options?.length ?? 0),
        needs: true,
        cells: (open.request.options ?? []).map(() => 'need'),
      },
      {
        category: 'design',
        sub: '~chosen',
        group: 'This build',
        label: 'Chosen',
        count: '1',
        needs: false,
        cells: ['on'],
      },
      {
        category: 'design',
        sub: '~loose',
        group: 'This build',
        label: 'Loose pages',
        count: '1',
        needs: false,
        cells: ['on'],
      },
      {
        category: 'design',
        sub: 'card-study',
        group: 'Standalone',
        label: 'card-study',
        count: '2',
        needs: false,
        cells: ['on', 'on'],
      },
      { category: 'guidance', label: 'Guidance', count: '', needs: false, cells: [] },
    ]);
  });

  it('omits This build when the build has 0 open rounds, 0 chosen topics, and 0 loose pages', () => {
    const emptyBuild = {
      ...s,
      gates: s.gates.filter((g) => g.request.type !== 'concept-pick'),
      files: { ...s.files, concepts: [] },
    };
    const items = designRailItems([study], emptyBuild);
    expect(items.some((i) => i.group === 'This build')).toBe(false);
    expect(items.map((i) => i.label)).toEqual(['card-study', 'Guidance']);
  });

  it('omits This build when snapshot is null and emits Studies · 0 when both groups are empty', () => {
    const items = designRailItems([], null);
    expect(items).toEqual([
      { category: 'design', label: 'Studies', count: '0', needs: false, cells: [] },
      { category: 'guidance', label: 'Guidance', count: '', needs: false, cells: [] },
    ]);
  });

  it('omits Studies · 0 when This build has items and standalone is empty', () => {
    const items = designRailItems([], s);
    expect(items.some((i) => i.label === 'Studies')).toBe(false);
    expect(items.some((i) => i.group === 'This build' && i.sub === '~round' && i.needs)).toBe(true);
    expect(items.at(-1)?.category).toBe('guidance');
  });

  it('marks an open round in red even if a second round in the same topic is settled', () => {
    const open = s.gates.find((g) => g.name === 'look');
    if (!open) throw new Error('no look gate');
    const later = {
      ...open,
      name: 'look-2',
      request: { ...open.request, name: 'look-2', topic: 'look', opened: '2026-10-02T13:00:00-06:00' },
      answers: { gate: 'look-2', submitted: '2026-10-02T19:30:00Z', choice: 'quiet-board' },
    };
    const items = designRailItems([], { ...s, gates: [...s.gates, later] });
    expect(items.find((i) => i.sub === '~round')).toMatchObject({ needs: true, params: { round: 'look' } });
    expect(items.find((i) => i.sub === '~chosen')).toMatchObject({ needs: false, count: '1' });
  });

  it('sets graphite countLabel with pin count when study.unresolvedPins > 0 and omits it otherwise', () => {
    const withPins = designRailItems([{ ...study, unresolvedPins: 3 }], null);
    const studyItem = withPins.find((i) => i.sub === 'card-study');
    expect(studyItem).toMatchObject({
      count: '2',
      countLabel: '2 · 3p',
      countTitle: '2 pages, 3 open pins',
      needs: false,
      cells: ['on', 'on'],
    });

    const zeroPins = designRailItems([{ ...study, unresolvedPins: 0 }], null).find((i) => i.sub === 'card-study');
    expect(zeroPins?.count).toBe('2');
    expect(zeroPins?.countLabel).toBeUndefined();
    expect(zeroPins?.countTitle).toBeUndefined();

    const noPins = designRailItems([study], null).find((i) => i.sub === 'card-study');
    expect(noPins?.countLabel).toBeUndefined();
    expect(noPins?.countTitle).toBeUndefined();
  });
});
