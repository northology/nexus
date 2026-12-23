/** The part of a drawing on show: its top-left corner in the drawing's own units, and how many pixels each unit takes. */
export interface PanView {
  x: number;
  y: number;
  k: number;
}
export interface Size {
  w: number;
  h: number;
}
export interface Box extends Size {
  x: number;
  y: number;
}

/** Room kept clear around a drawing shown whole: the controls sit in it. */
const MARGIN = { x: 80, y: 140 };
const FIT_MAX = 1.5;
const ZOOM_MAX = 3;
/** Reading size, a little over the text around the map. */
export const READING = 1.15;
/** The least a map may open at: its words are then still no smaller than a label. */
const LEGIBLE = 0.9;

/** The scale at which the whole drawing shows. */
export function fitScale(box: Box, pane: Size): number {
  return Math.max(0.05, Math.min((pane.w - MARGIN.x) / box.w, (pane.h - MARGIN.y) / box.h));
}

/** A view with a point of the drawing at the middle of the pane. */
export function centred(point: { x: number; y: number }, k: number, pane: Size): PanView {
  return { k, x: point.x - pane.w / k / 2, y: point.y - pane.h / k / 2 };
}

/** The whole drawing, in the middle; a small one isn't blown up past one and a half times. */
export function fitView(box: Box, pane: Size): PanView {
  return centred({ x: box.x + box.w / 2, y: box.y + box.h / 2 }, Math.min(fitScale(box, pane), FIT_MAX), pane);
}

/** Zooms by a factor, keeping the drawing still under one point of the pane (its middle, unless given). */
export function zoomed(view: PanView, factor: number, box: Box, pane: Size, at?: { x: number; y: number }): PanView {
  const least = Math.min(fitScale(box, pane), 1) * 0.8;
  const k = Math.max(least, Math.min(ZOOM_MAX, view.k * factor));
  const c = at ?? { x: pane.w / 2, y: pane.h / 2 };
  return { k, x: view.x + c.x / view.k - c.x / k, y: view.y + c.y / view.k - c.y / k };
}

/**
 * How a map opens: whole when it's legible that way, otherwise at reading size on its first step, so the chain is
 * followed from its start instead of read off a thumbnail.
 */
export function openingView(box: Box, pane: Size, first: { x: number; y: number } | null): PanView {
  if (!first || fitScale(box, pane) >= LEGIBLE) return fitView(box, pane);
  const [seen, gap] = [pane.w / READING, 40 / READING];
  // Centred on the first step, but never showing empty ground on one side while the drawing runs off the other.
  const wide = box.w + 2 * gap > seen;
  const x = wide ? Math.max(box.x - gap, Math.min(first.x - seen / 2, box.x + box.w + gap - seen)) : box.x + box.w / 2 - seen / 2;
  return { k: READING, x, y: box.y - 70 / READING };
}

/** Whether a whole step shows, a little clear of the pane's edges: pressing it then needn't move the map. */
export function stepShown(step: Box, view: PanView, pane: Size): boolean {
  const [left, top] = [(step.x - view.x) * view.k, (step.y - view.y) * view.k];
  return left >= 12 && top >= 12 && left + step.w * view.k <= pane.w - 12 && top + step.h * view.k <= pane.h - 12;
}

/** The scale to follow a chain at: the one in use, unless its words are too small to read. */
export function followScale(k: number): number {
  return k < 0.6 ? READING : k;
}

/** Keeps the middle of the pane over the drawing, so it can't be scrolled away and lost. */
export function held(view: PanView, box: Box, pane: Size): PanView {
  const along = (at: number, start: number, size: number, room: number) => Math.max(start - room / view.k / 2, Math.min(start + size - room / view.k / 2, at));
  return { k: view.k, x: along(view.x, box.x, box.w, pane.w), y: along(view.y, box.y, box.h, pane.h) };
}

/** How far apart the ground's dots are: they follow the zoom, thinned out before they'd run into a grey mesh. */
export function dotGap(k: number): number {
  let gap = 24 * k;
  while (gap < 12) gap *= 2;
  return gap;
}

/** Whether the whole drawing shows, so there's nowhere to go and nothing for a small map to say. */
export function allShown(view: PanView, box: Box, pane: Size): boolean {
  return view.x <= box.x && view.y <= box.y && view.x + pane.w / view.k >= box.x + box.w && view.y + pane.h / view.k >= box.y + box.h;
}

/** The part of the drawing on show, cut to the drawing: the frame a small map draws. Null when none of it shows. */
export function shownPart(view: PanView, box: Box, pane: Size): Box | null {
  const x = Math.max(view.x, box.x);
  const y = Math.max(view.y, box.y);
  const w = Math.min(view.x + pane.w / view.k, box.x + box.w) - x;
  const h = Math.min(view.y + pane.h / view.k, box.y + box.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
