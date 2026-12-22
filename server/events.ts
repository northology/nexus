import { existsSync, readdirSync, realpathSync, statSync, watch, type FSWatcher } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { CONFIG_FILE, readConfig, type DesignCanonSlot, type NexusConfig } from '../core/config.ts';
import { DESIGN_DIR, PLATE_EXTS, resolveDesignCanonPaths, resolveDesignReferences } from '../core/design.ts';
import { fold, fsCode, isInside, linkRefusal } from '../core/fs-guard.ts';
import { inventorySignature } from '../core/governance/inventory.ts';
import { walkSubfolders } from '../core/governance/subfolders.ts';
import type { Found, InventoryEnv, InventoryProblem } from '../core/governance/types.ts';
import { BUILD_DIR } from '../core/paths.ts';
import { LEDGER_DIR } from '../core/progress.ts';
import { queueSignature } from '../core/queue.ts';
import { reviewsDir } from '../core/review-files.ts';
import { revisionOf, ruleFiles } from '../core/rules.ts';
import { viewSignature } from '../core/views/read.ts';
import { collectEvidenceWatchPaths } from '../core/visual-evidence.ts';

/**
 * Calls onChange(buildName) after files under .build/ change, debounced per build; null means "reload everything".
 * Uses fs.watch (recursive) and falls back to polling when watching fails or .build/ doesn't exist yet. A recursive
 * watch on Windows goes silent, with no error, when its folder is deleted and recreated (a branch checkout does
 * that), so the folder's identity is checked every identityMs: when it vanishes or comes back as a new folder, the
 * watch is re-armed and a full refresh is pushed. The same tick also watches the run ledgers under
 * `.superpowers/sdd/`, which sit outside `.build/`, and pushes a full refresh when one changes.
 */
export function watchBuilds(
  root: string,
  onChange: (build: string | null) => void,
  opts: { pollMs?: number; debounceMs?: number; forcePolling?: boolean; identityMs?: number } = {},
): () => void {
  const dir = join(root, BUILD_DIR);
  const debounceMs = opts.debounceMs ?? 120;
  const pending = new Map<string, NodeJS.Timeout>();
  // stop() is authoritative: a watch event already queued when it ran must not schedule a later onChange.
  let stopped = false;
  const fire = (build: string | null): void => {
    if (stopped) return;
    const key = build ?? '';
    clearTimeout(pending.get(key));
    pending.set(
      key,
      setTimeout(() => {
        pending.delete(key);
        if (!stopped) onChange(build);
      }, debounceMs),
    );
  };

  let watcher: FSWatcher | null = null;
  let poll: NodeJS.Timeout | null = null;
  const startPolling = (): void => {
    let last = signature(root, dir);
    poll = setInterval(() => {
      const next = signature(root, dir);
      if (next !== last) {
        last = next;
        fire(null);
      }
    }, opts.pollMs ?? 1500);
  };
  const disarm = (): void => {
    watcher?.close();
    watcher = null;
    if (poll) clearInterval(poll);
    poll = null;
  };
  const arm = (): void => {
    try {
      // A .build that is a link to a network or device path, or another drive, is neither watched nor polled.
      if (linkRefusal(root, dir) !== null) return;
      if (opts.forcePolling || !existsSync(dir)) throw new Error('polling');
      watcher = watch(dir, { recursive: true }, (_event, filename) => {
        const f = filename ? String(filename) : '';
        if (f.endsWith('.tmp')) return;
        const first = f.split(/[\\/]/)[0] ?? '';
        // Dotfiles directly in .build/ (like .gitattributes) aren't builds.
        if (first.startsWith('.')) return;
        fire(first || null);
      });
      watcher.on('error', () => {
        watcher?.close();
        watcher = null;
        if (!stopped && !poll) startPolling();
      });
    } catch {
      if (!poll) startPolling();
    }
  };

  // Read before arming: a .build/ that appears between the two calls then still differs from `id` at the first check.
  let id = identity(root, dir);
  let ledgers = ledgerSignature(root);
  let rules = rulesSignature(root);
  arm();
  const check = setInterval(() => {
    if (stopped) return;
    const nextLedgers = ledgerSignature(root);
    const nextRules = rulesSignature(root);
    if (nextLedgers !== ledgers || nextRules !== rules) {
      ledgers = nextLedgers;
      rules = nextRules;
      fire(null);
    }
    const next = identity(root, dir);
    if (next === id) return;
    id = next;
    disarm();
    arm();
    fire(null);
  }, opts.identityMs ?? 2000);

  return () => {
    stopped = true;
    clearInterval(check);
    disarm();
    for (const t of pending.values()) clearTimeout(t);
    pending.clear();
  };
}

/** The repo config and the static rules files it lists, so the cockpit shows a rules file as it's edited. */
function rulesSignature(root: string): string {
  try {
    return [revisionOf(join(root, CONFIG_FILE)) ?? '', ...ruleFiles(root).rules.map((r) => r.revision ?? '')].join('|');
  } catch {
    return '';
  }
}

/** Which folder .build/ is right now: '' when missing, otherwise its inode and birth time. */
function identity(root: string, dir: string): string {
  if (linkRefusal(root, dir) !== null) return '';
  try {
    const s = statSync(dir);
    return `${s.ino}:${s.birthtimeMs}`;
  } catch {
    return '';
  }
}
function isDir(p: string): boolean {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The run ledgers' modified times and sizes, so the Plan section follows execution as it writes them. A ledger folder
 * may be a link (findLedgers reads linked workspace folders), but its links are checked first: one that leads to a
 * network or device path, or another drive, is skipped and never followed.
 */
export function ledgerSignature(root: string): string {
  const base = join(root, ...LEDGER_DIR);
  let names: string[];
  if (linkRefusal(root, base) !== null) return '';
  try {
    names = readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory() || (d.isSymbolicLink() && linkRefusal(root, join(base, d.name)) === null))
      .map((d) => d.name);
  } catch {
    return '';
  }
  return names
    .map((name) => {
      try {
        const s = statSync(join(base, name, 'progress.md'));
        return `${name}:${s.mtimeMs}:${s.size}${markerSignature(join(base, name, 'plan-path'))}`;
      } catch {
        return '';
      }
    })
    .filter(Boolean)
    .sort()
    .join('|');
}

/** A workspace's plan-path marker, as `:<modified>:<size>`; nothing when it has none. */
function markerSignature(file: string): string {
  try {
    const s = statSync(file);
    return `:${s.mtimeMs}:${s.size}`;
  } catch {
    return '';
  }
}

/** The polled signature of everything under .build/: each file's path, modified time and size. Exported for tests. */
export function signature(root: string, dir: string): string {
  if (linkRefusal(root, dir) !== null || !existsSync(dir)) return '';
  const parts: string[] = [];
  // The real path of every folder walked, so a link back into a folder already seen is not entered again.
  const seen = new Set<string>();
  const walk = (d: string): void => {
    const real = fold(realpathSync.native(d));
    if (seen.has(real)) return;
    seen.add(real);
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      // A link entry is followed only when every link on its way passes the check; otherwise it is left out unread.
      if (e.isSymbolicLink() && linkRefusal(root, p) !== null) continue;
      if (e.isDirectory() || (e.isSymbolicLink() && isDir(p))) walk(p);
      else if (!e.name.endsWith('.tmp')) parts.push(`${p}:${statSync(p).mtimeMs}:${statSync(p).size}`);
    }
  };
  try {
    walk(dir);
  } catch (e) {
    // A file system failure (a folder removed mid-walk, no access) makes the signature differ; a bug is not hidden.
    if (fsCode(e) === null) throw e;
    return `error:${Date.now()}`;
  }
  return parts.sort().join('|');
}

/** Each file in .nexus/reviews/ by name, size and time: opening, answering or applying a review changes it. */
export function reviewSignature(root: string): string {
  const dir = reviewsDir(root);
  if (linkRefusal(root, dir) !== null) return '-';
  let names: string[];
  try {
    names = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
  } catch {
    return '';
  }
  return names
    .map((n) => {
      try {
        const s = statSync(join(dir, n));
        return `${n}:${s.size}-${s.mtimeMs}`;
      } catch {
        return `${n}:-`;
      }
    })
    .join(',');
}

/** The walk's results by file, size, time and note, plus its problems: what makes the Repo view refresh. */
export function subfolderSignature(found: Found[], problems: InventoryProblem[]): string {
  const files = found.map((f) => {
    try {
      const s = statSync(f.file);
      return `${f.file}|${s.size}-${s.mtimeMs}|${f.conditional ?? ''}`;
    } catch {
      return `${f.file}|-`;
    }
  });
  return [...files, ...problems.map((p) => `!${p.location}|${p.message}`)].join('\n');
}

type Walk = { found: Found[]; problems: InventoryProblem[] };

export interface SubfolderCache {
  /** The last walk, walking first when there is none or it is older than staleMs. */
  get(): Walk;
  /** Walks now; true when the result differs from the last walk's. A walk that throws keeps the last files and names the failure. */
  walk(): boolean;
}

/**
 * The server's copy of the walk below the repo root (core/governance/subfolders.ts), which is too slow for the 2 s
 * poll: /api/repo reads it through get(), so opening the Repo view walks at most once per staleMs (the walk is
 * synchronous), and watchSubfolders refreshes it on its own cadence. `onChange` is called when a walk that get()
 * made finds a change, which the timer's next walk would no longer see; walk() itself only returns it.
 */
export function subfolderCache(
  root: string,
  env: InventoryEnv,
  opts: { staleMs?: number; now?: () => number; walk?: (root: string, env: InventoryEnv) => Walk; onChange?: () => void } = {},
): SubfolderCache {
  const staleMs = opts.staleMs ?? 5000;
  const now = opts.now ?? Date.now;
  const run = opts.walk ?? ((r: string, e: InventoryEnv) => walkSubfolders(r, e));
  let last: Walk | null = null;
  let lastSig = '';
  let at = -Infinity;
  const walk = (): boolean => {
    let next: Walk;
    try {
      next = run(root, env);
    } catch (e) {
      next = { found: last?.found ?? [], problems: [{ location: root, message: `the walk below the repo failed: ${(e as Error).message}` }] };
    }
    const sig = subfolderSignature(next.found, next.problems);
    const changed = last !== null && sig !== lastSig;
    last = next;
    lastSig = sig;
    at = now();
    return changed;
  };
  return {
    get() {
      if ((last === null || now() - at > staleMs) && walk()) opts.onChange?.();
      return last ?? { found: [], problems: [] };
    },
    walk,
  };
}

/** Walks every intervalMs (30 s by default) and calls onChange when the result differs. */
export function watchSubfolders(cache: SubfolderCache, onChange: () => void, intervalMs = 30_000): () => void {
  const timer = setInterval(() => {
    if (cache.walk()) onChange();
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

/**
 * Everything the repo view shows that can change, by stat (spec §3): inventorySignature (each item's location, size
 * and time, each problem, and the builds' guardrail logs and gates), plus each declared view's note and data
 * (viewSignature says exactly what is tracked), and each review file. An unchanged repo is polled without reading
 * any file's contents.
 */
export function repoSignature(root: string, env: InventoryEnv): string {
  return `${inventorySignature(root, env)}\n--\n${viewSignature(root)}\n--\n${reviewSignature(root)}\n--\n${queueSignature(root)}`;
}

/**
 * Calls onChange after anything the repo view shows changes. One poll of repoSignature every pollMs (a memory folder
 * created later is picked up by construction), plus a check shortly after any fs.watch event under docs/, .claude/ or
 * .nexus/ (a burst of events schedules one check, not one per event). Never creates a folder.
 *
 * A signature that throws, at start or on a poll, is non-fatal: the poll skips that round and tries again. A
 * persistently failing signature is silent (no log, no event); until it recovers nothing is announced. The first
 * successful signature after a failed start becomes the baseline and doesn't count as a change.
 * `signature` is injectable for tests.
 */
export function watchRepo(
  root: string,
  env: InventoryEnv,
  onChange: () => void,
  opts: { pollMs?: number; debounceMs?: number; fsCoalesceMs?: number; signature?: (root: string, env: InventoryEnv) => string } = {},
): () => void {
  const pollMs = opts.pollMs ?? 2000;
  const debounceMs = opts.debounceMs ?? 200;
  const fsCoalesceMs = opts.fsCoalesceMs ?? 100;
  const signature = opts.signature ?? repoSignature;
  let last: string | null;
  try {
    last = signature(root, env);
  } catch {
    last = null;
  }
  let timer: NodeJS.Timeout | null = null;
  let fsTimer: NodeJS.Timeout | null = null;
  let stopped = false;
  const check = (): void => {
    if (stopped) return;
    let next: string;
    try {
      next = signature(root, env);
    } catch {
      return;
    }
    if (last === null) {
      last = next;
      return;
    }
    if (next === last) return;
    last = next;
    if (timer) clearTimeout(timer);
    timer = setTimeout(onChange, debounceMs);
    timer.unref();
  };
  const onFsEvent = (): void => {
    if (stopped || fsTimer) return;
    fsTimer = setTimeout(() => {
      fsTimer = null;
      check();
    }, fsCoalesceMs);
    fsTimer.unref();
  };
  const poll = setInterval(check, pollMs);
  poll.unref();
  const watchers: FSWatcher[] = [];
  for (const dir of [join(root, 'docs'), join(root, '.claude'), join(root, '.nexus')]) {
    if (!existsSync(dir)) continue;
    try {
      const w = watch(dir, { recursive: true }, onFsEvent);
      w.on('error', () => {});
      watchers.push(w);
    } catch {
      // The poll still covers it.
    }
  }
  return () => {
    stopped = true;
    clearInterval(poll);
    if (timer) clearTimeout(timer);
    if (fsTimer) clearTimeout(fsTimer);
    for (const w of watchers) w.close();
  };
}

function hasGitSegment(p: string): boolean {
  return p.split(/[\\/]/).some((seg) => seg.toLowerCase() === '.git');
}

/** Signature of repo-root canon files (PRODUCT.md, DESIGN.md), `.nexus/config.json` + configured `designReferences`, Living Canon (`docs/design/` or `designCanon` overrides), and `.scratch/design/`. Never creates `.scratch/design/` or `docs/design/`. */
export function designSignature(root: string): string {
  const MAX_CANON_WALK_FILES = 256;
  const parts: string[] = [];
  let realRoot: string;
  try {
    realRoot = realpathSync.native(root);
  } catch {
    return 'PRODUCT.md:-|DESIGN.md:-';
  }
  for (const name of ['PRODUCT.md', 'DESIGN.md'] as const) {
    const file = join(root, name);
    if (linkRefusal(root, file) !== null) {
      parts.push(`${name}:refused`);
      continue;
    }
    try {
      const realFile = realpathSync.native(file);
      if (!isInside(realRoot, realFile)) {
        parts.push(`${name}:outside`);
        continue;
      }
      const s = statSync(realFile);
      parts.push(`${name}:${s.mtimeMs}:${s.size}`);
    } catch {
      parts.push(`${name}:-`);
    }
  }
  let config: NexusConfig = { staticRules: [], protect: [] };
  let rejectedDesignCanon: ReadonlySet<DesignCanonSlot> | undefined;
  const configFile = join(root, CONFIG_FILE);
  if (linkRefusal(root, configFile) !== null) {
    parts.push(`${CONFIG_FILE}:refused`);
  } else if (existsSync(configFile)) {
    try {
      const realConfig = realpathSync.native(configFile);
      if (!isInside(realRoot, realConfig)) {
        parts.push(`${CONFIG_FILE}:outside`);
      } else {
        const cfgStat = statSync(realConfig);
        if (cfgStat.isFile()) {
          parts.push(`${CONFIG_FILE}:${cfgStat.mtimeMs}:${cfgStat.size}`);
          const loaded = readConfig(root);
          config = loaded.config;
          rejectedDesignCanon = loaded.rejectedDesignCanon;
          const { references } = resolveDesignReferences(root, config);
          const seenRefDirs = new Set<string>();
          const seenRefFiles = new Set<string>();
          const walkRef = (d: string, rel: string): void => {
            const real = fold(realpathSync.native(d));
            if (seenRefDirs.has(real)) return;
            seenRefDirs.add(real);
            for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
              if (e.name.startsWith('.')) continue;
              const p = join(d, e.name);
              if (linkRefusal(root, p) !== null) continue;
              const nextRel = rel ? `${rel}/${e.name}` : e.name;
              let realEntry: string;
              let entryStat;
              try {
                realEntry = realpathSync.native(p);
                entryStat = statSync(realEntry);
              } catch {
                continue;
              }
              if (!isInside(realRoot, realEntry)) continue;
              if (entryStat.isDirectory()) walkRef(p, nextRel);
              else if (entryStat.isFile() && e.name.toLowerCase().endsWith('.md')) {
                const key = fold(realEntry);
                if (seenRefFiles.has(key)) continue;
                seenRefFiles.add(key);
                parts.push(`ref:${nextRel}:${entryStat.mtimeMs}:${entryStat.size}`);
              }
            }
          };
          for (const rel of references) {
            const abs = join(root, rel);
            if (linkRefusal(root, abs) !== null) continue;
            let realTarget: string;
            let targetStat;
            try {
              realTarget = realpathSync.native(abs);
              targetStat = statSync(realTarget);
            } catch {
              continue;
            }
            if (!isInside(realRoot, realTarget)) continue;
            if (targetStat.isDirectory()) walkRef(abs, rel);
            else if (targetStat.isFile() && rel.toLowerCase().endsWith('.md')) {
              const key = fold(realTarget);
              if (seenRefFiles.has(key)) continue;
              seenRefFiles.add(key);
              parts.push(`ref:${rel}:${targetStat.mtimeMs}:${targetStat.size}`);
            }
          }
        }
      }
    } catch {
      parts.push(`${CONFIG_FILE}:-`);
    }
  }

  // Living Canon targets (docs/design/ or designCanon overrides)
  const canonParts: string[] = [];
  const resolvedCanon = resolveDesignCanonPaths(root, config, undefined, rejectedDesignCanon);
  if (resolvedCanon.tokens && linkRefusal(root, resolvedCanon.tokens.real) === null && isInside(realRoot, resolvedCanon.tokens.real)) {
    try {
      const st = statSync(resolvedCanon.tokens.real);
      if (st.isFile()) canonParts.push(`canon:tokens:${resolvedCanon.tokens.rel}:${st.mtimeMs}:${st.size}`);
    } catch {
      // ignore transient stat failure
    }
  }
  if (resolvedCanon.kit) {
    const kit = resolvedCanon.kit;
    if (kit.singleFileOnly) {
      if (linkRefusal(root, kit.real) === null && isInside(realRoot, kit.real)) {
        try {
          const st = statSync(kit.real);
          if (st.isFile()) canonParts.push(`canon:kit:${kit.rel}:${st.mtimeMs}:${st.size}`);
        } catch {
          // ignore
        }
      }
    } else if (linkRefusal(root, kit.rootReal) === null && isInside(realRoot, kit.rootReal)) {
      const seenKitDirs = new Set<string>();
      let count = 0;
      const walkKit = (d: string, rel: string): void => {
        if (count >= MAX_CANON_WALK_FILES) return;
        let realD: string;
        try {
          realD = fold(realpathSync.native(d));
        } catch {
          return;
        }
        if (seenKitDirs.has(realD)) return;
        seenKitDirs.add(realD);
        let entries;
        try {
          entries = readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
        } catch {
          return;
        }
        for (const e of entries) {
          if (count >= MAX_CANON_WALK_FILES) return;
          if (e.name.startsWith('.')) continue;
          const p = join(d, e.name);
          if (linkRefusal(root, p) !== null) continue;
          const nextRel = rel ? `${rel}/${e.name}` : e.name;
          let realEntry: string;
          let st;
          try {
            realEntry = realpathSync.native(p);
            st = statSync(realEntry);
          } catch {
            continue;
          }
          if (!isInside(kit.rootReal, realEntry) || !isInside(realRoot, realEntry)) continue;
          if (st.isDirectory()) walkKit(p, nextRel);
          else if (st.isFile() && !e.name.endsWith('.tmp') && !(kit.inDocsDesign && extname(e.name).toLowerCase() === '.md')) {
            count += 1;
            canonParts.push(`canon:kit:${nextRel}:${st.mtimeMs}:${st.size}`);
          }
        }
      };
      walkKit(kit.rootReal, '');
    }
  }
  if (resolvedCanon.plates && linkRefusal(root, resolvedCanon.plates.real) === null && isInside(realRoot, resolvedCanon.plates.real)) {
    const plates = resolvedCanon.plates;
    const seenPlateDirs = new Set<string>();
    let count = 0;
    const walkPlates = (d: string, rel: string): void => {
      if (count >= MAX_CANON_WALK_FILES) return;
      let realD: string;
      try {
        realD = fold(realpathSync.native(d));
      } catch {
        return;
      }
      if (seenPlateDirs.has(realD)) return;
      seenPlateDirs.add(realD);
      let entries;
      try {
        entries = readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      } catch {
        return;
      }
      for (const e of entries) {
        if (count >= MAX_CANON_WALK_FILES) return;
        if (e.name.startsWith('.')) continue;
        const p = join(d, e.name);
        if (linkRefusal(root, p) !== null) continue;
        const nextRel = rel ? `${rel}/${e.name}` : e.name;
        let realEntry: string;
        let st;
        try {
          realEntry = realpathSync.native(p);
          st = statSync(realEntry);
        } catch {
          continue;
        }
        if (!isInside(plates.real, realEntry) || !isInside(realRoot, realEntry)) continue;
        if (st.isDirectory()) walkPlates(p, nextRel);
        else if (st.isFile() && PLATE_EXTS.has(extname(e.name).toLowerCase())) {
          count += 1;
          canonParts.push(`canon:plate:${nextRel}:${st.mtimeMs}:${st.size}`);
        }
      }
    };
    walkPlates(plates.real, '');
    if (plates.manifestReal && linkRefusal(root, plates.manifestReal) === null && isInside(realRoot, plates.manifestReal)) {
      try {
        const st = statSync(plates.manifestReal);
        if (st.isFile()) canonParts.push(`canon:plates-manifest:${st.mtimeMs}:${st.size}`);
      } catch {
        // ignore
      }
    }
  }
  if (canonParts.length > 0) parts.push(...canonParts.sort());
  const dir = join(root, ...DESIGN_DIR);
  if (linkRefusal(root, dir) !== null) {
    parts.push('design:refused');
    return parts.join('|');
  }
  if (!existsSync(dir)) return parts.join('|');
  try {
    const realDir = realpathSync.native(dir);
    if (!isInside(realRoot, realDir) || !statSync(realDir).isDirectory()) return parts.join('|');
    const seen = new Set<string>();
    const walk = (d: string, rel: string): void => {
      const real = fold(realpathSync.native(d));
      if (seen.has(real)) return;
      seen.add(real);
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.name.startsWith('.')) continue;
        const p = join(d, e.name);
        if (linkRefusal(root, p) !== null) continue;
        const nextRel = rel ? `${rel}/${e.name}` : e.name;
        let realEntry: string;
        try {
          realEntry = realpathSync.native(p);
        } catch {
          continue;
        }
        if (!isInside(realDir, realEntry)) continue;
        const st = statSync(realEntry);
        if (st.isDirectory()) walk(p, nextRel);
        else if (!e.name.endsWith('.tmp')) parts.push(`${nextRel}:${st.mtimeMs}:${st.size}`);
      }
    };
    walk(dir, '');
  } catch (e) {
    if (fsCode(e) === null) throw e;
    return `error:${Date.now()}`;
  }
  const absRoot = resolve(root);
  for (const rel of collectEvidenceWatchPaths(root)) {
    const abs = resolve(absRoot, rel);
    if (!isInside(absRoot, abs) || linkRefusal(absRoot, abs) !== null) {
      parts.push(`ev:${rel}:refused`);
      continue;
    }
    if (!existsSync(abs)) {
      parts.push(`ev:${rel}:missing`);
      continue;
    }
    try {
      const realTarget = realpathSync.native(abs);
      const realRel = relative(realRoot, realTarget).split(sep).join('/');
      if (!isInside(realRoot, realTarget) || !realRel || realRel === '.' || hasGitSegment(realRel)) {
        parts.push(`ev:${rel}:refused`);
        continue;
      }
      const st = statSync(realTarget);
      if (st.isFile()) parts.push(`ev:${rel}:${st.mtimeMs}:${st.size}`);
      else parts.push(`ev:${rel}:refused`);
    } catch (e) {
      if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') parts.push(`ev:${rel}:missing`);
      else parts.push(`ev:${rel}:refused`);
    }
  }
  return parts.sort().join('|');
}

/**
 * Watches `.scratch/design/` and `docs/design/` (without ever creating either) plus repo-root PRODUCT.md / DESIGN.md
 * and configured `designCanon` targets for live Design space updates. Re-arms recursive fs.watch cleanly if either
 * folder appears or disappears while running.
 */
export function watchDesign(
  root: string,
  onChange: () => void,
  opts: { pollMs?: number; debounceMs?: number; fsCoalesceMs?: number; signature?: (root: string) => string } = {},
): () => void {
  const pollMs = opts.pollMs ?? 2000;
  const debounceMs = opts.debounceMs ?? 200;
  const fsCoalesceMs = opts.fsCoalesceMs ?? 100;
  const sig = opts.signature ?? designSignature;
  const dir = join(root, ...DESIGN_DIR);
  const docsDesignDir = join(root, 'docs', 'design');
  let last: string | null;
  try {
    last = sig(root);
  } catch {
    last = null;
  }
  let dirId = identity(root, dir);
  let docsDesignId = identity(root, docsDesignDir);
  let watcher: FSWatcher | null = null;
  let docsDesignWatcher: FSWatcher | null = null;
  let timer: NodeJS.Timeout | null = null;
  let fsTimer: NodeJS.Timeout | null = null;
  let stopped = false;

  const check = (): void => {
    if (stopped) return;
    let next: string;
    try {
      next = sig(root);
    } catch {
      return;
    }
    if (last === null) {
      last = next;
      return;
    }
    if (next === last) return;
    last = next;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      if (!stopped) onChange();
    }, debounceMs);
    timer.unref();
  };

  const onFsEvent = (): void => {
    if (stopped || fsTimer) return;
    fsTimer = setTimeout(() => {
      fsTimer = null;
      check();
    }, fsCoalesceMs);
    fsTimer.unref();
  };

  const armDir = (targetDir: string, assign: (w: FSWatcher | null) => void): void => {
    if (linkRefusal(root, targetDir) !== null || !existsSync(targetDir)) {
      assign(null);
      return;
    }
    try {
      const realRoot = realpathSync.native(root);
      const realDir = realpathSync.native(targetDir);
      if (!isInside(realRoot, realDir) || !statSync(realDir).isDirectory()) {
        assign(null);
        return;
      }
      const w = watch(targetDir, { recursive: true }, onFsEvent);
      w.on('error', () => {
        w.close();
        assign(null);
      });
      assign(w);
    } catch {
      assign(null);
    }
  };

  const arm = (): void => {
    watcher?.close();
    watcher = null;
    armDir(dir, (w) => {
      watcher = w;
    });
  };

  const armDocsDesign = (): void => {
    docsDesignWatcher?.close();
    docsDesignWatcher = null;
    armDir(docsDesignDir, (w) => {
      docsDesignWatcher = w;
    });
  };

  arm();
  armDocsDesign();
  const poll = setInterval(() => {
    if (stopped) return;
    const nextId = identity(root, dir);
    if (nextId !== dirId) {
      dirId = nextId;
      arm();
    }
    const nextDocsId = identity(root, docsDesignDir);
    if (nextDocsId !== docsDesignId) {
      docsDesignId = nextDocsId;
      armDocsDesign();
    }
    check();
  }, pollMs);
  poll.unref();

  return () => {
    stopped = true;
    clearInterval(poll);
    if (timer) clearTimeout(timer);
    if (fsTimer) clearTimeout(fsTimer);
    watcher?.close();
    watcher = null;
    docsDesignWatcher?.close();
    docsDesignWatcher = null;
  };
}
