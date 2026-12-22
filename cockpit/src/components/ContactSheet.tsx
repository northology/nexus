import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { DesignPin } from '../../../core/types.ts';
import type { StudioItem } from '../lib/studio.ts';
import { ConceptFrame } from './ConceptFrame.tsx';

export interface ContactSheetProps {
  items: readonly StudioItem[];
  selectedId: string;
  pins?: readonly DesignPin[] | undefined;
  onOpen: (id: string) => void;
  ticked?: ReadonlySet<string> | undefined;
  onTick?: ((id: string, checked: boolean) => void) | undefined;
  tickLabel?: string | undefined;
  showTicks?: boolean | undefined;
  tickDisabled?: boolean | undefined;
}

/** Maximum live HTML thumbnail iframes mounted simultaneously in the contact sheet to stay under WebGL ceilings. */
const MAX_HTML_IFRAME_THUMBS = 6;
const HTML_THUMB_WIDTH = 1280;

function SheetHtmlPreview({ src }: { src: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0.25);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setScale(el.clientWidth / HTML_THUMB_WIDTH);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <span className="sheet-card-frame-wrap" ref={boxRef}>
      <ConceptFrame src={src} className="cthumb" style={{ transform: `scale(${scale})` }} thumb />
    </span>
  );
}

/**
 * Swiss flat hairline contact sheet grid for `'sheet'` stage mode.
 * Clicking any card opens it in `'single'` mode; open-pin counts use quiet graphite (zero Signal Red);
 * tick checkboxes render as siblings outside the card button.
 */
export function ContactSheet({
  items,
  selectedId,
  pins,
  onOpen,
  ticked,
  onTick,
  tickLabel = 'Compare',
  showTicks = false,
  tickDisabled = false,
}: ContactSheetProps) {
  const openPinsByPage = useMemo(() => {
    const map = new Map<string, number>();
    if (!pins) return map;
    for (const pin of pins) {
      if (pin.resolved === true) continue;
      map.set(pin.page, (map.get(pin.page) ?? 0) + 1);
    }
    return map;
  }, [pins]);

  let htmlIframeCount = 0;

  return (
    <div className="contact-sheet" role="region" aria-label="Contact sheet">
      {items.map((item) => {
        const selected = item.id === selectedId;
        const openPinCount = openPinsByPage.get(item.path) ?? 0;
        const dims = item.width && item.height ? `${item.width}×${item.height}` : null;
        const imgSrc = item.media === 'image' || item.thumbUrl ? (item.thumbUrl ?? item.rawUrl) : null;

        let preview: React.ReactNode;
        if (imgSrc) {
          preview = <img className="sheet-card-img" src={imgSrc} alt="" loading="lazy" />;
        } else if (item.rawUrl) {
          if (htmlIframeCount < MAX_HTML_IFRAME_THUMBS) {
            htmlIframeCount += 1;
            preview = <SheetHtmlPreview src={item.rawUrl} />;
          } else {
            preview = <span className="sheet-card-placeholder mono">{item.path}</span>;
          }
        } else {
          preview = <span className="sheet-card-placeholder mono">Page missing</span>;
        }

        return (
          <article
            key={item.id}
            className="sheet-card"
            data-selected={selected ? 'true' : undefined}
            data-kept={item.kept !== undefined ? String(item.kept) : undefined}
          >
            <button
              type="button"
              className="sheet-card-btn"
              aria-pressed={selected}
              onClick={() => onOpen(item.id)}
            >
              <span className="sheet-card-preview" aria-hidden="true" inert>
                {preview}
              </span>
              <span className="sheet-card-foot">
                <span className="sheet-card-label">{item.label}</span>
                {(dims || openPinCount > 0) && (
                  <span className="sheet-card-meta mono">
                    {dims && <span>{dims}</span>}
                    {openPinCount > 0 && (
                      <span
                        className="sheet-card-pins"
                        title={`${openPinCount} open ${openPinCount === 1 ? 'pin' : 'pins'}`}
                      >
                        {openPinCount}p
                      </span>
                    )}
                  </span>
                )}
              </span>
            </button>
            {showTicks && onTick && (
              <div className="sheet-card-tick-row">
                <label className="ctick sheet-card-tick">
                  <input
                    type="checkbox"
                    checked={ticked?.has(item.id) ?? false}
                    disabled={tickDisabled}
                    onChange={(e) => onTick(item.id, e.target.checked)}
                  />
                  <span>{tickLabel}</span>
                  <span className="visually-hidden"> {item.label}</span>
                </label>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
