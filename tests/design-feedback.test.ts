import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  FEEDBACK_FILE,
  MAX_PINS_PER_STUDY,
  feedbackPath,
  findDesignRoot,
  listPendingDesignFeedback,
  readDesignFeedback,
  writeDesignFeedback,
} from '../core/design-feedback.ts';
import { validate } from '../core/schemas.ts';
import { LATER, NOW, tempDir } from './helpers.ts';

function makeStudy(root: string, slug: string): string {
  const dir = join(root, '.scratch', 'design', slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'a.html'), '<h1>Option A</h1>');
  return dir;
}

describe('design-feedback core', () => {
  it('returns an empty default when feedback.json is absent', () => {
    const root = tempDir();
    makeStudy(root, 'grid-study');
    expect(readDesignFeedback(root, 'grid-study')).toEqual({
      version: 1,
      updated: '1970-01-01T00:00:00Z',
      pins: [],
    });
    expect(feedbackPath(root, 'grid-study')).toBe(join(root, '.scratch', 'design', 'grid-study', FEEDBACK_FILE));
  });

  it('writes validated feedback.json, generates p-<8hex> ids, rounds coords, preserves fields, and deletes on empty', () => {
    const root = tempDir();
    const studyDir = makeStudy(root, 'card-study');
    const saved = writeDesignFeedback(
      root,
      'card-study',
      [
        {
          page: ' a.html ',
          viewport: ' 1440 ',
          theme: 'light',
          xPct: 33.336,
          yPct: 66.664,
          scrollY: 412.6,
          docH: 1800.4,
          kind: 'fix',
          note: ' Tighten header spacing ',
          resolved: false,
        },
        {
          id: 'p-1234abcd',
          page: 'a.html',
          viewport: '375',
          theme: 'dark',
          xPct: 12.5,
          yPct: 88.1,
          kind: 'keep',
          note: 'Good rhythm',
          created: NOW,
          resolved: true,
        },
      ],
      LATER,
    );

    expect(saved.version).toBe(1);
    expect(saved.updated).toBe(LATER);
    expect(saved.pins).toHaveLength(2);
    const first = saved.pins[0]!;
    expect(first.id).toMatch(/^p-[0-9a-f]{8}$/);
    expect(first).toMatchObject({
      page: 'a.html',
      viewport: '1440',
      theme: 'light',
      xPct: 33.34,
      yPct: 66.66,
      scrollY: 413,
      docH: 1800,
      kind: 'fix',
      note: 'Tighten header spacing',
      created: LATER,
    });
    expect('resolved' in first).toBe(false);
    expect(saved.pins[1]).toEqual({
      id: 'p-1234abcd',
      page: 'a.html',
      viewport: '375',
      theme: 'dark',
      xPct: 12.5,
      yPct: 88.1,
      kind: 'keep',
      note: 'Good rhythm',
      created: NOW,
      resolved: true,
    });

    const file = join(studyDir, FEEDBACK_FILE);
    expect(existsSync(file)).toBe(true);
    const onDisk = JSON.parse(readFileSync(file, 'utf8'));
    expect(onDisk).toEqual(saved);
    expect(validate('design-feedback', onDisk)).toEqual([]);
    expect(readDesignFeedback(root, 'card-study')).toEqual(saved);

    const cleared = writeDesignFeedback(root, 'card-study', [], LATER);
    expect(cleared).toEqual({ version: 1, updated: LATER, pins: [] });
    expect(existsSync(file)).toBe(false);
  });

  it('rejects malformed input and enforces MAX_PINS_PER_STUDY', () => {
    const root = tempDir();
    makeStudy(root, 'limit-study');
    expect(() => writeDesignFeedback(root, 'limit-study', 'not-an-array', NOW)).toThrow(/array/);
    expect(() =>
      writeDesignFeedback(
        root,
        'limit-study',
        [{ page: 'a.html', viewport: 'fit', theme: 'light', xPct: 120, yPct: 10, kind: 'fix', note: 'bad x' }],
        NOW,
      ),
    ).toThrow(/invalid/);
    const tooMany = Array.from({ length: MAX_PINS_PER_STUDY + 1 }, (_, i) => ({
      page: 'a.html',
      viewport: 'fit',
      theme: 'light' as const,
      xPct: 10,
      yPct: 10,
      kind: 'tweak' as const,
      note: `Pin ${i + 1}`,
    }));
    expect(() => writeDesignFeedback(root, 'limit-study', tooMany, NOW)).toThrow(/invalid/);
  });

  it('returns 404 for unknown slug and 403 when slug dir or feedback.json is a symlink escaping the study directory', (ctx) => {
    const root = tempDir();
    const outside = tempDir();
    makeStudy(root, 'real-study');

    expect(() => readDesignFeedback(root, 'missing-study')).toThrow(expect.objectContaining({ status: 404 }));
    expect(() => writeDesignFeedback(root, 'missing-study', [], NOW)).toThrow(expect.objectContaining({ status: 404 }));

    const outsideSlug = join(outside, 'escape-study');
    mkdirSync(outsideSlug, { recursive: true });
    writeFileSync(join(outsideSlug, FEEDBACK_FILE), JSON.stringify({ version: 1, updated: NOW, pins: [] }));
    const outsideFile = join(outside, 'secret.json');
    writeFileSync(outsideFile, JSON.stringify({ version: 1, updated: NOW, pins: [] }));

    try {
      symlinkSync(outsideSlug, join(root, '.scratch', 'design', 'escape-slug'), 'junction');
      symlinkSync(outsideFile, join(root, '.scratch', 'design', 'real-study', FEEDBACK_FILE), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') return ctx.skip();
      throw e;
    }

    expect(() => readDesignFeedback(root, 'escape-slug')).toThrow(expect.objectContaining({ status: 403 }));
    expect(() => writeDesignFeedback(root, 'escape-slug', [], NOW)).toThrow(expect.objectContaining({ status: 403 }));
    expect(() => readDesignFeedback(root, 'real-study')).toThrow(expect.objectContaining({ status: 403 }));
    expect(() => writeDesignFeedback(root, 'real-study', [], NOW)).toThrow(expect.objectContaining({ status: 403 }));
  });

  it('findDesignRoot locates the nearest ancestor holding .scratch/design and returns null otherwise', () => {
    const empty = tempDir();
    expect(findDesignRoot(empty)).toBeNull();

    const root = tempDir();
    makeStudy(root, 'nested-study');
    const deep = join(root, 'src', 'components');
    mkdirSync(deep, { recursive: true });
    expect(findDesignRoot(deep)).toBe(root);
  });

  it('listPendingDesignFeedback returns sorted unresolved studies, skips resolved/symlinks/corrupt JSON without throwing', () => {
    const root = tempDir();
    const outside = tempDir();
    makeStudy(root, 'zeta-study');
    makeStudy(root, 'alpha-study');
    makeStudy(root, 'resolved-only');
    makeStudy(root, 'corrupt-study');
    const symStudyDir = makeStudy(root, 'symlink-file');

    writeDesignFeedback(
      root,
      'zeta-study',
      [{ page: 'a.html', viewport: 'fit', theme: 'light', xPct: 50, yPct: 50, kind: 'question', note: 'Why bold?' }],
      NOW,
    );
    writeDesignFeedback(
      root,
      'alpha-study',
      [
        { page: 'a.html', viewport: '1440', theme: 'light', xPct: 20, yPct: 30, kind: 'fix', note: 'Fix 1' },
        { page: 'a.html', viewport: '375', theme: 'dark', xPct: 40, yPct: 60, kind: 'tweak', note: 'Tweak 2' },
        { page: 'a.html', viewport: 'fit', theme: 'light', xPct: 10, yPct: 10, kind: 'keep', note: 'Done', resolved: true },
      ],
      NOW,
    );
    writeDesignFeedback(
      root,
      'resolved-only',
      [{ page: 'a.html', viewport: 'fit', theme: 'light', xPct: 10, yPct: 10, kind: 'keep', note: 'All good', resolved: true }],
      NOW,
    );
    writeFileSync(join(root, '.scratch', 'design', 'corrupt-study', FEEDBACK_FILE), '{ broken');

    const outsidePayload = JSON.stringify({
      version: 1,
      updated: NOW,
      pins: [
        {
          id: 'p-deadbeef',
          page: 'a.html',
          viewport: 'fit',
          theme: 'light',
          xPct: 10,
          yPct: 10,
          kind: 'fix',
          note: 'Outside',
          created: NOW,
        },
      ],
    });
    const outsideDir = join(outside, 'outside-slug');
    mkdirSync(outsideDir, { recursive: true });
    writeFileSync(join(outsideDir, FEEDBACK_FILE), outsidePayload);
    const outsideFile = join(outside, 'outside-feedback.json');
    writeFileSync(outsideFile, outsidePayload);

    try {
      symlinkSync(outsideDir, join(root, '.scratch', 'design', 'linked-slug'), 'junction');
      symlinkSync(outsideFile, join(symStudyDir, FEEDBACK_FILE), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EPERM') throw e;
    }

    expect(listPendingDesignFeedback(root)).toEqual([
      {
        slug: 'alpha-study',
        unresolvedCount: 2,
        totalCount: 3,
        file: '.scratch/design/alpha-study/feedback.json',
      },
      {
        slug: 'zeta-study',
        unresolvedCount: 1,
        totalCount: 1,
        file: '.scratch/design/zeta-study/feedback.json',
      },
    ]);
  });
});
