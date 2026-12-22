import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, relative, resolve } from 'node:path';
import { CONFIG_FILE, readConfig, type NexusConfig } from './config.ts';
import { readDesignPayload } from './design.ts';
import { NexusError } from './errors.ts';
import { fold, fsCode, isInside, linkRefusal, refusalText } from './fs-guard.ts';
import { activeBuilds } from './lifecycle.ts';
import { openPermits } from './permits.ts';
import { compileTargets, configTargets, DEFAULT_TARGETS, matchTarget, normalizePath, staticRuleTargets, type PathContext } from './protect.ts';
import { validate } from './schemas.ts';
import { readJson } from './store.ts';

export const DESIGN_COVER_START = '<!-- nexus:design:start -->';
export const DESIGN_COVER_END = '<!-- nexus:design:end -->';

export type DesignCoverSyncStatus = 'add' | 'update' | 'present' | 'conflict' | 'missing';

export interface DesignCoverSyncResult {
  status: 'add' | 'update' | 'present' | 'conflict';
  text?: string;
  reason?: string;
}

export interface DesignCoverResult {
  status: DesignCoverSyncStatus;
  message: string;
  exitCode: 0 | 1;
}

const EXCLUDED_NOTE_DIRS = new Set(['assets', 'plates', 'kit']);

function listDesignNotes(root: string): string[] {
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch {
    return [];
  }
  const docsDesignDir = resolve(root, 'docs', 'design');
  if (linkRefusal(root, docsDesignDir) !== null || !existsSync(docsDesignDir)) return [];
  let realDocsDesign: string;
  try {
    realDocsDesign = realpathSync.native(docsDesignDir);
    if (!statSync(realDocsDesign).isDirectory()) return [];
  } catch {
    return [];
  }
  if (!isInside(realRoot, realDocsDesign)) return [];

  const notes: string[] = [];
  const seenDirs = new Set<string>();
  const walk = (dir: string): void => {
    let realDir: string;
    try {
      realDir = realpathSync.native(dir);
    } catch {
      return;
    }
    const dirKey = fold(realDir);
    if (seenDirs.has(dirKey)) return;
    seenDirs.add(dirKey);

    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const abs = join(dir, entry.name);
      if (linkRefusal(root, abs) !== null) continue;
      let realChild: string;
      let st;
      try {
        realChild = realpathSync.native(abs);
        st = statSync(realChild);
      } catch {
        continue;
      }
      if (!isInside(realDocsDesign, realChild) || !isInside(realRoot, realChild)) continue;
      if (st.isDirectory()) {
        if (EXCLUDED_NOTE_DIRS.has(entry.name.toLowerCase())) continue;
        walk(abs);
      } else if (st.isFile() && extname(entry.name).toLowerCase() === '.md') {
        notes.push(relative(realRoot, realChild).replace(/\\/g, '/'));
      }
    }
  };
  walk(docsDesignDir);
  notes.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return notes;
}

function plural(n: number, singular: string, pluralWord: string): string {
  return `${n} ${n === 1 ? singular : pluralWord}`;
}

/**
 * Renders the managed `<!-- nexus:design:start -->` ... `<!-- nexus:design:end -->` Living Design Canon index block
 * for root `DESIGN.md` from `readDesignPayload(root).canon` and `docs/design/` markdown notes.
 */
export function renderDesignCoverBlock(root: string): string {
  const { canon } = readDesignPayload(root);
  const notes = listDesignNotes(root);
  const bullets: string[] = [];

  if (canon.tokens) {
    const t = canon.tokens.tokens;
    const parts: string[] = [];
    if (t.colors.length > 0) parts.push(plural(t.colors.length, 'color', 'colors'));
    if (t.typography.length > 0) parts.push(plural(t.typography.length, 'type style', 'type styles'));
    if (t.spacing.length > 0) parts.push(`${t.spacing.length} spacing`);
    if (t.rounded.length > 0) parts.push(plural(t.rounded.length, 'radius', 'radii'));
    const summary = parts.length > 0 ? ` (${parts.join(' · ')})` : '';
    bullets.push(`- **Tokens (DTCG):** \`${canon.tokens.path}\`${summary}`);
  }

  if (canon.kit) {
    bullets.push(`- **Living Primitive Kit:** \`${canon.kit.path}\``);
  }

  if (canon.plates && canon.plates.length > 0) {
    const dir = (canon.platesDir ?? 'docs/design/plates').replace(/\/+$/, '');
    bullets.push(`- **Permanent Plates:** \`${dir}/\` (${plural(canon.plates.length, 'asset', 'assets')})`);
  }

  if (notes.length > 0) {
    bullets.push(`- **Design Notes:** ${notes.map((n) => `\`${n}\``).join(', ')}`);
  }

  const lines = [
    DESIGN_COVER_START,
    '## Living Design Canon (`docs/design/`)',
    ...(bullets.length > 0
      ? bullets
      : ['No promoted Living Kit, DTCG tokens, plates, or design notes under `docs/design/` yet.']),
    DESIGN_COVER_END,
  ];
  return `${lines.join('\n')}\n`;
}

function countOccurrences(text: string, needle: string): number {
  let count = 0;
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) count++;
  return count;
}

function dominantEol(text: string): '\r\n' | '\n' {
  const crlf = (text.match(/\r\n/g) ?? []).length;
  if (crlf === 0) return '\n';
  const totalLf = (text.match(/\n/g) ?? []).length;
  const lfOnly = totalLf - crlf;
  return crlf >= lfOnly ? '\r\n' : '\n';
}

/**
 * Merges a rendered Living Design Canon index block into existing `DESIGN.md` content. Preserves leading UTF-8 BOM,
 * dominant line endings (`\r\n` vs `\n`), and every character outside the markers verbatim. Fails closed with
 * `conflict` on missing, reversed, or duplicate markers.
 */
export function syncDesignCover(current: string, block: string): DesignCoverSyncResult {
  const bom = current.startsWith('\uFEFF') ? '\uFEFF' : '';
  const body = current.slice(bom.length);
  const eol = dominantEol(body);
  const normalizedBlock = block.replace(/\r\n/g, '\n').trimEnd();
  const replacement = normalizedBlock.replace(/\n/g, eol);

  const starts = countOccurrences(body, DESIGN_COVER_START);
  const ends = countOccurrences(body, DESIGN_COVER_END);

  if (starts === 0 && ends === 0) {
    if (body.length === 0) return { status: 'add', text: `${bom}${replacement}${eol}` };
    const withTrailing = body.endsWith('\n') ? body : `${body}${eol}`;
    const hasBlankLine = withTrailing.endsWith(`${eol}${eol}`) || withTrailing.endsWith('\n\n');
    const sep = hasBlankLine ? '' : eol;
    return { status: 'add', text: `${bom}${withTrailing}${sep}${replacement}${eol}` };
  }

  if (starts !== 1 || ends !== 1) {
    return {
      status: 'conflict',
      reason: `DESIGN.md has malformed nexus design cover markers (${starts} start, ${ends} end): fix markers before syncing`,
    };
  }

  const startIdx = body.indexOf(DESIGN_COVER_START);
  const endIdx = body.indexOf(DESIGN_COVER_END);
  if (endIdx < startIdx) {
    return {
      status: 'conflict',
      reason: 'DESIGN.md has malformed nexus design cover markers (end before start): fix markers before syncing',
    };
  }

  const existing = body.slice(startIdx, endIdx + DESIGN_COVER_END.length);
  if (existing.replace(/\r\n/g, '\n') === normalizedBlock) {
    return { status: 'present' };
  }

  const next = `${bom}${body.slice(0, startIdx)}${replacement}${body.slice(endIdx + DESIGN_COVER_END.length)}`;
  return { status: 'update', text: next };
}

/**
 * Checks whether writing root `DESIGN.md` (or a resolved `target` path) is refused by the active-build wall
 * (matching `hooks/guard.ts`): checks `DEFAULT_TARGETS`, `staticRules`, and `protect`, and returns `null` when idle,
 * paused, finished, unwalled, or covered by an approved unexpired unapplied permit gate for a `rules` target.
 */
export function designCoverWallRefusal(
  root: string,
  now: Date,
  opts?: { home?: string; win?: boolean; target?: string },
): string | null {
  let active: string[];
  try {
    active = activeBuilds(root);
  } catch {
    return 'Cannot verify active builds; refusing to modify DESIGN.md. Check `.build/` or open a permit gate for DESIGN.md.';
  }
  if (active.length === 0) return null;

  const label = active.length === 1 ? `build "${active[0]}"` : `active builds (${active.join(', ')})`;

  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch {
    return `Cannot verify repository root; refusing to modify DESIGN.md during ${label}.`;
  }

  let config: NexusConfig = { staticRules: [], protect: [] };
  const configFile = join(root, CONFIG_FILE);
  const configLinkErr = linkRefusal(root, configFile);
  if (configLinkErr !== null) {
    return `Cannot verify ${CONFIG_FILE} (${refusalText(configLinkErr)}); refusing to modify DESIGN.md during ${label}.`;
  }

  let hasConfig = false;
  try {
    lstatSync(configFile);
    hasConfig = true;
  } catch (e) {
    const code = fsCode(e);
    if (code !== 'ENOENT' && code !== 'ENOTDIR') {
      return `Cannot verify ${CONFIG_FILE}; refusing to modify DESIGN.md during ${label}.`;
    }
  }

  if (hasConfig) {
    let realConfig: string;
    try {
      realConfig = realpathSync.native(configFile);
      if (!isInside(realRoot, realConfig) || !statSync(realConfig).isFile()) {
        return `${CONFIG_FILE} leads outside the repository or is not a file; refusing to modify DESIGN.md during ${label}.`;
      }
    } catch {
      return `Cannot verify ${CONFIG_FILE}; refusing to modify DESIGN.md during ${label}.`;
    }

    const loaded = readConfig(root);
    if (loaded.problem !== null) {
      let parsed: unknown;
      try {
        parsed = readJson(realConfig);
      } catch (e) {
        return `Cannot read ${CONFIG_FILE} (${(e as Error).message}); refusing to modify DESIGN.md during ${label}. Fix ${CONFIG_FILE} before modifying DESIGN.md.`;
      }
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return `${CONFIG_FILE} must be a JSON object; refusing to modify DESIGN.md during ${label}. Fix ${CONFIG_FILE} before modifying DESIGN.md.`;
      }
      const rawCfg = parsed as Record<string, unknown>;
      if ('staticRules' in rawCfg && validate('config', { staticRules: rawCfg['staticRules'] }).length > 0) {
        return `${CONFIG_FILE} has an invalid staticRules configuration (${loaded.problem}); refusing to modify DESIGN.md during ${label}. Fix ${CONFIG_FILE} before modifying DESIGN.md.`;
      }
      if ('protect' in rawCfg) {
        const protectErrs = validate('config', { protect: rawCfg['protect'] });
        const hasDotted = Array.isArray(rawCfg['protect'])
          ? (rawCfg['protect'] as unknown[]).some((p) => typeof p === 'string' && /(^|[\\/])\.\.([\\/]|$)/.test(p))
          : false;
        if (protectErrs.length > 0 || hasDotted) {
          return `${CONFIG_FILE} has an invalid protect configuration (${loaded.problem}); refusing to modify DESIGN.md during ${label}. Fix ${CONFIG_FILE} before modifying DESIGN.md.`;
        }
      }
    }
    config = loaded.config;
  }

  const win = opts?.win ?? process.platform === 'win32';
  const foldCase = opts?.win !== undefined ? opts.win : (process.platform === 'win32' || process.platform === 'darwin');
  const home = opts?.home ?? homedir();
  const compiled = compileTargets(
    [...DEFAULT_TARGETS, ...staticRuleTargets(config.staticRules), ...configTargets(config.protect)],
    { root, home, win, fold: foldCase },
  );
  const pc: PathContext = { cwd: root, home, win, fold: foldCase };
  const candidates = new Set<string>([normalizePath(join(root, 'DESIGN.md'), pc)]);
  if (opts?.target) candidates.add(normalizePath(opts.target, pc));

  let permitted: Set<string> | null = null;

  for (const normPath of candidates) {
    const hit = matchTarget(normPath, compiled);
    if (!hit) continue;
    if (hit.kind === 'rules') {
      if (permitted === null) {
        try {
          permitted = new Set(openPermits(root, now).map((p) => normalizePath(p.target, pc)));
        } catch {
          permitted = new Set();
        }
      }
      if (permitted.has(normPath)) continue;
    }
    return `DESIGN.md is protected by the build wall during ${label}. Open a permit gate for DESIGN.md in the cockpit, or run \`nexus design cover\` after decommission.`;
  }

  return null;
}

/**
 * Syncs (or `--check`s) the managed Living Design Canon index block in root `DESIGN.md`.
 * Never creates a bare `DESIGN.md` from scratch, refuses symbolic links at `DESIGN.md`,
 * enforces `linkRefusal` + inside-repo containment, and honours the active-build wall and open permits on write.
 */
export function applyDesignCover(
  root: string,
  opts?: { check?: boolean; now?: Date; home?: string; win?: boolean },
): DesignCoverResult {
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch (e) {
    throw new NexusError(`Cannot access ${root}: ${(e as Error).message}`);
  }

  const file = join(root, 'DESIGN.md');
  const linkErr = linkRefusal(root, file);
  if (linkErr !== null) {
    throw new NexusError(`DESIGN.md: ${refusalText(linkErr)}`);
  }

  let lst;
  try {
    lst = lstatSync(file);
  } catch (e) {
    if (fsCode(e) === 'ENOENT') {
      return {
        status: 'missing',
        message: 'DESIGN.md does not exist (run /nexus:align first)',
        exitCode: 1,
      };
    }
    throw new NexusError(`DESIGN.md: ${(e as Error).message}`);
  }
  if (lst.isSymbolicLink()) {
    throw new NexusError('DESIGN.md: symbolic link; not followed');
  }
  if (!lst.isFile()) {
    throw new NexusError('DESIGN.md must be a file');
  }

  let realFile: string;
  let st;
  try {
    realFile = realpathSync.native(file);
    st = statSync(realFile);
  } catch (e) {
    throw new NexusError(`DESIGN.md: ${(e as Error).message}`);
  }
  if (!isInside(realRoot, realFile)) {
    throw new NexusError('DESIGN.md: leads outside the repository');
  }
  if (!st.isFile()) {
    throw new NexusError('DESIGN.md must be a file');
  }

  const raw = readFileSync(realFile, 'utf8');
  const synced = syncDesignCover(raw, renderDesignCoverBlock(root));
  if (synced.status === 'conflict') {
    return {
      status: 'conflict',
      message: synced.reason ?? 'DESIGN.md has malformed nexus design cover markers',
      exitCode: 1,
    };
  }

  if (opts?.check) {
    if (synced.status === 'present') {
      return { status: 'present', message: 'DESIGN.md cover block is up to date', exitCode: 0 };
    }
    if (synced.status === 'add') {
      return { status: 'add', message: 'DESIGN.md cover block would add Living Design Canon index', exitCode: 1 };
    }
    return { status: 'update', message: 'DESIGN.md cover block would update Living Design Canon index', exitCode: 1 };
  }

  if (synced.status === 'present') {
    return { status: 'present', message: 'DESIGN.md cover block is up to date', exitCode: 0 };
  }

  const wallRefusal = designCoverWallRefusal(root, opts?.now ?? new Date(), { ...opts, target: realFile });
  if (wallRefusal !== null) {
    throw new NexusError(wallRefusal);
  }

  writeFileSync(realFile, synced.text!, 'utf8');
  return { status: synced.status, message: 'Updated DESIGN.md cover block', exitCode: 0 };
}
