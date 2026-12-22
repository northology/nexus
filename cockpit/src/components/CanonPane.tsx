import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type {
  DesignCanon,
  DesignCanonKit,
  DesignPlate,
  DesignStudyBrief,
  DesignTokens,
  DesignTypeToken,
} from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import {
  buildSwatchEntries,
  canonTabsOf,
  canonTokensOf,
  canonTokenSourceOf,
  formatContrastRatio,
  formatCssVar,
  groupSwatches,
  hasCanonContent,
  parseCssLengthPx,
  wcagGradeLabel,
  type CanonTab,
  type CanonTokenSource,
  type SwatchGroup,
} from '../lib/canon.ts';
import type { Theme } from '../lib/prefs.ts';
import { isEditableTarget } from '../lib/shortcuts.ts';
import { buildContrastMatrix, contrastRatio, themeBackdrop, wcagGrade, wcagMark } from '../lib/wcag.ts';
import { Mark } from './Mark.tsx';
import { Markdown } from './Markdown.tsx';
import { PlatesTray } from './PlatesTray.tsx';
import {
  CVD_LABELS,
  CVD_MODES,
  ViewportFrame,
  cvdFilterStyle,
  type CvdMode,
  type StudyThemeMode,
  type ViewportMode,
} from './ViewportStage.tsx';

export { hasCanonContent };

export interface CanonPaneProps {
  canon: DesignCanon;
  briefs?: DesignStudyBrief[] | undefined;
  client: Client;
  theme: Theme;
}

const COPY_FEEDBACK_MS = 1400;
const TYPE_SAMPLE_MAX_PX = 36;

const TAB_LABELS: Record<CanonTab, string> = {
  tokens: 'Tokens',
  kit: 'Kit',
  plates: 'Plates',
  design: 'DESIGN.md',
  product: 'PRODUCT.md',
  brief: 'Brief',
  refs: 'Refs',
};

const KIT_THEMES: readonly StudyThemeMode[] = ['auto', 'light', 'dark'];
const KIT_VIEWPORTS: readonly ViewportMode[] = ['fit', '1440', '960', '375'];
const MODAL_PASSTHROUGH_KEYS = new Set([
  'Tab',
  'Enter',
  ' ',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

function typeSampleStyle(token: DesignTypeToken): CSSProperties {
  const style: CSSProperties = {};
  if (token.fontFamily) style.fontFamily = token.fontFamily;
  if (token.fontWeight !== undefined) style.fontWeight = token.fontWeight;
  if (token.lineHeight !== undefined) style.lineHeight = token.lineHeight;
  if (token.letterSpacing) style.letterSpacing = token.letterSpacing;
  if (token.fontSize) {
    const px = parseCssLengthPx(token.fontSize);
    if (px !== null && px > 0) style.fontSize = `${Math.min(px, TYPE_SAMPLE_MAX_PX)}px`;
  }
  return style;
}

function typeMetaLine(token: DesignTypeToken): string {
  const sizeAndLine = [token.fontSize, token.lineHeight !== undefined ? String(token.lineHeight) : ''].filter(Boolean).join(' / ');
  const parts = [sizeAndLine, token.fontWeight !== undefined ? String(token.fontWeight) : '', token.fontFamily ?? ''].filter(Boolean);
  return parts.join(' · ');
}

function preferredEntryForTheme(group: SwatchGroup, theme: Theme) {
  return group.entries.find((e) => e.variant === theme) ?? group.entries.find((e) => e.variant === 'single') ?? group.entries[0] ?? null;
}

function TokensPanel({
  tokens,
  tokenSource,
  matrixTheme,
  onMatrixTheme,
  copiedKey,
  onCopy,
}: {
  tokens: DesignTokens;
  tokenSource?: CanonTokenSource | null | undefined;
  matrixTheme: Theme;
  onMatrixTheme: (next: Theme) => void;
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  const entries = useMemo(() => buildSwatchEntries(tokens.colors), [tokens.colors]);
  const groups = useMemo(() => groupSwatches(tokens.colors), [tokens.colors]);
  const matrixRows = useMemo(() => buildContrastMatrix(tokens.colors, matrixTheme), [tokens.colors, matrixTheme]);
  const [selectedPair, setSelectedPair] = useState<string[]>([]);

  const entryById = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);

  useEffect(() => {
    setSelectedPair((cur) => {
      const next = cur.filter((id) => entryById.has(id));
      return next.length === cur.length ? cur : next;
    });
  }, [entryById]);

  const fallbackFg = useMemo(() => {
    const firstRow = matrixRows[0];
    if (firstRow) return entries.find((e) => e.swatch.name === firstRow.fg.name && e.swatch.hex === firstRow.fg.hex) ?? entries[0] ?? null;
    return entries[0] ?? null;
  }, [entries, matrixRows]);

  const fallbackBg = useMemo(() => {
    const firstRow = matrixRows[0];
    if (firstRow) return entries.find((e) => e.swatch.name === firstRow.bg.name && e.swatch.hex === firstRow.bg.hex) ?? entries[1] ?? entries[0] ?? null;
    return entries[1] ?? entries[0] ?? null;
  }, [entries, matrixRows]);

  const activeFg = (selectedPair[0] ? entryById.get(selectedPair[0]) : undefined) ?? fallbackFg;
  const activeBg = (selectedPair[1] ? entryById.get(selectedPair[1]) : undefined) ?? fallbackBg;

  const togglePair = (id: string) => {
    setSelectedPair((cur) => {
      if (cur.includes(id)) return cur.filter((item) => item !== id);
      const [first, second] = cur;
      if (first === undefined) return [id];
      if (second === undefined) return [first, id];
      return [second, id];
    });
  };

  const setFgId = (id: string) => {
    setSelectedPair([id, activeBg?.id ?? id]);
  };

  const setBgId = (id: string) => {
    setSelectedPair([activeFg?.id ?? id, id]);
  };

  const swapPair = () => {
    if (!activeFg || !activeBg) return;
    setSelectedPair([activeBg.id, activeFg.id]);
  };

  const pairRatio = activeFg && activeBg ? contrastRatio(activeFg.swatch.hex, activeBg.swatch.hex, themeBackdrop(matrixTheme)) : 0;
  const pairGrade = wcagGrade(pairRatio);
  const pairMark = wcagMark(pairGrade);

  const spacingMax = useMemo(() => {
    let max = 0;
    for (const s of tokens.spacing) {
      const px = parseCssLengthPx(s.value);
      if (px !== null && px > max) max = px;
    }
    return max;
  }, [tokens.spacing]);

  return (
    <div className="canon-tokens">
      {tokenSource?.source === 'dtcg' && (
        <p className="canon-source mono">{tokenSource.path} · DTCG</p>
      )}
      {groups.length > 0 && (
        <section className="canon-section" aria-label="Color tokens">
          <div className="canon-section-head">
            <h3>Colors</h3>
            <span className="canon-hint mono">click chip hex · name var()</span>
          </div>
          <ul className="canon-swatch-list">
            {groups.map((g) => {
              const pairTarget = preferredEntryForTheme(g, matrixTheme);
              const isPaired = pairTarget !== null && selectedPair.includes(pairTarget.id);
              const varCopied = copiedKey === `var:${g.key}`;
              const copiedEntry = g.entries.find((e) => copiedKey === `hex:${e.id}`);
              const readout = varCopied ? 'copied' : copiedEntry ? 'copied' : g.entries.map((e) => e.swatch.hex).join(' / ');
              const aliasOf = pairTarget?.swatch.aliasOf ?? g.entries.find((e) => e.swatch.aliasOf)?.swatch.aliasOf;
              return (
                <li key={g.key} className="canon-swatch-row">
                  <span className="canon-swatch-chips">
                    {g.entries.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className="canon-swatch-chip canon-chip-alpha"
                        title={`Copy ${e.swatch.name} ${e.swatch.hex}`}
                        aria-label={`Copy ${e.swatch.name} ${e.swatch.hex}`}
                        onClick={() => onCopy(`hex:${e.id}`, e.swatch.hex)}
                      >
                        <span className="canon-chip-fill" style={{ backgroundColor: e.swatch.hex }} />
                      </button>
                    ))}
                  </span>
                  <span className="canon-swatch-meta">
                    <button
                      type="button"
                      className="canon-token-btn"
                      disabled={!g.cssVar}
                      title={g.cssVar ? `Copy ${g.cssVar}` : g.label}
                      onClick={() => {
                        if (g.cssVar) onCopy(`var:${g.key}`, g.cssVar);
                      }}
                    >
                      {g.label}
                    </button>
                    <span className="canon-swatch-hex mono">{readout}</span>
                    {aliasOf && <span className="canon-alias mono">→ {aliasOf}</span>}
                  </span>
                  {pairTarget && (
                    <button
                      type="button"
                      className="canon-pair-btn mono"
                      aria-pressed={isPaired}
                      aria-label={`Pair ${pairTarget.swatch.name} in contrast checker`}
                      onClick={() => togglePair(pairTarget.id)}
                    >
                      {isPaired ? 'Paired' : 'Pair'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {entries.length >= 1 && activeFg && activeBg && (
        <section className="canon-section" aria-label="Ad-hoc WCAG pair checker">
          <div className="canon-section-head">
            <h3>Pair check</h3>
            <button type="button" className="canon-inline-btn mono" onClick={swapPair} disabled={activeFg.id === activeBg.id}>
              Swap FG / BG
            </button>
          </div>
          <div className="canon-pair-controls">
            <label className="canon-pair-field">
              <span className="mono">FG</span>
              <select aria-label="Foreground token" value={activeFg.id} onChange={(e) => setFgId(e.target.value)}>
                {entries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.swatch.name} ({e.swatch.hex})
                  </option>
                ))}
              </select>
            </label>
            <label className="canon-pair-field">
              <span className="mono">BG</span>
              <select aria-label="Background token" value={activeBg.id} onChange={(e) => setBgId(e.target.value)}>
                {entries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.swatch.name} ({e.swatch.hex})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="canon-pair-result">
            <span className="canon-pair-preview canon-chip-alpha" aria-label={`Sample ${activeFg.swatch.name} on ${activeBg.swatch.name}`}>
              <span className="canon-pair-sample" style={{ backgroundColor: activeBg.swatch.hex, color: activeFg.swatch.hex }}>
                Aa · 123
              </span>
            </span>
            <span className="canon-wcag-readout mono">
              <Mark kind={pairMark} />
              <span>{formatContrastRatio(pairRatio)}</span>
              <span className="canon-wcag-grade">{wcagGradeLabel(pairGrade)}</span>
            </span>
          </div>
        </section>
      )}

      {matrixRows.length > 0 && (
        <section className="canon-section" aria-label="WCAG 2.1 contrast matrix">
          <div className="canon-section-head">
            <h3>Contrast</h3>
            <div className="cmodes" role="group" aria-label="Contrast matrix theme">
              <button type="button" aria-pressed={matrixTheme === 'light'} onClick={() => onMatrixTheme('light')}>
                Light
              </button>
              <button type="button" aria-pressed={matrixTheme === 'dark'} onClick={() => onMatrixTheme('dark')}>
                Dark
              </button>
            </div>
          </div>
          <table className="canon-matrix">
            <thead>
              <tr>
                <th className="visually-hidden">Mark</th>
                <th>Pair</th>
                <th className="canon-num">Ratio</th>
                <th className="canon-num canon-grade-col">Grade</th>
              </tr>
            </thead>
            <tbody>
              {matrixRows.map((row, i) => (
                <tr key={`${row.fg.name}-${row.bg.name}-${i}`}>
                  <td className="canon-matrix-mark">
                    <Mark kind={row.mark} />
                  </td>
                  <td title={`${row.fg.name} (${row.fg.hex}) on ${row.bg.name} (${row.bg.hex})`}>
                    <div className="canon-matrix-pair">
                      <span className="canon-matrix-fg">
                        <span className="canon-mini-chip canon-chip-alpha" aria-hidden="true">
                          <span className="canon-chip-fill" style={{ backgroundColor: row.fg.hex }} />
                        </span>
                        <span className="canon-matrix-name">{row.fg.name}</span>
                      </span>
                      <span className="canon-matrix-bg">on {row.bg.name}</span>
                    </div>
                  </td>
                  <td className="canon-num mono">{formatContrastRatio(row.ratio)}</td>
                  <td className="canon-num canon-grade-col mono canon-wcag-grade">{wcagGradeLabel(row.grade)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tokens.typography.length > 0 && (
        <section className="canon-section" aria-label="Typography tokens">
          <div className="canon-section-head">
            <h3>Typography</h3>
            <span className="canon-hint mono">preview max 36px</span>
          </div>
          <ul className="canon-type-list">
            {tokens.typography.map((t) => {
              const rowKey = t.tokenPath ?? t.name;
              const cssVar = formatCssVar(t.name);
              const copied = copiedKey === `type:${rowKey}`;
              return (
                <li key={rowKey} className="canon-type-row">
                  <div className="canon-type-head">
                    <button
                      type="button"
                      className="canon-token-btn"
                      disabled={!cssVar}
                      title={cssVar ? `Copy ${cssVar}` : t.name}
                      onClick={() => {
                        if (cssVar) onCopy(`type:${rowKey}`, cssVar);
                      }}
                    >
                      {t.name}
                    </button>
                    <span className="canon-copied mono" aria-live="polite">
                      {copied ? 'copied' : ''}
                    </span>
                  </div>
                  <div className="canon-type-sample" style={typeSampleStyle(t)}>
                    Aa 123
                  </div>
                  <p className="canon-type-meta mono">{typeMetaLine(t)}</p>
                  {t.aliasOf && <span className="canon-alias mono">→ {t.aliasOf}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {tokens.spacing.length > 0 && (
        <section className="canon-section" aria-label="Spacing scale">
          <div className="canon-section-head">
            <h3>Spacing</h3>
          </div>
          <ul className="canon-scale-list">
            {tokens.spacing.map((s) => {
              const rowKey = s.tokenPath ?? s.name;
              const cssVar = formatCssVar(s.name);
              const px = parseCssLengthPx(s.value);
              const pct = px !== null && spacingMax > 0 ? (px === 0 ? 0 : Math.max(2, Math.min(100, (px / spacingMax) * 100))) : null;
              const varCopied = copiedKey === `space-var:${rowKey}`;
              const valCopied = copiedKey === `space-val:${rowKey}`;
              return (
                <li key={rowKey} className="canon-scale-row">
                  <div className="canon-scale-head">
                    <button
                      type="button"
                      className="canon-token-btn"
                      disabled={!cssVar}
                      title={cssVar ? `Copy ${cssVar}` : s.name}
                      onClick={() => {
                        if (cssVar) onCopy(`space-var:${rowKey}`, cssVar);
                      }}
                    >
                      {varCopied ? 'copied' : s.name}
                    </button>
                    <button
                      type="button"
                      className="canon-value-btn mono"
                      title={`Copy ${s.value}`}
                      onClick={() => onCopy(`space-val:${rowKey}`, s.value)}
                    >
                      {valCopied ? 'copied' : s.value}
                    </button>
                  </div>
                  {s.aliasOf && <span className="canon-alias mono">→ {s.aliasOf}</span>}
                  {pct !== null && (
                    <div className="canon-bar-track" aria-hidden="true">
                      <span className="canon-bar-fill" style={{ width: pct === 0 ? '0px' : `${pct}%` }} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {tokens.rounded.length > 0 && (
        <section className="canon-section" aria-label="Radius scale">
          <div className="canon-section-head">
            <h3>Radius</h3>
          </div>
          <ul className="canon-scale-list">
            {tokens.rounded.map((r) => {
              const rowKey = r.tokenPath ?? r.name;
              const cssVar = formatCssVar(r.name);
              const varCopied = copiedKey === `radius-var:${rowKey}`;
              const valCopied = copiedKey === `radius-val:${rowKey}`;
              return (
                <li key={rowKey} className="canon-radius-row">
                  <span className="canon-radius-swatch" style={{ borderRadius: r.value }} aria-hidden="true" />
                  <span className="canon-radius-meta">
                    <button
                      type="button"
                      className="canon-token-btn"
                      disabled={!cssVar}
                      title={cssVar ? `Copy ${cssVar}` : r.name}
                      onClick={() => {
                        if (cssVar) onCopy(`radius-var:${rowKey}`, cssVar);
                      }}
                    >
                      {varCopied ? 'copied' : r.name}
                    </button>
                    {r.aliasOf && <span className="canon-alias mono">→ {r.aliasOf}</span>}
                  </span>
                  <button
                    type="button"
                    className="canon-value-btn mono"
                    title={`Copy ${r.value}`}
                    onClick={() => onCopy(`radius-val:${rowKey}`, r.value)}
                  >
                    {valCopied ? 'copied' : r.value}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * Strictly read-only Living Primitive Kit preview inside sandboxed `<ViewportFrame>` / `<ConceptFrame>`.
 * Offers `Auto | Light | Dark` theme sync, `Fit | 1440 | 960 | 375` viewports, CVD simulation,
 * untouched `Open raw ↗`, and an `Expand` full-stage dialog with single-iframe mounting and `Esc` close.
 */
function CanonKitPanel({ kit, client, theme }: { kit: DesignCanonKit; client: Client; theme: Theme }) {
  const [kitTheme, setKitTheme] = useState<StudyThemeMode>('auto');
  const [viewport, setViewport] = useState<ViewportMode>('fit');
  const [cvd, setCvd] = useState<CvdMode>('normal');
  const [expanded, setExpanded] = useState(false);
  const expandBtnRef = useRef<HTMLButtonElement>(null);
  const wasExpandedRef = useRef(false);

  useEffect(() => {
    if (!expanded && wasExpandedRef.current) {
      expandBtnRef.current?.focus();
    }
    wasExpandedRef.current = expanded;
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setExpanded(false);
        return;
      }
      if (!e.metaKey && !e.ctrlKey && !e.altKey && !isEditableTarget(e.target) && !MODAL_PASSTHROUGH_KEYS.has(e.key)) {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [expanded]);

  const rawUrl = client.canonKitUrl(kit.entry);
  const modifiedTs = Date.parse(kit.modified);
  const bridgedSrc = client.canonKitUrl(kit.entry, {
    bridge: true,
    ...(Number.isFinite(modifiedTs) ? { v: modifiedTs } : {}),
  });
  const effectiveTheme: Theme = kitTheme === 'auto' ? theme : kitTheme;
  const cvdValue = cvdFilterStyle(cvd);
  const stageStyle: CSSProperties | undefined = cvdValue ? { filter: cvdValue } : undefined;
  const frameTitle = `Living Primitive Kit (${kit.path})`;

  const renderControls = (isExpanded: boolean) => (
    <>
      <div className="cmodes" role="group" aria-label="Kit theme">
        {KIT_THEMES.map((t) => (
          <button key={t} type="button" aria-pressed={kitTheme === t} onClick={() => setKitTheme(t)}>
            {t === 'auto' ? 'Auto' : t === 'light' ? 'Light' : 'Dark'}
          </button>
        ))}
      </div>
      <div className="cmodes" role="group" aria-label="Kit viewport width">
        {KIT_VIEWPORTS.map((v) => (
          <button key={v} type="button" aria-pressed={viewport === v} onClick={() => setViewport(v)}>
            {v === 'fit' ? 'Fit' : v}
          </button>
        ))}
      </div>
      <label className="studio-select">
        <span>CVD</span>
        <select
          aria-label="Kit color vision deficiency simulation"
          value={cvd}
          onChange={(e) => setCvd(e.target.value as CvdMode)}
        >
          {CVD_MODES.map((m) => (
            <option key={m} value={m}>
              {CVD_LABELS[m]}
            </option>
          ))}
        </select>
      </label>
      <div className="canon-kit-actions">
        {!isExpanded && (
          <button ref={expandBtnRef} type="button" className="btn ghost small" onClick={() => setExpanded(true)}>
            Expand
          </button>
        )}
        <a className="btn ghost small" href={rawUrl} target="_blank" rel="noopener noreferrer">
          Open raw ↗
        </a>
        {isExpanded && (
          <button type="button" className="btn ghost small" autoFocus onClick={() => setExpanded(false)}>
            Close
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="canon-kit">
      <div className="canon-kit-bar">{renderControls(false)}</div>
      <p className="canon-kit-path mono">{kit.path}</p>
      {client.singlePort() && (
        <p className="single-port-note mono" role="status">
          Single-port mode: previews sandboxed on cockpit origin
        </p>
      )}
      {!expanded && (
        <div className="canon-kit-stage" data-cvd={cvd} style={stageStyle}>
          <ViewportFrame
            title={frameTitle}
            src={bridgedSrc}
            viewport={viewport}
            theme={effectiveTheme}
          />
        </div>
      )}
      {expanded && (
        <div
          className="cfull canon-kit-full"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Living Primitive Kit"
        >
          <div className="canon-kit-bar canon-kit-full-bar">
            <div className="canon-kit-full-head">
              <span className="cview-label">Living Primitive Kit</span>
              <span className="canon-kit-path mono">{kit.path}</span>
            </div>
            {renderControls(true)}
          </div>
          {client.singlePort() && (
            <p className="single-port-note mono" role="status">
              Single-port mode: previews sandboxed on cockpit origin
            </p>
          )}
          <div className="canon-kit-stage canon-kit-full-stage" data-cvd={cvd} style={stageStyle}>
            <ViewportFrame
              title={frameTitle}
              src={bridgedSrc}
              viewport={viewport}
              theme={effectiveTheme}
              onEscape={() => setExpanded(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function CanonPlatesPanel({
  plates,
  platesDir,
  client,
}: {
  plates: readonly DesignPlate[];
  platesDir?: string | undefined;
  client: Client;
}) {
  const dir = (platesDir ?? 'docs/design/plates').replace(/\/+$/, '');
  return (
    <PlatesTray
      plates={plates}
      client={client}
      urlFor={(p, opts) => client.canonPlateUrl(p, opts)}
      copyPathFor={(p) => `${dir}/${p}`}
      heading="Canon plates"
      compact
    />
  );
}

/**
 * Strictly read-only Canon & Token Workbench: clipboard copy only, never mutates repo files
 * or injects overrides into preview iframes. Contrast states use graphite and line-form marks only.
 */
export function CanonPane({ canon, briefs, client, theme }: CanonPaneProps) {
  const tokens = useMemo(() => canonTokensOf(canon), [canon]);
  const tokenSource = useMemo(() => canonTokenSourceOf(canon), [canon]);
  const tabs = useMemo(() => canonTabsOf(canon, briefs), [canon, briefs]);
  const [tab, setTab] = useState<CanonTab>(() => tabs[0] ?? 'design');
  const [matrixTheme, setMatrixTheme] = useState<Theme>(theme);
  const [briefPath, setBriefPath] = useState<string>('');
  const [refPath, setRefPath] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setMatrixTheme(theme);
  }, [theme]);

  useEffect(() => {
    const first = tabs[0];
    if (first !== undefined && !tabs.includes(tab)) {
      setTab(first);
    }
  }, [tabs, tab]);

  useEffect(
    () => () => {
      if (copyTimer.current !== undefined) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const handleCopy = (key: string, value: string) => {
    if (!value) return;
    void navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    if (copyTimer.current !== undefined) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      setCopiedKey((cur) => (cur === key ? null : cur));
      copyTimer.current = undefined;
    }, COPY_FEEDBACK_MS);
  };

  const firstTab = tabs[0];
  if (firstTab === undefined) return null;

  const activeTab: CanonTab = tabs.includes(tab) ? tab : firstTab;
  const safeBriefs = briefs ?? [];
  const activeBrief = safeBriefs.find((b) => b.path === briefPath) ?? safeBriefs[0] ?? null;
  const refs = canon.references ?? [];
  const activeRef = refs.find((r) => r.path === refPath) ?? refs[0] ?? null;

  return (
    <aside className="design-canon" aria-label="Design canon">
      <header className="canon-head">
        <h2>Canon</h2>
        <div className="cmodes canon-tabs" role="group" aria-label="Canon document">
          {tabs.map((id) => (
            <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => setTab(id)}>
              {TAB_LABELS[id]}
            </button>
          ))}
        </div>
      </header>

      {activeTab === 'tokens' && tokens && (
        <TokensPanel
          tokens={tokens}
          tokenSource={tokenSource}
          matrixTheme={matrixTheme}
          onMatrixTheme={setMatrixTheme}
          copiedKey={copiedKey}
          onCopy={handleCopy}
        />
      )}

      {activeTab === 'kit' && canon.kit && (
        <CanonKitPanel kit={canon.kit} client={client} theme={theme} />
      )}

      {activeTab === 'plates' && canon.plates && canon.plates.length > 0 && (
        <CanonPlatesPanel plates={canon.plates} platesDir={canon.platesDir} client={client} />
      )}

      {activeTab === 'design' && canon.design && (
        <div className="canon-md">
          <Markdown text={canon.design.text} path={canon.design.name} build={null} client={client} theme={theme} docs={[]} />
        </div>
      )}

      {activeTab === 'product' && canon.product && (
        <div className="canon-md">
          <Markdown text={canon.product.text} path={canon.product.name} build={null} client={client} theme={theme} docs={[]} />
        </div>
      )}

      {activeTab === 'brief' && activeBrief && (
        <div className="canon-doc">
          {safeBriefs.length > 1 && (
            <div className="canon-doc-select">
              <label className="phase-select">
                <span>Brief</span>
                <select value={activeBrief.path} onChange={(e) => setBriefPath(e.target.value)}>
                  {safeBriefs.map((b) => (
                    <option key={b.path} value={b.path}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="canon-md">
            <Markdown text={activeBrief.text} path={activeBrief.path} build={null} client={client} theme={theme} docs={[]} />
          </div>
        </div>
      )}

      {activeTab === 'refs' && activeRef && (
        <div className="canon-doc">
          {refs.length > 1 && (
            <div className="canon-doc-select">
              <label className="phase-select">
                <span>Ref</span>
                <select value={activeRef.path} onChange={(e) => setRefPath(e.target.value)}>
                  {refs.map((r) => (
                    <option key={r.path} value={r.path}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="canon-md">
            <Markdown text={activeRef.text} path={activeRef.path} build={null} client={client} theme={theme} docs={[]} />
          </div>
        </div>
      )}
    </aside>
  );
}
