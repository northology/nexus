import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { centreOf, readChain, type Chain, type Step } from '../lib/diagram-steps.ts';
import { moveTitles } from '../lib/mermaid-titles.ts';
import { allShown, centred, dotGap, fitView, followScale, held, openingView, READING, shownPart, stepShown, zoomed, type Box, type PanView } from '../lib/pan-zoom.ts';

interface DiagramMapProps {
  svg: string;
  /** What the drawing is of. The same name drawn again (another theme) keeps its place and its chosen step. */
  name: string;
  label: string;
  /** Plain words for who acts at a step, shown under its name. */
  actor?: (step: string) => string;
  /** Shown below the chosen step's links. */
  children?: ReactNode;
}

const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const GLIDE_MS = 260;

/**
 * A drawing to move around in: drag or scroll to move, Ctrl and scroll (or pinch) to zoom, arrows, + − and 0 from the
 * keyboard. Its steps can be chosen, and the panel beside it says what each comes from and goes to, so a chain is
 * followed in words as well as by eye.
 */
export function DiagramMap({ svg, name, label, actor, children }: DiagramMapProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const percent = useRef<HTMLOutputElement>(null);
  const mini = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLParagraphElement>(null);
  const frame = useRef<SVGRectElement>(null);
  const view = useRef<PanView>({ x: 0, y: 0, k: 1 });
  const placed = useRef<string | null>(null);
  /** Whether the reader has moved the map: until then it's placed afresh whenever its room changes. */
  const moved = useRef(false);
  const glide = useRef(0);
  /** Set when the panel's own link was followed: that link is gone, so the focus moves to the new step's name. */
  const followed = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const press = useRef<{ target: EventTarget; moved: boolean; x: number; y: number } | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [chain, setChain] = useState<Chain>({ kind: 'steps', steps: [], links: [] });
  const [chosen, setChosen] = useState<string | null>(null);

  const drawing = () => canvas.current?.querySelector('svg') ?? null;
  const pane = () => ({ w: stage.current?.clientWidth || 1, h: stage.current?.clientHeight || 1 });

  /** Puts the current view on the drawing, its dotted ground, the percentage and the small map. */
  const show = (b: Box | null = box) => {
    const el = drawing();
    const ground = canvas.current;
    if (!el || !ground || !b) return;
    const size = pane();
    view.current = held(view.current, b, size);
    const { x, y, k } = view.current;
    el.setAttribute('viewBox', `${x} ${y} ${size.w / k} ${size.h / k}`);
    ground.style.backgroundSize = `${dotGap(k)}px ${dotGap(k)}px`;
    ground.style.backgroundPosition = `${-x * k}px ${-y * k}px`;
    if (tip.current) tip.current.hidden = moved.current;
    if (percent.current) percent.current.textContent = `${Math.round(k * 100)}%`;
    const part = shownPart(view.current, b, size);
    const f = frame.current;
    if (mini.current) mini.current.hidden = allShown(view.current, b, size);
    if (f) for (const [attr, v] of Object.entries({ x: part?.x ?? 0, y: part?.y ?? 0, width: part?.w ?? 0, height: part?.h ?? 0 })) f.setAttribute(attr, String(v));
  };
  const jump = (to: PanView) => {
    cancelAnimationFrame(glide.current);
    moved.current = true;
    view.current = to;
    show();
  };
  const go = (to: PanView) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return jump(to);
    cancelAnimationFrame(glide.current);
    moved.current = true;
    const from = view.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      const e = 1 - (1 - t) ** 3;
      view.current = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e };
      show();
      if (t < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  };
  const zoom = (factor: number, at?: { x: number; y: number }) => {
    if (box) jump(zoomed(view.current, factor, box, pane(), at));
  };
  const move = (dx: number, dy: number) => jump({ ...view.current, x: view.current.x - dx / view.current.k, y: view.current.y - dy / view.current.k });

  // Reads a newly drawn diagram: its size and its steps, measured before its own viewBox is replaced.
  useLayoutEffect(() => {
    const el = drawing();
    if (!el) return;
    el.removeAttribute('style');
    el.setAttribute('width', '100%');
    el.setAttribute('height', '100%');
    moveTitles(el);
    const [x = 0, y = 0, w = 1, h = 1] = (el.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
    const b = { x, y, w, h };
    const read = readChain(el);
    const first = read.steps[0];
    if (placed.current !== name) {
      placed.current = name;
      moved.current = false;
      cancelAnimationFrame(glide.current);
      view.current = openingView(b, pane(), first ? centreOf(first) : null);
      setChosen(first?.id ?? null);
      if (panel.current) panel.current.scrollTop = 0;
    }
    setBox(b);
    setChain(read);
    show(b);
  }, [svg, name]);

  // The small map is drawn after the size is known; this puts its frame in place.
  useLayoutEffect(() => show(), [box]);

  // Marks the chosen step and its links, drawn over the others so a crossing never hides them.
  useLayoutEffect(() => {
    const near = new Set(chain.links.filter((l) => l.from === chosen || l.to === chosen).map((l) => l.id));
    for (const s of chain.steps) {
      for (const el of s.els) {
        el.classList.toggle('step-on', s.id === chosen);
        el.classList.toggle('step-you', /^You\b/.test(s.label));
      }
    }
    const el = drawing();
    if (!el) return;
    for (const path of Array.from(el.querySelectorAll('.flowchart-link[data-id]'))) {
      const on = near.has(path.getAttribute('data-id') ?? '');
      path.classList.toggle('link-on', on);
      if (on) path.parentNode?.append(path);
    }
    for (const g of Array.from(el.querySelectorAll('.edgeLabels > .edgeLabel'))) g.classList.toggle('link-on', near.has(g.querySelector('.label')?.getAttribute('data-id') ?? ''));
  }, [chain, chosen]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    // React listens for the wheel passively, which can't stop the page behind from scrolling or the browser zooming.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * 0.0022), { x: e.clientX - r.left, y: e.clientY - r.top });
      else if (e.shiftKey && e.deltaX === 0) move(-e.deltaY, 0);
      else move(-e.deltaX, -e.deltaY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const sizes = new ResizeObserver(() => {
      const first = chain.steps[0];
      if (box && !moved.current) view.current = openingView(box, pane(), first ? centreOf(first) : null);
      show();
    });
    sizes.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      sizes.disconnect();
    };
  }, [box, chain]);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  const choose = (s: Step, follow: boolean) => {
    setChosen(s.id);
    if (panel.current) panel.current.scrollTop = 0;
    followed.current = follow;
    const { k } = view.current;
    if (follow) go(centred(centreOf(s), followScale(k), pane()));
    else if (!stepShown(s, view.current, pane())) go(centred(centreOf(s), k, pane()));
  };
  useLayoutEffect(() => {
    if (!followed.current) return;
    followed.current = false;
    panel.current?.querySelector<HTMLElement>('.step')?.focus({ preventScroll: true });
  }, [chosen]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(glide.current);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) press.current = { target: e.target, moved: false, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(e.pointerId);
    const p = press.current;
    if (!last || !p) return;
    if (!p.moved) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) return;
      p.moved = true;
      // Held only once it's a drag, so a plain press still lands on the step under it.
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset['dragging'] = 'true';
    }
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    if (other) {
      const r = e.currentTarget.getBoundingClientRect();
      const apart = (a: { x: number; y: number }) => Math.max(1, Math.hypot(a.x - other.x, a.y - other.y));
      zoom(apart(now) / apart(last), { x: (now.x + other.x) / 2 - r.left, y: (now.y + other.y) / 2 - r.top });
    } else move(now.x - last.x, now.y - last.y);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) return;
    const p = press.current;
    press.current = null;
    delete e.currentTarget.dataset['dragging'];
    if (!p || p.moved || e.type === 'pointercancel') return;
    const s = chain.steps.find((x) => x.els.some((el) => el.contains(p.target as Node)));
    if (s) choose(s, false);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const arrow = ARROWS[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (arrow) move(-arrow[0] * 60, -arrow[1] * 60);
    else if (e.key === '+' || e.key === '=') zoom(1.25);
    else if (e.key === '-') zoom(0.8);
    else if (e.key === '0' && box) go(fitView(box, pane()));
    else return;
    e.preventDefault();
  };

  const step = chain.steps.find((s) => s.id === chosen) ?? null;
  const small = box ? Math.min(150 / box.w, 150 / box.h) : 1;
  return (
    <>
      <section className="gm-stage" ref={stage} aria-label={label}>
        <div
          className="gm-canvas"
          ref={canvas}
          tabIndex={0}
          role="application"
          aria-label={`${label}. Arrow keys move, plus and minus zoom, 0 shows the whole map.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="gm-tip" ref={tip}>
          Drag or scroll to move. Ctrl + scroll to zoom.{step ? ' Select a step to follow it.' : ''}
        </p>
        <div className="gm-hud gm-zoom" role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" onClick={() => zoom(0.8)}>
            −
          </button>
          <output aria-live="off" ref={percent} />
          <button type="button" aria-label="Zoom in" onClick={() => zoom(1.25)}>
            +
          </button>
          <button type="button" onClick={() => box && go(fitView(box, pane()))}>
            Fit map
          </button>
          {step && (
            <button type="button" onClick={() => go(centred(centreOf(step), READING, pane()))}>
              Selected step
            </button>
          )}
        </div>
        {box && (
          <div className="gm-hud gm-mini" aria-hidden="true" ref={mini}>
            <svg
              viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
              width={box.w * small}
              height={box.h * small}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                go(centred({ x: box.x + ((e.clientX - r.left) / r.width) * box.w, y: box.y + ((e.clientY - r.top) / r.height) * box.h }, view.current.k, pane()));
              }}
            >
              {chain.steps.map((s) => (
                <rect key={s.id} className={s.id === chosen ? 'n on' : 'n'} x={s.x} y={s.y} width={s.w} height={Math.max(s.h, 6)} rx="6" />
              ))}
              <rect className="v" ref={frame} strokeWidth={1.5 / small} />
            </svg>
          </div>
        )}
      </section>
      {(step || children) && (
        <aside className="gm-read" ref={panel} aria-label="Selected step">
          {step && <StepPanel chain={chain} step={step} actor={actor} onChoose={(s) => choose(s, true)} />}
          {children}
        </aside>
      )}
    </>
  );
}

function StepPanel({ chain, step, actor, onChoose }: { chain: Chain; step: Step; actor: ((label: string) => string) | undefined; onChoose: (s: Step) => void }) {
  const messages = chain.kind === 'messages';
  const list = (title: string, way: 'in' | 'out', none: string) => (
    <section>
      <h3>{title}</h3>
      <ul className="gm-links">
        {chain.links
          .filter((l) => (way === 'in' ? l.to : l.from) === step.id)
          .map((l) => {
            const other = chain.steps.find((s) => s.id === (way === 'in' ? l.from : l.to));
            if (!other) return null;
            return (
              <li key={l.id}>
                <button type="button" onClick={() => onChoose(other)}>
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path d={way === 'in' ? 'M11 2.5v5H3M6 4.5l-3 3 3 3' : 'M2 7h10M8.5 3.5 12 7l-3.5 3.5'} />
                  </svg>
                  <span>{other.label}</span>
                  {l.label && <em>{l.label}</em>}
                </button>
              </li>
            );
          })}
        {!chain.links.some((l) => (way === 'in' ? l.to : l.from) === step.id) && <li className="none">{none}</li>}
      </ul>
    </section>
  );
  const under = step.between ?? actor?.(step.label);
  return (
    <>
      <div aria-live="polite">
        <h2>{messages ? `Message ${chain.steps.indexOf(step) + 1} of ${chain.steps.length}` : 'Selected step'}</h2>
        <p className="step" tabIndex={-1}>
          {step.label}
        </p>
        {under && <p className="who">{under}</p>}
      </div>
      {list(messages ? 'Before it' : 'Comes from', 'in', 'Nothing: the chain starts here')}
      {list(messages ? 'After it' : 'Goes to', 'out', 'Nothing: the chain ends here')}
    </>
  );
}
