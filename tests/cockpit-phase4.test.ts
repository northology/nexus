import { describe, expect, it } from 'vitest';
import { groupRows, isGroupedMarkList, rowActionSpec } from '../cockpit/src/lib/gates.ts';
import { groupMaintainRows, isTargetedByReview } from '../cockpit/src/lib/reviews.ts';
import type { GateItem, ReviewState } from '../core/types.ts';
import type { InventoryItem } from '../core/governance/types.ts';

describe('cockpit grouped decommission and maintain helpers', () => {
  it('groups rows in canonical Decommission order and defaults ungrouped rows to guardrail', () => {
    const items: GateItem[] = [
      { name: 'q-one', text: 'Apply queue', group: 'repo-change' },
      { name: 'c-one', text: 'Close issue', group: 'close-issue', refBuild: 'old-build' },
      { name: 'g-one', text: 'Promote rule' },
      { name: 'r-one', text: 'Retire rule', group: 'retire-guardrail' },
      { name: 's-one', text: 'Supersede dec', group: 'supersede-decision' },
    ];
    expect(isGroupedMarkList(items)).toBe(true);
    expect(groupRows(items).map((s) => s.group)).toEqual([
      'guardrail',
      'retire-guardrail',
      'close-issue',
      'supersede-decision',
      'repo-change',
    ]);
  });

  it('disables bare A/D/X/K shortcuts on closure, retire-guardrail, and repo-change groups while keeping A/D on guardrail', () => {
    expect(rowActionSpec({ name: 'g', text: 'g', group: 'guardrail' }).keys).toEqual({ accepted: 'A', revise: 'R', declined: 'D' });
    expect(rowActionSpec({ name: 'q', text: 'q', group: 'repo-change' }).keys).toEqual({ accepted: null, revise: 'R', declined: null });
    expect(rowActionSpec({ name: 'r', text: 'r', group: 'retire-guardrail' }).keys).toEqual({ accepted: null, revise: 'R', declined: null });
    expect(rowActionSpec({ name: 'c', text: 'c', group: 'close-issue' }).keys).toEqual({ accepted: null, revise: 'R', declined: null });
    expect(rowActionSpec({ name: 's', text: 's', group: 'supersede-decision' }).keys).toEqual({ accepted: null, revise: 'R', declined: null });
    // Existing guardrails-gate retire row keeps X/R/K.
    expect(rowActionSpec({ name: 'legacy', text: 'legacy', retire: true }).keys).toEqual({ accepted: 'X', revise: 'R', declined: 'K' });
  });

  it('groups maintain rows by lens and detects targeted items by target location', () => {
    const items: GateItem[] = [
      { name: 'm1', text: 'Add note', lens: 'graph', action: 'add-note', target: 'docs/dev/a.md' },
      { name: 'm2', text: 'Close issue', lens: 'issues', action: 'close-issue', target: 'docs/governance/issues.json#b:slug' },
    ];
    expect(groupMaintainRows(items).map((g) => g.lens)).toEqual(['issues', 'graph']);
    const review: ReviewState = {
      request: { name: 'maintain-1', type: 'maintain', title: 'Maintain', why: 'Sweep', opened: '2026-12-20T00:00:00Z', items },
      answers: null,
      opened: '2026-12-20T00:00:00Z',
      read: null,
    };
    const targeted: InventoryItem = {
      id: 'aaaaaaaaaaaa',
      kind: 'issue',
      title: 'Old issue',
      location: 'docs/governance/issues.json#b:slug',
      scope: 'on-demand',
      record: 'recorded',
      size: 10,
      changed: '2026-12-20T00:00:00Z',
    };
    const other: InventoryItem = { ...targeted, id: 'bbbbbbbbbbbb', location: 'docs/governance/issues.json#b:other' };
    expect(isTargetedByReview(review, targeted)).toBe(true);
    expect(isTargetedByReview(review, other)).toBe(false);
  });
});
