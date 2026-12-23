import { describe, it, expect } from 'vitest';
import type { DesignFeedback, DesignPin, DesignPinInput } from '../../core/types.ts';
import type { Client } from '../../cockpit/src/api/client.ts';
import { createFeedbackStore } from '../../cockpit/src/hooks/useDesignFeedback.ts';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makePin(id: string, note: string, overrides: Partial<DesignPin> = {}): DesignPin {
  return {
    id,
    page: 'index.html',
    viewport: '1440',
    theme: 'light',
    xPct: 20,
    yPct: 30,
    kind: 'tweak',
    note,
    created: '2026-12-21T08:00:00Z',
    ...overrides,
  };
}

function makeInput(note: string): DesignPinInput {
  return {
    page: 'index.html',
    viewport: '1440',
    theme: 'light',
    xPct: 50,
    yPct: 60,
    kind: 'fix',
    note,
  };
}

function feedback(pins: DesignPin[], updated = '2026-12-21T08:00:00Z'): DesignFeedback {
  return { version: 1, updated, pins };
}

function fakeClient(handlers: {
  get: (slug: string) => Promise<DesignFeedback>;
  save: (slug: string, pins: DesignPinInput[]) => Promise<DesignFeedback>;
}): Client {
  return {
    getDesignFeedback: handlers.get,
    saveDesignFeedback: handlers.save,
  } as unknown as Client;
}

describe('createFeedbackStore', () => {
  it('clears pins and error immediately on slug switch and never leaks study A pins into study B', async () => {
    const getA = deferred<DesignFeedback>();
    const getB = deferred<DesignFeedback>();
    const savedCalls: Array<{ slug: string; pins: DesignPinInput[] }> = [];
    const pinA = makePin('p-a', 'From study A');

    const store = createFeedbackStore(
      fakeClient({
        get: (slug) => (slug === 'study-a' ? getA.promise : getB.promise),
        save: async (slug, pins) => {
          savedCalls.push({ slug, pins });
          return feedback(pins.map((p, i) => makePin(`p-b-${i}`, p.note)));
        },
      }),
    );

    store.load('study-a');
    getA.resolve(feedback([pinA]));
    await getA.promise;
    await Promise.resolve();
    expect(store.getState().pins).toEqual([pinA]);

    // Switch to study B: stale study A pins must clear immediately while B's GET is in flight.
    store.load('study-b');
    expect(store.getState()).toMatchObject({ pins: [], loading: true, error: null, saving: false });

    // If B's GET fails, pins must stay empty (not revert to A's pins).
    getB.reject(new Error('Network down'));
    await getB.promise.catch(() => {});
    await Promise.resolve();
    expect(store.getState()).toMatchObject({ pins: [], loading: false, error: 'Network down' });

    // Mutating study B must send only study B's new pin, never study A's pins.
    const ok = await store.addPin('study-b', makeInput('Fresh pin for B'));
    expect(ok).toBe(true);
    expect(savedCalls).toEqual([{ slug: 'study-b', pins: [makeInput('Fresh pin for B')] }]);
    expect(store.getState().pins.map((p) => p.note)).toEqual(['Fresh pin for B']);
  });

  it('guards persist even if invoked for study B before load("study-b") executes', async () => {
    const getA = deferred<DesignFeedback>();
    const savedCalls: Array<{ slug: string; pins: DesignPinInput[] }> = [];

    const store = createFeedbackStore(
      fakeClient({
        get: () => getA.promise,
        save: async (slug, pins) => {
          savedCalls.push({ slug, pins });
          return feedback(pins.map((p, i) => makePin(`p-${i}`, p.note)));
        },
      }),
    );

    store.load('study-a');
    getA.resolve(feedback([makePin('p-a', 'Study A pin')]));
    await getA.promise;
    await Promise.resolve();

    await store.addPin('study-b', makeInput('Study B only'));
    expect(savedCalls).toEqual([{ slug: 'study-b', pins: [makeInput('Study B only')] }]);
    expect(store.getState().pins.map((p) => p.note)).toEqual(['Study B only']);
  });

  it('keeps existing pins visible on revision-only refresh for the same slug', async () => {
    const get1 = deferred<DesignFeedback>();
    const get2 = deferred<DesignFeedback>();
    let count = 0;
    const pin1 = makePin('p-1', 'Initial');
    const pin2 = makePin('p-2', 'Updated from SSE');

    const store = createFeedbackStore(
      fakeClient({
        get: () => (++count === 1 ? get1.promise : get2.promise),
        save: async () => feedback([]),
      }),
    );

    store.load('study-a');
    get1.resolve(feedback([pin1]));
    await get1.promise;
    await Promise.resolve();
    expect(store.getState().pins).toEqual([pin1]);

    // Same slug reload (SSE revision bump): pins stay populated while loading.
    store.load('study-a');
    expect(store.getState().pins).toEqual([pin1]);
    expect(store.getState().loading).toBe(true);

    get2.resolve(feedback([pin1, pin2]));
    await get2.promise;
    await Promise.resolve();
    expect(store.getState().pins).toEqual([pin1, pin2]);
    expect(store.getState().loading).toBe(false);
  });

  it('ignores a stale GET that started before a POST and resolved after it', async () => {
    const get1 = deferred<DesignFeedback>();
    const staleGet = deferred<DesignFeedback>();
    const post1 = deferred<DesignFeedback>();
    let getCount = 0;
    const initial = makePin('p-1', 'Initial');
    const added = makePin('p-2', 'Added by POST');

    const store = createFeedbackStore(
      fakeClient({
        get: () => (++getCount === 1 ? get1.promise : staleGet.promise),
        save: () => post1.promise,
      }),
    );

    store.load('study-a');
    get1.resolve(feedback([initial]));
    await get1.promise;
    await Promise.resolve();

    // Start SSE GET #2 before POST #1.
    store.load('study-a');
    const addPromise = store.addPin('study-a', makeInput('Added by POST'));
    post1.resolve(feedback([initial, added]));
    await addPromise;
    expect(store.getState().pins).toEqual([initial, added]);

    // Now the older GET #2 resolves with pre-POST state; it must NOT overwrite POST #1.
    staleGet.resolve(feedback([initial]));
    await staleGet.promise;
    await Promise.resolve();
    expect(store.getState().pins).toEqual([initial, added]);
    expect(store.getState().loading).toBe(false);
  });

  it('ignores a GET that started while a POST was in flight and resolved after it', async () => {
    const get1 = deferred<DesignFeedback>();
    const racingGet = deferred<DesignFeedback>();
    const post1 = deferred<DesignFeedback>();
    let getCount = 0;
    const initial = makePin('p-1', 'Initial');
    const added = makePin('p-2', 'Added by POST');

    const store = createFeedbackStore(
      fakeClient({
        get: () => (++getCount === 1 ? get1.promise : racingGet.promise),
        save: () => post1.promise,
      }),
    );

    store.load('study-a');
    get1.resolve(feedback([initial]));
    await get1.promise;
    await Promise.resolve();

    // Start POST #1, then trigger GET #2 while POST #1 is still in flight.
    const addPromise = store.addPin('study-a', makeInput('Added by POST'));
    store.load('study-a');
    post1.resolve(feedback([initial, added]));
    await addPromise;
    expect(store.getState().pins).toEqual([initial, added]);

    // GET #2 read disk before POST #1 finished; it must NOT revert state.
    racingGet.resolve(feedback([initial]));
    await racingGet.promise;
    await Promise.resolve();
    expect(store.getState().pins).toEqual([initial, added]);
    expect(store.getState().loading).toBe(false);
  });

  it('ignores a previous study POST settling after switching to another study', async () => {
    const postA = deferred<DesignFeedback>();
    const getB = deferred<DesignFeedback>();
    const pinB = makePin('p-b', 'Study B');

    const store = createFeedbackStore(
      fakeClient({
        get: (slug) => (slug === 'study-b' ? getB.promise : Promise.resolve(feedback([]))),
        save: () => postA.promise,
      }),
    );

    store.load('study-a');
    await Promise.resolve();
    const saveA = store.addPin('study-a', makeInput('Slow A'));

    store.load('study-b');
    getB.resolve(feedback([pinB]));
    await getB.promise;
    await Promise.resolve();
    expect(store.getState()).toMatchObject({ pins: [pinB], saving: false, loading: false, error: null });

    postA.resolve(feedback([makePin('p-a', 'Slow A')]));
    await saveA;
    expect(store.getState()).toMatchObject({ pins: [pinB], saving: false, loading: false, error: null });
  });

  it('clears state when slug switches to null', async () => {
    const pinA = makePin('p-a', 'Study A');
    const store = createFeedbackStore(
      fakeClient({
        get: () => Promise.resolve(feedback([pinA])),
        save: async () => feedback([]),
      }),
    );

    store.load('study-a');
    await Promise.resolve();
    await Promise.resolve();
    expect(store.getState().pins).toEqual([pinA]);

    store.load(null);
    expect(store.getState()).toEqual({ pins: [], loading: false, saving: false, error: null });
  });

  it('serializes overlapping toggleResolve mutations so both edits survive and saving stays true until drained', async () => {
    const post1 = deferred<DesignFeedback>();
    const post2 = deferred<DesignFeedback>();
    const savedCalls: Array<{ slug: string; pins: DesignPinInput[] }> = [];
    const pin1 = makePin('p-1', 'First');
    const pin2 = makePin('p-2', 'Second');

    const store = createFeedbackStore(
      fakeClient({
        get: () => Promise.resolve(feedback([pin1, pin2])),
        save: (slug, pins) => {
          savedCalls.push({ slug, pins });
          return savedCalls.length === 1 ? post1.promise : post2.promise;
        },
      }),
    );

    store.load('study-a');
    await Promise.resolve();
    await Promise.resolve();
    expect(store.getState().pins).toEqual([pin1, pin2]);

    const t1 = store.toggleResolve('study-a', 'p-1');
    const t2 = store.toggleResolve('study-a', 'p-2');

    // POST #2 must wait for POST #1 to settle before computing its snapshot or sending.
    expect(savedCalls).toHaveLength(1);
    expect(savedCalls[0]!.pins.map((p) => [p.id, p.resolved])).toEqual([
      ['p-1', true],
      ['p-2', undefined],
    ]);
    expect(store.getState().saving).toBe(true);

    const afterFirst = [{ ...pin1, resolved: true }, pin2];
    post1.resolve(feedback(afterFirst));
    expect(await t1).toBe(true);
    await Promise.resolve();

    expect(savedCalls).toHaveLength(2);
    expect(savedCalls[1]!.pins.map((p) => [p.id, p.resolved])).toEqual([
      ['p-1', true],
      ['p-2', true],
    ]);
    expect(store.getState().saving).toBe(true);

    const afterSecond = [{ ...pin1, resolved: true }, { ...pin2, resolved: true }];
    post2.resolve(feedback(afterSecond));
    expect(await t2).toBe(true);

    expect(store.getState()).toMatchObject({ pins: afterSecond, saving: false, loading: false, error: null });
  });

  it('serializes overlapping deletePin mutations against the settled server state', async () => {
    const post1 = deferred<DesignFeedback>();
    const post2 = deferred<DesignFeedback>();
    const savedCalls: Array<{ slug: string; pins: DesignPinInput[] }> = [];
    const pin1 = makePin('p-1', 'First');
    const pin2 = makePin('p-2', 'Second');
    const pin3 = makePin('p-3', 'Third');

    const store = createFeedbackStore(
      fakeClient({
        get: () => Promise.resolve(feedback([pin1, pin2, pin3])),
        save: (slug, pins) => {
          savedCalls.push({ slug, pins });
          return savedCalls.length === 1 ? post1.promise : post2.promise;
        },
      }),
    );

    store.load('study-a');
    await Promise.resolve();
    await Promise.resolve();

    const d1 = store.deletePin('study-a', 'p-1');
    const d2 = store.deletePin('study-a', 'p-2');

    expect(savedCalls).toHaveLength(1);
    expect(savedCalls[0]!.pins.map((p) => p.id)).toEqual(['p-2', 'p-3']);

    post1.resolve(feedback([pin2, pin3]));
    expect(await d1).toBe(true);
    await Promise.resolve();

    expect(savedCalls).toHaveLength(2);
    expect(savedCalls[1]!.pins.map((p) => p.id)).toEqual(['p-3']);
    expect(store.getState().saving).toBe(true);

    post2.resolve(feedback([pin3]));
    expect(await d2).toBe(true);

    expect(store.getState()).toMatchObject({ pins: [pin3], saving: false, loading: false, error: null });
  });

  it('clears an earlier save’s error once a queued save succeeds', async () => {
    const post1 = deferred<DesignFeedback>();
    const post2 = deferred<DesignFeedback>();
    let calls = 0;
    const pin1 = makePin('p-1', 'First');
    const pin2 = makePin('p-2', 'Second');
    const store = createFeedbackStore(
      fakeClient({
        get: () => Promise.resolve(feedback([pin1, pin2])),
        save: () => {
          calls += 1;
          return calls === 1 ? post1.promise : post2.promise;
        },
      }),
    );
    store.load('study-a');
    await Promise.resolve();
    await Promise.resolve();

    const d1 = store.deletePin('study-a', 'p-1');
    const d2 = store.deletePin('study-a', 'p-2');
    post1.reject(new Error('disk full'));
    expect(await d1).toBe(false);
    expect(store.getState()).toMatchObject({ pins: [pin1, pin2], error: 'disk full' });
    post2.resolve(feedback([pin1]));
    expect(await d2).toBe(true);
    expect(store.getState()).toMatchObject({ pins: [pin1], saving: false, error: null });
  });

  it('abandons queued saves from the old slug when switching studies while save #1 is in flight', async () => {
    const postA1 = deferred<DesignFeedback>();
    const getB = deferred<DesignFeedback>();
    const savedCalls: Array<{ slug: string; pins: DesignPinInput[] }> = [];
    const pinB = makePin('p-b', 'Study B');

    const store = createFeedbackStore(
      fakeClient({
        get: (slug) => (slug === 'study-b' ? getB.promise : Promise.resolve(feedback([]))),
        save: async (slug, pins) => {
          savedCalls.push({ slug, pins });
          return postA1.promise;
        },
      }),
    );

    store.load('study-a');
    await Promise.resolve();
    await Promise.resolve();

    const saveA1 = store.addPin('study-a', makeInput('A1'));
    const saveA2 = store.addPin('study-a', makeInput('A2'));
    expect(savedCalls).toHaveLength(1);
    expect(savedCalls[0]!.slug).toBe('study-a');

    // Switch to study B while A1 is in flight and A2 is queued.
    store.load('study-b');
    getB.resolve(feedback([pinB]));
    await getB.promise;
    await Promise.resolve();
    expect(store.getState()).toMatchObject({ pins: [pinB], saving: false, loading: false, error: null });

    postA1.resolve(feedback([makePin('p-a1', 'A1')]));
    await saveA1;
    expect(await saveA2).toBe(false);

    // Queued A2 must never fire against either study-a or study-b.
    expect(savedCalls).toHaveLength(1);
    expect(store.getState()).toMatchObject({ pins: [pinB], saving: false, loading: false, error: null });
  });

  it('clears loading when a POST rejects while a superseded GET was in flight', async () => {
    const get1 = deferred<DesignFeedback>();
    const supersededGet = deferred<DesignFeedback>();
    const post1 = deferred<DesignFeedback>();
    let getCount = 0;
    const initial = makePin('p-1', 'Initial');

    const store = createFeedbackStore(
      fakeClient({
        get: () => (++getCount === 1 ? get1.promise : supersededGet.promise),
        save: () => post1.promise,
      }),
    );

    store.load('study-a');
    get1.resolve(feedback([initial]));
    await get1.promise;
    await Promise.resolve();

    // Start GET #2 (sets loading: true), then POST #1 (supersedes GET #2).
    store.load('study-a');
    expect(store.getState().loading).toBe(true);
    const savePromise = store.addPin('study-a', makeInput('Will fail'));

    post1.reject(new Error('Disk full'));
    expect(await savePromise).toBe(false);
    expect(store.getState()).toMatchObject({
      pins: [initial],
      loading: false,
      saving: false,
      error: 'Disk full',
    });

    // Superseded GET #2 resolving afterwards must not overwrite error or mutate pins.
    supersededGet.resolve(feedback([]));
    await supersededGet.promise;
    await Promise.resolve();
    expect(store.getState()).toMatchObject({
      pins: [initial],
      loading: false,
      saving: false,
      error: 'Disk full',
    });
  });
});
