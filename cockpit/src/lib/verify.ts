import type {
  CriticFinding,
  DesignCanon,
  DesignCriticSummary,
  DesignStudy,
  VisualEvidenceSummary,
} from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import type { StudioItem } from './studio.ts';

export const LIVE_SERVER_ITEM_ID = '~live-url';

export interface VerifyStageItems {
  items: StudioItem[];
  targetItem: StudioItem | null;
  /** The target `study.json` declares when the study doesn't hold it, so the view can name it. */
  missingTarget: string | null;
  liveUrlItem: StudioItem | null;
  hasPair: boolean;
}

type CanonUrlClient = Pick<Client, 'canonKitUrl' | 'canonPlateUrl'>;

function normalizeRelPath(raw: string): string {
  return raw.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').replace(/\/+/g, '/');
}

function finiteModifiedTs(modified?: string): number | undefined {
  if (!modified) return undefined;
  const ts = Date.parse(modified);
  return Number.isFinite(ts) ? ts : undefined;
}

/**
 * Resolves the locked design target for Beat 5 (`Verify`):
 * 1. Explicit `study.verify.target` matched in `allItems`, and `null` when it isn't there: another page never stands in.
 * 2. With none declared, `study.verification.evidence.targetPath` matched inside `.scratch/design/<slug>/`,
 *    or synthesized as a read-only (`pinnable: false`) Canon Kit / Canon Plate item.
 * 3. Any other repo-external path stays ledger-only (`null`) so HTTP serving never widens.
 */
export function resolveVerifyTarget(opts: {
  study: DesignStudy;
  allItems: readonly StudioItem[];
  canon: DesignCanon;
  client: CanonUrlClient;
}): StudioItem | null {
  const { study, allItems, canon, client } = opts;

  if (study.verify?.missingTarget) return null;
  if (study.verify?.target) {
    const targetPath = normalizeRelPath(study.verify.target);
    return allItems.find((item) => normalizeRelPath(item.path) === targetPath) ?? null;
  }

  const rawEvidenceTarget = study.verification?.evidence?.targetPath;
  if (!rawEvidenceTarget) return null;

  const targetPath = normalizeRelPath(rawEvidenceTarget);
  const studyPrefix = `.scratch/design/${study.slug}/`;
  if (targetPath.startsWith(studyPrefix)) {
    const rel = targetPath.slice(studyPrefix.length);
    return allItems.find((item) => normalizeRelPath(item.path) === rel) ?? null;
  }

  if (canon.kit && normalizeRelPath(canon.kit.path) === targetPath) {
    const finiteTs = finiteModifiedTs(canon.kit.modified);
    return {
      id: `~canon-target:${canon.kit.path}`,
      label: canon.kit.entry,
      path: canon.kit.path,
      src: client.canonKitUrl(canon.kit.entry, { bridge: true, ...(finiteTs !== undefined ? { v: finiteTs } : {}) }),
      rawUrl: client.canonKitUrl(canon.kit.entry),
      thumbUrl: null,
      source: 'Target · Canon',
      media: 'html',
      beat: 'verify',
      pinnable: false,
      pinDisabledReason: 'Canon targets are read-only — pin a study page or capture instead',
    };
  }

  if (canon.plates && canon.platesDir) {
    const platesDir = normalizeRelPath(canon.platesDir).replace(/\/+$/, '');
    const plate = canon.plates.find((p) => `${platesDir}/${normalizeRelPath(p.path)}` === targetPath);
    if (plate) {
      const finiteTs = finiteModifiedTs(plate.modified);
      const src =
        finiteTs !== undefined ? client.canonPlateUrl(plate.path, { v: finiteTs }) : client.canonPlateUrl(plate.path);
      const rawUrl = client.canonPlateUrl(plate.path);
      return {
        id: `~canon-target:${targetPath}`,
        label: plate.label ?? plate.path,
        path: targetPath,
        src,
        rawUrl,
        thumbUrl: rawUrl,
        source: 'Target · Canon',
        media: 'image',
        beat: 'verify',
        ...(plate.width !== undefined ? { width: plate.width } : {}),
        ...(plate.height !== undefined ? { height: plate.height } : {}),
        bytes: plate.bytes,
        pinnable: false,
        pinDisabledReason: 'Canon targets are read-only — pin a study page or capture instead',
      };
    }
  }

  return null;
}

/**
 * Builds the ordered Beat 5 (`Verify`) stage items:
 * `[targetItem?, liveUrlItem?, ...captureItems]` so `StudioStage` pairs Target (A) vs Live (B) automatically.
 * `liveUrlItem` never receives `?nexus-bridge=1` and sets `pinnable: false`.
 */
export function buildVerifyStageItems(opts: {
  study: DesignStudy;
  allItems: readonly StudioItem[];
  canon: DesignCanon;
  client: CanonUrlClient;
  liveServerOn: boolean;
}): VerifyStageItems {
  const { study, allItems, canon, client, liveServerOn } = opts;
  const resolved = resolveVerifyTarget({ study, allItems, canon, client });
  const targetItem: StudioItem | null = resolved ? { ...resolved, source: resolved.source ?? 'Target' } : null;

  const captureItems: StudioItem[] = allItems
    .filter((item) => item.beat === 'verify' && item.path !== targetItem?.path)
    .map((item) => ({ ...item, source: targetItem ? 'Live capture' : item.source }));

  const liveUrl = study.verify?.liveUrl;
  const liveUrlItem: StudioItem | null =
    liveUrl && liveServerOn
      ? {
          id: LIVE_SERVER_ITEM_ID,
          label: 'Live server',
          path: liveUrl,
          src: liveUrl,
          rawUrl: liveUrl,
          thumbUrl: null,
          source: 'unhashed · live preview',
          media: 'html',
          beat: 'verify',
          pinnable: false,
          pinDisabledReason: 'Capture a render to pin live output',
        }
      : null;

  const items: StudioItem[] = [
    ...(targetItem ? [targetItem] : []),
    ...(liveUrlItem ? [liveUrlItem] : []),
    ...captureItems,
  ];

  return {
    items,
    targetItem,
    missingTarget: targetItem ? null : (study.verify?.missingTarget ?? study.verify?.target ?? null),
    liveUrlItem,
    hasPair: Boolean(targetItem && items.length >= 2),
  };
}

/** Returns a new array of Critic findings sorted descending by Nielsen severity (`4 → 0`), preserving relative order. */
export function sortCriticFindings(findings: readonly CriticFinding[]): CriticFinding[] {
  return [...findings].sort((a, b) => b.severity - a.severity);
}

/** Extracts `host` (e.g. `127.0.0.1:5173`, `localhost:3000`, `[::1]:8080`) from a loopback URL, falling back to `liveUrl`. */
export function loopbackHostLabel(liveUrl: string): string {
  try {
    const parsed = new URL(liveUrl);
    return parsed.host || liveUrl;
  } catch {
    return liveUrl;
  }
}

/** Formats read-only visual evidence and Critic findings into a concise neutral Markdown summary for clipboard export. */
export function formatVerificationSummaryPrompt(opts: {
  title: string;
  slug: string;
  evidence?: VisualEvidenceSummary | undefined;
  critic?: DesignCriticSummary | undefined;
}): string {
  const { title, slug, evidence, critic } = opts;
  if (!evidence && !critic) return '';

  const lines: string[] = [
    `# Verification summary — ${title}`,
    `Study: \`.scratch/design/${slug}/\``,
  ];

  if (evidence) {
    lines.push('', '## Visual evidence', '');
    lines.push(`- **Status:** \`${evidence.status}\` (\`${evidence.file}\`)`);
    if (evidence.capturedAt) lines.push(`- **Captured:** ${evidence.capturedAt}`);
    const fileParts = [`${evidence.counts.matched}/${evidence.files.length} matched`];
    if (evidence.counts.stale > 0) fileParts.push(`${evidence.counts.stale} stale`);
    if (evidence.counts.missing > 0) fileParts.push(`${evidence.counts.missing} missing`);
    if (evidence.counts.refused > 0) fileParts.push(`${evidence.counts.refused} refused`);
    lines.push(`- **Files:** ${fileParts.join(', ')}`);
    if (evidence.checks.length > 0) {
      lines.push(
        `- **Checks:** ${evidence.counts.checksPass} pass, ${evidence.counts.checksFail} fail, ${evidence.counts.checksBlocked} blocked, ${evidence.counts.checksSkipped} skipped`,
      );
    }
    if (evidence.summary) lines.push(`- **Summary:** ${evidence.summary}`);

    if (evidence.errors.length > 0) {
      lines.push('', '### Receipt errors', '');
      for (const err of evidence.errors) lines.push(`- ${err}`);
    }

    const problemFiles = evidence.files.filter((f) => f.status !== 'match');
    if (problemFiles.length > 0) {
      lines.push('', '### Non-matching files', '');
      for (const f of problemFiles) {
        const expected12 = f.expectedSha256.slice(0, 12);
        if (f.status === 'stale') {
          const actual12 = f.actualSha256 ? f.actualSha256.slice(0, 12) : 'unknown';
          lines.push(`- \`[${f.status}]\` \`${f.path}\` (${f.role}) — expected \`${expected12}\`, actual \`${actual12}\``);
        } else {
          const detail = f.error ? ` (${f.error})` : '';
          lines.push(`- \`[${f.status}]\` \`${f.path}\` (${f.role}) — expected \`${expected12}\`${detail}`);
        }
      }
    }

    const problemChecks = evidence.checks.filter((c) => c.status === 'fail' || c.status === 'blocked');
    if (problemChecks.length > 0) {
      lines.push('', '### Failed or blocked checks', '');
      for (const c of problemChecks) {
        const label = c.label ? `${c.id} (${c.label})` : c.id;
        const note = c.note ? ` — ${c.note}` : '';
        lines.push(`- \`[${c.status}]\` \`${c.kind}\` ${label}${note}`);
      }
    }
  }

  if (critic) {
    lines.push('', '## Unanchored critic', '');
    if (!critic.valid) {
      lines.push(`- **Status:** \`invalid\` (\`${critic.file}\`)`);
      for (const err of critic.errors) lines.push(`- ${err}`);
    } else {
      const reviewed = critic.reviewedAt ? ` (reviewed ${critic.reviewedAt})` : '';
      lines.push(`- **Disposition:** \`${critic.disposition ?? 'unknown'}\`${reviewed}`);
      if (critic.staleAgainstEvidence) {
        lines.push('- **Notice:** Critic predates the latest `visual-evidence.json` — re-run critic after new captures.');
      }
      if (critic.evidenceMissing) {
        lines.push('- **Notice:** Critic references an evidence digest, but `visual-evidence.json` is absent.');
      }
      if (critic.evidenceInvalid) {
        lines.push('- **Notice:** Critic digest cannot be verified while `visual-evidence.json` is invalid.');
      }
      if (critic.summary) lines.push(`- **Summary:** ${critic.summary}`);

      if (critic.axes) {
        lines.push('', '### Axes', '');
        lines.push(`- **TYPE** (\`${critic.axes.type.status}\`): ${critic.axes.type.note}`);
        lines.push(`- **MATERIAL** (\`${critic.axes.material.status}\`): ${critic.axes.material.note}`);
        lines.push(`- **GROUND** (\`${critic.axes.ground.status}\`): ${critic.axes.ground.note}`);
      }

      const sortedFindings = sortCriticFindings(critic.findings);
      if (sortedFindings.length > 0) {
        lines.push('', '### Findings', '');
        for (const f of sortedFindings) {
          const target = f.target ? ` (\`${f.target}\`)` : '';
          lines.push(`- **[S${f.severity} · ${f.category}]** ${f.title}${target} — ${f.detail}`);
        }
      }

      if (critic.keep.length > 0) {
        lines.push('', '### Keep', '');
        for (const k of critic.keep) {
          const detail = k.detail ? ` — ${k.detail}` : '';
          lines.push(`- + ${k.title}${detail}`);
        }
      }
    }
  }

  return lines.join('\n');
}
