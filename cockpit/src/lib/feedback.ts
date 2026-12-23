import type { DesignCanon, DesignPin, DesignPinKind, DesignStudy } from '../../../core/types.ts';
import type { MarkKind } from './marks.ts';

export const PIN_KIND_META: Record<DesignPinKind, { glyph: string; label: string; mark: MarkKind }> = {
  keep: { glyph: '+', label: 'Keep', mark: 'solid' },
  tweak: { glyph: '~', label: 'Tweak', mark: 'half' },
  fix: { glyph: '!', label: 'Fix', mark: 'dashed' },
  question: { glyph: '?', label: 'Question', mark: 'dashed' },
};

export interface BridgeTelemetryInfo {
  fontFamily: string;
  fontSize: string;
  bg: string;
  bgHex: string | null;
}

export interface BridgeRuntimeError {
  kind: 'js' | 'resource' | 'rejection' | 'console' | 'overflow';
  message: string;
  source?: string | undefined;
  line?: number | undefined;
  col?: number | undefined;
}

export interface PinCoords {
  xPct: number;
  yPct: number;
  scrollY?: number;
  docH?: number;
}

export interface ComposerAnchor {
  leftPct: number;
  topPct: number;
  flipX: boolean;
  flipY: boolean;
}

export interface ComposerPosition {
  left?: string;
  right?: string;
  top?: string;
  bottom?: string;
  maxHeight?: string;
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100 || 0;
}

/** Anchors the inline draft pin composer inside overlay bounds, flipping inward past 50% so edge pins never clip. */
export function clampComposerAnchor(xPct: number, yPct: number): ComposerAnchor {
  const safeX = Number.isFinite(xPct) ? clampPct(xPct) : 0;
  const safeY = Number.isFinite(yPct) ? clampPct(yPct) : 0;
  const leftPct = roundTwo(safeX);
  const topPct = roundTwo(safeY);
  return {
    leftPct,
    topPct,
    flipX: leftPct > 50,
    flipY: topPct > 50,
  };
}

/**
 * Computes clamped absolute CSS offsets for `.pin-composer` inside `.pin-overlay` so edge and midpoint pins never
 * clip horizontally or vertically (including shorter 400–450px frames) and fall back to `8px` from the edge on
 * sub-276px frames. `maxHeight` is the room left on the pin's side, so a note dragged taller scrolls inside the composer.
 */
export function composerPositionStyle(xPct: number, yPct: number): ComposerPosition {
  const anchor = clampComposerAnchor(xPct, yPct);
  const style: ComposerPosition = {};
  if (anchor.flipX) {
    const pct = roundTwo(100 - anchor.leftPct);
    style.right = `max(8px, min(calc(${pct}% - 10px), calc(100% - 272px)))`;
  } else {
    style.left = `max(8px, min(calc(${anchor.leftPct}% - 10px), calc(100% - 272px)))`;
  }
  if (anchor.flipY) {
    const pct = roundTwo(100 - anchor.topPct);
    const bottom = `min(max(8px, calc(${pct}% + 14px)), max(8px, calc(100% - 260px)))`;
    style.bottom = bottom;
    style.maxHeight = `calc(100% - 8px - ${bottom})`;
  } else {
    const top = `min(max(8px, calc(${anchor.topPct}% + 14px)), max(8px, calc(100% - 260px)))`;
    style.top = top;
    style.maxHeight = `calc(100% - 8px - ${top})`;
  }
  return style;
}

/** Extracts the unquoted primary font family name from a computed `font-family` string. */
export function primaryFontName(fontFamily: string): string {
  const first = fontFamily.split(',')[0] ?? '';
  return first.trim().replace(/^["']|["']$/g, '').trim();
}

/** Computes clamped percentage coordinates rounded to two decimals, adding scroll telemetry when finite. */
export function computePinCoords(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  scrollY?: number,
  docH?: number,
): PinCoords {
  const xPct = rect.width > 0 ? roundTwo(clampPct(((clientX - rect.left) / rect.width) * 100)) : 0;
  const yPct = rect.height > 0 ? roundTwo(clampPct(((clientY - rect.top) / rect.height) * 100)) : 0;
  const coords: PinCoords = { xPct, yPct };
  if (typeof scrollY === 'number' && Number.isFinite(scrollY)) {
    coords.scrollY = Math.max(0, Math.round(scrollY)) || 0;
  }
  if (typeof docH === 'number' && Number.isFinite(docH)) {
    coords.docH = Math.max(0, Math.round(docH)) || 0;
  }
  return coords;
}

/** Positions a pin vertically at unscaled overlay pixels, scroll-anchoring when bridged with `scrollY`. */
export function pinRenderTop(pin: DesignPin, liveScrollY: number, scale: number, bridgeReady: boolean): string {
  if (!bridgeReady || pin.scrollY === undefined) return `${pin.yPct}%`;
  const delta = roundTwo((liveScrollY - pin.scrollY) * scale);
  if (delta < 0) return `calc(${pin.yPct}% + ${Math.abs(delta)}px)`;
  return `calc(${pin.yPct}% - ${delta}px)`;
}

/** Filters pins for one frame: matches `page`, hides resolved pins unless selected, and honours `themeFilter`. */
export function pinsForFrame(
  pins: readonly DesignPin[],
  page: string,
  opts: { selectedPinId?: string | null; themeFilter?: 'light' | 'dark' | null },
): DesignPin[] {
  return pins.filter((pin) => {
    if (pin.page !== page) return false;
    if (pin.resolved === true && pin.id !== opts.selectedPinId) return false;
    if (opts.themeFilter && pin.theme !== opts.themeFilter) return false;
    return true;
  });
}

function formatPinLine(pin: DesignPin, index: number): string {
  const meta = PIN_KIND_META[pin.kind];
  const anchor = pin.scrollY !== undefined ? `y=${pin.scrollY}` : 'viewport-locked';
  return [
    `${index + 1}. **[${meta.glyph} ${meta.label}]** \`${pin.page}\` · ${pin.viewport} · ${pin.theme} (${pin.xPct}%, ${pin.yPct}%, ${anchor})`,
    `   ${pin.note}`,
  ].join('\n');
}

/** Formats unresolved visual pins as clean neutral Markdown ready to paste to the agent. */
export function formatFeedbackPrompt(opts: {
  title: string;
  target: string;
  isRound: boolean;
  pins: readonly DesignPin[];
}): string {
  const open = opts.pins.filter((p) => p.resolved !== true);
  if (open.length === 0) return '';
  const noun = open.length === 1 ? 'pin' : 'pins';
  const lines = [
    `# Design feedback — ${opts.title}`,
    `Source: ${opts.target} (${open.length} unresolved ${noun})`,
    '',
    ...open.map((pin, i) => formatPinLine(pin, i)),
    '',
    opts.isRound
      ? 'Review these visual pins attached to the concept-pick gate answers before applying changes.'
      : 'Address each pin, then report what changed so the user can resolve or clear them in Design Studio.',
  ];
  return lines.join('\n');
}

/** Formats a clipboard-only Markdown direction brief for `/nexus:plan` without mutating any file on disk. */
export function formatStageDirection(opts: {
  study: DesignStudy;
  page: string;
  viewport: string;
  theme: 'light' | 'dark';
  pins: readonly DesignPin[];
  canon: DesignCanon;
}): string {
  const { study, page, viewport, theme, pins, canon } = opts;
  const open = pins.filter((p) => p.resolved !== true);
  const resolvedCount = pins.length - open.length;
  const canonDocs: string[] = [];
  if (canon.design) canonDocs.push(canon.design.name);
  if (canon.product) canonDocs.push(canon.product.name);
  if (study.briefs?.length) canonDocs.push(`${study.briefs.length} study ${study.briefs.length === 1 ? 'brief' : 'briefs'}`);
  if (canon.references?.length) canonDocs.push(`${canon.references.length} ${canon.references.length === 1 ? 'reference' : 'references'}`);

  const lines = [
    `# Direction — ${study.title ?? study.slug}`,
    '',
    `- **Study:** \`.scratch/design/${study.slug}/\``,
    `- **Active view:** \`${page}\` @ ${viewport} (${theme})`,
  ];
  if (study.track) lines.push(`- **Track:** ${study.track}`);
  if (canonDocs.length > 0) lines.push(`- **Canon:** ${canonDocs.join(' · ')}`);
  if (resolvedCount > 0) lines.push(`- **Resolved pins:** ${resolvedCount} resolved`);

  lines.push('', '## Open pins', '');
  if (open.length === 0) {
    lines.push('None recorded yet.');
  } else {
    lines.push(...open.map((pin, i) => formatPinLine(pin, i)));
  }

  lines.push('', 'Paste into `/nexus:plan` to plan implementation against these study decisions and constraints.');
  return lines.join('\n');
}

/** Formats captured bridge runtime errors as neutral Markdown for the agent. */
export function formatRuntimeErrorsPrompt(page: string, errors: readonly BridgeRuntimeError[]): string {
  if (errors.length === 0) return '';
  const lines = [`Runtime errors captured in \`${page}\` (${errors.length}):`, ''];
  for (const err of errors) {
    let loc = '';
    if (err.source) {
      const suffix = err.line !== undefined ? `:${err.line}${err.col !== undefined ? `:${err.col}` : ''}` : '';
      loc = ` (${err.source}${suffix})`;
    }
    lines.push(`- \`[${err.kind}]\` ${err.message}${loc}`);
  }
  return lines.join('\n');
}
