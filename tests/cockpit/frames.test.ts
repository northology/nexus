import { describe, it, expect } from 'vitest';
import {
  BUILT_IN_PRESETS,
  CVD_MATRICES,
  CVD_MODES,
  cvdFilterId,
  cvdFilterStyle,
  frameSandbox,
  mergeViewportPresets,
  resolveViewportSpec,
} from '../../cockpit/src/lib/frames.ts';
import { clampComposerAnchor, composerPositionStyle } from '../../cockpit/src/lib/feedback.ts';

const HERE = 'http://127.0.0.1:4489/#/concepts';

describe('the sandbox for a concept frame', () => {
  it('gives a page on another origin its own origin', () => {
    expect(frameSandbox('http://127.0.0.1:50123/b/concepts/x.html', HERE)).toBe('allow-scripts allow-same-origin');
  });
  it('never gives a same-origin page allow-same-origin', () => {
    expect(frameSandbox('/api/builds/b/files/concepts/x.html', HERE)).toBe('allow-scripts');
    expect(frameSandbox('http://127.0.0.1:4489/api/builds/b/files/concepts/x.html', HERE)).toBe('allow-scripts');
  });
  // These have the opaque origin 'null', which differs from the cockpit's, but a frame of one inherits or borrows
  // the cockpit's origin: only an http(s) page on another origin may keep its own.
  it.each(['about:blank', 'about:srcdoc', 'javascript:void 0', 'data:text/html,x', 'blob:http://127.0.0.1:4489/0b1c', 'blob:http://127.0.0.1:50123/0b1c', 'file:///C:/x.html'])(
    'fails closed for %s',
    (src) => {
      expect(frameSandbox(src, HERE)).toBe('allow-scripts');
    },
  );
  it('gives an https page on another origin its own origin', () => {
    expect(frameSandbox('https://example.test/x.html', HERE)).toBe('allow-scripts allow-same-origin');
  });
});

describe('viewport preset resolution', () => {
  it('defines the built-in publication presets', () => {
    expect(BUILT_IN_PRESETS).toEqual([
      { id: '1920', label: '1920', w: 1920, h: 1080 },
      { id: '16:9', label: '16:9', w: 1200, h: 675 },
      { id: 'letter', label: 'Letter', w: 816, h: 1056 },
    ]);
  });

  it('merges custom study presets after built-ins without ID collisions', () => {
    const merged = mergeViewportPresets([
      { label: 'Letter', width: 800, height: 1000 },
      { label: '1440', width: 1440, height: 720 },
      { label: 'Fit', width: 1024, height: 768 },
      { label: '16:9', width: 1600, height: 900 },
      { label: 'Card A', width: 640, height: 480 },
      { label: 'card-a', width: 720, height: 540 },
    ]);
    expect(merged.slice(0, 3)).toEqual(BUILT_IN_PRESETS);
    const ids = merged.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('fit');
    expect(ids).not.toContain('1440');
    expect(ids).not.toContain('960');
    expect(ids).not.toContain('375');
    expect(merged.slice(3).map((p) => ({ label: p.label, w: p.w, h: p.h }))).toEqual([
      { label: 'Letter', w: 800, h: 1000 },
      { label: '1440', w: 1440, h: 720 },
      { label: 'Fit', w: 1024, h: 768 },
      { label: '16:9', w: 1600, h: 900 },
      { label: 'Card A', w: 640, h: 480 },
      { label: 'card-a', w: 720, h: 540 },
    ]);
    // Built-in list remains untouched.
    expect(BUILT_IN_PRESETS).toHaveLength(3);
  });

  it('ignores non-positive or non-finite custom preset dimensions', () => {
    const merged = mergeViewportPresets([
      { label: 'Zero', width: 0, height: 800 },
      { label: 'Neg', width: 800, height: -10 },
      { label: 'Bad', width: Number.NaN, height: 600 },
      { label: 'Good', width: 1080, height: 1080 },
    ]);
    expect(merged).toHaveLength(4);
    expect(merged[3]).toEqual({ id: 'good', label: 'Good', w: 1080, h: 1080 });
  });

  it('resolves fit, primary, built-in, custom, and object ViewportSpecs', () => {
    const custom = [{ label: 'Poster', width: 1000, height: 1400 }];
    expect(resolveViewportSpec('fit', custom)).toBe('fit');
    expect(resolveViewportSpec('1440', custom)).toEqual({ id: '1440', label: '1440', w: 1440, h: 900 });
    expect(resolveViewportSpec('960', custom)).toEqual({ id: '960', label: '960', w: 960, h: 800 });
    expect(resolveViewportSpec('375', custom)).toEqual({ id: '375', label: '375', w: 375, h: 812 });
    const obj = { id: 'custom-poster', label: 'Poster', w: 1000, h: 1400 };
    expect(resolveViewportSpec(obj, custom)).toBe(obj);
  });
});

describe('CVD filter resolution', () => {
  it('returns undefined for normal and url(#nexus-cvd-<mode>) for simulated deficiencies', () => {
    expect(CVD_MODES).toEqual(['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'greyscale']);
    expect(cvdFilterStyle('normal')).toBeUndefined();
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'greyscale'] as const) {
      expect(cvdFilterId(mode)).toBe(`nexus-cvd-${mode}`);
      expect(cvdFilterStyle(mode)).toBe(`url(#nexus-cvd-${mode})`);
    }
  });

  it('provides valid 4x5 neutral-preserving feColorMatrix definitions', () => {
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'greyscale'] as const) {
      const nums = CVD_MATRICES[mode].trim().split(/\s+/).map(Number);
      expect(nums).toHaveLength(20);
      expect(nums.every((n) => Number.isFinite(n))).toBe(true);
      // Each RGB row preserves neutral white (~1.0 sum).
      for (const row of [0, 5, 10]) {
        const sum = nums[row]! + nums[row + 1]! + nums[row + 2]!;
        expect(sum).toBeCloseTo(1, 4);
      }
      expect(nums.slice(15)).toEqual([0, 0, 0, 1, 0]);
    }
  });
});

describe('clampComposerAnchor', () => {
  it('opens down-right for pins in the top-left quadrant', () => {
    expect(clampComposerAnchor(5, 5)).toEqual({ leftPct: 5, topPct: 5, flipX: false, flipY: false });
    expect(clampComposerAnchor(50, 50)).toEqual({ leftPct: 50, topPct: 50, flipX: false, flipY: false });
  });

  it('flips inward horizontally and vertically for pins past the midpoint so edge composers never clip', () => {
    expect(clampComposerAnchor(95, 95)).toEqual({ leftPct: 95, topPct: 95, flipX: true, flipY: true });
    expect(clampComposerAnchor(80, 15)).toEqual({ leftPct: 80, topPct: 15, flipX: true, flipY: false });
    expect(clampComposerAnchor(15, 80)).toEqual({ leftPct: 15, topPct: 80, flipX: false, flipY: true });
    expect(clampComposerAnchor(51, 51)).toEqual({ leftPct: 51, topPct: 51, flipX: true, flipY: true });
  });

  it('clamps out-of-range and non-finite coordinates safely', () => {
    expect(clampComposerAnchor(120, -10)).toEqual({ leftPct: 100, topPct: 0, flipX: true, flipY: false });
    expect(clampComposerAnchor(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
      leftPct: 0,
      topPct: 0,
      flipX: false,
      flipY: false,
    });
  });

  it('rounds coordinates to two decimals', () => {
    expect(clampComposerAnchor(33.336, 77.774)).toEqual({
      leftPct: 33.34,
      topPct: 77.77,
      flipX: false,
      flipY: true,
    });
  });
});

describe('composerPositionStyle', () => {
  it('clamps top/left vertically and horizontally so midpoint pins on short frames never clip', () => {
    expect(composerPositionStyle(50, 49)).toEqual({
      left: 'max(8px, min(calc(50% - 10px), calc(100% - 272px)))',
      top: 'min(max(8px, calc(49% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(49% + 14px)), max(8px, calc(100% - 260px))))',
    });
    expect(composerPositionStyle(50, 50)).toEqual({
      left: 'max(8px, min(calc(50% - 10px), calc(100% - 272px)))',
      top: 'min(max(8px, calc(50% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(50% + 14px)), max(8px, calc(100% - 260px))))',
    });
  });

  it('clamps bottom/right symmetrically when flipped inward past the midpoint', () => {
    expect(composerPositionStyle(51, 51)).toEqual({
      right: 'max(8px, min(calc(49% - 10px), calc(100% - 272px)))',
      bottom: 'min(max(8px, calc(49% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(49% + 14px)), max(8px, calc(100% - 260px))))',
    });
    expect(composerPositionStyle(95, 95)).toEqual({
      right: 'max(8px, min(calc(5% - 10px), calc(100% - 272px)))',
      bottom: 'min(max(8px, calc(5% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(5% + 14px)), max(8px, calc(100% - 260px))))',
    });
  });

  it('guards against overflowing coordinates and floating-point subtraction noise', () => {
    expect(composerPositionStyle(120, -10)).toEqual({
      right: 'max(8px, min(calc(0% - 10px), calc(100% - 272px)))',
      top: 'min(max(8px, calc(0% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(0% + 14px)), max(8px, calc(100% - 260px))))',
    });
    expect(composerPositionStyle(51.1, 77.77)).toEqual({
      right: 'max(8px, min(calc(48.9% - 10px), calc(100% - 272px)))',
      bottom: 'min(max(8px, calc(22.23% + 14px)), max(8px, calc(100% - 260px)))',
      maxHeight: 'calc(100% - 8px - min(max(8px, calc(22.23% + 14px)), max(8px, calc(100% - 260px))))',
    });
  });
});
