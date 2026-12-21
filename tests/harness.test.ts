import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { currentHarness, HARNESSES } from '../core/harness.ts';
import { antigravityAdapter, firstOfPrompt } from '../hooks/adapters/antigravity.ts';
import { ARTIFACTS } from './helpers.ts';

describe('the harness constant', () => {
  it('defaults to claude-code from source', () => {
    expect(currentHarness()).toBe('claude-code');
  });
  it('lists the three harnesses', () => {
    expect(HARNESSES).toEqual(['claude-code', 'codex', 'antigravity']);
  });
});

describe('Antigravity two-prompt PreInvocation cadence (agy 1.6.1)', () => {
  const load = (name: string) =>
    JSON.parse(readFileSync(join(ARTIFACTS, 'tests', 'fixtures', 'harness', 'antigravity', `${name}.json`), 'utf8')) as Record<string, unknown>;

  it('injects on turn 1 invocation 0, skips tool continuations (invocation 1+), and injects again on turn 2 invocation 0', () => {
    const turn1First = load('pre-invocation-first');
    const turn1Later = load('pre-invocation-later');
    const turn2First = load('pre-invocation-second-prompt');

    expect(firstOfPrompt(turn1First)).toBe(true);
    expect(antigravityAdapter.toHookInput(turn1First)).toEqual({ cwd: 'C:/work/repo' });

    expect(firstOfPrompt(turn1Later)).toBe(false);
    expect(antigravityAdapter.toHookInput(turn1Later)).toBeNull();

    // Same conversationId, higher initialNumSteps, invocationNum reset to 0 on prompt 2
    expect(turn2First['conversationId']).toBe(turn1First['conversationId']);
    expect(Number(turn2First['initialNumSteps'])).toBeGreaterThan(Number(turn1Later['initialNumSteps']));
    expect(firstOfPrompt(turn2First)).toBe(true);
    expect(antigravityAdapter.toHookInput(turn2First)).toEqual({ cwd: 'C:/work/repo' });
  });
});
