import { describe, it, expect } from 'vitest';
import { runInNewContext } from 'node:vm';
import { BRIDGE_MAX_BYTES, BRIDGE_QUERY_PARAM, STUDIO_BRIDGE_SCRIPT, injectStudioBridge } from '../server/bridge.ts';

interface FakeActiveElement {
  tagName: string;
  isContentEditable: boolean;
  shadowRoot?: { activeElement: FakeActiveElement | null } | null;
}

function createFakeWindow(opts: {
  bodyStyle?: Record<string, string>;
  docElStyle?: Record<string, string>;
  consoleReturn?: unknown;
  withFontsReady?: boolean;
} = {}) {
  const sent: unknown[] = [];
  const docListeners = new Map<string, Array<(e?: unknown) => void>>();
  const winListeners = new Map<string, Array<{ fn: (e?: unknown) => void; capture: boolean }>>();
  const scrollCalls: unknown[] = [];
  const rafQueue: Array<() => void> = [];
  const timers: Array<{ fn: () => void; ms: number }> = [];
  const consoleCalls: unknown[][] = [];
  let nowMs = 1000;
  let resolveFonts: (() => void) | undefined;

  const docEl = { scrollHeight: 2000, dataset: {} as Record<string, string> };
  const body = { scrollHeight: 2000 };
  let activeElement: FakeActiveElement = { tagName: 'BODY', isContentEditable: false };

  const parent = {
    postMessage(msg: unknown) {
      sent.push(msg);
    },
  };

  const doc: {
    readyState: string;
    documentElement: typeof docEl;
    body: typeof body;
    readonly activeElement: FakeActiveElement;
    fonts?: { ready: Promise<void> };
    addEventListener(type: string, fn: (e?: unknown) => void): void;
  } = {
    readyState: 'loading',
    documentElement: docEl,
    body,
    get activeElement() {
      return activeElement;
    },
    addEventListener(type: string, fn: (e?: unknown) => void) {
      const list = docListeners.get(type) ?? [];
      list.push(fn);
      docListeners.set(type, list);
    },
  };
  if (opts.withFontsReady) {
    doc.fonts = {
      ready: new Promise<void>((resolve) => {
        resolveFonts = resolve;
      }),
    };
  }

  const win = {
    parent,
    innerHeight: 800,
    scrollY: 0,
    pageYOffset: 0,
    __nexusBridge: undefined as boolean | undefined,
    addEventListener(type: string, fn: (e?: unknown) => void, options?: boolean | { capture?: boolean; passive?: boolean }) {
      const list = winListeners.get(type) ?? [];
      const capture = options === true || (typeof options === 'object' && options?.capture === true);
      list.push({ fn, capture });
      winListeners.set(type, list);
    },
    scrollTo(opts: { top: number; behavior: string }) {
      scrollCalls.push(opts);
      win.scrollY = opts.top;
      win.pageYOffset = opts.top;
    },
  };

  const fakeConsole = {
    error: (...args: unknown[]) => {
      consoleCalls.push(args);
      return opts.consoleReturn;
    },
  };

  const emitDoc = (type: string, e?: unknown) => {
    for (const fn of docListeners.get(type) ?? []) fn(e);
  };
  const emitWin = (type: string, e?: unknown) => {
    for (const entry of winListeners.get(type) ?? []) entry.fn(e);
  };
  const flushRaf = () => {
    const batch = rafQueue.splice(0);
    for (const fn of batch) fn();
  };
  const flushTimers = () => {
    const batch = timers.splice(0);
    for (const t of batch) t.fn();
  };

  const sandbox: Record<string, unknown> = {
    window: win,
    document: doc,
    console: fakeConsole,
    performance: { now: () => nowMs },
    requestAnimationFrame: (fn: () => void) => {
      rafQueue.push(fn);
      return rafQueue.length;
    },
    setTimeout: (fn: () => void, ms = 0) => {
      timers.push({ fn, ms });
      return timers.length;
    },
    isFinite,
    Math,
  };
  if (opts.bodyStyle || opts.docElStyle) {
    sandbox['getComputedStyle'] = (el: unknown) => {
      if (el === body) return opts.bodyStyle ?? {};
      if (el === docEl) return opts.docElStyle ?? {};
      return {};
    };
  }

  return {
    sandbox,
    win,
    doc,
    docEl,
    body,
    parent,
    fakeConsole,
    consoleCalls,
    sent,
    scrollCalls,
    rafQueue,
    timers,
    winListeners,
    setNow: (ms: number) => {
      nowMs = ms;
    },
    setActive: (tagName: string, isContentEditable = false) => {
      activeElement = { tagName, isContentEditable };
    },
    setActiveElement: (el: FakeActiveElement) => {
      activeElement = el;
    },
    resolveFontsReady: () => resolveFonts?.(),
    emitDoc,
    emitWin,
    flushRaf,
    flushTimers,
    run: () => runInNewContext(STUDIO_BRIDGE_SCRIPT, sandbox),
  };
}

describe('studio bridge constants and script', () => {
  it('exports the documented query param and 5 MiB size limit', () => {
    expect(BRIDGE_QUERY_PARAM).toBe('nexus-bridge');
    expect(BRIDGE_MAX_BYTES).toBe(5 * 1024 * 1024);
  });

  it('never spoofs native nexus-theme-ready and contains no closing script tag', () => {
    expect(STUDIO_BRIDGE_SCRIPT).not.toContain('nexus-theme-ready');
    expect(STUDIO_BRIDGE_SCRIPT.toLowerCase()).not.toContain('</script');
    expect(() => new Function(STUDIO_BRIDGE_SCRIPT)).not.toThrow();
  });

  it('is idempotent and emits ready on DOMContentLoaded and load', () => {
    const env = createFakeWindow();
    env.run();
    env.run();
    expect(env.win.__nexusBridge).toBe(true);

    env.emitDoc('DOMContentLoaded');
    env.docEl.scrollHeight = 2400;
    env.doc.body.scrollHeight = 2400;
    env.emitWin('load');

    expect(env.sent).toEqual([
      { type: 'nexus-bridge-ready', scrollY: 0, maxScroll: 1200, docH: 2000 },
      { type: 'nexus-bridge-ready', scrollY: 0, maxScroll: 1600, docH: 2400 },
    ]);
  });

  it('throttles scroll with requestAnimationFrame and suppresses echo for 140ms after nexus-scroll-to', () => {
    const env = createFakeWindow();
    env.run();

    // Multiple scroll events collapse into one rAF message.
    env.win.scrollY = 300;
    env.emitWin('scroll');
    env.win.scrollY = 600;
    env.emitWin('scroll');
    expect(env.rafQueue).toHaveLength(1);
    env.flushRaf();
    expect(env.sent).toEqual([{ type: 'nexus-scroll', scrollY: 600, maxScroll: 1200, pct: 0.5 }]);

    // Ignore foreign message source.
    env.emitWin('message', { source: {}, data: { type: 'nexus-scroll-to', y: 100 } });
    expect(env.scrollCalls).toHaveLength(0);

    // Valid nexus-scroll-to by pct clamps and suppresses scroll echo for 140ms.
    env.sent.length = 0;
    env.setNow(2000);
    env.emitWin('message', { source: env.parent, data: { type: 'nexus-scroll-to', pct: 0.25 } });
    expect(env.scrollCalls).toEqual([{ top: 300, behavior: 'instant' }]);

    env.setNow(2100);
    env.emitWin('scroll');
    env.flushRaf();
    expect(env.sent).toEqual([]);

    env.setNow(2141);
    env.emitWin('scroll');
    env.flushRaf();
    expect(env.sent).toEqual([{ type: 'nexus-scroll', scrollY: 300, maxScroll: 1200, pct: 0.25 }]);

    // Valid nexus-scroll-to by y clamps to [0, maxScroll].
    env.emitWin('message', { source: env.parent, data: { type: 'nexus-scroll-to', y: 9999 } });
    expect(env.scrollCalls.at(-1)).toEqual({ top: 1200, behavior: 'instant' });
    env.emitWin('message', { source: env.parent, data: { type: 'nexus-scroll-to', y: -50 } });
    expect(env.scrollCalls.at(-1)).toEqual({ top: 0, behavior: 'instant' });

    // nexus-theme records data-nexus-theme without emitting nexus-theme-ready.
    env.emitWin('message', { source: env.parent, data: { type: 'nexus-theme', theme: 'dark' } });
    expect(env.docEl.dataset['nexusTheme']).toBe('dark');
    expect(env.sent.some((m) => (m as { type?: string }).type === 'nexus-theme-ready')).toBe(false);
  });

  it('forwards Escape only when focus is outside editable controls', () => {
    const env = createFakeWindow();
    env.run();

    env.setActive('BODY', false);
    env.emitWin('keydown', { key: 'Enter' });
    env.emitWin('keydown', { key: 'Escape' });
    expect(env.sent).toEqual([{ type: 'nexus-escape' }]);

    env.setActive('INPUT');
    env.emitWin('keydown', { key: 'Escape' });
    env.setActive('TEXTAREA');
    env.emitWin('keydown', { key: 'Escape' });
    env.setActive('SELECT');
    env.emitWin('keydown', { key: 'Escape' });
    env.setActive('DIV', true);
    env.emitWin('keydown', { key: 'Escape' });

    expect(env.sent).toHaveLength(1);
  });

  it('walks shadowRoot.activeElement to suppress Escape inside shadow DOM inputs', () => {
    const env = createFakeWindow();
    env.run();

    env.setActiveElement({
      tagName: 'CUSTOM-HOST',
      isContentEditable: false,
      shadowRoot: {
        activeElement: {
          tagName: 'INNER-HOST',
          isContentEditable: false,
          shadowRoot: {
            activeElement: { tagName: 'INPUT', isContentEditable: false },
          },
        },
      },
    });
    env.emitWin('keydown', { key: 'Escape' });
    expect(env.sent).toEqual([]);

    env.setActiveElement({
      tagName: 'CUSTOM-HOST',
      isContentEditable: false,
      shadowRoot: {
        activeElement: { tagName: 'BUTTON', isContentEditable: false },
      },
    });
    env.emitWin('keydown', { key: 'Escape' });
    expect(env.sent).toEqual([{ type: 'nexus-escape' }]);
  });

  it('emits nexus-telemetry with computed font, bg, and #RRGGBB bgHex including transparent body fallback', async () => {
    const bodyStyle = {
      fontFamily: 'Schibsted Grotesk, sans-serif',
      fontSize: '14px',
      backgroundColor: 'rgba(0, 0, 0, 0)',
    };
    const docElStyle = {
      backgroundColor: 'rgb(248, 248, 246)',
    };
    const env = createFakeWindow({ bodyStyle, docElStyle, withFontsReady: true });
    env.run();

    env.emitDoc('DOMContentLoaded');
    env.flushRaf();
    expect(env.sent.filter((m) => (m as { type?: string }).type === 'nexus-telemetry')).toEqual([
      {
        type: 'nexus-telemetry',
        fontFamily: 'Schibsted Grotesk, sans-serif',
        fontSize: '14px',
        bg: 'rgb(248, 248, 246)',
        bgHex: '#F8F8F6',
      },
    ]);

    // load emits again with updated styles, including translucent background -> bgHex: null.
    env.sent.length = 0;
    bodyStyle.backgroundColor = 'rgba(20, 20, 20, 0.5)';
    env.emitWin('load');
    env.flushRaf();
    expect(env.sent.filter((m) => (m as { type?: string }).type === 'nexus-telemetry')).toEqual([
      {
        type: 'nexus-telemetry',
        fontFamily: 'Schibsted Grotesk, sans-serif',
        fontSize: '14px',
        bg: 'rgba(20, 20, 20, 0.5)',
        bgHex: null,
      },
    ]);

    // document.fonts.ready schedules telemetry.
    env.sent.length = 0;
    bodyStyle.backgroundColor = 'rgb(17 34 51 / 1)';
    env.resolveFontsReady();
    await Promise.resolve();
    await Promise.resolve();
    env.flushRaf();
    expect(env.sent.filter((m) => (m as { type?: string }).type === 'nexus-telemetry')).toEqual([
      {
        type: 'nexus-telemetry',
        fontFamily: 'Schibsted Grotesk, sans-serif',
        fontSize: '14px',
        bg: 'rgb(17 34 51 / 1)',
        bgHex: '#112233',
      },
    ]);

    // nexus-theme schedules telemetry ~60ms later without spoofing nexus-theme-ready.
    env.sent.length = 0;
    bodyStyle.backgroundColor = 'rgb(20, 20, 20)';
    env.emitWin('message', { source: env.parent, data: { type: 'nexus-theme', theme: 'dark' } });
    expect(env.timers).toHaveLength(1);
    expect(env.timers[0]?.ms).toBe(60);
    env.flushTimers();
    env.flushRaf();
    expect(env.sent).toEqual([
      {
        type: 'nexus-telemetry',
        fontFamily: 'Schibsted Grotesk, sans-serif',
        fontSize: '14px',
        bg: 'rgb(20, 20, 20)',
        bgHex: '#141414',
      },
    ]);
  });

  it('captures JS, capture-phase resource, rejection, and non-invasive console.error safely', () => {
    const sentinel = Symbol('orig-return');
    const env = createFakeWindow({ consoleReturn: sentinel });
    env.run();

    // Error listener must be registered in capture phase.
    const errEntries = env.winListeners.get('error') ?? [];
    expect(errEntries).toHaveLength(1);
    expect(errEntries[0]?.capture).toBe(true);

    // JS error on window.
    env.emitWin('error', {
      target: env.win,
      message: 'Boom',
      filename: 'https://example.test/app.js',
      lineno: 12,
      colno: 4,
    });

    // Capture-phase resource error.
    env.emitWin('error', {
      target: { tagName: 'IMG', src: 'https://example.test/missing.png' },
    });

    // Unhandled promise rejection with Error object (cross-realm safe).
    env.emitWin('unhandledrejection', { reason: new TypeError('bad promise') });

    // Non-invasive console.error preserves original invocation, args, and return value,
    // and safe-stringifies circular objects without throwing.
    const circular: Record<string, unknown> = { label: 'node' };
    circular['self'] = circular;
    const ret = env.fakeConsole.error('failed:', circular);
    expect(ret).toBe(sentinel);
    expect(env.consoleCalls).toEqual([['failed:', circular]]);

    expect(env.sent).toEqual([
      {
        type: 'nexus-runtime-error',
        kind: 'js',
        message: 'Boom',
        source: 'https://example.test/app.js',
        line: 12,
        col: 4,
      },
      {
        type: 'nexus-runtime-error',
        kind: 'resource',
        message: 'Failed to load img: https://example.test/missing.png',
        source: 'https://example.test/missing.png',
      },
      {
        type: 'nexus-runtime-error',
        kind: 'rejection',
        message: 'TypeError: bad promise',
      },
      {
        type: 'nexus-runtime-error',
        kind: 'console',
        message: 'failed: [object Object]',
      },
    ]);
  });

  it('caps captured errors at 25, emits one overflow sentinel, and truncates long messages and sources', () => {
    const env = createFakeWindow();
    env.run();

    const longMsg = 'm'.repeat(700);
    const longSrc = 'https://example.test/' + 'a'.repeat(300);

    for (let i = 0; i < 30; i += 1) {
      env.emitWin('error', {
        target: env.win,
        message: i === 0 ? longMsg : `err-${i}`,
        filename: i === 0 ? longSrc : 'app.js',
        lineno: i + 1,
        colno: 1,
      });
    }

    expect(env.sent).toHaveLength(26);
    const first = env.sent[0] as { kind: string; message: string; source: string };
    expect(first.kind).toBe('js');
    expect(first.message).toHaveLength(500);
    expect(first.source).toHaveLength(240);

    const overflow = env.sent[25] as { type: string; kind: string; message: string };
    expect(overflow.type).toBe('nexus-runtime-error');
    expect(overflow.kind).toBe('overflow');
    expect(overflow.message).toContain('25');

    // Silent from every source from here on, without even reading what was logged; the page's own console still runs.
    let read = 0;
    const watched = {
      get name() {
        read += 1;
        return 'x';
      },
    };
    env.fakeConsole.error('late', watched);
    env.emitWin('unhandledrejection', { reason: watched });
    env.emitWin('error', { target: { tagName: 'IMG', src: 'https://example.test/late.png' } });
    expect(env.sent).toHaveLength(26);
    expect(read).toBe(0);
    expect(env.consoleCalls).toHaveLength(1);
  });

  it('names an SVG image by its address, and survives a value that throws when read', () => {
    const env = createFakeWindow();
    env.run();
    env.emitWin('error', { target: { tagName: 'image', href: { baseVal: 'plates/map.png', animVal: 'plates/map.png' } } });
    const hostile = new Proxy({}, {
      get() {
        throw new Error('no reading');
      },
    });
    env.emitWin('unhandledrejection', { reason: hostile });
    env.fakeConsole.error('saw', hostile);
    expect(env.sent).toEqual([
      { type: 'nexus-runtime-error', kind: 'resource', message: 'Failed to load image: plates/map.png', source: 'plates/map.png' },
      { type: 'nexus-runtime-error', kind: 'rejection', message: '[unserializable]' },
      { type: 'nexus-runtime-error', kind: 'console', message: 'saw [unserializable]' },
    ]);
  });
});

describe('injectStudioBridge', () => {
  const tag = `<script data-nexus-bridge="1">${STUDIO_BRIDGE_SCRIPT}</script>`;

  it('inserts immediately after <head>', () => {
    const html = '<!doctype html><html><head><title>Demo</title><script>window.x=1</script></head><body>Hi</body></html>';
    const out = injectStudioBridge(html);
    expect(out).toBe(`<!doctype html><html><head>${tag}<title>Demo</title><script>window.x=1</script></head><body>Hi</body></html>`);
  });

  it('inserts immediately after uppercase <HEAD> with attributes', () => {
    const html = '<HTML><HEAD lang="en"><meta charset="utf-8"></HEAD><body>Hi</body></HTML>';
    const out = injectStudioBridge(html);
    expect(out).toBe(`<HTML><HEAD lang="en">${tag}<meta charset="utf-8"></HEAD><body>Hi</body></HTML>`);
  });

  it('inserts immediately before the first <script> when <head> is absent', () => {
    const html = '<header>Top</header><script src="app.js"></script>';
    const out = injectStudioBridge(html);
    expect(out).toBe(`<header>Top</header>${tag}<script src="app.js"></script>`);
  });

  it('inserts at document start for plain HTML fragments without <head> or <script>', () => {
    const html = '<p>Plain fragment</p>';
    const out = injectStudioBridge(html);
    expect(out).toBe(`${tag}<p>Plain fragment</p>`);
  });

  it('does not treat <header> as <head>', () => {
    const html = '<header>No head here</header><main>Content</main>';
    const out = injectStudioBridge(html);
    expect(out).toBe(`${tag}<header>No head here</header><main>Content</main>`);
  });

  it('skips HTML comments containing <head> or <script> when finding injection point', () => {
    const commentedHead = '<!-- <head> fake --><!doctype html><html><head><title>Real</title></head><body>Hi</body></html>';
    expect(injectStudioBridge(commentedHead)).toBe(
      `<!-- <head> fake --><!doctype html><html><head>${tag}<title>Real</title></head><body>Hi</body></html>`,
    );

    const commentedScript = '<!-- <script>fake()</script> --><main>Body</main><script src="real.js"></script>';
    expect(injectStudioBridge(commentedScript)).toBe(
      `<!-- <script>fake()</script> --><main>Body</main>${tag}<script src="real.js"></script>`,
    );

    const unclosedComment = '<!-- <head><title>Commented out</title>';
    expect(injectStudioBridge(unclosedComment)).toBe(`${tag}${unclosedComment}`);
  });
});
