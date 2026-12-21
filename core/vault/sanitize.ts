import { stringify } from 'yaml';
import { readFrontmatter } from './frontmatter.ts';
import { readMarker } from './generated.ts';
import { scanBody } from './links.ts';

const OWN_FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const LEADING_HR = /^---(?=[ \t]*(?:\r?\n|$))/;

export interface SanitizeOptions {
  /** Vault class for the archived note (defaults to 'report'). */
  cls?: string;
  /** Build name written into the archived frontmatter. */
  build: string;
  /** Destination path (repo-relative, forward slashes), checked for assets/ and .txt fallback. */
  dest: string;
}

/** Backtick fence strictly longer than any backtick run inside `body` (at least 3 backticks). */
function safeFence(body: string): string {
  let max = 2;
  for (const m of body.matchAll(/`+/g)) {
    if (m[0].length > max) max = m[0].length;
  }
  return '`'.repeat(max + 1);
}

/**
 * Normalizes a markdown file for the vault archive: strips any leading UTF-8 BOM, fences valid leading YAML
 * frontmatter into a collision-safe yaml code block so foreign tags/status/keys never trip nexus docs check, rewrites
 * a bare leading `---` horizontal rule to `***`, and falls back to `.txt` verbatim when the emitted body would be
 * blocked by the vault checker (JS query block, inside assets/, or carrying a generated marker).
 */
export function sanitizeArchivedMarkdown(text: string, opts: SanitizeOptions): { dest: string; text: string } {
  const clean = text.replace(/^\uFEFF/, '');
  const own = OWN_FRONTMATTER.exec(clean);
  const fm = own ? readFrontmatter(clean) : null;
  const hasYaml = own !== null && fm !== null && fm.error === null && fm.data !== null && Object.keys(fm.data).length > 0;
  const rest = hasYaml ? clean.slice(own[0].length) : LEADING_HR.test(clean) ? clean.replace(LEADING_HR, '***') : clean;
  const ownBody = hasYaml ? (own[1] ?? '') : '';
  const fence = hasYaml ? safeFence(ownBody) : '';
  const yaml = hasYaml ? `${fence}yaml\n${ownBody}\n${fence}\n` : '';
  const body = `${yaml}${rest}`;
  const blocked =
    scanBody(body.replace(/\r\n/g, '\n').split('\n'), 1).jsBlocks.length > 0 ||
    opts.dest.split('/').includes('assets') ||
    readMarker(clean) !== null;
  if (blocked) return { dest: `${opts.dest}.txt`, text };
  return { dest: opts.dest, text: `---\n${stringify({ class: opts.cls ?? 'report', component: 'shared', build: opts.build })}---\n${body}` };
}
