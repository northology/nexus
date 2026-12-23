import { describe, it, expect } from 'vitest';
import { linkEnds } from '../../cockpit/src/lib/diagram-steps.ts';
import { allShown, centred, dotGap, fitView, followScale, held, openingView, READING, shownPart, stepShown, zoomed } from '../../cockpit/src/lib/pan-zoom.ts';

const PANE = { w: 1000, h: 700 };
const box = (w: number, h: number) => ({ x: 0, y: 0, w, h });

describe('moving around a drawing', () => {
  it('shows it whole and in the middle, never blown up past one and a half times', () => {
    const v = fitView(box(2000, 500), PANE);
    expect(v.k).toBeCloseTo(0.46);
    expect(v.x + PANE.w / v.k / 2).toBeCloseTo(1000);
    expect(fitView(box(100, 50), PANE).k).toBe(1.5);
  });
  it('keeps the point under the pointer still while zooming', () => {
    const v = { x: 100, y: 50, k: 1 };
    const at = { x: 300, y: 200 };
    const z = zoomed(v, 1.25, box(2000, 2000), PANE, at);
    expect(z.k).toBe(1.25);
    expect([z.x + at.x / z.k, z.y + at.y / z.k]).toEqual([v.x + at.x, v.y + at.y]);
  });
  it('stops zooming at three times, and a little past the whole drawing', () => {
    const b = box(2000, 1000);
    expect(zoomed({ x: 0, y: 0, k: 2.9 }, 2, b, PANE).k).toBe(3);
    expect(zoomed({ x: 0, y: 0, k: 0.5 }, 0.01, b, PANE).k).toBeCloseTo(0.8 * 0.46);
    expect(fitView(box(100, 2000), PANE).k).toBeCloseTo((700 - 140) / 2000); // the controls sit in the room kept clear
  });
  it('opens a long map at reading size on its first step, and a small one whole', () => {
    const long = openingView(box(600, 3000), PANE, { x: 300, y: 40 });
    expect(long.k).toBe(READING);
    expect(stepShown({ x: 250, y: 0, w: 100, h: 80 }, long, { w: 1000, h: 300 })).toBe(true);
    // A wide one starts at its left edge when its first step is there, with no empty ground beside it.
    const wide = openingView(box(3000, 400), PANE, { x: 50, y: 40 });
    expect(wide.x).toBeCloseTo(-40 / READING);
    const small = openingView(box(300, 200), PANE, { x: 10, y: 10 });
    expect(small).toEqual(fitView(box(300, 200), PANE));
  });
  it('knows when a step is near the edge, and which part of the drawing shows', () => {
    const v = centred({ x: 500, y: 500 }, 1, PANE);
    expect(stepShown({ x: 450, y: 480, w: 100, h: 40 }, v, PANE)).toBe(true);
    expect(stepShown({ x: 950, y: 480, w: 100, h: 40 }, v, PANE)).toBe(false);
    expect(shownPart(v, box(600, 600), PANE)).toEqual({ x: 0, y: 150, w: 600, h: 450 });
    expect(allShown(fitView(box(600, 600), PANE), box(600, 600), PANE)).toBe(true);
    expect(allShown(v, box(600, 600), PANE)).toBe(false);
    expect(shownPart({ x: 5000, y: 0, k: 1 }, box(600, 600), PANE)).toBeNull();
  });
  it('keeps the middle of the pane over the drawing however far it is pushed, and leaves a view that shows it alone', () => {
    const b = box(600, 600);
    for (const far of [{ x: 9000, y: 9000, k: 1 }, { x: -9000, y: -9000, k: 1 }, { x: 9000, y: -9000, k: 0.1 }]) {
      const v = held(far, b, PANE);
      const middle = [v.x + PANE.w / v.k / 2, v.y + PANE.h / v.k / 2];
      for (const at of middle) expect([at >= -0.001, at <= 600.001]).toEqual([true, true]);
    }
    const v = centred({ x: 300, y: 300 }, 1, PANE);
    expect(held(v, b, PANE)).toEqual(v);
  });
  it('follows a chain at the scale in use, or at reading size when that is too small to read', () => {
    expect([followScale(0.8), followScale(0.14)]).toEqual([0.8, READING]);
  });
  it("never packs the ground's dots into a mesh", () => {
    expect(dotGap(1)).toBe(24);
    for (const k of [0.05, 0.14, 0.3, 0.6, 3]) expect(dotGap(k)).toBeGreaterThanOrEqual(12);
  });
});

describe('reading a link back from its id', () => {
  it('finds both ends, whatever underscores they hold', () => {
    expect(linkEnds('L_a_b_0', ['a', 'b'])).toEqual(['a', 'b']);
    expect(linkEnds('L_a_b_c_12', ['a', 'a_b', 'c'])).toEqual(['a_b', 'c']);
    expect(linkEnds('L_a_x_0', ['a', 'b'])).toBeNull();
    expect(linkEnds('flowchart-1', ['a'])).toBeNull();
  });
});
