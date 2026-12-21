import { existsSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import type { Harness } from './harness.ts';
import { validate } from './schemas.ts';
import { readJson } from './store.ts';

export const CONFIG_FILE = '.nexus/config.json';
export interface NexusConfig {
  staticRules: string[];
  protect: string[];
  harnesses?: Harness[];
  auditIgnore?: string[];
  designReferences?: string[];
}

const KNOWN_KEYS = new Set(['staticRules', 'protect', 'harnesses', 'auditIgnore', 'designReferences']);

/** True when a repo-relative reference path attempts to escape via .., absolute, drive-relative, leading slash, or ~/. */
export function isUnsafeRepoRelPath(p: string): boolean {
  return /(^|[\\/])\.\.([\\/]|$)/.test(p) || isAbsolute(p) || /^[a-zA-Z]:/.test(p) || /^[/\\]/.test(p) || /^~[/\\]/.test(p);
}

/** The repo's nexus config. Missing is fine; unknown or invalid optional keys warn without dropping valid settings. */
export function readConfig(root: string): { config: NexusConfig; problem: string | null } {
  const empty: NexusConfig = { staticRules: [], protect: [] };
  const file = join(root, CONFIG_FILE);
  if (!existsSync(file)) return { config: empty, problem: null };
  try {
    const data = readJson(file);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      return { config: empty, problem: 'config must be a JSON object' };
    }
    const raw = data as Record<string, unknown>;
    const problems: string[] = [];
    const unknown = Object.keys(raw).filter((k) => !KNOWN_KEYS.has(k));
    if (unknown.length) problems.push(`unknown config key(s): ${unknown.join(', ')} (ignored)`);

    let staticRules: string[] = [];
    if ('staticRules' in raw) {
      const errs = validate('config', { staticRules: raw['staticRules'] });
      if (errs.length) problems.push(...errs);
      else staticRules = raw['staticRules'] as string[];
    }

    let protect: string[] = [];
    if ('protect' in raw) {
      const errs = validate('config', { protect: raw['protect'] });
      if (errs.length) problems.push(...errs);
      else {
        // A .. in a pattern can't be matched the way its author meant. That entry alone is dropped: reading the whole
        // file as invalid would drop the repo's other protected files with it.
        const list = raw['protect'] as string[];
        const dotted = list.filter((p) => /(^|[\\/])\.\.([\\/]|$)/.test(p));
        protect = list.filter((p) => !dotted.includes(p));
        for (const p of dotted) problems.push(`protect entries can't contain .. (${p}); it is ignored`);
      }
    }

    let harnesses: Harness[] | undefined;
    if ('harnesses' in raw) {
      const errs = validate('config', { harnesses: raw['harnesses'] });
      if (errs.length) problems.push(...errs);
      else harnesses = raw['harnesses'] as Harness[];
    }

    let auditIgnore: string[] | undefined;
    if ('auditIgnore' in raw) {
      const errs = validate('config', { auditIgnore: raw['auditIgnore'] });
      if (errs.length) problems.push(...errs);
      else {
        const list = raw['auditIgnore'] as string[];
        const dotted = list.filter((p) => /(^|[\\/])\.\.([\\/]|$)/.test(p));
        auditIgnore = list.filter((p) => !dotted.includes(p));
        for (const p of dotted) problems.push(`auditIgnore entries can't contain .. (${p}); it is ignored`);
      }
    }

    let designReferences: string[] | undefined;
    if ('designReferences' in raw) {
      const errs = validate('config', { designReferences: raw['designReferences'] });
      if (errs.length) problems.push(...errs);
      else {
        const list = raw['designReferences'] as string[];
        const unsafe = list.filter((p) => isUnsafeRepoRelPath(p));
        designReferences = list.filter((p) => !unsafe.includes(p));
        for (const p of unsafe) problems.push(`designReferences entries must stay inside the repo (${p}); it is ignored`);
      }
    }

    const config: NexusConfig = {
      staticRules,
      protect,
      ...(harnesses !== undefined ? { harnesses } : {}),
      ...(auditIgnore !== undefined ? { auditIgnore } : {}),
      ...(designReferences !== undefined ? { designReferences } : {}),
    };
    return { config, problem: problems.length ? problems.join('; ') : null };
  } catch (e) {
    return { config: empty, problem: (e as Error).message };
  }
}
