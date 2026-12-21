import { describe, expect, it } from 'vitest';
import type { QueueItemInput } from '../../core/types.ts';
import {
  findStaged,
  formatAgentPrompt,
  isQueueableSection,
  queueSectionFor,
  queuesEqual,
  stageItem,
  unstageItem,
} from '../../cockpit/src/lib/queue.ts';

const REVISE: QueueItemInput = {
  id: 'q-1',
  action: 'revise',
  section: 'decisions',
  targetId: 'a1b2c3d4e5f6',
  location: 'docs/governance/decisions.json#relay:keep-sqlite',
  title: 'Keep SQLite',
  note: 'Note WAL trade-off',
};

describe('cockpit Repo Change Queue helpers', () => {
  it('maps only decisions, issues, rules, and memory to queueable sections', () => {
    expect(queueSectionFor('decision')).toBe('decisions');
    expect(queueSectionFor('issue')).toBe('issues');
    expect(queueSectionFor('rule')).toBe('rules');
    expect(queueSectionFor('memory')).toBe('memory');
    expect(queueSectionFor('generated')).toBeNull();
    expect(queueSectionFor('guardrail')).toBeNull();
    expect(queueSectionFor('instructions')).toBeNull();
    expect(isQueueableSection('rules')).toBe(true);
    expect(isQueueableSection('overview')).toBe(false);
  });

  it('stages, deduplicates by targetId, appends suggestions, and unstages cleanly', () => {
    let items: QueueItemInput[] = [];
    items = stageItem(items, REVISE);
    expect(items).toHaveLength(1);
    expect(findStaged(items, 'a1b2c3d4e5f6')?.action).toBe('revise');

    // Re-staging the same targetId replaces the prior direction instead of duplicating.
    items = stageItem(items, { ...REVISE, action: 'remove', note: '' });
    expect(items).toHaveLength(1);
    expect(items[0]?.action).toBe('remove');

    // Suggestions have no targetId and append independently.
    items = stageItem(items, { id: 'q-2', action: 'suggest', section: 'rules', title: 'Keep bundles small', note: 'Under 500 KB' });
    expect(items).toHaveLength(2);

    items = unstageItem(items, 'a1b2c3d4e5f6');
    expect(items).toHaveLength(1);
    expect(items[0]?.action).toBe('suggest');
  });

  it('tracks equality for dirty-state detection and formats a concise agent prompt', () => {
    const a: QueueItemInput[] = [REVISE];
    const b: QueueItemInput[] = [{ ...REVISE }];
    expect(queuesEqual(a, b)).toBe(true);
    expect(queuesEqual(a, [{ ...REVISE, note: 'Different' }])).toBe(false);

    const prompt = formatAgentPrompt(a, '.nexus/change-queue.json', 'idle');
    expect(prompt).toContain('.nexus/change-queue.json');
    expect(prompt).toContain('[revise · decisions]');
    expect(prompt).toContain('Keep SQLite');
    expect(prompt).toContain('Note WAL trade-off');
    expect(prompt).toContain('nexus queue clear');

    const buildPrompt = formatAgentPrompt(a, '.build/relay/change-queue.json', 'build');
    expect(buildPrompt).toContain('.build/relay/change-queue.json');
    expect(buildPrompt).not.toContain('nexus queue clear');
  });
});
