import { describe, it, expect } from 'vitest';
import {
  STUDIO_SHORTCUT_ROWS,
  isEditableTarget,
  resolveStudioShortcut,
  type StudioShortcutContext,
} from '../../cockpit/src/lib/shortcuts.ts';

function ctx(overrides: Partial<StudioShortcutContext> = {}): StudioShortcutContext {
  return {
    itemCount: 4,
    mode: 'single',
    pinnable: true,
    readOnly: false,
    hasCanon: true,
    legendOpen: false,
    hasDraftPin: false,
    pinMode: false,
    full: false,
    ...overrides,
  };
}

function key(
  k: string,
  opts: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; target: EventTarget | null }> = {},
) {
  return {
    key: k,
    ctrlKey: opts.ctrlKey ?? false,
    metaKey: opts.metaKey ?? false,
    altKey: opts.altKey ?? false,
    target: opts.target ?? null,
  };
}

describe('STUDIO_SHORTCUT_ROWS', () => {
  it('documents all studio shortcut keys without conflicting with [ rail toggle', () => {
    const keys = STUDIO_SHORTCUT_ROWS.map((r) => r.key);
    expect(keys).toEqual(['1–9', 'S', 'W', 'M', 'O', 'L', 'T', 'P', 'G', 'V', 'C', 'F', '?', 'Esc']);
    expect(STUDIO_SHORTCUT_ROWS.find((r) => r.key === 'O')?.description).toBe('Contact sheet grid (2+ items)');
    expect(keys).not.toContain('[');
  });
});

describe('isEditableTarget', () => {
  it('recognizes INPUT, TEXTAREA, SELECT, and contentEditable elements', () => {
    expect(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'DIV',
        isContentEditable: false,
        getAttribute: (k: string) => (k === 'contenteditable' ? 'true' : null),
      } as unknown as EventTarget),
    ).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });

  it('lets the nearest contenteditable decide, in any letter case', () => {
    const el = (value: string | null, parentElement: unknown = null) => ({ tagName: 'SPAN', getAttribute: () => value, parentElement }) as unknown as EventTarget;
    const host = el('TRUE');
    expect(isEditableTarget(host)).toBe(true);
    expect(isEditableTarget(el('Plaintext-Only'))).toBe(true);
    expect(isEditableTarget(el(null, el(null, host)))).toBe(true);
    // A part of an editable region that opts out, such as a button in a toolbar, is not typing space.
    expect(isEditableTarget(el('false', host))).toBe(false);
    expect(isEditableTarget(el(null, el('False', host)))).toBe(false);
  });
});

describe('resolveStudioShortcut', () => {
  it('maps digits 1-9 to 0-based item indices within range', () => {
    expect(resolveStudioShortcut(key('1'), ctx({ itemCount: 9 }))).toEqual({ type: 'select-item', index: 0 });
    expect(resolveStudioShortcut(key('4'), ctx({ itemCount: 4 }))).toEqual({ type: 'select-item', index: 3 });
    expect(resolveStudioShortcut(key('9'), ctx({ itemCount: 9 }))).toEqual({ type: 'select-item', index: 8 });
    expect(resolveStudioShortcut(key('5'), ctx({ itemCount: 4 }))).toBeNull();
    expect(resolveStudioShortcut(key('0'), ctx({ itemCount: 4 }))).toBeNull();
  });

  it('maps all studio action keys case-insensitively', () => {
    expect(resolveStudioShortcut(key('s'), ctx())).toEqual({ type: 'mode', mode: 'side' });
    expect(resolveStudioShortcut(key('S'), ctx())).toEqual({ type: 'mode', mode: 'side' });
    expect(resolveStudioShortcut(key('w'), ctx())).toEqual({ type: 'mode', mode: 'swipe' });
    expect(resolveStudioShortcut(key('W'), ctx())).toEqual({ type: 'mode', mode: 'swipe' });
    expect(resolveStudioShortcut(key('m'), ctx())).toEqual({ type: 'mode', mode: 'matrix' });
    expect(resolveStudioShortcut(key('M'), ctx())).toEqual({ type: 'mode', mode: 'matrix' });
    expect(resolveStudioShortcut(key('o'), ctx())).toEqual({ type: 'mode', mode: 'sheet' });
    expect(resolveStudioShortcut(key('O'), ctx())).toEqual({ type: 'mode', mode: 'sheet' });
    expect(resolveStudioShortcut(key('l'), ctx())).toEqual({ type: 'mode', mode: 'light-dark' });
    expect(resolveStudioShortcut(key('L'), ctx())).toEqual({ type: 'mode', mode: 'light-dark' });
    expect(resolveStudioShortcut(key('t'), ctx())).toEqual({ type: 'cycle-theme' });
    expect(resolveStudioShortcut(key('T'), ctx())).toEqual({ type: 'cycle-theme' });
    expect(resolveStudioShortcut(key('p'), ctx())).toEqual({ type: 'toggle-pin' });
    expect(resolveStudioShortcut(key('P'), ctx())).toEqual({ type: 'toggle-pin' });
    expect(resolveStudioShortcut(key('g'), ctx())).toEqual({ type: 'cycle-grid' });
    expect(resolveStudioShortcut(key('G'), ctx())).toEqual({ type: 'cycle-grid' });
    expect(resolveStudioShortcut(key('v'), ctx())).toEqual({ type: 'cycle-cvd' });
    expect(resolveStudioShortcut(key('V'), ctx())).toEqual({ type: 'cycle-cvd' });
    expect(resolveStudioShortcut(key('c'), ctx())).toEqual({ type: 'toggle-canon' });
    expect(resolveStudioShortcut(key('C'), ctx())).toEqual({ type: 'toggle-canon' });
    expect(resolveStudioShortcut(key('f'), ctx())).toEqual({ type: 'toggle-full' });
    expect(resolveStudioShortcut(key('F'), ctx())).toEqual({ type: 'toggle-full' });
    expect(resolveStudioShortcut(key('?'), ctx())).toEqual({ type: 'toggle-legend' });
  });

  it('ignores editable targets, modifier combos, and [ rail toggle', () => {
    const input = { tagName: 'INPUT' } as unknown as EventTarget;
    const textarea = { tagName: 'TEXTAREA' } as unknown as EventTarget;
    const select = { tagName: 'SELECT' } as unknown as EventTarget;
    const editable = { tagName: 'DIV', isContentEditable: true } as unknown as EventTarget;
    for (const target of [input, textarea, select, editable]) {
      expect(resolveStudioShortcut(key('p', { target }), ctx())).toBeNull();
      expect(resolveStudioShortcut(key('Escape', { target }), ctx({ full: true }))).toBeNull();
    }
    expect(resolveStudioShortcut(key('s', { ctrlKey: true }), ctx())).toBeNull();
    expect(resolveStudioShortcut(key('f', { metaKey: true }), ctx())).toBeNull();
    expect(resolveStudioShortcut(key('g', { altKey: true }), ctx())).toBeNull();
    expect(resolveStudioShortcut(key('['), ctx())).toBeNull();
  });

  it('enforces context guards for s/w/o, isImage, p, c, and modal legend', () => {
    expect(resolveStudioShortcut(key('s'), ctx({ itemCount: 1 }))).toBeNull();
    expect(resolveStudioShortcut(key('w'), ctx({ itemCount: 1 }))).toBeNull();
    expect(resolveStudioShortcut(key('o'), ctx({ itemCount: 1 }))).toBeNull();
    expect(resolveStudioShortcut(key('m'), ctx({ isImage: true }))).toBeNull();
    expect(resolveStudioShortcut(key('l'), ctx({ isImage: true }))).toBeNull();
    expect(resolveStudioShortcut(key('t'), ctx({ isImage: true }))).toBeNull();
    expect(resolveStudioShortcut(key('o'), ctx({ isImage: true, itemCount: 2 }))).toEqual({ type: 'mode', mode: 'sheet' });
    expect(resolveStudioShortcut(key('p'), ctx({ pinnable: false }))).toBeNull();
    expect(resolveStudioShortcut(key('p'), ctx({ readOnly: true }))).toBeNull();
    expect(resolveStudioShortcut(key('p'), ctx({ mode: 'swipe' }))).toBeNull();
    expect(resolveStudioShortcut(key('p'), ctx({ mode: 'matrix' }))).toBeNull();
    expect(resolveStudioShortcut(key('p'), ctx({ mode: 'sheet' }))).toBeNull();
    expect(resolveStudioShortcut(key('c'), ctx({ hasCanon: false }))).toBeNull();
    expect(resolveStudioShortcut(key('s'), ctx({ legendOpen: true }))).toBeNull();
    expect(resolveStudioShortcut(key('?'), ctx({ legendOpen: true }))).toEqual({ type: 'toggle-legend' });
  });

  it('applies layered Escape precedence: legend -> draft-pin -> pin-mode -> full -> compare -> null', () => {
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: true, hasDraftPin: true, pinMode: true, full: true, mode: 'side' }),
      ),
    ).toEqual({ type: 'close-legend' });
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: false, hasDraftPin: true, pinMode: true, full: true, mode: 'side' }),
      ),
    ).toEqual({ type: 'cancel-draft' });
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: false, hasDraftPin: false, pinMode: true, full: true, mode: 'side' }),
      ),
    ).toEqual({ type: 'exit-pin' });
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: false, hasDraftPin: false, pinMode: false, full: true, mode: 'side' }),
      ),
    ).toEqual({ type: 'exit-full' });
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: false, hasDraftPin: false, pinMode: false, full: false, mode: 'side' }),
      ),
    ).toEqual({ type: 'exit-compare' });
    expect(
      resolveStudioShortcut(
        key('Escape'),
        ctx({ legendOpen: false, hasDraftPin: false, pinMode: false, full: false, mode: 'single' }),
      ),
    ).toBeNull();
  });
});
