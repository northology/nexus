import { segments, slugify } from './markdown.ts';
import { formatHash, parseHash } from './route.ts';

/** The Guidance section's tabs, in order. Each is one Markdown file in reference/guide/. */
export const GUIDE_PAGES = [
  { key: 'overview', label: 'Start here' },
  { key: 'flow', label: 'How it works' },
  { key: 'commands', label: 'Commands' },
  { key: 'reference', label: 'Reference' },
] as const;
export type GuidePage = (typeof GUIDE_PAGES)[number]['key'];

/** Pages that were renamed, so an old address still opens the right one. */
const RENAMED: Record<string, GuidePage> = { views: 'reference' };

/**
 * The guide's own links (`#/guidance/...`) with the chosen build added, so following one in a checkout with several
 * builds doesn't drop the cockpit back to the build picker.
 */
export function keepBuildInLinks(text: string, build: string | null): string {
  if (!build) return text;
  return text.replace(/\]\((#\/guidance\/[^)\s]*)\)/g, (_, href: string) => {
    const route = parseHash(href);
    return `](${formatHash({ ...route, params: { build, ...route.params } })})`;
  });
}

/** The tab a route names; anything else is the first. */
export function guidePage(sub: string | null): GuidePage {
  return GUIDE_PAGES.find((p) => p.key === sub)?.key ?? RENAMED[sub ?? ''] ?? 'overview';
}

/** One heading's worth of a guide page: what a list shows, and what opens beside it. */
export interface GuideEntry {
  id: string;
  title: string;
  /** The `##` heading an entry sits under; empty for a `##` section itself. */
  group: string;
  text: string;
}

/** The command index in commands.md is for reading the file on its own; the cockpit's list takes its place. */
const INDEX = /<!-- generated:commands:start -->[\s\S]*?(?=\n## )/;

/**
 * Splits a guide page at its headings: into its `##` sections, or into the `###` entries under them. A heading inside a
 * code block isn't one. Deeper headings move up a level, since the entry's own title is drawn by the page.
 */
export function guideEntries(md: string, depth: 2 | 3): GuideEntry[] {
  const out: GuideEntry[] = [];
  let group = '';
  let at: { title: string; lines: string[] } | null = null;
  const close = () => {
    if (at) out.push({ id: slugify(at.title), title: at.title, group, text: at.lines.join('\n').trim() });
    at = null;
  };
  for (const seg of segments(md.replaceAll('\r\n', '\n').replace(INDEX, ''))) {
    if (seg.code) {
      at?.lines.push(seg.text);
      continue;
    }
    for (const line of seg.text.split('\n')) {
      const m = /^(#{1,3}) +(.+?) *$/.exec(line);
      const level = m?.[1]?.length ?? 0;
      if (level === 0 || level > depth) {
        at?.lines.push(depth === 3 ? line.replace(/^####(?= )/, '###') : line);
        continue;
      }
      close();
      if (level === depth) at = { title: m?.[2] ?? '', lines: [] };
      else if (level === 2) group = m?.[2] ?? '';
    }
  }
  close();
  return out;
}

/** A map and the same story in words, from a section that opens with a diagram. */
export function splitMap(text: string): { code: string; words: string } {
  const m = /```mermaid\n([\s\S]*?)\n```/.exec(text);
  return { code: m?.[1] ?? '', words: (m ? text.replace(m[0], '') : text).trim() };
}

/** What the list says a map holds: its steps, or its messages. */
export function mapSize(code: string): string {
  if (code.startsWith('sequenceDiagram')) {
    return `${code.split('\n').filter((l) => /-{1,2}>>/.test(l)).length} messages`;
  }
  const ids = new Set<string>();
  for (const line of code.split('\n')) {
    if (/^\s*subgraph\b/.test(line)) continue;
    for (const m of line.replace(/"[^"]*"/g, '').matchAll(/\b([A-Za-z]\w*)(?=[[({])/g)) ids.add(m[1] ?? '');
  }
  return `${ids.size} steps`;
}

/** Plain words for who acts at a step, from how the guide's maps label it. */
export function guideActor(label: string): string {
  if (/^You\b/.test(label)) return 'You decide or start this step';
  if (/^nexus\b/.test(label)) return 'nexus does this';
  if (/^(The )?agent\b/i.test(label)) return 'The agent does this';
  if (/\?$/.test(label)) return 'A check: the answer picks the path';
  return 'A step on the way';
}

/** The first sentence, as plain text: what a closed part says about itself. */
export function firstSentence(text: string): string {
  const flat = (text.split('\n\n')[0] ?? '').replace(/\s+/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '');
  return /^.*?[.?!](?= [A-Z]|$)/.exec(flat)?.[0] ?? flat;
}

/**
 * The entries a search leaves, names first: one whose title holds every word comes before one that only mentions them.
 * With nothing typed, every entry under its own group.
 */
export function searchEntries(entries: GuideEntry[], query: string): { heading: string; entries: GuideEntry[] }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    const groups: { heading: string; entries: GuideEntry[] }[] = [];
    for (const e of entries) {
      const last = groups.at(-1);
      if (last?.heading === e.group) last.entries.push(e);
      else groups.push({ heading: e.group, entries: [e] });
    }
    return groups;
  }
  const has = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const named = entries.filter((e) => has(e.title));
  const mentions = entries.filter((e) => !named.includes(e) && has(`${e.title} ${e.text}`));
  return [
    { heading: 'Name matches', entries: named },
    { heading: 'Mentions', entries: mentions },
  ].filter((g) => g.entries.length > 0);
}

/**
 * Where an address lands: its tab, and the heading on it. A heading that has moved to another tab is followed there,
 * and one that has gained a word ("table" is now "table-view") is still found, so saved links keep working.
 */
export function guidePlace(sub: string | null, heading: string | null, ids: Record<GuidePage, string[]>): { page: GuidePage; id: string | null } {
  const page = guidePage(sub);
  if (!heading) return { page, id: null };
  const order = [page, ...GUIDE_PAGES.map((p) => p.key).filter((k) => k !== page)];
  for (const p of order) if (ids[p].includes(heading)) return { page: p, id: heading };
  const longer = ids[page].find((id) => id.startsWith(`${heading}-`));
  return { page, id: longer ?? null };
}
