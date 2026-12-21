import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { NexusError } from '../errors.ts';
import { fold, fsCode, isInside, linkRefusal, refusalText } from '../fs-guard.ts';
import { sanitizeArchivedMarkdown } from '../vault/sanitize.ts';

export interface SanitizeResult {
  written: string[];
  fallbackTxt: string[];
}

const posix = (p: string): string => p.split(sep).join('/');

/** Nearest existing ancestor of `abs` (or `abs` itself when it exists), for realpath containment checks. */
function nearestExisting(abs: string): string {
  let cur = abs;
  while (!existsSync(cur)) {
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return cur;
}

/** Walks every path segment below `rootAbs` with lstatSync and refuses any symlink (including dangling symlinks). */
function refuseDestSymlinks(rootAbs: string, full: string, rawPath: string): void {
  let cur = rootAbs;
  for (const seg of relative(rootAbs, full).split(sep).filter(Boolean)) {
    cur = join(cur, seg);
    try {
      if (lstatSync(cur).isSymbolicLink()) {
        throw new NexusError(`destination "${rawPath}" crosses a symbolic link; refused`);
      }
    } catch (e) {
      if (e instanceof NexusError) throw e;
      if (fsCode(e) === 'ENOENT' || fsCode(e) === 'ENOTDIR') return;
      throw new NexusError(`destination "${rawPath}" can't be checked (${fsCode(e) ?? 'unreadable'}); refused`);
    }
  }
}

/**
 * Full repo-containment check matching core/views/read.ts:48-57, hardened for writers:
 * - text containment (`isInside`), link-chain validation (`linkRefusal`), and canonical `realpathSync.native` check;
 * - for destinations: refuses any symlink (including dangling symlinks) and refuses `.git/` targets.
 */
function assertContained(rootAbs: string, rootReal: string, rawPath: string, label: 'source' | 'destination'): string {
  const full = resolve(rootAbs, rawPath);
  if (!isInside(rootAbs, full)) {
    throw new NexusError(`${label} "${rawPath}" leads outside the repo; refused`);
  }
  if (label === 'destination') {
    const first = relative(rootAbs, full).split(sep).filter(Boolean)[0];
    if (first !== undefined && fold(first) === '.git') {
      throw new NexusError(`destination "${rawPath}" reaches .git; refused`);
    }
    refuseDestSymlinks(rootAbs, full, rawPath);
  }
  const refused = linkRefusal(rootAbs, full);
  if (refused !== null) {
    throw new NexusError(`${label} "${rawPath}": ${refusalText(refused)}`);
  }
  const existing = nearestExisting(full);
  const real = realpathSync.native(existing);
  if (!isInside(rootReal, real)) {
    throw new NexusError(`${label} "${rawPath}" resolves outside the repo; refused`);
  }
  return full;
}

/**
 * Sanitizes a legacy markdown file or directory tree for archival inside a nexus vault (fencing foreign YAML
 * frontmatter, rewriting bare leading `---` rules to `***`, and falling back to `.txt` on blocked JS/assets/markers).
 * Non-`.md` files under a directory source are copied verbatim; dot-files and dot-directories are skipped.
 */
export function sanitizeForConvert(rootDir: string, src: string, dest: string, build: string): SanitizeResult {
  const rootAbs = resolve(rootDir);
  const rootReal = realpathSync.native(rootAbs);
  const srcAbs = assertContained(rootAbs, rootReal, src, 'source');
  const destAbs = assertContained(rootAbs, rootReal, dest, 'destination');
  if (!existsSync(srcAbs)) throw new NexusError(`source "${src}" does not exist`);

  const written: string[] = [];
  const fallbackTxt: string[] = [];

  const handleFile = (fileAbs: string, outAbs: string): void => {
    if (fold(fileAbs) === fold(outAbs)) {
      throw new NexusError(`destination "${dest}" cannot overwrite source "${src}" in place`);
    }
    if (existsSync(outAbs) && statSync(outAbs).isDirectory()) {
      throw new NexusError(`destination "${dest}" is an existing directory; name a file path`);
    }
    const relOut = posix(relative(rootAbs, outAbs));
    if (fileAbs.toLowerCase().endsWith('.md')) {
      const sanitized = sanitizeArchivedMarkdown(readFileSync(fileAbs, 'utf8'), { cls: 'report', build, dest: relOut });
      const targetAbs = assertContained(rootAbs, rootReal, sanitized.dest, 'destination');
      mkdirSync(dirname(targetAbs), { recursive: true });
      writeFileSync(targetAbs, sanitized.text);
      written.push(sanitized.dest);
      if (sanitized.dest !== relOut) fallbackTxt.push(sanitized.dest);
    } else {
      mkdirSync(dirname(outAbs), { recursive: true });
      copyFileSync(fileAbs, outAbs);
      written.push(relOut);
    }
  };

  const st = statSync(srcAbs);
  if (st.isFile()) {
    handleFile(srcAbs, destAbs);
  } else if (st.isDirectory()) {
    if (isInside(srcAbs, destAbs)) {
      throw new NexusError(`destination "${dest}" cannot sit inside source directory "${src}"`);
    }
    const walk = (dir: string, relPrefix: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        if (e.name.startsWith('.')) continue;
        const childAbs = assertContained(rootAbs, rootReal, join(dir, e.name), 'source');
        const rel = relPrefix ? `${relPrefix}/${e.name}` : e.name;
        if (e.isDirectory()) walk(childAbs, rel);
        else if (e.isFile()) handleFile(childAbs, assertContained(rootAbs, rootReal, join(destAbs, rel), 'destination'));
      }
    };
    walk(srcAbs, '');
  } else {
    throw new NexusError(`source "${src}" must be a file or directory`);
  }

  written.sort();
  fallbackTxt.sort();
  return { written, fallbackTxt };
}
