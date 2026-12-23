/** One step of a diagram: a box in a flowchart, or a message in a sequence diagram. Places are in the drawing's units. */
export interface Step {
  id: string;
  label: string;
  /** Who a message goes between; null for a box. */
  between: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  els: Element[];
}
export interface StepLink {
  id: string;
  from: string;
  to: string;
  label: string;
}
export interface Chain {
  kind: 'steps' | 'messages';
  steps: Step[];
  links: StepLink[];
}

const nodeId = (el: Element) => el.id.replace(/^.*-flowchart-/, '').replace(/-\d+$/, '');
const middle = (s: Step) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
export const centreOf = middle;

/**
 * The two ends of a Mermaid link, from its id (`L_<from>_<to>_<n>`). Names may hold underscores, so the split that
 * leaves two known names is the right one; null when none does.
 */
export function linkEnds(id: string, known: string[]): [string, string] | null {
  const names = /^L_(.+)_\d+$/.exec(id)?.[1];
  if (!names) return null;
  for (const from of known) {
    if (!names.startsWith(`${from}_`)) continue;
    const to = names.slice(from.length + 1);
    if (known.includes(to)) return [from, to];
  }
  return null;
}

/** An element's words with a line break as a space, so two lines don't run together. */
function wordsOf(el: Element): string {
  const text = (node: Node): string => (node.nodeName.toLowerCase() === 'br' ? ' ' : node.nodeType === Node.TEXT_NODE ? (node.nodeValue ?? '') : Array.from(node.childNodes, text).join(''));
  return text(el).replace(/\s+/g, ' ').trim();
}

/**
 * Reads a drawn flowchart or sequence diagram back as a chain of steps and what links them, from the names Mermaid
 * leaves in its SVG. Any other kind of diagram has no steps, and is only panned and zoomed.
 */
export function readChain(svg: SVGSVGElement): Chain {
  const m = svg.getScreenCTM();
  if (!m) return { kind: 'steps', steps: [], links: [] };
  const inv = m.inverse();
  const place = (el: Element) => {
    const r = el.getBoundingClientRect();
    const a = new DOMPoint(r.left, r.top).matrixTransform(inv);
    const b = new DOMPoint(r.right, r.bottom).matrixTransform(inv);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  };
  const messages = Array.from(svg.querySelectorAll('[data-et="message"]'));
  if (messages.length > 0) return readMessages(svg, messages, place);

  const steps: Step[] = [];
  const nodes = Array.from(svg.querySelectorAll('g.node[id*="-flowchart-"]'));
  for (const g of nodes) {
    const id = nodeId(g);
    if (steps.some((s) => s.id === id)) continue;
    steps.push({ id, label: wordsOf(g.querySelector('.label') ?? g), between: null, ...place(g), els: [g] });
  }
  // A link to a stage's box goes to the first step inside it, and one from a box leaves its last.
  const stages = new Map<string, { first: string; last: string }>();
  for (const c of Array.from(svg.querySelectorAll('g.cluster'))) {
    const box = place(c);
    const inside = steps.filter((s) => {
      const p = middle(s);
      return p.x > box.x && p.x < box.x + box.w && p.y > box.y && p.y < box.y + box.h;
    });
    const [first, last] = [inside[0], inside.at(-1)];
    if (first && last) stages.set(c.id.replace(/^mermaid-\d+-/, ''), { first: first.id, last: last.id });
  }
  const names = new Map(Array.from(svg.querySelectorAll('.edgeLabels .label[data-id]'), (el) => [el.getAttribute('data-id') ?? '', wordsOf(el)]));
  const known = [...steps.map((s) => s.id), ...stages.keys()];
  const links: StepLink[] = [];
  for (const path of Array.from(svg.querySelectorAll('.flowchart-link[data-id]'))) {
    const id = path.getAttribute('data-id') ?? '';
    const ends = linkEnds(id, known);
    if (!ends) continue;
    const link = { id, from: stages.get(ends[0])?.last ?? ends[0], to: stages.get(ends[1])?.first ?? ends[1], label: names.get(id) ?? '' };
    links.push(link);
    // An arrowhead at both ends goes both ways.
    if (path.hasAttribute('marker-start')) links.push({ ...link, from: link.to, to: link.from });
  }
  return { kind: 'steps', steps, links };
}

function readMessages(svg: SVGSVGElement, lines: Element[], place: (el: Element) => { x: number; y: number; w: number; h: number }): Chain {
  const people = new Map(Array.from(svg.querySelectorAll('[data-et="participant"]'), (g) => [g.getAttribute('data-id') ?? '', wordsOf(g)]));
  const texts = Array.from(svg.querySelectorAll('.messageText'));
  const steps = lines.map((line, i): Step => {
    const text = texts[i];
    const who = (end: string) => people.get(line.getAttribute(end) ?? '') ?? '';
    return { id: `m${i + 1}`, label: text ? wordsOf(text) : '', between: `${who('data-from')} to ${who('data-to')}`, ...place(line), els: text ? [line, text] : [line] };
  });
  const links = steps.slice(1).map((s, i): StepLink => ({ id: `s${i + 1}`, from: `m${i + 1}`, to: s.id, label: '' }));
  return { kind: 'messages', steps, links };
}
