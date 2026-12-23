import type { StudioStageMode } from './studio.ts';

export interface StudioShortcutRow {
  key: string;
  description: string;
}

export const STUDIO_SHORTCUT_ROWS: readonly StudioShortcutRow[] = [
  { key: '1–9', description: 'Select option or page by position' },
  { key: 'S', description: 'Side by side compare (2+ items)' },
  { key: 'W', description: 'Swipe compare (2+ items)' },
  { key: 'M', description: 'Responsive matrix (1440 / 960 / 375)' },
  { key: 'O', description: 'Contact sheet grid (2+ items)' },
  { key: 'L', description: 'Light × Dark split' },
  { key: 'T', description: 'Cycle study theme (Auto / Light / Dark)' },
  { key: 'P', description: 'Toggle Pin mode (when editable)' },
  { key: 'G', description: 'Cycle alignment grid overlay' },
  { key: 'V', description: 'Cycle colour-vision simulation' },
  { key: 'C', description: 'Toggle Canon & Token pane' },
  { key: 'F', description: 'Toggle Full view' },
  { key: '?', description: 'Toggle this shortcut legend' },
  { key: 'Esc', description: 'Close legend, draft pin, Pin mode, Full view, or compare' },
];

export interface StudioShortcutContext {
  itemCount: number;
  mode: StudioStageMode;
  pinnable: boolean;
  readOnly: boolean;
  hasCanon: boolean;
  legendOpen: boolean;
  hasDraftPin: boolean;
  pinMode: boolean;
  full: boolean;
  isImage?: boolean | undefined;
}

export type StudioShortcutAction =
  | { type: 'select-item'; index: number }
  | { type: 'mode'; mode: StudioStageMode }
  | { type: 'cycle-theme' }
  | { type: 'toggle-pin' }
  | { type: 'cycle-grid' }
  | { type: 'cycle-cvd' }
  | { type: 'toggle-canon' }
  | { type: 'toggle-full' }
  | { type: 'toggle-legend' }
  | { type: 'close-legend' }
  | { type: 'cancel-draft' }
  | { type: 'exit-pin' }
  | { type: 'exit-full' }
  | { type: 'exit-compare' };

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface AttrNode {
  getAttribute?: (name: string) => string | null;
  parentElement?: unknown;
}

/** The nearest `contenteditable` decides, as the browser reads it: any letter case, and "false" shuts off a host above it. */
function editableByAttribute(el: AttrNode): boolean {
  for (let node: AttrNode | null = el; node; node = (node.parentElement as AttrNode | null | undefined) ?? null) {
    const value = node.getAttribute?.('contenteditable')?.toLowerCase();
    if (value === '' || value === 'true' || value === 'plaintext-only') return true;
    if (value === 'false') return false;
  }
  return false;
}

/** Returns true when keyboard events originate from a form control or contentEditable region. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: unknown;
    isContentEditable?: unknown;
    getAttribute?: (name: string) => string | null;
    parentElement?: unknown;
  };
  if (typeof el.tagName === 'string' && EDITABLE_TAGS.has(el.tagName.toUpperCase())) return true;
  if (el.isContentEditable === true) return true;
  return editableByAttribute(el);
}

/**
 * Resolves a single Design Studio keystroke into a semantic action, returning `null` for editable targets,
 * modifier-key combos, global bindings such as `[` rail toggle, or inapplicable studio states.
 */
export function resolveStudioShortcut(
  e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'target'>,
  ctx: StudioShortcutContext,
): StudioShortcutAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (isEditableTarget(e.target)) return null;

  if (e.key === '?') return { type: 'toggle-legend' };
  const k = e.key.toLowerCase();

  if (k === 'escape') {
    if (ctx.legendOpen) return { type: 'close-legend' };
    if (ctx.hasDraftPin) return { type: 'cancel-draft' };
    if (ctx.pinMode) return { type: 'exit-pin' };
    if (ctx.full) return { type: 'exit-full' };
    if (ctx.mode !== 'single') return { type: 'exit-compare' };
    return null;
  }

  if (ctx.legendOpen) return null;

  if (e.key.length === 1 && e.key >= '1' && e.key <= '9') {
    const index = Number(e.key) - 1;
    return index < ctx.itemCount ? { type: 'select-item', index } : null;
  }

  switch (k) {
    case 's':
      return ctx.itemCount >= 2 ? { type: 'mode', mode: 'side' } : null;
    case 'w':
      return ctx.itemCount >= 2 ? { type: 'mode', mode: 'swipe' } : null;
    case 'm':
      return ctx.isImage ? null : { type: 'mode', mode: 'matrix' };
    case 'o':
      return ctx.itemCount >= 2 ? { type: 'mode', mode: 'sheet' } : null;
    case 'l':
      return ctx.isImage ? null : { type: 'mode', mode: 'light-dark' };
    case 't':
      return ctx.isImage ? null : { type: 'cycle-theme' };
    case 'p':
      return ctx.pinnable && !ctx.readOnly && ctx.mode !== 'swipe' && ctx.mode !== 'matrix' && ctx.mode !== 'sheet'
        ? { type: 'toggle-pin' }
        : null;
    case 'g':
      return { type: 'cycle-grid' };
    case 'v':
      return { type: 'cycle-cvd' };
    case 'c':
      return ctx.hasCanon ? { type: 'toggle-canon' } : null;
    case 'f':
      return { type: 'toggle-full' };
    default:
      return null;
  }
}
