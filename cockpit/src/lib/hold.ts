const MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/**
 * Scrolls something into view, and again whenever `body` changes size, until the reader moves. Fonts and diagrams land
 * after the first scroll and change the height around the target; scroll anchoring alone doesn't always hold it.
 * Returns the clean-up.
 */
export function holdInView(body: Element, target: () => Element | null, block: ScrollLogicalPosition): () => void {
  target()?.scrollIntoView({ block });
  let held = true;
  const release = () => {
    held = false;
  };
  for (const m of MOVES) window.addEventListener(m, release, { passive: true });
  const sizes = new ResizeObserver(() => {
    if (held) target()?.scrollIntoView({ block });
  });
  sizes.observe(body);
  return () => {
    sizes.disconnect();
    for (const m of MOVES) window.removeEventListener(m, release);
  };
}
