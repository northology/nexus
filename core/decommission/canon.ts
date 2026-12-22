import { existsSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE, readConfig } from '../config.ts';
import { DESIGN_DIR, listDesignStudies } from '../design.ts';
import { isInside, linkRefusal } from '../fs-guard.ts';
import { gitTry } from '../git.ts';
import type { BuildCommits } from './record.ts';

export interface CanonBuildCandidate {
  kind: 'build-diff';
  path: string;
}

export interface CanonStudyCandidate {
  kind: 'study';
  slug: string;
  artifacts: ('kit' | 'tokens' | 'plates')[];
}

export interface CanonCandidateResult {
  buildFiles: CanonBuildCandidate[];
  studies: CanonStudyCandidate[];
}

function normRepoRel(p: string): string {
  return p.trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^(?:\.\/)+/, '').replace(/\/+$/, '');
}

function readSafeDesignCanonConfig(root: string): { kit: string; tokens: string; plates: string } {
  const empty = { kit: '', tokens: '', plates: '' };
  const configFile = join(root, CONFIG_FILE);
  if (linkRefusal(root, configFile) !== null) return empty;
  if (existsSync(configFile)) {
    try {
      const realRoot = realpathSync.native(root);
      const realConfig = realpathSync.native(configFile);
      if (!isInside(realRoot, realConfig)) return empty;
    } catch {
      return empty;
    }
  }
  const dc = readConfig(root).config.designCanon;
  return {
    kit: dc?.kit ? normRepoRel(dc.kit) : '',
    tokens: dc?.tokens ? normRepoRel(dc.tokens) : '',
    plates: dc?.plates ? normRepoRel(dc.plates) : '',
  };
}

function hasContainedStudyTokens(root: string, slug: string): boolean {
  const slugDir = join(root, ...DESIGN_DIR, slug);
  const tokensAbs = join(slugDir, 'tokens.json');
  if (linkRefusal(root, slugDir) !== null || linkRefusal(root, tokensAbs) !== null) return false;
  if (!existsSync(tokensAbs)) return false;
  try {
    const realSlug = realpathSync.native(slugDir);
    const realTokens = realpathSync.native(tokensAbs);
    return isInside(realSlug, realTokens) && statSync(realTokens).isFile();
  } catch {
    return false;
  }
}

/**
 * Strictly read-only pre-decommission detector for Beat 5 Living Canon updates:
 * - build-branch files modified between `commits.base` and `commits.final` touching `docs/design/`, root `DESIGN.md`,
 *   or configured `.nexus/config.json` `designCanon` paths;
 * - standalone `.scratch/design/<slug>/` studies containing promotable `kit`, `tokens`, or `plates` artifacts.
 */
export function detectCanonCandidates(root: string, _build: string, commits: BuildCommits): CanonCandidateResult {
  const dc = readSafeDesignCanonConfig(root);
  const diff = gitTry(root, ['diff', '--name-only', commits.base, commits.final]);
  const matched = new Set<string>();
  if (diff.ok && diff.out) {
    for (const rawLine of diff.out.split(/\r?\n/)) {
      const p = rawLine.trim().replace(/\\/g, '/').replace(/^\.\//, '');
      if (!p) continue;
      const isMatch =
        p.startsWith('docs/design/') ||
        p === 'DESIGN.md' ||
        (dc.kit !== '' && p === dc.kit) ||
        (dc.tokens !== '' && p === dc.tokens) ||
        (dc.plates !== '' && (p === dc.plates || p.startsWith(`${dc.plates}/`)));
      if (isMatch) matched.add(p);
    }
  }
  const buildFiles: CanonBuildCandidate[] = [...matched]
    .sort((a, b) => a.localeCompare(b))
    .map((path) => ({ kind: 'build-diff', path }));

  const studies: CanonStudyCandidate[] = [];
  try {
    const listed = listDesignStudies(root).studies;
    for (const study of listed) {
      const artifacts: ('kit' | 'tokens' | 'plates')[] = [];
      if (study.stage?.kit) artifacts.push('kit');
      if ((study.plates?.length ?? 0) > 0) artifacts.push('plates');
      if (hasContainedStudyTokens(root, study.slug)) artifacts.push('tokens');
      if (artifacts.length > 0) {
        artifacts.sort();
        studies.push({ kind: 'study', slug: study.slug, artifacts });
      }
    }
  } catch {
    // never throws on unreadable .scratch/design
  }
  studies.sort((a, b) => a.slug.localeCompare(b.slug));

  return { buildFiles, studies };
}

export function canonCandidateLines(result: CanonCandidateResult): string[] {
  const total = result.buildFiles.length + result.studies.length;
  if (!total) return ['Candidate design canon updates: none'];
  const out = [`Candidate design canon updates (${total}):`];
  for (const f of result.buildFiles) {
    out.push(`  canon-update  ${f.path} (modified in build)`);
  }
  for (const s of result.studies) {
    out.push(`  canon-update  .scratch/design/${s.slug}/ (${s.artifacts.join(', ')})`);
  }
  return out;
}
