import { describe, it, expect, afterEach, vi } from 'vitest';
import { writeFileSync, existsSync, cpSync, readFileSync, realpathSync, rmSync, mkdirSync, symlinkSync } from 'node:fs';
import { request, Server } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer, canTryNextPort, type RunningServer } from '../server/server.ts';
import { designSignature, watchBuilds } from '../server/events.ts';
import { openGate, submitAnswers } from '../core/gates.ts';
import { pauseBuild } from '../core/lifecycle.ts';
import { sha256Buffer } from '../core/visual-evidence.ts';
import { ARTIFACTS, exampleRepo, treeHash, LATER, NOW, tempDir } from './helpers.ts';
import { isolatedEnv } from './governance-helpers.ts';

const COCKPIT = join(ARTIFACTS, 'cockpit-placeholder');
const B = 'relay-rebuild';
const JSON_HEADERS = { 'content-type': 'application/json' };
/** Headers the real cockpit page sends: JSON plus the per-run token the server embeds in the page. */
const cockpitHeaders = (s: RunningServer, extra: Record<string, string> = {}) => ({ ...JSON_HEADERS, 'x-nexus-token': s.token, ...extra });
const open: RunningServer[] = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((s) => s.close()));
});

async function serve(root: string, extra: { port?: number; assetPort?: number; tries?: number } = {}): Promise<RunningServer> {
  const s = await startServer({ root, cockpitDir: COCKPIT, port: extra.port ?? 0, ...(extra.assetPort !== undefined ? { assetPort: extra.assetPort } : {}), ...(extra.tries !== undefined ? { tries: extra.tries } : {}), now: () => NOW, inventory: { ...isolatedEnv(tempDir()), ceiling: tmpdir() } });
  open.push(s);
  return s;
}

/** True when each of `count` consecutive ports from `first` can be bound on the loopback right now. */
async function portsFree(first: number, count: number): Promise<boolean> {
  for (let p = first; p < first + count; p += 1) {
    const free = await new Promise<boolean>((resolve) => {
      const probe = createServer();
      probe.once('error', () => resolve(false));
      probe.listen(p, '127.0.0.1', () => probe.close(() => resolve(true)));
    });
    if (!free) return false;
  }
  return true;
}

async function readUntil(stream: ReadableStream<Uint8Array>, text: string, ms: number): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const timeout = new Promise<'timeout'>((r) => setTimeout(() => r('timeout'), ms));
  while (!buf.includes(text)) {
    const next = await Promise.race([reader.read(), timeout]);
    if (next === 'timeout' || next.done) break;
    buf += decoder.decode(next.value);
  }
  await reader.cancel();
  return buf;
}

describe('API', () => {
  it('lists builds and returns a snapshot', async () => {
    const s = await serve(exampleRepo());
    expect(await (await fetch(`${s.url}api/builds`)).json()).toMatchObject({ builds: [B] });
    const snap = await (await fetch(`${s.url}api/builds/${B}`)).json();
    expect(snap.problems).toEqual([]);
    expect(snap.gates).toHaveLength(3);
  });
  it('names the paused builds beside the list', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const list = async () => await (await fetch(`${s.url}api/builds`)).json();
    expect((await list()).paused).toEqual([]);
    openGate(root, B, { name: 'pause-replay-1', type: 'approve', title: 'Pause', why: 'Paused for other work.' }, NOW);
    submitAnswers(root, B, 'pause-replay-1', { decision: 'approve' }, LATER);
    pauseBuild(root, B, undefined, LATER);
    expect(await list()).toMatchObject({ builds: [B], paused: [B] });
  });
  it('lists no builds before one exists', async () => {
    const s = await serve(join(exampleRepo(), 'reference-free'));
    expect(await (await fetch(`${s.url}api/builds`)).json()).toMatchObject({ builds: [] });
  });
  it('serves documents with a content type', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/files/documents/specs/relay-rebuild-spec.md`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/text\/markdown/);
    expect(await res.text()).toMatch(/# Relay rebuild: design/);
  });
  it.each([
    ['documents%2F..%2Fbuild.json', 403],
    ['gates/scope.json', 403],
    ['logs/decisions.json', 403],
    ['documents/..%5C..%5Cbuild.json', 403],
    ['documents/specs/missing.md', 404],
  ])('guards file path %s', async (path, status) => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/files/${path}`);
    expect(res.status).toBe(status);
    expect(await res.json()).toHaveProperty('error');
  });
  it('serves nothing from a leftover decommission/ folder, the staging area of an earlier design', async () => {
    const root = exampleRepo();
    const dir = join(root, '.build', B, 'decommission', 'files');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'report.md'), '# Final report\n');
    const s = await serve(root);
    expect((await fetch(`${s.url}api/builds/${B}/files/decommission/files/report.md`)).status).toBe(403);
  });
  describe('a build file path', () => {
    /** The example repo with a note in its documents. */
    function staged(): { root: string; note: string } {
      const root = exampleRepo();
      const files = join(root, '.build', B, 'documents', 'docs');
      mkdirSync(files, { recursive: true });
      const note = join(files, 'note.md');
      writeFileSync(note, '# Staged note\n');
      return { root, note };
    }
    const fileUrl = (s: RunningServer, path: string) => `${s.url}api/builds/${B}/files/documents/${path}`;

    it('serves a document with its type, sandboxed, with no sniffing', async () => {
      const s = await serve(staged().root);
      const res = await fetch(fileUrl(s, 'docs/note.md'));
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toMatch(/text\/markdown/);
      expect(res.headers.get('content-security-policy')).toBe('sandbox allow-scripts allow-popups allow-forms');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    });
    it.each([
      ['a parent segment', '../build.json'],
      ['an encoded parent segment', '%2e%2e/build.json'],
      ['an encoded slash', '..%2Fbuild.json'],
      ['an encoded slash out of docs/', 'docs/..%2F..%2Fbuild.json'],
      ['an encoded backslash', 'docs/..%5C..%5Cbuild.json'],
      ['a climb into another build area', 'docs/..%2F..%2Fgates%2Fscope.json'],
      ['a dot segment', 'docs/.%2Fnote.md'],
    ])('refuses %s', async (_label, path) => {
      const s = await serve(staged().root);
      // Sent raw: fetch would resolve a plain `..` before the request left.
      const res = await rawGet(s.port, `/api/builds/${B}/files/documents/${path}`, `127.0.0.1:${s.port}`);
      expect(res.status).toBe(403);
      expect(res.body).not.toContain('"gates"');
    });
    it("decodes a path once: a double-encoded parent segment is a plain name that isn't there", async () => {
      const s = await serve(staged().root);
      // 404, not 403: a second decode would have turned it into `..` and met the refusal.
      const res = await rawGet(s.port, `/api/builds/${B}/files/documents/%252e%252e/build.json`, `127.0.0.1:${s.port}`);
      expect(res.status).toBe(404);
      expect(res.body).not.toContain('"gates"');
    });
    it('lists no folder and reports a missing file', async () => {
      const s = await serve(staged().root);
      for (const path of ['docs', 'docs/missing.md']) {
        const res = await fetch(fileUrl(s, path));
        expect(res.status, path).toBe(404);
        expect(await res.json(), path).toEqual({ error: 'File not found' });
      }
      const bare = await fetch(`${s.url}api/builds/${B}/files/documents`);
      expect(bare.status).toBe(404);
    });
    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('refuses %s: nothing is written or removed', async (method) => {
      const { root, note } = staged();
      const s = await serve(root);
      const res = await fetch(fileUrl(s, 'docs/note.md'), { method, headers: cockpitHeaders(s), ...(method === 'DELETE' ? {} : { body: '{"text":"changed"}' }) });
      expect(res.status).toBe(404);
      expect(readFileSync(note, 'utf8')).toBe('# Staged note\n');
      const fresh = await fetch(fileUrl(s, 'docs/new.md'), { method, headers: cockpitHeaders(s), ...(method === 'DELETE' ? {} : { body: '{"text":"new"}' }) });
      expect(fresh.status).toBe(404);
      expect(existsSync(join(root, '.build', B, 'documents', 'docs', 'new.md'))).toBe(false);
    });
  });
  it('accepts answers once', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const post = (body: unknown) => fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s), body: JSON.stringify(body) });
    const first = await post({ choice: 'quiet-board' });
    expect(first.status).toBe(201);
    expect((await first.json()).answers).toEqual({ choice: 'quiet-board', gate: 'look', submitted: NOW });
    expect((await post({ choice: 'dense-table' })).status).toBe(409);
  });
  it.each([
    ['bad JSON', '{ nope', 400],
    ['wrong choice', JSON.stringify({ choice: 'third-way' }), 400],
  ])('rejects %s', async (_label, body, status) => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s), body });
    expect(res.status).toBe(status);
  });
  it('404s unknown gates, builds and routes', async () => {
    const s = await serve(exampleRepo());
    expect((await fetch(`${s.url}api/builds/${B}/gates/no-such-gate/answers`, { method: 'POST', headers: cockpitHeaders(s), body: '{"decision":"approve"}' })).status).toBe(404);
    expect((await fetch(`${s.url}api/builds/missing-build`)).status).toBe(404);
    expect((await fetch(`${s.url}api/nothing-here`)).status).toBe(404);
  });
});

describe('only the cockpit can answer', () => {
  it('answers 413 to an oversize body and writes no answers', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s), body: JSON.stringify({ choice: 'quiet-board', note: 'x'.repeat(300 * 1024) }) });
    expect(res.status).toBe(413);
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
  it('refuses answers that are not sent as JSON', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(415);
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
  it('refuses answers posted from another origin', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s, { origin: 'http://evil.example' }), body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(403);
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
  it('accepts answers from its own origin', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s, { origin: s.url.replace(/\/$/, '') }), body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(201);
  });
  it('refuses requests addressed to another host name', async () => {
    const s = await serve(exampleRepo());
    const status = await new Promise<number>((done, fail) => {
      const req = request({ host: '127.0.0.1', port: s.port, path: '/api/builds', headers: { host: `evil.example:${s.port}` } }, (res) => {
        res.resume();
        done(res.statusCode ?? 0);
      });
      req.on('error', fail);
      req.end();
    });
    expect(status).toBe(403);
  });
  it('refuses answers without the cockpit token', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: JSON_HEADERS, body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Answers must come from the cockpit page');
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
  it('refuses a wrong token', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: { ...JSON_HEADERS, 'x-nexus-token': 'f'.repeat(32) }, body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(403);
  });
  it('embeds its token in the cockpit page', async () => {
    const s = await serve(exampleRepo());
    for (const path of ['', 'logs/issues']) {
      const res = await fetch(`${s.url}${path}`);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(await res.text()).toContain(`<meta name="nexus-token" content="${s.token}">\n</head>`);
    }
  });
  it('makes a new token each time it starts', async () => {
    const root = exampleRepo();
    const a = await serve(root);
    const b = await serve(root);
    expect(a.token).toMatch(/^[0-9a-f]{32}$/);
    expect(b.token).not.toBe(a.token);
  });
});

describe('build files cannot act as the cockpit', () => {
  it.each(['concepts/quiet-board.html', 'documents/specs/relay-rebuild-spec.md'])('serves %s sandboxed, with no sniffing', async (path) => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.url}api/builds/${B}/files/${path}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-security-policy')).toBe('sandbox allow-scripts allow-popups allow-forms');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('refuses answers from a sandboxed page (Origin: null), even with the token', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s, { origin: 'null' }), body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(403);
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
});

/** Sends one request with a raw path and Host header, which fetch would normalise or refuse to set. */
function rawGet(port: number, path: string, host: string): Promise<{ status: number; body: string }> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port, path, headers: { host } }, (res) => {
      let body = '';
      res.on('data', (c: Buffer) => (body += c.toString()));
      res.on('end', () => done({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', fail);
    req.end();
  });
}

describe('concept pages have their own origin', () => {
  it('names the asset origin in /api/builds, on another port than the cockpit', async () => {
    const s = await serve(exampleRepo());
    const body = (await (await fetch(`${s.url}api/builds`)).json()) as { assets: string };
    expect(body.assets).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    expect(body.assets).toBe(s.assets);
    expect(new URL(body.assets).port).not.toBe(String(s.port));
  });
  it('serves a concept page there, sandboxed with its own origin, with no sniffing', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.assets}${B}/concepts/quiet-board.html`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
    expect(res.headers.get('content-security-policy')).toBe('sandbox allow-scripts allow-same-origin allow-forms allow-popups');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it.each([
    ['documents/specs/relay-rebuild-spec.md', 403],
    ['concepts/%2e%2e/build.json', 403],
    ['concepts%2F..%2Fbuild.json', 403],
    ['concepts/..%2F..%2Fbuild.json', 403],
    ['concepts/..%5C..%5Cbuild.json', 403],
    // An encoded slash must not climb out of concepts/ into another readable area.
    ['concepts/..%2Fdocuments%2Fspecs%2Frelay-rebuild-spec.md', 403],
    ['concepts/..%2Fnotes%2Fworking.md', 403],
    ['concepts/x/..%2F..%2Fdocuments/specs/relay-rebuild-spec.md', 403],
    ['concepts/.%2Fquiet-board.html', 403],
    ['concepts/missing.html', 404],
  ])('guards asset path %s', async (path, status) => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.assets}${B}/${path}`);
    expect(res.status).toBe(status);
    expect(await res.json()).toHaveProperty('error');
  });
  it('serves no API there', async () => {
    const s = await serve(exampleRepo());
    for (const path of ['api/builds', `api/builds/${B}`, '']) {
      const res = await fetch(`${s.assets}${path}`);
      expect([403, 404]).toContain(res.status);
      const body = (await res.json()) as Record<string, unknown>;
      expect(Object.keys(body)).toEqual(['error']);
    }
  });
  it('refuses a service worker script, so no page can register one over the concept origin', async () => {
    const root = exampleRepo();
    writeFileSync(join(root, '.build', B, 'concepts', 'sw.js'), "self.addEventListener('fetch', () => {});\n");
    const s = await serve(root);
    for (const method of ['GET', 'HEAD']) {
      const res = await fetch(`${s.assets}${B}/concepts/sw.js`, { method, headers: { 'service-worker': 'script' } });
      expect(res.status, method).toBe(403);
    }
    expect((await fetch(`${s.assets}${B}/concepts/sw.js`)).status).toBe(200);
  });
  it('is read-only', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.assets}${B}/concepts/quiet-board.html`, { method: 'POST', headers: cockpitHeaders(s), body: '{}' });
    expect(res.status).toBe(405);
  });
  it('refuses requests addressed to another host name', async () => {
    const s = await serve(exampleRepo());
    const port = Number(new URL(s.assets).port);
    expect((await rawGet(port, `/${B}/concepts/quiet-board.html`, 'example.com')).status).toBe(403);
    expect((await rawGet(port, `/${B}/concepts/quiet-board.html`, `127.0.0.1:${port}`)).status).toBe(200);
  });
  it('can not answer gates: the cockpit refuses answers from the asset origin, even with the token', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s, { origin: s.assets.replace(/\/$/, '') }), body: '{"choice":"quiet-board"}' });
    expect(res.status).toBe(403);
    expect(existsSync(join(root, '.build', B, 'gates', 'look.answers.json'))).toBe(false);
  });
  it('serves fonts with their types', async () => {
    const root = exampleRepo();
    for (const ext of ['woff', 'woff2', 'ttf', 'otf']) writeFileSync(join(root, '.build', B, 'concepts', `face.${ext}`), 'not really a font');
    const s = await serve(root);
    for (const ext of ['woff', 'woff2', 'ttf', 'otf']) {
      const res = await fetch(`${s.assets}${B}/concepts/face.${ext}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe(`font/${ext}`);
    }
  });
  it('closes both listeners', async () => {
    const s = await startServer({ root: exampleRepo(), cockpitDir: COCKPIT, port: 0, watch: false });
    expect((await fetch(`${s.assets}${B}/concepts/quiet-board.html`)).status).toBe(200);
    await s.close();
    await expect(fetch(`${s.assets}${B}/concepts/quiet-board.html`)).rejects.toThrow();
    await expect(fetch(`${s.url}api/builds`)).rejects.toThrow();
  });
  it('closes the asset listener when no cockpit port can be had', async () => {
    const root = exampleRepo();
    const a = await serve(root);
    const listen = vi.spyOn(Server.prototype, 'listen');
    try {
      const err = await startServer({ root, cockpitDir: COCKPIT, port: a.port, tries: 1, watch: false }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(Error);
      expect((err as Error).message).toMatch(/all in use or reserved/);
      // Two listeners were started (the asset one, then the cockpit one); neither is still listening.
      const started = listen.mock.contexts as Server[];
      expect(started).toHaveLength(2);
      expect(started.map((s) => s.listening)).toEqual([false, false]);
    } finally {
      listen.mockRestore();
    }
  });
});

describe('malformed escapes', () => {
  it('answers 400 on the cockpit listener, for the API and for cockpit files', async () => {
    const s = await serve(exampleRepo());
    for (const path of [`api/builds/${B}/files/concepts/%E0%A4%A`, 'api/builds/%E0%A4%A', '%E0%A4%A']) {
      const res = await fetch(`${s.url}${path}`);
      expect(res.status, path).toBe(400);
      expect(await res.json()).toEqual({ error: 'The address has a malformed escape' });
    }
  });
  it('answers 400 on the asset listener', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.assets}${B}/concepts/%E0%A4%A`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'The address has a malformed escape' });
  });
});

/** Whether this OS lets a test make a file symlink: Windows refuses without Developer Mode or admin rights. */
const canLinkFiles = (() => {
  try {
    const d = tempDir();
    writeFileSync(join(d, 'target'), 'x');
    symlinkSync(join(d, 'target'), join(d, 'link'), 'file');
    return true;
  } catch {
    return false;
  }
})();

describe('links out of the build', () => {
  /** A file outside the build folder, and the example repo whose concepts/ will link to it. */
  function outside(): { root: string; dir: string } {
    const root = exampleRepo();
    const dir = join(tempDir(), 'outside');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'secret.html'), '<p>secret</p>');
    return { root, dir };
  }
  const routes = (s: RunningServer, path: string) => [`${s.assets}${B}/concepts/${path}`, `${s.url}api/builds/${B}/files/concepts/${path}`];

  // A directory junction needs no privileges on Windows; elsewhere 'junction' makes a plain directory symlink.
  it('refuses a file reached through a linked folder under concepts/, on both routes', async () => {
    const { root, dir } = outside();
    symlinkSync(dir, join(root, '.build', B, 'concepts', 'linked'), 'junction');
    const s = await serve(root);
    for (const url of routes(s, 'linked/secret.html')) {
      const res = await fetch(url);
      expect(res.status, url).toBe(403);
      expect(await res.text()).not.toContain('secret</p>');
    }
  });
  it('refuses a file reached through a linked folder under documents/, at any depth', async () => {
    const { root, dir } = outside();
    mkdirSync(join(root, '.build', B, 'documents', 'deep', 'docs'), { recursive: true });
    symlinkSync(dir, join(root, '.build', B, 'documents', 'linked'), 'junction');
    symlinkSync(dir, join(root, '.build', B, 'documents', 'deep', 'docs', 'linked'), 'junction');
    const s = await serve(root);
    for (const path of ['linked/secret.html', 'deep/docs/linked/secret.html']) {
      const res = await fetch(`${s.url}api/builds/${B}/files/documents/${path}`);
      expect(res.status, path).toBe(403);
      expect(await res.text()).not.toContain('secret</p>');
    }
  });
  it('refuses a documents/ folder that is itself a link out of the build', async () => {
    const { root, dir } = outside();
    rmSync(join(root, '.build', B, 'documents'), { recursive: true, force: true });
    symlinkSync(dir, join(root, '.build', B, 'documents'), 'junction');
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/files/documents/secret.html`);
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('secret</p>');
  });
  it('refuses a link under documents/ into another part of the build', async () => {
    const root = exampleRepo();
    symlinkSync(join(root, '.build', B, 'gates'), join(root, '.build', B, 'documents', 'gates'), 'junction');
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/files/documents/gates/scope.json`);
    expect(res.status).toBe(403);
  });
  it.skipIf(!canLinkFiles)('refuses a file symlink under documents/ that points outside the build (skipped where the OS refuses file symlinks without privileges)', async () => {
    const { root, dir } = outside();
    symlinkSync(join(dir, 'secret.html'), join(root, '.build', B, 'documents', 'secret.html'), 'file');
    const s = await serve(root);
    const res = await fetch(`${s.url}api/builds/${B}/files/documents/secret.html`);
    expect(res.status).toBe(403);
  });
  it.skipIf(!canLinkFiles)('refuses a file symlink under concepts/ that points outside the build, on both routes (skipped where the OS refuses file symlinks without privileges)', async () => {
    const { root, dir } = outside();
    symlinkSync(join(dir, 'secret.html'), join(root, '.build', B, 'concepts', 'secret.html'), 'file');
    const s = await serve(root);
    for (const url of routes(s, 'secret.html')) {
      const res = await fetch(url);
      expect(res.status, url).toBe(403);
    }
  });
});

describe('framing', () => {
  it('refuses to let other pages frame the cockpit', async () => {
    const s = await serve(exampleRepo());
    for (const path of ['', 'logs/issues']) {
      const res = await fetch(`${s.url}${path}`);
      expect(res.headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
      expect(res.headers.get('x-frame-options')).toBe('DENY');
    }
  });
});

describe('every HTML response from the cockpit origin is unframeable or sandboxed', () => {
  // A concept frame's sandbox is chosen from its first `src` only; a page can navigate its own frame to the cockpit
  // origin, keeping `allow-same-origin`. That is safe only while every page the cockpit origin serves either refuses
  // to be framed or sandboxes itself (server.ts names this invariant).
  it.each([
    ['the cockpit page', ''],
    ['an unknown route', 'logs/issues'],
    ['a cockpit file by name', 'index.html'],
    ['a concept page', `api/builds/${B}/files/concepts/quiet-board.html`],
    ['a bridged concept page', `api/builds/${B}/files/concepts/quiet-board.html?nexus-bridge=1`],
    ['a bridged design page', 'api/design/demo/a.html?nexus-bridge=1'],
    ['a canon kit page', 'api/design/_canon/kit/kit.html'],
    ['a bridged canon kit page', 'api/design/_canon/kit/kit.html?nexus-bridge=1'],
    ['a document', `api/builds/${B}/files/documents/specs/relay-rebuild-spec.md`],
    ['a static rules file', 'api/rules/0'],
  ])('%s', async (_name, path) => {
    const root = exampleRepo();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, '.scratch', 'design', 'demo'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    writeFileSync(join(root, '.scratch', 'design', 'demo', 'a.html'), '<html><head><title>Demo</title></head><body>Hi</body></html>');
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<html><head><title>Kit</title></head><body>Kit</body></html>');
    writeFileSync(join(root, '.nexus', 'config.json'), JSON.stringify({ staticRules: ['RULES.md'] }));
    writeFileSync(join(root, 'RULES.md'), '# Rules\n\n<script>parent.postMessage("hi", "*")</script>\n');
    const s = await serve(root);
    const res = await fetch(`${s.url}${path}`);
    expect(res.status).toBe(200);
    const csp = res.headers.get('content-security-policy') ?? '';
    expect(csp === "frame-ancestors 'none'" || csp.startsWith('sandbox '), csp).toBe(true);
  });
});

describe('writing rule', () => {
  it('only a valid answers POST changes the build folder, and only its answers file', async () => {
    const root = exampleRepo();
    const dir = join(root, '.build', B);
    const s = await serve(root);
    const before = treeHash(dir);
    await fetch(`${s.url}api/builds`);
    await fetch(`${s.url}api/builds/${B}`);
    await fetch(`${s.url}api/builds/${B}/files/documents/specs/relay-rebuild-spec.md`);
    await fetch(`${s.url}api/builds/${B}/files/gates/scope.json`);
    await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s), body: '{"choice":"third-way"}' });
    await fetch(`${s.url}api/builds/${B}/gates/scope/answers`, { method: 'POST', headers: cockpitHeaders(s), body: '{"decision":"approve"}' });
    await fetch(`${s.url}`);
    expect(treeHash(dir)).toBe(before);
    expect((await fetch(`${s.url}api/builds/${B}/gates/look/answers`, { method: 'POST', headers: cockpitHeaders(s), body: '{"choice":"quiet-board"}' })).status).toBe(201);
    expect(existsSync(join(dir, 'gates', 'look.answers.json'))).toBe(true);
  });
});

describe('cockpit files', () => {
  it('serves index.html at / and for unknown routes', async () => {
    const s = await serve(exampleRepo());
    for (const path of ['', 'logs/issues']) {
      const res = await fetch(`${s.url}${path}`);
      expect(res.status).toBe(200);
      expect(await res.text()).toMatch(/<title>nexus<\/title>/);
    }
  });
});

describe('live updates', () => {
  it('pushes a full refresh when a run ledger is written', async () => {
    const root = exampleRepo();
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 200 });
    await new Promise((r) => setTimeout(r, 300));
    mkdirSync(join(root, '.superpowers', 'sdd', 'run'), { recursive: true });
    writeFileSync(join(root, '.superpowers', 'sdd', 'run', 'progress.md'), '# SDD ledger — plan: .build/relay-rebuild/documents/plans/p.md\n');
    await new Promise((r) => setTimeout(r, 700));
    stop();
    expect(seen).toContain(null);
  });
  it('pushes a full refresh when only a plan-path marker is written', async () => {
    const root = exampleRepo();
    const dir = join(root, '.superpowers', 'sdd', 'run');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'progress.md'), '# SDD ledger — plan: .build/relay-rebuild/documents/plans/p.md\n');
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 200 });
    await new Promise((r) => setTimeout(r, 300));
    writeFileSync(join(dir, 'plan-path'), '.build/relay-rebuild/documents/plans/p.md\n');
    await new Promise((r) => setTimeout(r, 700));
    stop();
    expect(seen).toContain(null);
  });
  it('pushes nothing while no ledger or marker changes', async () => {
    const root = exampleRepo();
    const dir = join(root, '.superpowers', 'sdd', 'run');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'progress.md'), '# SDD ledger — plan: .build/relay-rebuild/documents/plans/p.md\n');
    writeFileSync(join(dir, 'plan-path'), '.build/relay-rebuild/documents/plans/p.md\n');
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 100 });
    await new Promise((r) => setTimeout(r, 400));
    seen.length = 0;
    await new Promise((r) => setTimeout(r, 300));
    stop();
    expect(seen).toEqual([]);
  });
  it('keeps reporting after .build/ is removed and recreated', async () => {
    const root = exampleRepo();
    const dir = join(root, '.build');
    const copy = tempDir();
    cpSync(dir, copy, { recursive: true });
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 200 });
    await new Promise((r) => setTimeout(r, 300));
    rmSync(dir, { recursive: true, force: true });
    await new Promise((r) => setTimeout(r, 500));
    cpSync(copy, dir, { recursive: true });
    await new Promise((r) => setTimeout(r, 700));
    expect(seen).toContain(null);
    seen.length = 0;
    writeFileSync(join(dir, B, 'notes', 'after.md'), 'x');
    await new Promise((r) => setTimeout(r, 800));
    stop();
    expect(seen.length).toBeGreaterThanOrEqual(1);
  });
  it('starts watching once .build/ appears', async () => {
    const root = tempDir();
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 200, pollMs: 5000 });
    await new Promise((r) => setTimeout(r, 300));
    mkdirSync(join(root, '.build', 'late-build'), { recursive: true });
    await new Promise((r) => setTimeout(r, 600));
    expect(seen).toContain(null);
    seen.length = 0;
    writeFileSync(join(root, '.build', 'late-build', 'build.json'), '{}');
    await new Promise((r) => setTimeout(r, 800));
    stop();
    expect(seen.length).toBeGreaterThanOrEqual(1);
  });
  it('pushes a change event when a build file changes', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/events`);
    setTimeout(() => writeFileSync(join(root, '.build', B, 'notes', 'new.md'), '# new'), 300);
    const text = await readUntil(res.body!, 'event: change', 8000);
    expect(text).toContain('event: change');
  });
  it('the watcher names the build that changed and debounces bursts', async () => {
    const root = exampleRepo();
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 150 });
    await new Promise((r) => setTimeout(r, 200));
    for (let i = 0; i < 5; i++) writeFileSync(join(root, '.build', B, 'notes', `burst-${i}.md`), String(i));
    await new Promise((r) => setTimeout(r, 1500));
    stop();
    expect(seen.length).toBeGreaterThanOrEqual(1);
    expect(seen.length).toBeLessThanOrEqual(2);
    expect(seen[0]).toBe(B);
  });
  it('ignores dotfiles directly in .build/, such as .gitattributes', async () => {
    const root = exampleRepo();
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { debounceMs: 50, identityMs: 5000 });
    await new Promise((r) => setTimeout(r, 200));
    writeFileSync(join(root, '.build', '.gitattributes'), '* text=auto');
    await new Promise((r) => setTimeout(r, 600));
    stop();
    expect(seen).toEqual([]);
  });
  it('checks the folder identity in polling mode too', async () => {
    const root = exampleRepo();
    const dir = join(root, '.build');
    const copy = tempDir();
    cpSync(dir, copy, { recursive: true });
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { forcePolling: true, pollMs: 60000, debounceMs: 50, identityMs: 150 });
    await new Promise((r) => setTimeout(r, 300));
    rmSync(dir, { recursive: true, force: true });
    await new Promise((r) => setTimeout(r, 400));
    cpSync(copy, dir, { recursive: true });
    await new Promise((r) => setTimeout(r, 600));
    stop();
    expect(seen).toContain(null);
  });
  it('falls back to polling', async () => {
    const root = exampleRepo();
    const seen: (string | null)[] = [];
    const stop = watchBuilds(root, (b) => seen.push(b), { forcePolling: true, pollMs: 200, debounceMs: 50 });
    await new Promise((r) => setTimeout(r, 300));
    writeFileSync(join(root, '.build', B, 'notes', 'polled.md'), 'x');
    await new Promise((r) => setTimeout(r, 1000));
    stop();
    expect(seen.length).toBeGreaterThanOrEqual(1);
  });
});

describe('ports', () => {
  it('treats Windows reserved ports (EACCES) like ports in use, and nothing else', () => {
    expect(canTryNextPort('EADDRINUSE')).toBe(true);
    expect(canTryNextPort('EACCES')).toBe(true);
    expect(canTryNextPort('EADDRNOTAVAIL')).toBe(false);
    expect(canTryNextPort(undefined)).toBe(false);
  });
  it('takes the next free port when the first is in use', async () => {
    const root = exampleRepo();
    // The OS hands ports out in order, so a is followed by b's own asset server and then whatever other suites open.
    // Take a base only when the ports the search will walk over (a.port + 1 to + 4) are free right now, else try again.
    let a = await serve(root);
    for (let attempt = 0; attempt < 10 && !(await portsFree(a.port + 1, 4)); attempt += 1) {
      open.splice(open.indexOf(a), 1);
      await a.close();
      a = await serve(root);
    }
    const b = await serve(root, { port: a.port, tries: 5 });
    expect(b.port).not.toBe(a.port);
    expect(b.port).toBeGreaterThan(a.port);
  });
  it('binds assetServer to an explicit assetPort when requested', async () => {
    const root = exampleRepo();
    const probe = createServer();
    await new Promise<void>((r) => probe.listen(0, '127.0.0.1', () => r()));
    const freePort = (probe.address() as { port: number }).port;
    await new Promise<void>((r) => probe.close(() => r()));
    const s = await serve(root, { assetPort: freePort });
    expect(s.assets).toBe(`http://127.0.0.1:${freePort}/`);
  });
});

describe('standalone design assets, /_ping CORS and /api/health', () => {
  it('answers GET /_ping on assetServer with 204 and Access-Control-Allow-Origin: *', async () => {
    const s = await serve(exampleRepo());
    const res = await fetch(`${s.assets}_ping`);
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await res.text()).toBe('');
    const sw = await fetch(`${s.assets}_ping`, { headers: { 'service-worker': 'script' } });
    expect(sw.status).toBe(403);
  });

  it('answers GET /api/health with canonical root and process pid', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    const res = await fetch(`${s.url}api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, root, pid: process.pid });
  });

  it('lists studies at /api/design and serves /_design/<slug>/<file> with data-viz MIME types on both origins', async () => {
    const root = exampleRepo();
    const dir = join(root, '.scratch', 'design', 'chart-lab');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), '<h1>Chart Lab</h1>');
    writeFileSync(join(dir, 'sample.csv'), 'x,y\n1,2\n');
    writeFileSync(join(dir, 'sample.tsv'), 'x\ty\n1\t2\n');
    writeFileSync(join(dir, 'map.geojson'), '{"type":"FeatureCollection","features":[]}');
    writeFileSync(join(dir, 'data.parquet'), 'PAR1');
    writeFileSync(join(dir, 'engine.wasm'), '\0asm');
    const s = await serve(root);

    const listed = await (await fetch(`${s.url}api/design`)).json();
    expect(listed.problems).toEqual([]);
    expect(listed.studies).toHaveLength(1);
    expect(listed.studies[0].slug).toBe('chart-lab');
    expect(listed.studies[0].files.map((f: { path: string }) => f.path)).toEqual(['index.html']);

    const checks: [string, string][] = [
      ['index.html', 'text/html; charset=utf-8'],
      ['sample.csv', 'text/csv; charset=utf-8'],
      ['sample.tsv', 'text/tab-separated-values; charset=utf-8'],
      ['map.geojson', 'application/geo+json; charset=utf-8'],
      ['data.parquet', 'application/vnd.apache.parquet'],
      ['engine.wasm', 'application/wasm'],
    ];
    for (const [file, mime] of checks) {
      const res = await fetch(`${s.assets}_design/chart-lab/${file}`);
      expect(res.status, file).toBe(200);
      expect(res.headers.get('content-type'), file).toBe(mime);
      expect(res.headers.get('content-security-policy'), file).toContain('allow-same-origin');
    }

    // Same-origin fallback route stays strictly sandboxed without allow-same-origin.
    const sameOrigin = await fetch(`${s.url}api/design/chart-lab/index.html`);
    expect(sameOrigin.status).toBe(200);
    expect(sameOrigin.headers.get('content-security-policy')).toBe('sandbox allow-scripts allow-popups allow-forms');
    expect(sameOrigin.headers.get('content-security-policy')).not.toContain('allow-same-origin');
    expect(await sameOrigin.text()).toContain('Chart Lab');
  });

  it('returns read-only canon (PRODUCT.md and frontmatter-stripped DESIGN.md with validated hex swatches) from GET /api/design', async () => {
    const root = exampleRepo();
    writeFileSync(join(root, 'PRODUCT.md'), '# Product\n\nCalm tool.\n');
    writeFileSync(join(root, 'DESIGN.md'), '---\ncolors:\n  ink: "#111111"\n  bad: "#12345"\n---\n# Design\n\nRuled sheet.\n');
    const s = await serve(root);
    const res = await fetch(`${s.url}api/design`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.canon.product).toEqual({ name: 'PRODUCT.md', text: '# Product\n\nCalm tool.\n' });
    expect(body.canon.design).toEqual({
      name: 'DESIGN.md',
      text: '# Design\n\nRuled sheet.\n',
      swatches: [{ name: 'ink', hex: '#111111' }],
      tokens: {
        colors: [{ name: 'ink', hex: '#111111' }],
        typography: [],
        spacing: [],
        rounded: [],
        source: 'design-md',
        sourcePath: 'DESIGN.md',
      },
    });
  });

  it('refuses traversal and sibling-slug or repo-root symlink escapes under /_design (Review Focus #3)', async (ctx) => {
    const root = exampleRepo();
    const alpha = join(root, '.scratch', 'design', 'alpha-study');
    const beta = join(root, '.scratch', 'design', 'beta-study');
    mkdirSync(alpha, { recursive: true });
    mkdirSync(beta, { recursive: true });
    writeFileSync(join(beta, 'secret.html'), '<h1>Beta Secret</h1>');
    writeFileSync(join(root, 'TOP.txt'), 'repo secret');
    const s = await serve(root);

    const trav = await rawGet(new URL(s.assets).port ? Number(new URL(s.assets).port) : 80, '/_design/alpha-study/..%2Fbeta-study%2Fsecret.html', new URL(s.assets).host);
    expect(trav.status).toBe(403);

    try {
      symlinkSync(join(beta, 'secret.html'), join(alpha, 'sibling.html'), 'file');
      symlinkSync(join(root, 'TOP.txt'), join(alpha, 'root.txt'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') return ctx.skip();
      throw e;
    }
    expect((await fetch(`${s.assets}_design/alpha-study/sibling.html`)).status).toBe(403);
    expect((await fetch(`${s.assets}_design/alpha-study/root.txt`)).status).toBe(403);
    expect((await fetch(`${s.url}api/design/alpha-study/sibling.html`)).status).toBe(403);
  });
});

describe('opt-in studio bridge (?nexus-bridge=1)', () => {
  const HTML = '<!doctype html><html><head><title>A</title><script>window.__page=1</script></head><body>Hi</body></html>';
  const HTM = '<html><head><title>H</title></head><body>Htm</body></html>';
  const NON_HTML = {
    'style.css': 'body { color: #111; }\n',
    'app.js': 'console.log("ok");\n',
    'data.json': '{"ok":true}\n',
    'icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  };

  function seedBridgeRepo() {
    const root = exampleRepo();
    const designDir = join(root, '.scratch', 'design', 'demo');
    const conceptDir = join(root, '.build', B, 'concepts');
    const docDir = join(root, '.build', B, 'documents');
    mkdirSync(designDir, { recursive: true });
    mkdirSync(conceptDir, { recursive: true });
    mkdirSync(docDir, { recursive: true });

    const bigHtml = `<!doctype html><html><head><title>Big</title></head><body>${'x'.repeat(5 * 1024 * 1024 + 1)}</body></html>`;
    for (const dir of [designDir, conceptDir]) {
      writeFileSync(join(dir, 'a.html'), HTML);
      writeFileSync(join(dir, 'b.htm'), HTM);
      writeFileSync(join(dir, 'big.html'), bigHtml);
      for (const [name, content] of Object.entries(NON_HTML)) writeFileSync(join(dir, name), content);
    }
    writeFileSync(join(docDir, 'page.html'), HTML);
    return { root, bigBytes: Buffer.from(bigHtml, 'utf8') };
  }

  const assetCsp = 'sandbox allow-scripts allow-same-origin allow-forms allow-popups';
  const cockpitCsp = 'sandbox allow-scripts allow-popups allow-forms';

  it('serves untouched bytes without ?nexus-bridge=1 and injects only on GET .html/.htm with ?nexus-bridge=1 across both origins', async () => {
    const { root } = seedBridgeRepo();
    const s = await serve(root);
    const routes = [
      { url: `${s.assets}_design/demo/`, csp: assetCsp, head: true },
      { url: `${s.assets}${B}/concepts/`, csp: assetCsp, head: true },
      { url: `${s.url}api/design/demo/`, csp: cockpitCsp, head: true },
      { url: `${s.url}api/builds/${B}/files/concepts/`, csp: cockpitCsp, head: false },
    ];
    const htmlBytes = Buffer.from(HTML, 'utf8');

    for (const r of routes) {
      // Unparameterised and non-"1" values return untouched disk bytes.
      for (const qs of ['', '?nexus-bridge=0', '?nexus-bridge=true']) {
        const raw = await fetch(`${r.url}a.html${qs}`);
        expect(raw.status, `${r.url}a.html${qs}`).toBe(200);
        expect(raw.headers.get('content-security-policy')).toBe(r.csp);
        const buf = Buffer.from(await raw.arrayBuffer());
        expect(buf.equals(htmlBytes), `${r.url}a.html${qs}`).toBe(true);
        expect(buf.toString('utf8')).not.toContain('data-nexus-bridge="1"');
      }

      // Opt-in GET .html and .htm inject bridge before page scripts, keeping exact headers.
      for (const file of ['a.html', 'b.htm']) {
        const res = await fetch(`${r.url}${file}?nexus-bridge=1&v=123`);
        expect(res.status, `${r.url}${file}`).toBe(200);
        expect(res.headers.get('content-type'), `${r.url}${file}`).toBe('text/html; charset=utf-8');
        expect(res.headers.get('cache-control'), `${r.url}${file}`).toBe('no-cache');
        expect(res.headers.get('content-security-policy'), `${r.url}${file}`).toBe(r.csp);
        expect(res.headers.get('x-content-type-options'), `${r.url}${file}`).toBe('nosniff');
        const text = await res.text();
        expect(text, `${r.url}${file}`).toContain('<head><script data-nexus-bridge="1">');
        expect(text, `${r.url}${file}`).not.toContain('nexus-theme-ready');
      }

      // HEAD with ?nexus-bridge=1 stays uninjected and matches raw HEAD headers.
      if (r.head) {
        const rawHead = await fetch(`${r.url}a.html`, { method: 'HEAD' });
        const bridgeHead = await fetch(`${r.url}a.html?nexus-bridge=1`, { method: 'HEAD' });
        expect(bridgeHead.status, `HEAD ${r.url}`).toBe(200);
        expect(bridgeHead.headers.get('content-type')).toBe(rawHead.headers.get('content-type'));
        expect(bridgeHead.headers.get('content-length')).toBe(rawHead.headers.get('content-length'));
        expect(bridgeHead.headers.get('content-security-policy')).toBe(r.csp);
        expect(await bridgeHead.text()).toBe('');
      }

      // Non-HTML files with ?nexus-bridge=1 return untouched raw bytes.
      for (const [name, content] of Object.entries(NON_HTML)) {
        const res = await fetch(`${r.url}${name}?nexus-bridge=1`);
        expect(res.status, `${r.url}${name}`).toBe(200);
        const buf = Buffer.from(await res.arrayBuffer());
        expect(buf.equals(Buffer.from(content, 'utf8')), `${r.url}${name}`).toBe(true);
      }
    }

    // Non-concept build files never inject the bridge even with ?nexus-bridge=1.
    const docRes = await fetch(`${s.url}api/builds/${B}/files/documents/page.html?nexus-bridge=1`);
    expect(docRes.status).toBe(200);
    expect(Buffer.from(await docRes.arrayBuffer()).equals(htmlBytes)).toBe(true);
  });

  it('falls back to untouched raw bytes when an HTML file exceeds 5 MiB', async () => {
    const { root, bigBytes } = seedBridgeRepo();
    const s = await serve(root);
    for (const url of [
      `${s.assets}_design/demo/big.html?nexus-bridge=1`,
      `${s.assets}${B}/concepts/big.html?nexus-bridge=1`,
      `${s.url}api/design/demo/big.html?nexus-bridge=1`,
      `${s.url}api/builds/${B}/files/concepts/big.html?nexus-bridge=1`,
    ]) {
      const res = await fetch(url);
      expect(res.status, url).toBe(200);
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.equals(bigBytes), url).toBe(true);
      expect(buf.includes('data-nexus-bridge="1"')).toBe(false);
    }
  });
});

describe('design feedback HTTP endpoints (/api/design/:slug/feedback)', () => {
  const samplePin = {
    page: 'a.html',
    viewport: '1440',
    theme: 'light',
    xPct: 42.5,
    yPct: 18.25,
    scrollY: 120,
    docH: 1800,
    kind: 'tweak',
    note: 'Tighten heading tracking',
  };

  function seedFeedbackRepo() {
    const root = exampleRepo();
    const studyDir = join(root, '.scratch', 'design', 'demo');
    mkdirSync(studyDir, { recursive: true });
    writeFileSync(join(studyDir, 'a.html'), '<!doctype html><html><head><title>A</title></head><body>Hi</body></html>');
    return { root, studyDir, feedbackFile: join(studyDir, 'feedback.json') };
  }

  it('serves empty feedback initially, persists pins via POST with CSRF token, deletes file on empty pins, and keeps HTML routes working', async () => {
    const { root, feedbackFile } = seedFeedbackRepo();
    const s = await serve(root);

    // Initial GET returns empty DesignFeedback without creating feedback.json.
    const initial = await fetch(`${s.url}api/design/demo/feedback`);
    expect(initial.status).toBe(200);
    expect(await initial.json()).toEqual({ version: 1, updated: '1970-01-01T00:00:00Z', pins: [] });
    expect(existsSync(feedbackFile)).toBe(false);

    // POST persists feedback.json and returns 200 DesignFeedback.
    const savedRes = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: cockpitHeaders(s),
      body: JSON.stringify({ pins: [samplePin] }),
    });
    expect(savedRes.status).toBe(200);
    const saved = await savedRes.json();
    expect(saved.version).toBe(1);
    expect(saved.updated).toBe(NOW);
    expect(saved.pins).toHaveLength(1);
    expect(saved.pins[0]).toMatchObject({ ...samplePin, created: NOW });
    expect(saved.pins[0].id).toMatch(/^p-[0-9a-f]{8}$/);
    expect(existsSync(feedbackFile)).toBe(true);

    // Subsequent GET returns persisted pins, and HEAD returns 200 with empty body.
    const after = await fetch(`${s.url}api/design/demo/feedback`);
    expect(after.status).toBe(200);
    expect(await after.json()).toEqual(saved);
    const head = await fetch(`${s.url}api/design/demo/feedback`, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');

    // Static HTML route still serves untouched raw bytes without route collision.
    const rawHtml = await fetch(`${s.url}api/design/demo/a.html`);
    expect(rawHtml.status).toBe(200);
    expect(await rawHtml.text()).toBe('<!doctype html><html><head><title>A</title></head><body>Hi</body></html>');

    // Empty pins deletes feedback.json cleanly.
    const clearedRes = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: cockpitHeaders(s),
      body: JSON.stringify({ pins: [] }),
    });
    expect(clearedRes.status).toBe(200);
    expect(await clearedRes.json()).toEqual({ version: 1, updated: NOW, pins: [] });
    expect(existsSync(feedbackFile)).toBe(false);
  });

  it('requires CSRF token, enforces the 1 MiB body cap, validates payloads, checks 404/405, and refuses symlink escapes', async () => {
    const { root, feedbackFile } = seedFeedbackRepo();
    const outside = join(tempDir(), 'outside-study');
    mkdirSync(outside, { recursive: true });
    symlinkSync(outside, join(root, '.scratch', 'design', 'linked-study'), 'junction');
    const s = await serve(root);

    // Missing and wrong token -> 403.
    const noTok = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ pins: [samplePin] }),
    });
    expect(noTok.status).toBe(403);
    const badTok = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-nexus-token': '0'.repeat(32) },
      body: JSON.stringify({ pins: [samplePin] }),
    });
    expect(badTok.status).toBe(403);
    expect(existsSync(feedbackFile)).toBe(false);

    // The most the feedback schema allows still fits: 100 pins, each with a 2,000-character note of four-byte characters.
    const full = Array.from({ length: 100 }, (_, i) => ({ ...samplePin, id: `p-${i}`, note: '\u{1F5FA}'.repeat(2000) }));
    const allowed = await fetch(`${s.url}api/design/demo/feedback`, { method: 'POST', headers: cockpitHeaders(s), body: JSON.stringify({ pins: full }) });
    expect(allowed.status).toBe(200);
    expect((await allowed.json()).pins).toHaveLength(100);
    await fetch(`${s.url}api/design/demo/feedback`, { method: 'POST', headers: cockpitHeaders(s), body: JSON.stringify({ pins: [] }) });

    // 1 MiB body cap -> 413.
    const tooBig = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: cockpitHeaders(s),
      body: JSON.stringify({ pins: [{ ...samplePin, note: 'x'.repeat(1024 * 1024) }] }),
    });
    expect(tooBig.status).toBe(413);

    // Invalid pin payload -> 400.
    const badPin = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: cockpitHeaders(s),
      body: JSON.stringify({ pins: [{ ...samplePin, xPct: 140 }] }),
    });
    expect(badPin.status).toBe(400);
    const nonObject = await fetch(`${s.url}api/design/demo/feedback`, {
      method: 'POST',
      headers: cockpitHeaders(s),
      body: JSON.stringify([]),
    });
    expect(nonObject.status).toBe(400);

    // Unknown slug -> 404 on GET and POST.
    expect((await fetch(`${s.url}api/design/missing-slug/feedback`)).status).toBe(404);
    expect(
      (
        await fetch(`${s.url}api/design/missing-slug/feedback`, {
          method: 'POST',
          headers: cockpitHeaders(s),
          body: JSON.stringify({ pins: [] }),
        })
      ).status,
    ).toBe(404);

    // Symlinked slug -> 403 on GET and POST.
    expect((await fetch(`${s.url}api/design/linked-study/feedback`)).status).toBe(403);
    expect(
      (
        await fetch(`${s.url}api/design/linked-study/feedback`, {
          method: 'POST',
          headers: cockpitHeaders(s),
          body: JSON.stringify({ pins: [] }),
        })
      ).status,
    ).toBe(403);

    // Unsupported methods -> 405.
    for (const method of ['DELETE', 'PUT']) {
      const res = await fetch(`${s.url}api/design/demo/feedback`, { method, headers: cockpitHeaders(s) });
      expect(res.status, method).toBe(405);
    }
  });
});

describe('mixed-media raster asset serving and binary safety', () => {
  it('serves untouched binary bytes, accurate content-types, nosniff, and rejects traversal/symlinks even with ?nexus-bridge=1', async (ctx) => {
    const root = exampleRepo();
    const designWorlds = join(root, '.scratch', 'design', 'demo', 'worlds');
    const designPlates = join(root, '.scratch', 'design', 'demo', 'plates');
    const buildWorlds = join(root, '.build', B, 'concepts', 'worlds');
    mkdirSync(designWorlds, { recursive: true });
    mkdirSync(designPlates, { recursive: true });
    mkdirSync(buildWorlds, { recursive: true });

    // Include non-UTF8 bytes (0x89, 0x00, 0xff, 0xfe) so any accidental text decoding/bridge injection would corrupt them.
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0xfe, 0x3c, 0x68, 0x65, 0x61, 0x64, 0x3e]);
    const webpBytes = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0xff, 0xfe, 0x57, 0x45, 0x42, 0x50]);
    const avifBytes = Buffer.from([0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66, 0xff, 0xfe]);

    writeFileSync(join(designWorlds, 'w1.png'), pngBytes);
    writeFileSync(join(designPlates, 'grain.webp'), webpBytes);
    writeFileSync(join(designPlates, 'texture.avif'), avifBytes);
    writeFileSync(join(buildWorlds, 'w1.png'), pngBytes);

    const s = await serve(root);

    const checks: [string, Buffer, string][] = [
      [`${s.assets}_design/demo/worlds/w1.png?nexus-bridge=1`, pngBytes, 'image/png'],
      [`${s.assets}_design/demo/plates/grain.webp?nexus-bridge=1`, webpBytes, 'image/webp'],
      [`${s.assets}_design/demo/plates/texture.avif?nexus-bridge=1`, avifBytes, 'image/avif'],
      [`${s.assets}${B}/concepts/worlds/w1.png?nexus-bridge=1`, pngBytes, 'image/png'],
      [`${s.url}api/design/demo/worlds/w1.png?nexus-bridge=1`, pngBytes, 'image/png'],
      [`${s.url}api/builds/${B}/files/concepts/worlds/w1.png?nexus-bridge=1`, pngBytes, 'image/png'],
    ];
    for (const [url, expectedBytes, mime] of checks) {
      const res = await fetch(url);
      expect(res.status, url).toBe(200);
      expect(res.headers.get('content-type'), url).toBe(mime);
      expect(res.headers.get('x-content-type-options'), url).toBe('nosniff');
      const actual = Buffer.from(await res.arrayBuffer());
      expect(actual.equals(expectedBytes), url).toBe(true);
    }

    // Traversal rejections (403)
    const assetPort = Number(new URL(s.assets).port);
    expect((await rawGet(assetPort, '/_design/demo/worlds/..%2F..%2F..%2Fbuild.json?nexus-bridge=1', new URL(s.assets).host)).status).toBe(403);
    expect((await rawGet(assetPort, `/${B}/concepts/worlds/..%2F..%2Fbuild.json?nexus-bridge=1`, new URL(s.assets).host)).status).toBe(403);

    // Symlink escape rejections (403)
    const outsideDir = join(tempDir(), 'outside-raster');
    mkdirSync(outsideDir, { recursive: true });
    writeFileSync(join(outsideDir, 'secret.png'), pngBytes);
    symlinkSync(outsideDir, join(root, '.scratch', 'design', 'demo', 'linked-dir'), 'junction');
    symlinkSync(outsideDir, join(root, '.build', B, 'concepts', 'linked-dir'), 'junction');
    expect((await fetch(`${s.assets}_design/demo/linked-dir/secret.png?nexus-bridge=1`)).status).toBe(403);
    expect((await fetch(`${s.assets}${B}/concepts/linked-dir/secret.png?nexus-bridge=1`)).status).toBe(403);

    try {
      symlinkSync(join(outsideDir, 'secret.png'), join(designWorlds, 'leak.png'), 'file');
      symlinkSync(join(outsideDir, 'secret.png'), join(buildWorlds, 'leak.png'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') return ctx.skip();
      throw e;
    }
    expect((await fetch(`${s.assets}_design/demo/worlds/leak.png?nexus-bridge=1`)).status).toBe(403);
    expect((await fetch(`${s.assets}${B}/concepts/worlds/leak.png?nexus-bridge=1`)).status).toBe(403);
  });
});

describe('isolated living canon routes (/_canon/kit and /_canon/plates) & SSE', () => {
  const KIT_HTML = '<!doctype html><html><head><title>Kit</title></head><body><button>Go</button></body></html>';
  const KIT_CSS = '.btn { color: #111; }\n';
  const PNG_RAW = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0xfe, 0x3c, 0x68, 0x65, 0x61, 0x64, 0x3e]);

  it('returns 404 when no canon kit or plates are configured/discovered', async () => {
    const root = exampleRepo();
    const s = await serve(root);
    for (const url of [
      `${s.assets}_canon/kit/kit.html`,
      `${s.assets}_canon/plates/hero.png`,
      `${s.url}api/design/_canon/kit/kit.html`,
      `${s.url}api/design/_canon/plates/hero.png`,
      `${s.url}api/design/_canon/feedback`,
    ]) {
      expect((await fetch(url)).status, url).toBe(404);
    }
  });

  it('serves docs/design kit + companion CSS and plates across both origins with bridge HTML-only and binary untouched', async () => {
    const root = exampleRepo();
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates', 'tex'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), KIT_HTML);
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.css'), KIT_CSS);
    writeFileSync(join(root, 'docs', 'design', 'kit', '.env'), 'SECRET=1');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'hero.png'), PNG_RAW);
    writeFileSync(join(root, 'docs', 'design', 'plates', 'tex', 'grain.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'plates.json'), '{}');
    writeFileSync(join(root, 'docs', 'design', 'plates', 'notes.md'), '# Note');
    writeFileSync(join(root, 'docs', 'design', 'plates', '.secret.png'), PNG_RAW);

    const s = await serve(root);
    const assetCsp = 'sandbox allow-scripts allow-same-origin allow-forms allow-popups';
    const cockpitCsp = 'sandbox allow-scripts allow-popups allow-forms';

    for (const [base, csp] of [
      [`${s.assets}_canon/`, assetCsp],
      [`${s.url}api/design/_canon/`, cockpitCsp],
    ] as const) {
      // Raw HTML untouched without bridge
      const rawHtml = await fetch(`${base}kit/kit.html`);
      expect(rawHtml.status, base).toBe(200);
      expect(rawHtml.headers.get('content-security-policy')).toBe(csp);
      expect(rawHtml.headers.get('x-content-type-options')).toBe('nosniff');
      expect(Buffer.from(await rawHtml.arrayBuffer()).equals(Buffer.from(KIT_HTML, 'utf8'))).toBe(true);

      // Bridged HTML injected on GET ?nexus-bridge=1
      const bridged = await fetch(`${base}kit/kit.html?nexus-bridge=1`);
      expect(bridged.status).toBe(200);
      expect(bridged.headers.get('content-security-policy')).toBe(csp);
      expect(await bridged.text()).toContain('<head><script data-nexus-bridge="1">');

      // HEAD ?nexus-bridge=1 stays uninjected
      const headRes = await fetch(`${base}kit/kit.html?nexus-bridge=1`, { method: 'HEAD' });
      expect(headRes.status).toBe(200);
      expect(await headRes.text()).toBe('');

      // Companion CSS raw even with ?nexus-bridge=1
      const css = await fetch(`${base}kit/kit.css?nexus-bridge=1`);
      expect(css.status).toBe(200);
      expect(css.headers.get('content-type')).toBe('text/css; charset=utf-8');
      expect(await css.text()).toBe(KIT_CSS);

      // Plates stream untouched binary bytes even with ?nexus-bridge=1
      const plate = await fetch(`${base}plates/hero.png?nexus-bridge=1`);
      expect(plate.status).toBe(200);
      expect(plate.headers.get('content-type')).toBe('image/png');
      expect(plate.headers.get('x-content-type-options')).toBe('nosniff');
      expect(Buffer.from(await plate.arrayBuffer()).equals(PNG_RAW)).toBe(true);

      const svgPlate = await fetch(`${base}plates/tex/grain.svg?nexus-bridge=1`);
      expect(svgPlate.status).toBe(200);
      expect(svgPlate.headers.get('content-type')).toBe('image/svg+xml');

      // Security: dotfiles and non-plate files under /_canon/plates/ -> 403
      expect((await fetch(`${base}kit/.env`)).status).toBe(403);
      expect((await fetch(`${base}plates/.secret.png`)).status).toBe(403);
      expect((await fetch(`${base}plates/plates.json`)).status).toBe(403);
      expect((await fetch(`${base}plates/notes.md`)).status).toBe(403);

      // Read-only: POST -> 405
      expect((await fetch(`${base}kit/kit.html`, { method: 'POST', headers: cockpitHeaders(s), body: '{}' })).status).toBe(405);
    }
  });

  it('refuses repo-root kit sibling escape, docs/design/*.md under kit, traversal, and symlink escapes with 403 (Review Focus #2)', async (ctx) => {
    // Case A: repo-root kit (singleFileOnly: true) refuses all sibling files
    const rootSingle = exampleRepo();
    mkdirSync(join(rootSingle, '.nexus'), { recursive: true });
    writeFileSync(join(rootSingle, '.nexus', 'config.json'), JSON.stringify({ designCanon: { kit: 'kit.html' } }));
    writeFileSync(join(rootSingle, 'kit.html'), KIT_HTML);
    writeFileSync(join(rootSingle, 'package.json'), '{"name":"secret"}');
    writeFileSync(join(rootSingle, 'other.html'), '<h1>Sibling</h1>');
    const sSingle = await serve(rootSingle);

    for (const base of [`${sSingle.assets}_canon/kit/`, `${sSingle.url}api/design/_canon/kit/`]) {
      expect((await fetch(`${base}kit.html`)).status, base).toBe(200);
      expect((await fetch(`${base}package.json`)).status, `${base}package.json`).toBe(403);
      expect((await fetch(`${base}other.html`)).status, `${base}other.html`).toBe(403);
    }

    // Case B: docs/design/kit.html (inDocsDesign: true) refuses .md files in docs/design/
    const rootDocs = exampleRepo();
    const outside = tempDir();
    mkdirSync(join(rootDocs, 'docs', 'design', 'plates'), { recursive: true });
    writeFileSync(join(rootDocs, 'docs', 'design', 'kit.html'), KIT_HTML);
    writeFileSync(join(rootDocs, 'docs', 'design', 'vault-note.md'), '# Vault Note');
    writeFileSync(join(rootDocs, 'docs', 'design', 'plates', 'ok.png'), PNG_RAW);
    writeFileSync(join(outside, 'secret.png'), PNG_RAW);
    writeFileSync(join(outside, 'secret.html'), '<h1>Out</h1>');
    symlinkSync(outside, join(rootDocs, 'docs', 'design', 'linked'), 'junction');
    symlinkSync(outside, join(rootDocs, 'docs', 'design', 'plates', 'linked'), 'junction');

    const sDocs = await serve(rootDocs);
    const assetPort = Number(new URL(sDocs.assets).port);
    const assetHost = new URL(sDocs.assets).host;

    expect((await fetch(`${sDocs.assets}_canon/kit/kit.html`)).status).toBe(200);
    expect((await fetch(`${sDocs.assets}_canon/kit/vault-note.md`)).status).toBe(403);
    expect((await fetch(`${sDocs.url}api/design/_canon/kit/vault-note.md`)).status).toBe(403);
    expect((await fetch(`${sDocs.assets}_canon/kit/linked/secret.html`)).status).toBe(403);
    expect((await fetch(`${sDocs.assets}_canon/plates/linked/secret.png`)).status).toBe(403);
    expect((await rawGet(assetPort, '/_canon/kit/..%2F..%2Fpackage.json', assetHost)).status).toBe(403);
    expect((await rawGet(assetPort, '/_canon/plates/..%2Fkit.html', assetHost)).status).toBe(403);

    try {
      symlinkSync(join(outside, 'secret.png'), join(rootDocs, 'docs', 'design', 'plates', 'leak.png'), 'file');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EPERM') return ctx.skip();
      throw e;
    }
    expect((await fetch(`${sDocs.assets}_canon/plates/leak.png`)).status).toBe(403);
    expect((await fetch(`${sDocs.url}api/design/_canon/plates/leak.png`)).status).toBe(403);
  });

  it('refuses in-repo symlinks/junctions to dotfile directories or files under /_canon/kit and /_canon/plates with 403', async () => {
    const root = exampleRepo();
    const kitDir = join(root, 'docs', 'design', 'kit');
    const platesDir = join(root, 'docs', 'design', 'plates');
    mkdirSync(join(kitDir, '.hidden'), { recursive: true });
    mkdirSync(join(platesDir, '.hidden'), { recursive: true });
    writeFileSync(join(kitDir, 'kit.html'), KIT_HTML);
    writeFileSync(join(kitDir, '.hidden', 'secret.css'), '.secret { color: red; }');
    writeFileSync(join(kitDir, '.secret.css'), '.secret { color: red; }');
    writeFileSync(join(platesDir, 'ok.png'), PNG_RAW);
    writeFileSync(join(platesDir, '.hidden', 'secret.png'), PNG_RAW);
    writeFileSync(join(platesDir, '.secret.png'), PNG_RAW);

    // Directory junctions work unconditionally on Windows without Developer Mode.
    symlinkSync(join(kitDir, '.hidden'), join(kitDir, 'alias'), 'junction');
    symlinkSync(join(platesDir, '.hidden'), join(platesDir, 'alias'), 'junction');

    let fileLinksCreated = false;
    try {
      symlinkSync(join(kitDir, '.secret.css'), join(kitDir, 'linked.css'), 'file');
      symlinkSync(join(platesDir, '.secret.png'), join(platesDir, 'linked.png'), 'file');
      fileLinksCreated = true;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code !== 'EPERM' && code !== 'EACCES') throw e;
    }

    const s = await serve(root);
    for (const base of [`${s.assets}_canon/`, `${s.url}api/design/_canon/`]) {
      expect((await fetch(`${base}kit/kit.html`)).status, base).toBe(200);
      expect((await fetch(`${base}plates/ok.png`)).status, base).toBe(200);
      expect((await fetch(`${base}kit/alias/secret.css`)).status, `${base}kit/alias/secret.css`).toBe(403);
      expect((await fetch(`${base}plates/alias/secret.png`)).status, `${base}plates/alias/secret.png`).toBe(403);
      if (fileLinksCreated) {
        expect((await fetch(`${base}kit/linked.css`)).status, `${base}kit/linked.css`).toBe(403);
        expect((await fetch(`${base}plates/linked.png`)).status, `${base}plates/linked.png`).toBe(403);
      }
    }
  });

  it('pushes SSE {"design":true} change event when docs/design/tokens.json is updated', async () => {
    const root = exampleRepo();
    mkdirSync(join(root, 'docs', 'design'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#111111' } } }));
    const s = await serve(root);
    const res = await fetch(`${s.url}api/events`);
    setTimeout(() => {
      writeFileSync(join(root, 'docs', 'design', 'tokens.json'), JSON.stringify({ color: { $type: 'color', ink: { $value: '#222222' } } }));
    }, 300);
    const text = await readUntil(res.body!, '"design":true', 8000);
    expect(text).toContain('"design":true');
  });

  it('returns 404 on /_canon when .nexus/config.json explicitly sets unsafe or empty designCanon slots instead of falling back to docs/design', async () => {
    const root = exampleRepo();
    mkdirSync(join(root, '.nexus'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'kit'), { recursive: true });
    mkdirSync(join(root, 'docs', 'design', 'plates'), { recursive: true });
    mkdirSync(join(root, 'custom', 'plates'), { recursive: true });
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), KIT_HTML);
    writeFileSync(join(root, 'docs', 'design', 'plates', 'default.png'), PNG_RAW);
    writeFileSync(join(root, 'custom', 'plates', 'custom.png'), PNG_RAW);
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        designCanon: {
          kit: '/abs/kit.html',
          tokens: '../outside.json',
          plates: 'custom/plates',
        },
      }),
    );

    const s = await serve(root);
    // Rejected kit override must 404 on both origins — never fall back to docs/design/kit/kit.html
    expect((await fetch(`${s.assets}_canon/kit/kit.html`)).status).toBe(404);
    expect((await fetch(`${s.url}api/design/_canon/kit/kit.html`)).status).toBe(404);
    // Valid sibling plates override still serves custom/plates/custom.png (and not default.png)
    expect((await fetch(`${s.assets}_canon/plates/custom.png`)).status).toBe(200);
    expect((await fetch(`${s.url}api/design/_canon/plates/custom.png`)).status).toBe(200);
    expect((await fetch(`${s.assets}_canon/plates/default.png`)).status).toBe(404);

    // Schema-empty kit ("") + unsafe plates ("../escape") -> both 404 on both origins
    writeFileSync(
      join(root, '.nexus', 'config.json'),
      JSON.stringify({
        designCanon: {
          kit: '',
          plates: '../escape',
        },
      }),
    );
    expect((await fetch(`${s.assets}_canon/kit/kit.html`)).status).toBe(404);
    expect((await fetch(`${s.url}api/design/_canon/kit/kit.html`)).status).toBe(404);
    expect((await fetch(`${s.assets}_canon/plates/default.png`)).status).toBe(404);
    expect((await fetch(`${s.url}api/design/_canon/plates/default.png`)).status).toBe(404);
  });
});

describe('design verification payload and external-source SSE watch', () => {
  it('returns study.verification from GET /api/design and updates designSignature + evidence status immediately when an external hashed source changes', async () => {
    const root = exampleRepo();
    const srcFile = join(root, 'src', 'app.css');
    const studyDir = join(root, '.scratch', 'design', 'verify-live');
    mkdirSync(join(root, 'src'), { recursive: true });
    mkdirSync(join(studyDir, 'verify'), { recursive: true });
    mkdirSync(join(studyDir, 'proofs'), { recursive: true });

    const cssV1 = Buffer.from('.hero { font-size: 24px; }\n', 'utf8');
    const targetHtml = Buffer.from('<!doctype html><html><body><h1>Target</h1></body></html>', 'utf8');
    const capturePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    writeFileSync(srcFile, cssV1);
    writeFileSync(join(studyDir, 'proofs', 'hero.html'), targetHtml);
    writeFileSync(join(studyDir, 'verify', 'desktop.png'), capturePng);
    writeFileSync(
      join(studyDir, 'study.json'),
      JSON.stringify({
        verify: { target: 'proofs/hero.html', liveUrl: 'http://127.0.0.1:5173/app' },
      }),
    );

    const receiptText = JSON.stringify({
      version: 1,
      capturedAt: NOW,
      target: { path: '.scratch/design/verify-live/proofs/hero.html', sha256: sha256Buffer(targetHtml) },
      sources: [{ path: 'src/app.css', sha256: sha256Buffer(cssV1) }],
      captures: [{ path: '.scratch/design/verify-live/verify/desktop.png', sha256: sha256Buffer(capturePng) }],
      checks: [{ id: 'hero-match', kind: 'visual', status: 'pass' }],
    });
    writeFileSync(join(studyDir, 'visual-evidence.json'), receiptText);
    writeFileSync(
      join(studyDir, 'critic.json'),
      JSON.stringify({
        version: 1,
        reviewedAt: NOW,
        disposition: 'ship',
        summary: 'Matches target cleanly.',
        evidenceSha256: sha256Buffer(Buffer.from(receiptText, 'utf8')),
        axes: {
          type: { status: 'pass', note: 'Exact scale' },
          material: { status: 'pass', note: 'Hairlines crisp' },
          ground: { status: 'pass', note: 'Calm ground' },
        },
        findings: [],
        keep: [{ title: 'Tight typographic rhythm' }],
      }),
    );

    const sigBefore = designSignature(root);
    expect(sigBefore).toContain('ev:src/app.css:');

    const s = await serve(root);
    const res1 = await fetch(`${s.url}api/design`);
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    const study1 = body1.studies.find((st: { slug: string }) => st.slug === 'verify-live');
    expect(study1.verify).toEqual({ target: 'proofs/hero.html', liveUrl: 'http://127.0.0.1:5173/app' });
    expect(study1.verification.evidence.status).toBe('valid');
    expect(study1.verification.critic.disposition).toBe('ship');

    // Modify external hashed source file outside .scratch/design/
    writeFileSync(srcFile, '.hero { font-size: 32px; letter-spacing: -0.02em; }\n');
    const sigAfter = designSignature(root);
    expect(sigAfter).not.toBe(sigBefore);

    const res2 = await fetch(`${s.url}api/design`);
    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    const study2 = body2.studies.find((st: { slug: string }) => st.slug === 'verify-live');
    expect(study2.verification.evidence.status).toBe('stale');

    // Removing the external hashed source file switches signature to ev:<rel>:missing
    rmSync(srcFile);
    const sigMissing = designSignature(root);
    expect(sigMissing).not.toBe(sigAfter);
    expect(sigMissing).toContain('ev:src/app.css:missing');
  });

  it('does not throw in designSignature when canon kit/ or plates/ disappears transiently and refuses external evidence resolving into .git/', () => {
    const root = exampleRepo();
    const kitSub = join(root, 'docs', 'design', 'kit', 'sub');
    const platesSub = join(root, 'docs', 'design', 'plates', 'sub');
    const studyDir = join(root, '.scratch', 'design', 'ev-git');
    const srcFile = join(root, 'src', 'target.css');
    mkdirSync(kitSub, { recursive: true });
    mkdirSync(platesSub, { recursive: true });
    mkdirSync(join(root, '.git'), { recursive: true });
    mkdirSync(join(root, 'src'), { recursive: true });
    mkdirSync(join(studyDir, 'verify'), { recursive: true });

    const cssBuf = Buffer.from('.btn { color: #111; }\n', 'utf8');
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    writeFileSync(join(root, 'docs', 'design', 'kit', 'kit.html'), '<h1>Kit</h1>');
    writeFileSync(join(kitSub, 'part.css'), cssBuf);
    writeFileSync(join(platesSub, 'hero.png'), pngBuf);
    writeFileSync(join(root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    writeFileSync(srcFile, cssBuf);
    writeFileSync(join(studyDir, 'verify', 'shot.png'), pngBuf);
    writeFileSync(
      join(studyDir, 'visual-evidence.json'),
      JSON.stringify({
        version: 1,
        capturedAt: NOW,
        sources: [{ path: 'src/target.css', sha256: sha256Buffer(cssBuf) }],
        captures: [{ path: '.scratch/design/ev-git/verify/shot.png', sha256: sha256Buffer(pngBuf) }],
      }),
    );

    const realKitSub = realpathSync.native(kitSub);
    const realPlatesSub = realpathSync.native(platesSub);
    const realSrc = realpathSync.native(srcFile);
    const realGitHead = realpathSync.native(join(root, '.git', 'HEAD'));
    const origNative = realpathSync.native;

    let kitSubCalls = 0;
    let platesSubCalls = 0;
    let srcCalls = 0;
    const spy = vi.spyOn(realpathSync, 'native').mockImplementation(((p: Parameters<typeof origNative>[0], opts?: Parameters<typeof origNative>[1]) => {
      const actual = origNative(p, opts as never);
      const actualStr = String(actual);
      if (actualStr.toLowerCase() === realKitSub.toLowerCase()) {
        kitSubCalls += 1;
        if (kitSubCalls >= 2) {
          throw Object.assign(new Error('ENOENT: kit sub vanished'), { code: 'ENOENT' });
        }
      }
      if (actualStr.toLowerCase() === realPlatesSub.toLowerCase()) {
        platesSubCalls += 1;
        if (platesSubCalls >= 2) {
          throw Object.assign(new Error('ENOENT: plates sub vanished'), { code: 'ENOENT' });
        }
      }
      if (actualStr.toLowerCase() === realSrc.toLowerCase()) {
        srcCalls += 1;
        // 1st call happens in collectEvidenceWatchPaths; 2nd call happens in designSignature's external watch loop
        if (srcCalls >= 2) {
          return realGitHead as never;
        }
      }
      return actual;
    }) as typeof origNative);

    try {
      const sig = designSignature(root);
      expect(typeof sig).toBe('string');
      expect(kitSubCalls).toBeGreaterThanOrEqual(2);
      expect(platesSubCalls).toBeGreaterThanOrEqual(2);
      expect(srcCalls).toBeGreaterThanOrEqual(2);
      expect(sig).toContain('ev:src/target.css:refused');
      expect(sig).not.toMatch(/ev:src\/target\.css:\d+/);
    } finally {
      spy.mockRestore();
    }
  });
});
