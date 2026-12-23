/** Query parameter that opts a study HTML GET request into the read-only studio bridge. */
export const BRIDGE_QUERY_PARAM = 'nexus-bridge';

/** Largest HTML file (in bytes) eligible for bridge injection; larger files stream raw bytes untouched. */
export const BRIDGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Idempotent, read-only pure-JS bridge injected strictly on opt-in `?nexus-bridge=1` HTML GET requests.
 * Communicates solely via postMessage, carries no cockpit origin or tokens, and never spoofs native theme readiness.
 */
export const STUDIO_BRIDGE_SCRIPT = `(function () {
  if (window.__nexusBridge) return;
  window.__nexusBridge = true;
  var suppressUntil = 0;
  var raf = 0;
  var MAX_ERRORS = 25;
  var MAX_MSG = 500;
  var MAX_SRC = 240;
  var errCount = 0;
  var overflowSent = false;
  function metrics() {
    var de = document.documentElement;
    var b = document.body;
    var docH = Math.max(de ? de.scrollHeight : 0, b ? b.scrollHeight : 0);
    var maxScroll = Math.max(0, docH - window.innerHeight);
    var scrollY = window.scrollY || window.pageYOffset || 0;
    return { scrollY: scrollY, maxScroll: maxScroll, docH: docH, pct: maxScroll > 0 ? scrollY / maxScroll : 0 };
  }
  function send(msg) {
    try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*'); } catch (_) {}
  }
  function clip(s, max) {
    var str = String(s);
    return str.length > max ? str.slice(0, max) : str;
  }
  function safeStr(v) {
    try {
      if (typeof v === 'string') return clip(v, MAX_MSG);
      if (v === null || v === undefined) return String(v);
      if (v instanceof Error || (typeof v === 'object' && typeof v.name === 'string' && typeof v.message === 'string' && typeof v.stack === 'string')) {
        return clip((v.name ? v.name + ': ' : '') + v.message, MAX_MSG);
      }
      if (typeof v === 'object') {
        try { return clip(JSON.stringify(v), MAX_MSG); } catch (_) { return clip(Object.prototype.toString.call(v), MAX_MSG); }
      }
      return clip(String(v), MAX_MSG);
    } catch (_) { return '[unserializable]'; }
  }
  function assetUrl(el) {
    var u = el.src || el.href || '';
    if (u && typeof u === 'object') u = u.baseVal;
    return typeof u === 'string' ? u : '';
  }
  function emitError(kind, message, source, line, col) {
    if (errCount >= MAX_ERRORS) {
      if (!overflowSent) {
        overflowSent = true;
        send({ type: 'nexus-runtime-error', kind: 'overflow', message: 'Additional runtime errors suppressed (limit ' + MAX_ERRORS + ')' });
      }
      return;
    }
    errCount += 1;
    var msg = { type: 'nexus-runtime-error', kind: kind, message: clip(message, MAX_MSG) };
    if (source) msg.source = clip(source, MAX_SRC);
    if (typeof line === 'number' && isFinite(line)) msg.line = line;
    if (typeof col === 'number' && isFinite(col)) msg.col = col;
    send(msg);
  }
  window.addEventListener('error', function (e) {
    if (!e || overflowSent) return;
    if (!e.target || e.target === window) {
      emitError('js', safeStr(e.message || e.error || 'Script error'), e.filename || undefined, e.lineno, e.colno);
      return;
    }
    var t = e.target;
    if (t && t.tagName) {
      var url = assetUrl(t);
      var tag = String(t.tagName).toLowerCase();
      emitError('resource', 'Failed to load ' + tag + (url ? ': ' + url : ''), url || undefined);
    }
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    if (overflowSent) return;
    emitError('rejection', safeStr(e ? e.reason : 'Unhandled rejection'));
  });
  if (typeof console !== 'undefined' && console && typeof console.error === 'function') {
    var origError = console.error;
    console.error = function () {
      var args = arguments;
      var res = origError.apply(console, args);
      if (overflowSent) return res;
      try {
        var parts = [];
        for (var i = 0; i < args.length; i += 1) parts.push(safeStr(args[i]));
        emitError('console', parts.join(' '));
      } catch (_) {}
      return res;
    };
  }
  function parseRgb(c) {
    if (!c || typeof c !== 'string') return null;
    var m = /^rgba?\\(\\s*([\\d.]+)\\s*[,\\s]\\s*([\\d.]+)\\s*[,\\s]\\s*([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)$/i.exec(c.trim());
    if (!m) return null;
    var r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
    var g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
    var b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
    var a = m[4] === undefined ? 1 : (m[4].slice(-1) === '%' ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]));
    if (!isFinite(r) || !isFinite(g) || !isFinite(b) || !isFinite(a)) return null;
    return { r: r, g: g, b: b, a: a };
  }
  function hex2(n) {
    var s = n.toString(16).toUpperCase();
    return s.length < 2 ? '0' + s : s;
  }
  function rgbToHex(c) {
    var p = parseRgb(c);
    if (!p || p.a < 0.99) return null;
    return '#' + hex2(p.r) + hex2(p.g) + hex2(p.b);
  }
  function emitTelemetry() {
    try {
      var b = document.body;
      var de = document.documentElement;
      var target = b || de;
      if (!target || typeof getComputedStyle !== 'function') return;
      var cs = getComputedStyle(target);
      var bg = cs && cs.backgroundColor ? String(cs.backgroundColor).trim() : '';
      var bgParsed = parseRgb(bg);
      if ((!bg || bg === 'transparent' || (bgParsed && bgParsed.a === 0)) && b && de && de !== b) {
        var ds = getComputedStyle(de);
        var dbg = ds && ds.backgroundColor ? String(ds.backgroundColor).trim() : '';
        if (dbg) bg = dbg;
      }
      var fontFamily = cs && cs.fontFamily ? String(cs.fontFamily).trim().slice(0, 160) : '';
      var fontSize = cs && cs.fontSize ? String(cs.fontSize).trim() : '';
      send({ type: 'nexus-telemetry', fontFamily: fontFamily, fontSize: fontSize, bg: bg, bgHex: rgbToHex(bg) });
    } catch (_) {}
  }
  function scheduleTelemetry() {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(emitTelemetry);
    else emitTelemetry();
  }
  function emitReady() {
    var m = metrics();
    send({ type: 'nexus-bridge-ready', scrollY: m.scrollY, maxScroll: m.maxScroll, docH: m.docH });
    scheduleTelemetry();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', emitReady);
  else emitReady();
  if (document.readyState !== 'complete') window.addEventListener('load', emitReady);
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(scheduleTelemetry, function () {});
  }
  window.addEventListener('scroll', function () {
    if (performance.now() < suppressUntil || raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (performance.now() < suppressUntil) return;
      var m = metrics();
      send({ type: 'nexus-scroll', scrollY: m.scrollY, maxScroll: m.maxScroll, pct: m.pct });
    });
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var a = document.activeElement;
    var depth = 0;
    while (a && a.shadowRoot && a.shadowRoot.activeElement && a.shadowRoot.activeElement !== a && depth < 32) {
      a = a.shadowRoot.activeElement;
      depth += 1;
    }
    var tag = a && a.tagName ? String(a.tagName).toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    send({ type: 'nexus-escape' });
  });
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'nexus-theme' && (d.theme === 'light' || d.theme === 'dark')) {
      if (document.documentElement) document.documentElement.dataset.nexusTheme = d.theme;
      if (typeof setTimeout === 'function') setTimeout(scheduleTelemetry, 60);
      else scheduleTelemetry();
      return;
    }
    if (d.type !== 'nexus-scroll-to') return;
    var max = metrics().maxScroll;
    var y = typeof d.y === 'number' && isFinite(d.y) ? d.y : (typeof d.pct === 'number' && isFinite(d.pct) ? d.pct * max : NaN);
    if (!isFinite(y)) return;
    suppressUntil = performance.now() + 140;
    window.scrollTo({ top: Math.max(0, Math.min(max, y)), behavior: 'instant' });
  });
})();`;

const HEAD_OPEN_RE = /<head(?:\s[^>]*)?>/i;
const SCRIPT_OPEN_RE = /<script(?:\s|>|\/)/i;

function findOutsideComments(html: string, re: RegExp): { index: number; end: number } | null {
  let pos = 0;
  while (pos < html.length) {
    const commentStart = html.indexOf('<!--', pos);
    const limit = commentStart === -1 ? html.length : commentStart;
    const slice = pos === 0 && limit === html.length ? html : html.slice(pos, limit);
    const m = re.exec(slice);
    if (m) return { index: pos + m.index, end: pos + m.index + m[0].length };
    if (commentStart === -1) return null;
    const commentEnd = html.indexOf('-->', commentStart + 4);
    if (commentEnd === -1) return null;
    pos = commentEnd + 3;
  }
  return null;
}

/**
 * Inserts `<script data-nexus-bridge="1">...</script>` right after the opening `<head...>` tag
 * (case-insensitive, outside HTML comments), else right before the first `<script` tag outside comments,
 * else at document start.
 */
export function injectStudioBridge(html: string): string {
  const safeScript = STUDIO_BRIDGE_SCRIPT.replace(/<\/script/gi, '<\\/script');
  const tag = `<script data-nexus-bridge="1">${safeScript}</script>`;
  const headMatch = findOutsideComments(html, HEAD_OPEN_RE);
  if (headMatch) return html.slice(0, headMatch.end) + tag + html.slice(headMatch.end);
  const scriptMatch = findOutsideComments(html, SCRIPT_OPEN_RE);
  if (scriptMatch) return html.slice(0, scriptMatch.index) + tag + html.slice(scriptMatch.index);
  return tag + html;
}
