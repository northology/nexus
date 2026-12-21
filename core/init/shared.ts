import type { Harness } from '../harness.ts';

// Add-only edits to shared files a repo may already have (guardrail modular-init-additive): never change or remove an
// existing line or key. Each returns the whole new text, or why it stops.

export type SharedStatus = 'create' | 'add' | 'present' | 'conflict';
export interface SharedResult { status: SharedStatus; text?: string; reason?: string }

export const BLOCK_START = '<!-- nexus:start -->';
export const BLOCK_END = '<!-- nexus:end -->';
/** Codex's generated rules section, inside the nexus block: docs generate owns what lies between, by its marker. */
export const RULES_START = '<!-- nexus:rules:start -->';
export const RULES_END = '<!-- nexus:rules:end -->';

/** A block with its rules section emptied, so a section docs generate has filled still reads as the same block. */
const withoutSection = (text: string): string => text.replace(/<!-- nexus:rules:start -->[\s\S]*?<!-- nexus:rules:end -->/, `${RULES_START}\n${RULES_END}`);

const eolOf = (text: string): string => (text.includes('\r\n') ? '\r\n' : '\n');
const withEnd = (text: string, eol: string): string => (text === '' || text.endsWith('\n') ? text : `${text}${eol}`);

/** Lines (.gitignore, .ignore) appended when missing. */
export function addLines(current: string | null, lines: string[]): SharedResult {
  if (current === null) return { status: 'create', text: `${lines.join('\n')}\n` };
  const eol = eolOf(current);
  const have = new Set(current.split(/\r?\n/).map((l) => l.trim()));
  const missing = lines.filter((l) => !have.has(l));
  if (!missing.length) return { status: 'present' };
  return { status: 'add', text: `${withEnd(current, eol)}${missing.join(eol)}${eol}` };
}

/** The release marketplace: the repo's settings name where nexus is pulled from, so a fresh clone can install it. */
const MARKETPLACE_SOURCE = '{ "source": { "source": "github", "repo": "northology/nexus" } }';

/**
 * extraKnownMarketplaces.nexus (the release marketplace) and enabledPlugins["nexus@nexus"]: true in
 * .claude/settings.json, keeping every other key, the indentation and a BOM. An existing nexus marketplace entry is
 * left as it is, whatever its source (a development folder, say).
 */
export function addSettings(current: string | null): SharedResult {
  if (current === null) {
    return { status: 'create', text: `{\n  "extraKnownMarketplaces": {\n    "nexus": ${MARKETPLACE_SOURCE}\n  },\n  "enabledPlugins": {\n    "nexus@nexus": true\n  }\n}\n` };
  }
  const bom = current.startsWith('﻿') ? '﻿' : '';
  const raw = current.slice(bom.length);
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: 'conflict', reason: `isn't valid JSON (comments aren't allowed), so init won't rewrite it; add "extraKnownMarketplaces": { "nexus": ${MARKETPLACE_SOURCE} } and "enabledPlugins": { "nexus@nexus": true } by hand` };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return { status: 'conflict', reason: "isn't a JSON object" };
  const settings = data as Record<string, unknown>;
  const enabled = settings['enabledPlugins'] ?? {};
  if (typeof enabled !== 'object' || enabled === null || Array.isArray(enabled)) return { status: 'conflict', reason: "enabledPlugins isn't an object" };
  const markets = settings['extraKnownMarketplaces'] ?? {};
  if (typeof markets !== 'object' || markets === null || Array.isArray(markets)) return { status: 'conflict', reason: "extraKnownMarketplaces isn't an object" };
  const plugins = enabled as Record<string, unknown>;
  if (plugins['nexus@nexus'] !== undefined && plugins['nexus@nexus'] !== true) {
    return { status: 'conflict', reason: `enabledPlugins["nexus@nexus"] is set to ${JSON.stringify(plugins['nexus@nexus'])}; init won't change it` };
  }
  const needPlugin = plugins['nexus@nexus'] === undefined;
  const needMarket = (markets as Record<string, unknown>)['nexus'] === undefined;
  if (!needPlugin && !needMarket) return { status: 'present' };
  let text = raw;
  if (needPlugin) {
    const at = openings(text, 'enabledPlugins');
    text = at.key === -1 ? insertMember(text, at.root, '"enabledPlugins": { "nexus@nexus": true }') : insertMember(text, at.key, '"nexus@nexus": true');
  }
  if (needMarket) {
    const at = openings(text, 'extraKnownMarketplaces');
    text = at.key === -1
      ? insertMember(text, at.root, `"extraKnownMarketplaces": { "nexus": ${MARKETPLACE_SOURCE} }`)
      : insertMember(text, at.key, `"nexus": ${MARKETPLACE_SOURCE}`);
  }
  return { status: 'add', text: `${bom}${text}` };
}

/** Just after the root object's `{`, and after the `{` of the named top-level object (-1 when absent). raw is a JSON object. */
function openings(raw: string, name: string): { root: number; key: number } {
  let depth = 0;
  let root = -1;
  let enabled = -1;
  let start = -1;
  let inString = false;
  let escaped = false;
  let lastString = '';
  let key = '';
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') {
        inString = false;
        lastString = JSON.parse(raw.slice(start, i + 1)) as string;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      start = i;
    } else if (c === ':' && depth === 1) key = lastString;
    else if (c === ',' && depth === 1) key = '';
    else if (c === '{' || c === '[') {
      depth += 1;
      if (depth === 1) root = i + 1;
      else if (depth === 2 && c === '{' && key === name) enabled = i + 1;
    } else if (c === '}' || c === ']') depth -= 1;
  }
  return { root, key: enabled };
}

/**
 * The member as the object's first, right after its `{`: on a new line with the next member's indentation when the
 * object spans lines, so no existing line changes; inline otherwise. An empty object gets just the member.
 */
function insertMember(raw: string, at: number, member: string): string {
  const after = raw.slice(at);
  const gap = /^\s*/.exec(after)?.[0] ?? '';
  if (after.slice(gap.length).startsWith('}')) return `${raw.slice(0, at)} ${member} ${after.slice(gap.length)}`;
  if (gap.includes('\n')) {
    const eol = eolOf(raw);
    const indent = gap.slice(gap.lastIndexOf('\n') + 1);
    return `${raw.slice(0, at)}${eol}${indent}${member},${after}`;
  }
  return `${raw.slice(0, at)} ${member},${after}`;
}

/** The nexus block in CLAUDE.md, appended after a blank line. A different block already there is a conflict. */
export function addBlock(current: string | null, block: string): SharedResult {
  if (current === null) return { status: 'create', text: block };
  const eol = eolOf(current);
  const start = current.indexOf(BLOCK_START);
  if (start === -1) {
    const body = withEnd(current, eol);
    const gap = body === '' || body.endsWith(`${eol}${eol}`) ? '' : eol;
    return { status: 'add', text: `${body}${gap}${block.replace(/\r?\n/g, eol)}` };
  }
  const end = current.indexOf(BLOCK_END, start);
  if (end === -1) return { status: 'conflict', reason: `has ${BLOCK_START} with no ${BLOCK_END}` };
  const existing = withoutSection(current.slice(start, end + BLOCK_END.length).replace(/\r\n/g, '\n'));
  const wanted = withoutSection(block.replace(/\r?\n/g, '\n').trimEnd());
  return existing === wanted
    ? { status: 'present' }
    : { status: 'conflict', reason: 'already has a nexus block with other content (such as an older 1.4.x block); init leaves it alone — update the block by hand or run `nexus docs upgrade --sync-blocks` once available' };
}

/**
 * Add-only merge for .nexus/config.json: preserves existing staticRules, protect, harnesses, and any unknown keys
 * while appending missing staticRules and harnesses.
 */
export function addConfig(current: string | null, want: { staticRules: string[]; harnesses: Harness[] }): SharedResult {
  const unique = <T>(items: T[]): T[] => [...new Set(items)];
  if (current === null) {
    const obj: Record<string, unknown> = {
      staticRules: unique(want.staticRules),
      harnesses: unique(want.harnesses),
    };
    return { status: 'create', text: `${JSON.stringify(obj, null, 2)}\n` };
  }
  const bom = current.startsWith('﻿') ? '﻿' : '';
  const raw = current.slice(bom.length);
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: 'conflict', reason: "isn't valid JSON; fix .nexus/config.json before running init" };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return { status: 'conflict', reason: "isn't a JSON object" };
  const obj = { ...(data as Record<string, unknown>) };
  const prevRules = obj['staticRules'];
  if (prevRules !== undefined && (!Array.isArray(prevRules) || !prevRules.every((x) => typeof x === 'string'))) {
    return { status: 'conflict', reason: "staticRules isn't an array of strings" };
  }
  const prevHarnesses = obj['harnesses'];
  if (prevHarnesses !== undefined && (!Array.isArray(prevHarnesses) || !prevHarnesses.every((x) => typeof x === 'string'))) {
    return { status: 'conflict', reason: "harnesses isn't an array of strings" };
  }
  const rulesList = prevRules ? [...prevRules] : [];
  const harnessesList = prevHarnesses ? [...prevHarnesses] : [];
  let changed = false;
  for (const r of want.staticRules) {
    if (!rulesList.includes(r)) {
      rulesList.push(r);
      changed = true;
    }
  }
  for (const h of want.harnesses) {
    if (!harnessesList.includes(h)) {
      harnessesList.push(h);
      changed = true;
    }
  }
  if (!changed && prevRules !== undefined && prevHarnesses !== undefined) return { status: 'present' };
  obj['staticRules'] = rulesList;
  obj['harnesses'] = harnessesList;
  return { status: 'add', text: `${bom}${JSON.stringify(obj, null, 2)}\n` };
}
