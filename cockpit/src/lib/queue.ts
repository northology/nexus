import type { ItemKind } from '../../../core/governance/types.ts';
import type { QueueItemInput, QueueSection } from '../../../core/types.ts';
import type { RepoSection } from './repo.ts';

export const QUEUEABLE_SECTIONS: readonly QueueSection[] = ['decisions', 'issues', 'rules', 'memory'];

export function isQueueableSection(section: RepoSection): section is QueueSection {
  return (QUEUEABLE_SECTIONS as readonly string[]).includes(section);
}

export function queueSectionFor(kind: ItemKind): QueueSection | null {
  if (kind === 'decision') return 'decisions';
  if (kind === 'issue') return 'issues';
  if (kind === 'rule') return 'rules';
  if (kind === 'memory') return 'memory';
  return null;
}

export function findStaged(items: readonly QueueItemInput[], targetId: string): QueueItemInput | undefined {
  return items.find((i) => i.targetId === targetId);
}

export function stageItem(items: readonly QueueItemInput[], next: QueueItemInput): QueueItemInput[] {
  const clean: QueueItemInput = {
    ...next,
    id: next.id ?? `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: next.title.trim(),
    note: (next.note ?? '').trim(),
  };
  if (clean.targetId) {
    const idx = items.findIndex((i) => i.targetId === clean.targetId);
    if (idx >= 0) return items.map((item, k) => (k === idx ? clean : item));
  }
  return [...items, clean];
}

export function unstageItem(items: readonly QueueItemInput[], idOrTarget: string): QueueItemInput[] {
  return items.filter((i) => i.id !== idOrTarget && i.targetId !== idOrTarget);
}

export function queuesEqual(a: readonly QueueItemInput[], b: readonly QueueItemInput[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((x, i) => {
    const y = b[i];
    return (
      y !== undefined &&
      x.action === y.action &&
      x.section === y.section &&
      (x.targetId ?? '') === (y.targetId ?? '') &&
      (x.location ?? '') === (y.location ?? '') &&
      x.title.trim() === y.title.trim() &&
      (x.note ?? '').trim() === (y.note ?? '').trim()
    );
  });
}

export function formatAgentPrompt(items: readonly QueueItemInput[], file: string, mode: 'build' | 'idle'): string {
  const header = `Please handle these ${items.length} Repo Change Queue ${items.length === 1 ? 'direction' : 'directions'} saved in ${file}:`;
  const lines = items.map((i, idx) => {
    const loc = i.location ? ` (${i.location})` : '';
    const note = (i.note ?? '').trim() ? ` — ${(i.note ?? '').trim()}` : '';
    return `${idx + 1}. [${i.action} · ${i.section}] ${i.title}${loc}${note}`;
  });
  const footer =
    mode === 'idle'
      ? 'After we apply or settle them, clear the idle queue with `nexus queue clear`.'
      : 'These are saved with the active build and will fold into decommission.';
  return [header, '', ...lines, '', footer].join('\n');
}
