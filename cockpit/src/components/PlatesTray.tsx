import { useEffect, useRef, useState } from 'react';
import type { DesignPlate, DesignPlateBg } from '../../../core/types.ts';
import type { Client, FileUrlOptions } from '../api/client.ts';
import { formatBytes } from '../lib/studio.ts';

export interface PlatesTrayProps {
  slug?: string | undefined;
  plates: readonly DesignPlate[];
  client: Client;
  urlFor?: ((platePath: string, opts?: FileUrlOptions) => string) | undefined;
  copyPathFor?: ((platePath: string) => string) | undefined;
  heading?: string | undefined;
  compact?: boolean | undefined;
}

type PlateBgMode = 'auto' | DesignPlateBg;

const BG_MODES: readonly { id: PlateBgMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'check', label: 'Check' },
];

const COPY_STATUS_MS = 1800;

/**
 * Separated plates & textures tray with global `Auto | Light | Dark | Check` backdrop toggle,
 * tiled texture preview, dimensions, byte size, provenance, repo-relative `Copy path`, and untouched `Open raw ↗`.
 * Shared between Beat 3 study stages and the read-only Canon `Plates` tab.
 */
export function PlatesTray({ slug, plates, client, urlFor, copyPathFor, heading, compact }: PlatesTrayProps) {
  const [bgMode, setBgMode] = useState<PlateBgMode>('auto');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  if (plates.length === 0) return null;

  const resolveUrl = urlFor ?? ((platePath: string, opts?: FileUrlOptions) => client.designFileUrl(slug ?? '', platePath, opts));
  const resolveCopyPath = copyPathFor ?? ((platePath: string) => `.scratch/design/${slug ?? ''}/${platePath}`);
  const titleText = heading ?? 'Separated plates & textures';
  const ariaLabel = heading ?? 'Separated plates and textures';

  const copyPlatePath = async (platePath: string) => {
    const repoRel = resolveCopyPath(platePath);
    try {
      await navigator.clipboard.writeText(repoRel);
      setCopiedPath(platePath);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCopiedPath((cur) => (cur === platePath ? null : cur));
        timerRef.current = null;
      }, COPY_STATUS_MS);
    } catch {
      // Clipboard unavailable in restricted contexts; leave UI quiet without throwing.
    }
  };

  return (
    <section className="plates-tray" data-compact={compact ? 'true' : undefined} aria-label={ariaLabel}>
      <div className="plates-head">
        <div className="plates-title">
          <h2>{titleText}</h2>
          <span className="plates-count mono">({plates.length})</span>
        </div>
        <div className="cmodes" role="group" aria-label="Plate preview background">
          {BG_MODES.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={bgMode === opt.id}
              onClick={() => setBgMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="plates-grid">
        {plates.map((plate) => {
          const rawUrl = resolveUrl(plate.path);
          const modifiedTs = plate.modified ? Date.parse(plate.modified) : Number.NaN;
          const previewUrl = Number.isFinite(modifiedTs)
            ? resolveUrl(plate.path, { v: modifiedTs })
            : rawUrl;
          const effectiveBg: DesignPlateBg =
            bgMode === 'auto' ? (plate.bgHint ?? (plate.kind === 'cutout' ? 'check' : 'light')) : bgMode;
          const title = plate.label ?? plate.path;
          const dims = plate.width && plate.height ? `${plate.width}×${plate.height}` : null;
          const spec = [dims, formatBytes(plate.bytes), plate.kind].filter(Boolean).join(' · ');
          const copied = copiedPath === plate.path;

          return (
            <article key={plate.path} className="plate-card">
              <div className="plate-preview" data-bg={effectiveBg}>
                {plate.kind === 'texture' ? (
                  <div
                    className="plate-texture-tile"
                    style={{ backgroundImage: `url("${previewUrl}")` }}
                    role="img"
                    aria-label={title}
                  />
                ) : (
                  <img className="plate-img" src={previewUrl} alt={title} loading="lazy" />
                )}
              </div>
              <div className="plate-meta">
                <div className="plate-heading">
                  <span className="plate-label">{title}</span>
                  {plate.label && plate.label !== plate.path && (
                    <span className="plate-path mono">{plate.path}</span>
                  )}
                </div>
                <span className="plate-spec mono">{spec}</span>
                {plate.provenance && <p className="plate-provenance">{plate.provenance}</p>}
                <div className="plate-actions">
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => void copyPlatePath(plate.path)}
                  >
                    {copied ? 'Copied' : 'Copy path'}
                  </button>
                  <a
                    className="btn ghost small"
                    href={rawUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open raw ↗
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
