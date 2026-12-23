import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { moveTitles } from '../lib/mermaid-titles.ts';
import type { Theme } from '../lib/prefs.ts';
import { DiagramMap } from './DiagramMap.tsx';

let counter = 0;

/** The body type size in whole pixels; it grows with the window above 1920px, so diagrams redraw to match. */
function bodyPx(): number {
  return Math.round(parseFloat(getComputedStyle(document.body).fontSize)) || 14;
}

function useBodyPx(): number {
  const [px, setPx] = useState(bodyPx);
  useEffect(() => {
    const onResize = () => setPx(bodyPx());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return px;
}

type DiagramState = { kind: 'drawing' } | { kind: 'drawn'; svg: string; code: string } | { kind: 'failed'; message: string };

/** Draws Mermaid code in the cockpit's palette. Mermaid is loaded only when something asks for a diagram. */
export function useDiagram(code: string, theme: Theme): DiagramState {
  const [state, setState] = useState<DiagramState>({ kind: 'drawing' });
  const px = useBodyPx();
  useEffect(() => {
    let cancelled = false;
    const id = `mermaid-${++counter}`;
    import('mermaid')
      .then(async ({ default: mermaid }) => {
        // Read the theme's colours now, after the theme attribute on <html> has been applied.
        const css = getComputedStyle(document.documentElement);
        const v = (name: string) => css.getPropertyValue(name).trim();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          // The default look draws each border as a fading gradient; the classic one draws it solid.
          look: 'classic',
          // Its curved shapes are sketched from a seed in either look, and the default is a new one each time.
          handDrawnSeed: 1,
          fontFamily: '"Schibsted Grotesk", system-ui, sans-serif',
          themeVariables: {
            background: v('--inset'),
            primaryColor: v('--raise'),
            primaryTextColor: v('--ink'),
            primaryBorderColor: v('--line'),
            secondaryColor: v('--sheet'),
            tertiaryColor: v('--sheet'),
            lineColor: v('--g1'),
            textColor: v('--ink'),
            fontSize: `${px}px`,
          },
        });
        try {
          const { svg } = await mermaid.render(id, code);
          if (!cancelled) setState({ kind: 'drawn', svg, code });
        } catch (e) {
          document.getElementById(`d${id}`)?.remove();
          if (!cancelled) setState({ kind: 'failed', message: e instanceof Error ? e.message : String(e) });
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ kind: 'failed', message: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [code, theme, px]);
  return state;
}

export function DiagramFailed({ message, code }: { message: string; code: string }) {
  return (
    <div className="md-mermaid-error" role="note">
      <strong>This diagram could not be drawn.</strong>
      <pre>{message}</pre>
      <pre>{code}</pre>
    </div>
  );
}

/** A diagram in a document: drawn to the column's width, with a larger view to move around in. */
export function Mermaid({ code, theme }: { code: string; theme: Theme }) {
  const state = useDiagram(code, theme);
  if (state.kind === 'drawing') {
    return (
      <div className="md-mermaid" aria-busy="true">
        Drawing diagram…
      </div>
    );
  }
  if (state.kind === 'failed') return <DiagramFailed message={state.message} code={code} />;
  return <Drawn svg={state.svg} code={state.code} />;
}

function Drawn({ svg, code }: { svg: string; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const drawn = ref.current?.querySelector('svg');
    if (drawn) moveTitles(drawn);
  }, [svg]);
  return (
    <div className="md-diagram">
      <div className="md-mermaid" ref={ref} dangerouslySetInnerHTML={{ __html: svg }} />
      <button type="button" className="md-diagram-open" onClick={() => setOpen(true)}>
        Open larger
      </button>
      {open && createPortal(<LargerView svg={svg} code={code} onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}

/**
 * The browser's own modal: it holds the focus, closes on Escape and gives the focus back. Drawn outside the document,
 * whose reading styles would reach into it, and filled once it's open, so the map can measure its room.
 */
function LargerView({ svg, code, onClose }: { svg: string; code: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
    setShown(true);
  }, []);
  return (
    <dialog className="diagram-dialog" ref={dialog} aria-label="Diagram" onClose={onClose}>
      <div className="diagram-dialog-bar">
        <h2>Diagram</h2>
        <button type="button" className="btn ghost small" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      <div className="gm">{shown && <DiagramMap svg={svg} name={code} label="Diagram" />}</div>
    </dialog>
  );
}
