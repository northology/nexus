import type { DesignViewportPreset } from '../../../core/types.ts';

/**
 * The sandbox for a concept frame. A page on another origin than the cockpit keeps that origin, so its fonts,
 * modules and data load; a page on the cockpit's own origin must stay opaque, or it could reach the cockpit.
 * Fails closed: only an http(s) page on another origin keeps its own. `about:`, `javascript:`, `data:`, `blob:` and
 * the like have the opaque origin `null`, which differs from the cockpit's, but such a frame would inherit or borrow
 * the cockpit's origin.
 */
export function frameSandbox(src: string, here: string = window.location.href): string {
  const url = new URL(src, here);
  const web = url.protocol === 'http:' || url.protocol === 'https:';
  return web && url.origin !== new URL(here).origin ? 'allow-scripts allow-same-origin' : 'allow-scripts';
}

export type CvdMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'greyscale';

export const CVD_MODES: readonly CvdMode[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'greyscale'];

export const CVD_LABELS: Record<CvdMode, string> = {
  normal: 'Normal',
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
  greyscale: 'Greyscale',
};

/**
 * Machado, Oliveira & Fernandes (2009) severity-1.0 linear-RGB matrices for dichromacy simulation,
 * plus ITU-R BT.709 luminance weights for greyscale inspection.
 */
export const CVD_MATRICES: Record<Exclude<CvdMode, 'normal'>, string> = {
  protanopia: '0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0',
  deuteranopia: '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0',
  tritanopia: '1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0',
  greyscale: '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0',
};

export function cvdFilterId(mode: Exclude<CvdMode, 'normal'>): string {
  return `nexus-cvd-${mode}`;
}

export function cvdFilterStyle(mode: CvdMode): string | undefined {
  return mode === 'normal' ? undefined : `url(#${cvdFilterId(mode)})`;
}

export type GridOverlayMode = 'off' | 'columns' | 'baseline' | 'safe';

export const GRID_OVERLAY_MODES: readonly GridOverlayMode[] = ['off', 'columns', 'baseline', 'safe'];

export const GRID_OVERLAY_LABELS: Record<GridOverlayMode, string> = {
  off: 'Off',
  columns: '12-col',
  baseline: '8px baseline',
  safe: 'Safe area',
};

export interface ResolvedViewportPreset {
  id: string;
  label: string;
  w: number;
  h: number;
}

export type ViewportSpec = ResolvedViewportPreset | 'fit';

export const PRIMARY_VIEWPORTS: readonly ResolvedViewportPreset[] = [
  { id: '1440', label: '1440', w: 1440, h: 900 },
  { id: '960', label: '960', w: 960, h: 800 },
  { id: '375', label: '375', w: 375, h: 812 },
];

export const BUILT_IN_PRESETS: readonly ResolvedViewportPreset[] = [
  { id: '1920', label: '1920', w: 1920, h: 1080 },
  { id: '16:9', label: '16:9', w: 1200, h: 675 },
  { id: 'letter', label: 'Letter', w: 816, h: 1056 },
];

export const MATRIX_VIEWPORTS: readonly ResolvedViewportPreset[] = PRIMARY_VIEWPORTS;

function slugPresetId(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9:]+/g, '-').replace(/^-+|-+$/g, '') || 'preset';
}

/**
 * Merges the built-in publication presets (`1920`, `16:9`, `Letter`) with optional custom `study.json` presets.
 * Reserves primary and built-in IDs and deduplicates colliding custom labels deterministically.
 */
export function mergeViewportPresets(custom?: readonly DesignViewportPreset[]): ResolvedViewportPreset[] {
  const result: ResolvedViewportPreset[] = BUILT_IN_PRESETS.map((p) => ({ ...p }));
  if (!custom || custom.length === 0) return result;
  const used = new Set<string>(['fit', ...PRIMARY_VIEWPORTS.map((p) => p.id), ...BUILT_IN_PRESETS.map((p) => p.id)]);
  for (const preset of custom) {
    if (!Number.isFinite(preset.width) || !Number.isFinite(preset.height) || preset.width <= 0 || preset.height <= 0) {
      continue;
    }
    const base = slugPresetId(preset.label);
    let id = base;
    if (used.has(id)) {
      id = `custom-${base}`;
      let n = 2;
      while (used.has(id)) {
        id = `custom-${base}-${n}`;
        n += 1;
      }
    }
    used.add(id);
    result.push({
      id,
      label: preset.label,
      w: Math.round(preset.width),
      h: Math.round(preset.height),
    });
  }
  return result;
}

export function resolveViewportSpec(viewport: string | ViewportSpec, custom?: readonly DesignViewportPreset[]): ViewportSpec {
  if (viewport === 'fit') return 'fit';
  if (typeof viewport === 'object') return viewport;
  return (
    PRIMARY_VIEWPORTS.find((p) => p.id === viewport) ??
    mergeViewportPresets(custom).find((p) => p.id === viewport) ??
    'fit'
  );
}

export function viewportKey(viewport: string | ViewportSpec): string {
  return typeof viewport === 'string' ? viewport : viewport.id;
}
