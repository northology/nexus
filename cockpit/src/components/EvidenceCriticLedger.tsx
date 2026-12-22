import { useEffect, useRef, useState } from 'react';
import type {
  DesignCriticSummary,
  EvidenceReceiptStatus,
  VisualEvidenceSummary,
} from '../../../core/types.ts';
import type { MarkKind } from '../lib/marks.ts';
import { formatTime } from '../lib/time.ts';
import { formatVerificationSummaryPrompt, sortCriticFindings } from '../lib/verify.ts';
import { Mark } from './Mark.tsx';

export interface EvidenceCriticLedgerProps {
  title: string;
  slug: string;
  evidence?: VisualEvidenceSummary | undefined;
  critic?: DesignCriticSummary | undefined;
  zone: string;
}

const STATUS_TIMEOUT_MS = 1800;

const EVIDENCE_STATUS_LABELS: Record<EvidenceReceiptStatus, string> = {
  valid: 'Verified',
  stale: 'Stale hash',
  missing: 'Missing file',
  failed: 'Checks failed',
  blocked: 'Checks blocked',
  invalid: 'Invalid receipt',
};

function evidenceMark(status: EvidenceReceiptStatus): MarkKind {
  if (status === 'valid') return 'solid';
  if (status === 'missing' || status === 'invalid') return 'dashed';
  return 'half';
}

/**
 * Strictly read-only graphite ledger for Beat 5 hash-locked visual evidence (`visual-evidence.json`)
 * and unanchored design critique (`critic.json`). Uses solely ink, graphite, and line-form marks
 * with zero Signal Red, and never approves gates or mutates files.
 */
export function EvidenceCriticLedger({
  title,
  slug,
  evidence,
  critic,
  zone,
}: EvidenceCriticLedgerProps) {
  const evidenceStatus = evidence?.status;
  const [detailsOpen, setDetailsOpen] = useState<boolean>(
    () => evidenceStatus !== undefined && evidenceStatus !== 'valid',
  );
  const [copyStatus, setCopyStatus] = useState('');
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDetailsOpen(evidenceStatus !== undefined && evidenceStatus !== 'valid');
  }, [slug, evidenceStatus]);

  useEffect(() => {
    setManualCopy(null);
    setCopyStatus('');
  }, [slug]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current);
    };
  }, []);

  if (!evidence && !critic) return null;

  const announce = (msg: string) => {
    setCopyStatus(msg);
    if (statusTimerRef.current !== null) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setCopyStatus('');
      statusTimerRef.current = null;
    }, STATUS_TIMEOUT_MS);
  };

  const copySummary = async () => {
    const text = formatVerificationSummaryPrompt({ title, slug, evidence, critic });
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy(null);
      announce('Copied summary');
    } catch {
      setManualCopy(text);
      announce('Copy manually below');
    }
  };

  const sortedFindings = critic?.valid ? sortCriticFindings(critic.findings) : [];
  const criticAxes = critic?.valid && critic.axes
    ? ([
        { key: 'type', label: 'TYPE', row: critic.axes.type },
        { key: 'material', label: 'MATERIAL', row: critic.axes.material },
        { key: 'ground', label: 'GROUND', row: critic.axes.ground },
      ] as const)
    : null;

  return (
    <section className="evidence-ledger" aria-label="Verification evidence and critic ledger">
      <div className="evidence-head">
        <div className="evidence-head-title">
          <h2>Verification &amp; Critic</h2>
          <span className="evidence-readonly mono">Read-only · does not approve gates</span>
          <span className="evidence-status mono" aria-live="polite">{copyStatus ?? ''}</span>
        </div>
        <div className="evidence-actions">
          <button type="button" className="btn ghost small" onClick={() => void copySummary()}>
            Copy verification summary
          </button>
        </div>
      </div>

      {manualCopy !== null && (
        <div className="evidence-manual-copy">
          <textarea
            className="copy-manual mono"
            readOnly
            rows={5}
            value={manualCopy}
            aria-label="Verification summary Markdown to copy manually"
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className="btn ghost small" onClick={() => setManualCopy(null)}>
            Dismiss
          </button>
        </div>
      )}

      {evidence && (
        <div className="evidence-block">
          <div className="evidence-summary-row">
            <span className="evidence-mark">
              <Mark kind={evidenceMark(evidence.status)} />
            </span>
            <span className="evidence-badge mono" data-status={evidence.status}>
              {EVIDENCE_STATUS_LABELS[evidence.status]}
            </span>
            {evidence.capturedAt && (
              <span className="evidence-meta mono">
                captured{' '}
                <time className="mono" dateTime={evidence.capturedAt} data-volatile>
                  {formatTime(evidence.capturedAt, zone)}
                </time>
              </span>
            )}
            <span className="evidence-counts mono">
              {evidence.counts.matched}/{evidence.files.length} files
              {evidence.checks.length > 0
                ? ` · ${evidence.checks.length} ${evidence.checks.length === 1 ? 'check' : 'checks'}`
                : ''}
            </span>
          </div>

          {evidence.summary && <p className="evidence-summary">{evidence.summary}</p>}

          <details
            className="evidence-details"
            open={detailsOpen}
            onToggle={(e) => setDetailsOpen(e.currentTarget.open)}
          >
            <summary className="evidence-details-summary mono">Hashed files &amp; checks</summary>

            {evidence.files.length > 0 && (
              <ul className="evidence-files" aria-label="Hashed evidence files">
                {evidence.files.map((f, idx) => {
                  const extras = [f.viewport, f.theme, f.route].filter((v): v is string => Boolean(v));
                  const digestText =
                    f.status === 'stale' && f.actualSha256
                      ? `${f.expectedSha256.slice(0, 8)} ≠ ${f.actualSha256.slice(0, 8)}`
                      : f.expectedSha256.slice(0, 8);
                  return (
                    <li
                      key={`${f.role}:${f.path}:${idx}`}
                      className="evidence-file-row"
                      data-status={f.status}
                    >
                      <span className="evidence-role mono">{f.role}</span>
                      <div className="evidence-file-main">
                        <span className="evidence-file-path mono">{f.path}</span>
                        {extras.length > 0 && (
                          <span className="evidence-file-extra mono">{extras.join(' · ')}</span>
                        )}
                        {f.error && <span className="evidence-file-err">{f.error}</span>}
                      </div>
                      <span className="evidence-digest mono">{digestText}</span>
                      <span className="evidence-file-status mono" data-status={f.status}>
                        {f.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            {evidence.checks.length > 0 && (
              <ul className="evidence-checks" aria-label="Declared verification checks">
                {evidence.checks.map((c, idx) => (
                  <li
                    key={`${c.id}:${idx}`}
                    className="evidence-check-row"
                    data-status={c.status}
                  >
                    <span className="evidence-check-kind mono">{c.kind}</span>
                    <div className="evidence-check-main">
                      <span className="evidence-check-label">{c.label ?? c.id}</span>
                      {c.note && <p className="evidence-check-note">{c.note}</p>}
                    </div>
                    <span className="evidence-check-status mono" data-status={c.status}>
                      {c.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {evidence.errors.length > 0 && (
              <ul className="evidence-errors" aria-label="Receipt errors">
                {evidence.errors.map((err, idx) => (
                  <li key={`${err}:${idx}`}>{err}</li>
                ))}
              </ul>
            )}
          </details>
        </div>
      )}

      {critic && (
        <div className="critic-block">
          {!critic.valid ? (
            <>
              <div className="critic-head-row">
                <span className="evidence-mark">
                  <Mark kind="dashed" />
                </span>
                <span className="critic-label">Unanchored critic · invalid</span>
              </div>
              {critic.errors.length > 0 && (
                <ul className="critic-errors" aria-label="Critic schema errors">
                  {critic.errors.map((err, idx) => (
                    <li key={`${err}:${idx}`}>{err}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <div className="critic-head-row">
                <span className="evidence-mark">
                  <Mark kind={critic.disposition === 'ship' ? 'solid' : 'half'} />
                </span>
                <span className="critic-label">Unanchored critic</span>
                {critic.disposition && (
                  <span className="critic-badge mono" data-disposition={critic.disposition}>
                    {critic.disposition}
                  </span>
                )}
                {critic.reviewedAt && (
                  <span className="critic-meta mono">
                    reviewed{' '}
                    <time className="mono" dateTime={critic.reviewedAt} data-volatile>
                      {formatTime(critic.reviewedAt, zone)}
                    </time>
                  </span>
                )}
                <span className="critic-counts mono">
                  {critic.findings.length} {critic.findings.length === 1 ? 'finding' : 'findings'} ·{' '}
                  {critic.keep.length} keep
                </span>
              </div>

              {critic.staleAgainstEvidence && (
                <p className="critic-callout" data-callout="stale">
                  Critic predates the latest visual-evidence.json — re-run critic after new captures.
                </p>
              )}

              {critic.evidenceMissing && (
                <p className="critic-callout" data-callout="missing-evidence">
                  Critic references an evidence digest, but visual-evidence.json is absent.
                </p>
              )}

              {critic.evidenceInvalid && (
                <p className="critic-callout" data-callout="invalid-evidence">
                  Critic digest cannot be verified while visual-evidence.json is invalid.
                </p>
              )}

              {critic.summary && <p className="critic-summary">{critic.summary}</p>}

              {criticAxes && (
                <div className="critic-axes" aria-label="Critic craft axes">
                  {criticAxes.map((axis) => (
                    <div key={axis.key} className="critic-axis" data-status={axis.row.status}>
                      <div className="critic-axis-head mono">
                        <span className="critic-axis-name">{axis.label}</span>
                        <span className="critic-axis-status" data-status={axis.row.status}>
                          {axis.row.status}
                        </span>
                      </div>
                      <p className="critic-axis-note">{axis.row.note}</p>
                    </div>
                  ))}
                </div>
              )}

              {sortedFindings.length > 0 && (
                <ul className="critic-findings" aria-label="Critic findings">
                  {sortedFindings.map((f, idx) => (
                    <li key={`${f.id}:${idx}`} className="critic-finding">
                      <span className="critic-sev mono" data-sev={String(f.severity)}>
                        S{f.severity}
                      </span>
                      <div className="critic-finding-body">
                        <div className="critic-finding-head">
                          <span className="critic-cat mono">{f.category}</span>
                          <span className="critic-finding-title">{f.title}</span>
                          {f.target && <span className="critic-target mono">{f.target}</span>}
                        </div>
                        <p className="critic-finding-detail">{f.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {critic.keep.length > 0 && (
                <div className="critic-keeps">
                  <h3 className="critic-keeps-head mono">Strengths to protect</h3>
                  <ul className="critic-keeps-list">
                    {critic.keep.map((k, idx) => (
                      <li key={`${k.title}:${idx}`} className="critic-keep-item">
                        <span className="critic-keep-glyph mono" aria-hidden="true">
                          +
                        </span>
                        <div className="critic-keep-body">
                          <span className="critic-keep-title">{k.title}</span>
                          {k.detail && <span className="critic-keep-detail">{k.detail}</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
