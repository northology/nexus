import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { isUnsafeRepoRelPath } from './config.ts';
import { fold, fsCode, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { isReadableName } from './names.ts';
import { validate } from './schemas.ts';
import { stripBom } from './store.ts';
import type {
  CriticAxisRow,
  CriticDisposition,
  CriticFinding,
  CriticKeepStrength,
  DesignCriticSummary,
  DesignStudyVerification,
  EvidenceCheck,
  EvidenceFileRole,
  EvidenceReceiptStatus,
  VerifiedEvidenceFile,
  VisualEvidenceSummary,
} from './types.ts';

export const MAX_RECEIPT_BYTES = 512 * 1024;
export const MAX_HASH_FILE_BYTES = 50 * 1024 * 1024;

const MAX_URL_LENGTH = 2048;
const MAX_WATCH_STUDIES = 32;
const MAX_WATCH_PATHS = 250;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

interface RawEvidenceFile {
  path: string;
  sha256: string;
  label?: string;
}

interface RawEvidenceCapture extends RawEvidenceFile {
  viewport?: string;
  theme?: 'light' | 'dark';
  route?: string;
}

interface RawVisualEvidence {
  version: 1;
  capturedAt: string;
  summary?: string;
  target?: RawEvidenceFile;
  sources: RawEvidenceFile[];
  captures: RawEvidenceCapture[];
  checks?: EvidenceCheck[];
}

interface RawDesignCritic {
  version: 1;
  reviewedAt: string;
  disposition: CriticDisposition;
  summary: string;
  evidenceSha256?: string;
  axes: {
    type: CriticAxisRow;
    material: CriticAxisRow;
    ground: CriticAxisRow;
  };
  findings: CriticFinding[];
  keep: CriticKeepStrength[];
}

export type HashRepoFileResult =
  | { status: 'ok'; sha256: string; realPath: string; relPath: string }
  | { status: 'missing'; error: string }
  | { status: 'refused'; error: string };

export interface DesignVerifyRunResult {
  ok: boolean;
  exitCode: 0 | 1;
  root: string;
  evidence: VisualEvidenceSummary;
  critic: DesignCriticSummary | null;
  text: string;
  stderr: string;
}

function emptyCounts(): VisualEvidenceSummary['counts'] {
  return {
    matched: 0,
    stale: 0,
    missing: 0,
    refused: 0,
    checksPass: 0,
    checksFail: 0,
    checksBlocked: 0,
    checksSkipped: 0,
  };
}

function hasGitSegment(p: string): boolean {
  return p.split(/[\\/]/).some((seg) => seg.toLowerCase() === '.git');
}

function normalizeSafeRepoRelPath(rawPath: string): { ok: true; norm: string } | { ok: false; error: string } {
  const raw = rawPath.trim();
  if (!raw || raw.includes('\0')) return { ok: false, error: 'path must be a non-empty repo-relative path' };
  if (isUnsafeRepoRelPath(raw)) return { ok: false, error: 'path must stay inside the repository' };
  let norm = raw.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  while (norm.startsWith('./')) norm = norm.slice(2);
  norm = norm.replace(/\/\.(?=\/|$)/g, '');
  norm = norm.replace(/\/+$/, '');
  if (!norm || norm === '.' || isUnsafeRepoRelPath(norm)) {
    return { ok: false, error: 'path must stay inside the repository' };
  }
  if (hasGitSegment(norm)) return { ok: false, error: 'path into .git is refused' };
  return { ok: true, norm };
}

/** Validates an optional loopback-only preview URL (http/https on 127.0.0.1, localhost, or [::1], no credentials). */
export function validateLoopbackUrl(raw: unknown): { ok: true; url: string } | { ok: false; reason: string } {
  if (typeof raw !== 'string') return { ok: false, reason: 'liveUrl must be a string' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'liveUrl must be a non-empty URL' };
  if (trimmed.length > MAX_URL_LENGTH) return { ok: false, reason: `liveUrl exceeds ${MAX_URL_LENGTH} characters` };
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return { ok: false, reason: 'liveUrl must not contain control characters' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'liveUrl is not a valid URL' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: `liveUrl protocol "${parsed.protocol}" is not allowed (use http: or https:)` };
  }
  if (parsed.username !== '' || parsed.password !== '' || /^https?:\/\/[^/?#]*@/i.test(trimmed)) {
    return { ok: false, reason: 'liveUrl must not include embedded credentials' };
  }
  if (!LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    return { ok: false, reason: `liveUrl host "${parsed.hostname}" is not a loopback address (127.0.0.1, localhost, or [::1])` };
  }
  if (parsed.href.length > MAX_URL_LENGTH) {
    return { ok: false, reason: `liveUrl exceeds ${MAX_URL_LENGTH} characters` };
  }
  return { ok: true, url: parsed.href };
}

/** Returns the lowercase 64-character hex SHA-256 digest of raw bytes using node:crypto. */
export function sha256Buffer(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

/** Deterministically hashes a single repo-contained file without executing commands or spawning browsers. */
export function hashRepoFile(root: string, repoRelPath: string): HashRepoFileResult {
  if (typeof repoRelPath !== 'string') return { status: 'refused', error: 'path must be a string' };
  const normRes = normalizeSafeRepoRelPath(repoRelPath);
  if (!normRes.ok) return { status: 'refused', error: normRes.error };
  const { norm } = normRes;

  const absRoot = resolve(root);
  const abs = resolve(absRoot, norm);
  if (!isInside(absRoot, abs)) return { status: 'refused', error: 'path escapes repository root' };

  const refusal = linkRefusal(absRoot, abs);
  if (refusal !== null) return { status: 'refused', error: refusalText(refusal) };

  if (!existsSync(abs)) return { status: 'missing', error: 'file does not exist' };

  let realRoot: string;
  let realTarget: string;
  try {
    realRoot = realpathSync.native(absRoot);
    realTarget = realpathSync.native(abs);
  } catch (e) {
    if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') return { status: 'missing', error: 'file does not exist' };
    return { status: 'refused', error: (e as Error).message };
  }

  if (!isInside(realRoot, realTarget)) return { status: 'refused', error: 'path resolves outside repository root' };
  const realRel = relative(realRoot, realTarget).split(sep).join('/');
  if (!realRel || realRel === '.' || hasGitSegment(realRel)) {
    return { status: 'refused', error: 'path resolves into restricted .git directory' };
  }

  let st;
  try {
    st = statSync(realTarget);
  } catch (e) {
    if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') return { status: 'missing', error: 'file does not exist' };
    return { status: 'refused', error: (e as Error).message };
  }
  if (!st.isFile()) return { status: 'refused', error: 'path is not a regular file' };
  if (st.size > MAX_HASH_FILE_BYTES) {
    return { status: 'refused', error: `file exceeds ${MAX_HASH_FILE_BYTES} byte limit` };
  }

  try {
    const buf = readFileSync(realTarget);
    return { status: 'ok', sha256: sha256Buffer(buf), realPath: realTarget, relPath: norm };
  } catch (e) {
    return { status: 'refused', error: (e as Error).message };
  }
}

function readContainedJsonFile(
  root: string,
  filePath: string,
): { ok: true; relFile: string; realPath: string; raw: Buffer } | { ok: false; relFile: string; error: string } {
  const absRoot = resolve(root);
  const abs = isAbsolute(filePath) ? resolve(filePath) : resolve(absRoot, filePath);
  const displayFallback = filePath.replace(/\\/g, '/');

  if (!isInside(absRoot, abs)) {
    return { ok: false, relFile: displayFallback, error: 'file escapes repository root' };
  }
  const relFile = relative(absRoot, abs).split(sep).join('/');
  if (!relFile || relFile === '.' || hasGitSegment(relFile)) {
    return { ok: false, relFile: relFile || displayFallback, error: 'path into .git or repository root is refused' };
  }

  const refusal = linkRefusal(absRoot, abs);
  if (refusal !== null) return { ok: false, relFile, error: refusalText(refusal) };

  if (!existsSync(abs)) return { ok: false, relFile, error: 'file does not exist' };

  let realRoot: string;
  let realFile: string;
  try {
    realRoot = realpathSync.native(absRoot);
    realFile = realpathSync.native(abs);
  } catch (e) {
    return { ok: false, relFile, error: (e as Error).message };
  }

  if (!isInside(realRoot, realFile)) {
    return { ok: false, relFile, error: 'file resolves outside repository root' };
  }
  const realRel = relative(realRoot, realFile).split(sep).join('/');
  if (!realRel || realRel === '.' || hasGitSegment(realRel)) {
    return { ok: false, relFile, error: 'file resolves into restricted .git directory' };
  }

  let st;
  try {
    st = statSync(realFile);
  } catch (e) {
    return { ok: false, relFile, error: (e as Error).message };
  }
  if (!st.isFile()) return { ok: false, relFile, error: 'path is not a regular file' };
  if (st.size > MAX_RECEIPT_BYTES) {
    return { ok: false, relFile, error: `file exceeds ${MAX_RECEIPT_BYTES} byte limit` };
  }

  try {
    return { ok: true, relFile, realPath: realFile, raw: readFileSync(realFile) };
  } catch (e) {
    return { ok: false, relFile, error: (e as Error).message };
  }
}

/** Verifies a hash-locked visual-evidence.json receipt and every declared target, source, capture, and check. */
export function verifyVisualEvidence(root: string, receiptPath: string): VisualEvidenceSummary {
  const read = readContainedJsonFile(root, receiptPath);
  if (!read.ok) {
    return {
      file: read.relFile,
      status: 'invalid',
      files: [],
      checks: [],
      counts: emptyCounts(),
      errors: [read.error],
    };
  }

  const receiptSha256 = sha256Buffer(read.raw);
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(stripBom(read.raw.toString('utf8')));
  } catch (e) {
    return {
      file: read.relFile,
      status: 'invalid',
      receiptSha256,
      files: [],
      checks: [],
      counts: emptyCounts(),
      errors: [`invalid JSON: ${(e as Error).message}`],
    };
  }

  const schemaErrors = validate('visual-evidence', parsedUnknown);
  if (schemaErrors.length > 0) {
    return {
      file: read.relFile,
      status: 'invalid',
      receiptSha256,
      files: [],
      checks: [],
      counts: emptyCounts(),
      errors: schemaErrors,
    };
  }

  const parsed = parsedUnknown as RawVisualEvidence;
  const counts = emptyCounts();
  const files: VerifiedEvidenceFile[] = [];

  const verifyEntry = (role: EvidenceFileRole, entry: RawEvidenceFile & Partial<RawEvidenceCapture>): VerifiedEvidenceFile => {
    const hashed = hashRepoFile(root, entry.path);
    const meta = {
      ...(entry.label !== undefined ? { label: entry.label } : {}),
      ...(entry.viewport !== undefined ? { viewport: entry.viewport } : {}),
      ...(entry.theme !== undefined ? { theme: entry.theme } : {}),
      ...(entry.route !== undefined ? { route: entry.route } : {}),
    };
    if (hashed.status === 'refused') {
      counts.refused += 1;
      return {
        role,
        path: entry.path,
        expectedSha256: entry.sha256,
        status: 'refused',
        error: hashed.error,
        ...meta,
      };
    }
    if (hashed.status === 'missing') {
      counts.missing += 1;
      return {
        role,
        path: entry.path,
        expectedSha256: entry.sha256,
        status: 'missing',
        error: hashed.error,
        ...meta,
      };
    }
    if (hashed.sha256 === entry.sha256) {
      counts.matched += 1;
      return {
        role,
        path: hashed.relPath,
        expectedSha256: entry.sha256,
        actualSha256: hashed.sha256,
        status: 'match',
        ...meta,
      };
    }
    counts.stale += 1;
    return {
      role,
      path: hashed.relPath,
      expectedSha256: entry.sha256,
      actualSha256: hashed.sha256,
      status: 'stale',
      ...meta,
    };
  };

  let targetPath: string | undefined;
  if (parsed.target) {
    const verifiedTarget = verifyEntry('target', parsed.target);
    files.push(verifiedTarget);
    targetPath = verifiedTarget.path;
  }
  for (const src of parsed.sources) files.push(verifyEntry('source', src));
  for (const cap of parsed.captures) files.push(verifyEntry('capture', cap));

  const checks: EvidenceCheck[] = (parsed.checks ?? []).map((c) => {
    if (c.status === 'pass') counts.checksPass += 1;
    else if (c.status === 'fail') counts.checksFail += 1;
    else if (c.status === 'blocked') counts.checksBlocked += 1;
    else if (c.status === 'skipped') counts.checksSkipped += 1;
    return {
      id: c.id,
      kind: c.kind,
      status: c.status,
      ...(c.label !== undefined ? { label: c.label } : {}),
      ...(c.note !== undefined ? { note: c.note } : {}),
    };
  });

  let status: EvidenceReceiptStatus;
  if (counts.missing > 0 || counts.refused > 0) status = 'missing';
  else if (counts.stale > 0) status = 'stale';
  else if (counts.checksFail > 0) status = 'failed';
  else if (counts.checksBlocked > 0) status = 'blocked';
  else status = 'valid';

  return {
    file: read.relFile,
    status,
    receiptSha256,
    capturedAt: parsed.capturedAt,
    ...(parsed.summary !== undefined ? { summary: parsed.summary } : {}),
    ...(targetPath !== undefined ? { targetPath } : {}),
    files,
    checks,
    counts,
    errors: [],
  };
}

/** Reads and validates an unanchored critic.json file, flagging drift against the current evidence digest. */
export function readDesignCritic(
  root: string,
  criticPath: string,
  currentReceiptSha256?: string,
  opts?: { evidenceInvalid?: boolean },
): DesignCriticSummary {
  const read = readContainedJsonFile(root, criticPath);
  if (!read.ok) {
    return {
      file: read.relFile,
      valid: false,
      findings: [],
      keep: [],
      errors: [read.error],
    };
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(stripBom(read.raw.toString('utf8')));
  } catch (e) {
    return {
      file: read.relFile,
      valid: false,
      findings: [],
      keep: [],
      errors: [`invalid JSON: ${(e as Error).message}`],
    };
  }

  const schemaErrors = validate('design-critic', parsedUnknown);
  if (schemaErrors.length > 0) {
    return {
      file: read.relFile,
      valid: false,
      findings: [],
      keep: [],
      errors: schemaErrors,
    };
  }

  const parsed = parsedUnknown as RawDesignCritic;
  const evidenceSha256 = parsed.evidenceSha256;
  const evidenceInvalid = Boolean(evidenceSha256 && opts?.evidenceInvalid);
  const staleAgainstEvidence = !evidenceInvalid && Boolean(evidenceSha256 && currentReceiptSha256 && evidenceSha256 !== currentReceiptSha256);
  const evidenceMissing = !evidenceInvalid && Boolean(evidenceSha256 && !currentReceiptSha256);

  return {
    file: read.relFile,
    valid: true,
    reviewedAt: parsed.reviewedAt,
    disposition: parsed.disposition,
    summary: parsed.summary,
    ...(evidenceSha256 !== undefined ? { evidenceSha256 } : {}),
    staleAgainstEvidence,
    evidenceMissing,
    ...(evidenceInvalid ? { evidenceInvalid } : {}),
    axes: {
      type: { ...parsed.axes.type },
      material: { ...parsed.axes.material },
      ground: { ...parsed.axes.ground },
    },
    findings: parsed.findings.map((f) => ({ ...f })),
    keep: parsed.keep.map((k) => ({ ...k })),
    errors: [],
  };
}

function checkSlugFile(
  root: string,
  slug: string,
  slugDir: string,
  realSlug: string,
  fileName: string,
  problems: string[],
): 'absent' | 'present' | 'refused' {
  const abs = join(slugDir, fileName);
  const relLabel = `.scratch/design/${slug}/${fileName}`;
  const refusal = linkRefusal(root, abs);
  if (refusal !== null) {
    problems.push(`${relLabel}: ${refusalText(refusal)}`);
    return 'refused';
  }
  let lst;
  try {
    lst = lstatSync(abs);
  } catch (e) {
    if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') return 'absent';
    problems.push(`${relLabel}: ${(e as Error).message}`);
    return 'refused';
  }
  if (!existsSync(abs)) {
    if (lst.isSymbolicLink()) {
      problems.push(`${relLabel}: broken symbolic link`);
      return 'refused';
    }
    return 'absent';
  }
  let realFile: string;
  try {
    realFile = realpathSync.native(abs);
  } catch (e) {
    problems.push(`${relLabel}: ${(e as Error).message}`);
    return 'refused';
  }
  if (!isInside(realSlug, realFile)) {
    problems.push(`${relLabel}: resolves outside .scratch/design/${slug}`);
    return 'refused';
  }
  return 'present';
}

/** Reads optional study-local visual-evidence.json and critic.json with strict slug containment. */
export function readStudyVerification(
  root: string,
  slug: string,
  slugDir: string,
  realSlug: string,
  problems: string[],
): DesignStudyVerification | undefined {
  const evidenceState = checkSlugFile(root, slug, slugDir, realSlug, 'visual-evidence.json', problems);
  const criticState = checkSlugFile(root, slug, slugDir, realSlug, 'critic.json', problems);
  if (evidenceState !== 'present' && criticState !== 'present') return undefined;

  const evidence = evidenceState === 'present' ? verifyVisualEvidence(root, join(slugDir, 'visual-evidence.json')) : undefined;
  const critic =
    criticState === 'present'
      ? readDesignCritic(root, join(slugDir, 'critic.json'), evidence?.receiptSha256, {
          evidenceInvalid: evidence?.status === 'invalid',
        })
      : undefined;

  return {
    ...(evidence !== undefined ? { evidence } : {}),
    ...(critic !== undefined ? { critic } : {}),
  };
}

/**
 * Collects bounded, repo-contained external file paths declared in `.scratch/design/<slug>/visual-evidence.json`
 * so the SSE watcher detects source/target edits outside `.scratch/design/`.
 */
export function collectEvidenceWatchPaths(root: string): string[] {
  const absRoot = resolve(root);
  const designDir = join(absRoot, '.scratch', 'design');
  if (!existsSync(designDir)) return [];
  if (linkRefusal(absRoot, designDir) !== null) return [];

  let realRoot: string;
  let realDesignDir: string;
  try {
    realRoot = realpathSync.native(absRoot);
    realDesignDir = realpathSync.native(designDir);
  } catch {
    return [];
  }
  if (!isInside(realRoot, realDesignDir)) return [];

  let entries;
  try {
    entries = readdirSync(realDesignDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const slugs = entries
    .filter((d) => !d.name.startsWith('.') && (d.isDirectory() || d.isSymbolicLink()))
    .map((d) => d.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, MAX_WATCH_STUDIES);

  const designPrefix = fold('.scratch/design/');
  const designExact = fold('.scratch/design');
  const seen = new Set<string>();

  const considerPath = (rawPath: unknown): void => {
    if (seen.size >= MAX_WATCH_PATHS) return;
    if (typeof rawPath !== 'string') return;
    const normRes = normalizeSafeRepoRelPath(rawPath);
    if (!normRes.ok) return;
    const { norm } = normRes;
    const folded = fold(norm);
    if (folded === designExact || folded.startsWith(designPrefix)) return;

    const abs = resolve(absRoot, norm);
    if (!isInside(absRoot, abs)) return;
    if (linkRefusal(absRoot, abs) !== null) return;
    if (existsSync(abs)) {
      try {
        const realTarget = realpathSync.native(abs);
        if (!isInside(realRoot, realTarget)) return;
        const realRel = relative(realRoot, realTarget).split(sep).join('/');
        if (!realRel || realRel === '.' || hasGitSegment(realRel)) return;
      } catch {
        return;
      }
    }
    seen.add(norm);
  };

  for (const slug of slugs) {
    if (seen.size >= MAX_WATCH_PATHS) break;
    const slugDir = join(designDir, slug);
    if (linkRefusal(absRoot, slugDir) !== null) continue;
    let realSlug: string;
    try {
      realSlug = realpathSync.native(slugDir);
      if (!isInside(realDesignDir, realSlug) || !statSync(realSlug).isDirectory()) continue;
    } catch {
      continue;
    }

    const receiptPath = join(slugDir, 'visual-evidence.json');
    if (!existsSync(receiptPath) || linkRefusal(absRoot, receiptPath) !== null) continue;
    let realReceipt: string;
    try {
      realReceipt = realpathSync.native(receiptPath);
      if (!isInside(realSlug, realReceipt)) continue;
      const st = statSync(realReceipt);
      if (!st.isFile() || st.size > MAX_RECEIPT_BYTES) continue;
    } catch {
      continue;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(stripBom(readFileSync(realReceipt, 'utf8')));
    } catch {
      continue;
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) continue;
    const rec = parsed as Record<string, unknown>;
    const target = rec['target'];
    if (typeof target === 'object' && target !== null && !Array.isArray(target)) {
      considerPath((target as Record<string, unknown>)['path']);
    }
    for (const key of ['sources', 'captures'] as const) {
      const list = rec[key];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (seen.size >= MAX_WATCH_PATHS) break;
        if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
          considerPath((item as Record<string, unknown>)['path']);
        }
      }
    }
  }

  return [...seen].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function formatVerifyText(evidence: VisualEvidenceSummary, critic: DesignCriticSummary | null): { text: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];

  out.push(
    `visual-evidence: ${evidence.status.toUpperCase()} (${evidence.file})${evidence.capturedAt ? ` · captured ${evidence.capturedAt}` : ''}`,
  );

  if (evidence.status !== 'invalid') {
    const total = evidence.files.length;
    const extras = [
      evidence.counts.stale ? `${evidence.counts.stale} stale` : '',
      evidence.counts.missing ? `${evidence.counts.missing} missing` : '',
      evidence.counts.refused ? `${evidence.counts.refused} refused` : '',
    ].filter(Boolean);
    out.push(`files: ${evidence.counts.matched}/${total} matched${extras.length ? ` (${extras.join(', ')})` : ''}`);
    out.push(
      `checks: ${evidence.counts.checksPass} pass, ${evidence.counts.checksFail} fail, ${evidence.counts.checksBlocked} blocked, ${evidence.counts.checksSkipped} skipped`,
    );

    for (const f of evidence.files) {
      if (f.status === 'match') continue;
      if (f.status === 'stale') {
        out.push(
          `  ${f.status.padEnd(7)} [${f.role}] ${f.path} (expected ${f.expectedSha256.slice(0, 12)}, actual ${(f.actualSha256 ?? '').slice(0, 12)})`,
        );
      } else {
        out.push(`  ${f.status.padEnd(7)} [${f.role}] ${f.path}${f.error ? ` — ${f.error}` : ''}`);
      }
    }

    for (const c of evidence.checks) {
      if (c.status !== 'fail' && c.status !== 'blocked') continue;
      out.push(`  ${c.status.padEnd(7)} [${c.kind}] ${c.id}${c.label ? ` (${c.label})` : ''}${c.note ? `: ${c.note}` : ''}`);
    }
  }

  for (const e of evidence.errors) err.push(`visual-evidence (${evidence.file}): ${e}`);

  if (critic !== null) {
    if (!critic.valid) {
      for (const e of critic.errors) err.push(`critic (${critic.file}): ${e}`);
    } else {
      out.push(`critic: ${critic.disposition ?? 'unknown'}${critic.reviewedAt ? ` (reviewed ${critic.reviewedAt})` : ''}`);
      const severities = [4, 3, 2, 1, 0]
        .map((s) => {
          const n = critic.findings.filter((f) => f.severity === s).length;
          return n > 0 ? `S${s}:${n}` : '';
        })
        .filter(Boolean);
      out.push(`  findings: ${critic.findings.length}${severities.length ? ` (${severities.join(', ')})` : ''} · keep: ${critic.keep.length}`);
      if (critic.evidenceInvalid) {
        out.push('  advisory: critic digest cannot be verified while visual-evidence.json is invalid');
      }
      if (critic.staleAgainstEvidence) {
        out.push('  advisory: critic.json predates the current visual-evidence.json (re-run critic after new captures)');
      }
      if (critic.evidenceMissing) {
        out.push('  advisory: critic.json references an evidence digest, but visual-evidence.json is unavailable');
      }
      if (critic.disposition && critic.disposition !== 'ship') {
        out.push(`  advisory: critic disposition is "${critic.disposition}" (does not fail receipt integrity)`);
      }
    }
  }

  return { text: out.join('\n'), stderr: err.join('\n') };
}

/** Runs deterministic visual-evidence verification (+ sibling critic.json check) for the CLI. */
export function runDesignVerify(root: string, targetArg: string, cwd = root): DesignVerifyRunResult {
  const absRoot = resolve(root);
  const trimmed = targetArg.trim();
  const isSlug =
    trimmed.length > 0 &&
    !trimmed.includes('/') &&
    !trimmed.includes('\\') &&
    !trimmed.toLowerCase().endsWith('.json') &&
    isReadableName(trimmed);

  const receiptPath = isSlug
    ? join(absRoot, '.scratch', 'design', trimmed, 'visual-evidence.json')
    : resolve(cwd, trimmed);

  const evidence = verifyVisualEvidence(absRoot, receiptPath);

  let critic: DesignCriticSummary | null = null;
  const absReceipt = resolve(receiptPath);
  const receiptDir = dirname(absReceipt);
  const relDir = relative(absRoot, receiptDir).split(sep).join('/');
  if (
    isInside(absRoot, absReceipt) &&
    fold(absReceipt) !== fold(absRoot) &&
    isInside(absRoot, receiptDir) &&
    !hasGitSegment(relDir) &&
    linkRefusal(absRoot, receiptDir) === null
  ) {
    let realDirSafe = false;
    try {
      const realRoot = realpathSync.native(absRoot);
      const realReceiptDir = realpathSync.native(receiptDir);
      const realRelDir = relative(realRoot, realReceiptDir).split(sep).join('/');
      realDirSafe = isInside(realRoot, realReceiptDir) && !hasGitSegment(realRelDir);
    } catch {
      realDirSafe = false;
    }
    if (realDirSafe) {
      const criticPath = join(receiptDir, 'critic.json');
      const criticRefusal = linkRefusal(absRoot, criticPath);
      let criticPresent = criticRefusal !== null;
      if (!criticPresent) {
        try {
          lstatSync(criticPath);
          criticPresent = true;
        } catch (e) {
          if (fsCode(e) !== 'ENOENT' && fsCode(e) !== 'ENOTDIR') criticPresent = true;
        }
      }
      if (criticPresent) {
        let receiptPresent = linkRefusal(absRoot, absReceipt) !== null;
        if (!receiptPresent) {
          try {
            lstatSync(absReceipt);
            receiptPresent = true;
          } catch (e) {
            if (fsCode(e) !== 'ENOENT' && fsCode(e) !== 'ENOTDIR') receiptPresent = true;
          }
        }
        critic = readDesignCritic(absRoot, criticPath, evidence.receiptSha256, {
          evidenceInvalid: receiptPresent && evidence.status === 'invalid',
        });
      }
    }
  }

  const ok = evidence.status === 'valid' && (critic === null || critic.valid);
  const exitCode: 0 | 1 = ok ? 0 : 1;
  const { text, stderr } = formatVerifyText(evidence, critic);

  return {
    ok,
    exitCode,
    root: absRoot,
    evidence,
    critic,
    text,
    stderr,
  };
}
