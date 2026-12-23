import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { buildDir, rootOf, seedRasterConceptRound, serveSnapshot, signalUses, urlFor } from './fixtures';

// The concepts fixture: status-look settled over three rounds (none, combine, pick) in phase replay and refined there
// and in dashboard, the current phase; legend-1 (replay) and the example's look (no phase) open; and
// concepts/scratch.html + concepts/assets-check/page.html in no round.
const OPEN = ['legend-1', 'look'];
const reopen = () => {
  for (const g of OPEN) rmSync(join(buildDir('concepts'), 'gates', `${g}.answers.json`), { force: true });
};
test.describe.configure({ mode: 'serial' });
test.beforeEach(reopen);
test.afterAll(reopen);

const answers = (gate: string) => JSON.parse(readFileSync(join(buildDir('concepts'), 'gates', `${gate}.answers.json`), 'utf8')) as Record<string, unknown>;
const rail = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const railLink = (page: Page, name: string | RegExp) => rail(page).getByRole('link', { name });
const topics = (page: Page) => page.getByRole('navigation', { name: 'Topics' });
const lineage = (page: Page) => page.locator('ol.lineage > li');
const roundStrip = (page: Page) => page.getByRole('list', { name: 'Round options' });
const looseStrip = (page: Page) => page.getByRole('list', { name: 'Loose concept pages' });
const modeGroup = (page: Page) => page.getByRole('group', { name: 'Mode' });
const stageModes = (page: Page) => page.getByRole('group', { name: 'Stage view mode' });
const LOOK_TITLE = 'Pick a direction for the status page';
const STATUS_TITLE = 'Pick a look for the lag view';

/** Whether the element's bottom edge is above the window's, with the main field scrolled to its top. */
const aboveFold = (el: Locator) =>
  el.evaluate((e) => e.getBoundingClientRect().bottom + (e.closest('main')?.scrollTop ?? 0) <= innerHeight);

/** The opacity an element is painted at: its own times every ancestor's. */
const shownOpacity = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    let o = 1;
    for (let e: Element | null = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
    return o;
  });

/** Clicks the middle of an option's thumbnail, where its page shows: what a person aims at. */
async function clickThumb(page: Page, box: Locator): Promise<void> {
  await box.scrollIntoViewIfNeeded();
  const b = await box.boundingBox();
  if (!b) throw new Error('thumbnail not shown');
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}

async function answer(page: Page, gate: string, body: Record<string, unknown>): Promise<void> {
  const token = (await page.locator('meta[name="nexus-token"]').getAttribute('content')) ?? '';
  const res = await page.request.post(urlFor('concepts', `api/builds/relay-rebuild/gates/${gate}/answers`), {
    headers: { 'content-type': 'application/json', 'x-nexus-token': token },
    data: body,
  });
  expect(res.status()).toBe(201);
}

test.describe('Legacy #/concepts redirects and single-signal TopBar', () => {
  test('redirects #/concepts, #/concepts/proposed, and #/concepts/chosen into #/design/~*', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/concepts'));
    await expect(page).toHaveURL(/#\/design\/~round$/);
    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();

    await page.goto(urlFor('concepts', '#/concepts/proposed?round=legend-1'));
    await expect(page).toHaveURL(/#\/design\/~round\?round=legend-1$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Pick the lag legend' })).toBeVisible();

    await page.goto(urlFor('concepts', '#/concepts/chosen?topic=status-look&phase=replay'));
    await expect(page).toHaveURL(/#\/design\/~chosen\?topic=status-look&phase=replay$/);
    await expect(page.locator('h2.ctopic')).toHaveText(STATUS_TITLE);
  });

  test('lights Design TopBar pip on Build without lighting Build pip (single-signal home)', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/gate/legend-1'));
    await expect(page.locator('.cgate-card')).toBeVisible();
    await expect(modeGroup(page).getByRole('button', { name: /^Design/ }).locator('.mode-pip')).toHaveCount(1);
    await expect(modeGroup(page).getByRole('button', { name: /^Build/ }).locator('.mode-pip')).toHaveCount(0);

    // No inline voting buttons, checkboxes, or comparator toolbars in Build › Gate.
    const card = page.locator('.cgate-card');
    await expect(card.getByRole('link', { name: 'Open in Design Studio →' })).toHaveAttribute('href', /#\/design\/~round\?.*round=legend-1/);
    await expect(card.getByRole('button', { name: /Pick|Combine|None of these|Side by side|Swipe/ })).toHaveCount(0);
    await expect(card.locator('input[type="checkbox"]')).toHaveCount(0);

    // Navigating into Design Studio clears the TopBar pip (the red stays strictly on the rail item).
    await card.getByRole('link', { name: 'Open in Design Studio →' }).click();
    await expect(page).toHaveURL(/#\/design\/~round\?.*round=legend-1/);
    await expect(modeGroup(page).getByRole('button', { name: /^Design/ }).locator('.mode-pip')).toHaveCount(0);
    await expect(modeGroup(page).getByRole('button', { name: /^Build/ }).locator('.mode-pip')).toHaveCount(0);
    await expect(railLink(page, /^Pick the lag legend/).locator('.cnt')).toHaveClass(/needs/);
  });
});

test.describe('Design Studio ~round', () => {
  test('lists open rounds oldest first in This build, shows the selected one, and answers it', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round'));
    await expect(rail(page).locator('.rail-group-head')).toHaveText(['This build']);
    await expect(railLink(page, new RegExp(`^${LOOK_TITLE}`))).toHaveAttribute('aria-current', 'page');
    await expect(railLink(page, new RegExp(`^${LOOK_TITLE}`)).locator('.cnt')).toHaveText('2');
    await expect(railLink(page, new RegExp(`^${LOOK_TITLE}`)).locator('.cnt')).toHaveClass(/needs/);
    await expect(railLink(page, /^Pick the lag legend/).locator('.cnt')).toHaveClass(/needs/);
    await expect(railLink(page, /^Chosen/).locator('.cnt')).toHaveText('1');
    await expect(railLink(page, /^Chosen/).locator('.cnt')).not.toHaveClass(/needs/);
    await expect(railLink(page, /^Loose pages/).locator('.cnt')).toHaveText('2');
    await expect(railLink(page, /^Loose pages/).locator('.cnt')).not.toHaveClass(/needs/);

    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();
    await expect(page.locator('.studio-stage iframe.cframe')).toHaveAttribute('title', 'Quiet board');

    await railLink(page, /^Pick the lag legend/).click();
    await expect(page).toHaveURL(/round=legend-1/);
    await expect(page.getByRole('heading', { level: 1, name: 'Pick the lag legend' })).toBeVisible();
    await expect(page.locator('.studio-stage iframe.cframe')).toHaveAttribute('title', 'Lag bars');
    await expect(page.locator('.cpanel .src')).toHaveText('design');

    // Stage iframe uses opt-in ?nexus-bridge=1; Open raw points at untouched URL without nexus-bridge.
    await expect(page.locator('.studio-stage iframe.cframe')).toHaveAttribute('src', /nexus-bridge=1/);
    const openRaw = page.locator('.view a[target="_blank"]', { hasText: 'Open raw' });
    await expect(openRaw).toHaveCount(1);
    await expect(openRaw).toHaveAttribute('rel', 'noopener noreferrer');
    const rawHref = (await openRaw.getAttribute('href')) ?? '';
    expect(rawHref).toMatch(/concepts\/legend\/lag-bars\.html$/);
    expect(rawHref).not.toContain('nexus-bridge');
    const rawRes = await page.request.get(rawHref);
    expect(await rawRes.text()).not.toContain('data-nexus-bridge');
    await expect(page.locator('.view iframe:not([sandbox="allow-scripts allow-same-origin"])')).toHaveCount(0);

    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(railLink(page, /^Chosen/).locator('.cnt')).toHaveText('2');
    expect(answers('legend-1')).toMatchObject({ choice: 'lag-bars' });
    await expect(railLink(page, /^Pick the lag legend/)).toHaveCount(0);
  });

  test('keeps a round it answered shown, read-only, with its outcome', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round'));
    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();
    const before = await page.evaluate(() => history.length);
    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Quiet board');
    expect(answers('look')).toMatchObject({ choice: 'quiet-board' });
    // The address names the answered round, in place of the old entry.
    await expect(page).toHaveURL(/#\/design\/~round\?round=look$/);
    expect(await page.evaluate(() => history.length)).toBe(before);
    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pick this' })).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See it in Chosen' })).toHaveAttribute('href', /#\/design\/~chosen\?(?:build=relay-rebuild&)?topic=look$/);
    // The round still waiting stays one click away in the rail.
    await expect(railLink(page, /^Pick the lag legend/)).toBeVisible();
  });

  test('keeps compare mode and below panel layout in sync when answering from default #/design', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('concepts', '#/design'));
    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();
    await stageModes(page).getByRole('button', { name: 'Side by side' }).click();
    await expect(page.locator('.studio-stage')).toHaveAttribute('data-mode', 'side');
    await expect(page.locator('.cpanel')).toHaveAttribute('data-layout', 'below');

    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(page).toHaveURL(/#\/design\/~round\?round=look$/);
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Quiet board');
    await expect(page.locator('.studio-stage')).toHaveAttribute('data-mode', 'side');
    await expect(page.locator('.cpanel')).toHaveAttribute('data-layout', 'below');
  });

  test('says so when a round was answered elsewhere, and shows that answer', async ({ page }) => {
    await page.route('**/api/events', (route) => route.abort());
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    await expect(page.getByRole('button', { name: 'Pick this' })).toBeEnabled();
    await answer(page, 'legend-1', { choice: 'lag-dots', note: 'From the other tab' });
    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(page.getByRole('alert')).toContainText('This gate was already answered, perhaps in another tab. The recorded answer is shown below.');
    await expect(page.getByRole('heading', { level: 1, name: 'Pick the lag legend' })).toBeVisible();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Lag dots');
    await expect(roundStrip(page).getByRole('button', { name: 'Lag dots', exact: true })).toHaveAttribute('data-kept', 'true');
    await expect(page.getByRole('button', { name: 'Pick this' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See it in Chosen' })).toHaveAttribute('href', /#\/design\/~chosen\?(?:build=relay-rebuild&)?topic=legend$/);
    expect(answers('legend-1')).toMatchObject({ choice: 'lag-dots', note: 'From the other tab' });
  });

  test('combines options, then keeps the round shown read-only', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round?round=look'));
    const strip = roundStrip(page);
    for (const label of ['Quiet board', 'Dense table']) {
      await strip.getByRole('button', { name: label, exact: true }).click();
      await page.locator('.cpanel').getByRole('checkbox', { name: 'Combine' }).check();
    }
    await page.getByRole('button', { name: 'Combine 2' }).click();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Combined 2 of 2');
    expect(answers('look')).toMatchObject({ choices: ['quiet-board', 'dense-table'] });
    await expect(page.getByRole('heading', { level: 1, name: LOOK_TITLE })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Combine/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See it in Chosen' })).toBeVisible();
  });

  test('sends none of these with a note, then keeps the round shown read-only', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    await expect(page.getByRole('button', { name: 'None of these' })).toBeDisabled();
    await page.getByLabel('Note to the agent (needed for none of these)').fill('Neither reads at a glance');
    await page.getByRole('button', { name: 'None of these' }).click();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('None of these');
    expect(answers('legend-1')).toMatchObject({ none: true, note: 'Neither reads at a glance' });
    await expect(page.getByRole('heading', { level: 1, name: 'Pick the lag legend' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'None of these' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See it in Chosen' })).toHaveAttribute('href', /#\/design\/~chosen\?(?:build=relay-rebuild&)?topic=legend$/);
  });

  test('opens with Canon closed and RoundVotePanel beside stage, folding below when Canon toggles open', async ({ page }) => {
    await page.route(/\/api\/design$/, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          studies: [],
          problems: [],
          canon: {
            product: { name: 'PRODUCT.md', text: '# Product\n\nFocused workbench.' },
            design: { name: 'DESIGN.md', text: '# Design\n\nSwiss flat sheet.' },
          },
        }),
      }),
    );
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    const frame = page.locator('.studio-stage iframe.cframe');
    await expect(frame).toHaveAttribute('title', 'Lag bars');
    await expect(page.locator('.design-canon')).toHaveCount(0);
    const canonToggle = page.getByRole('button', { name: 'Canon' });
    await expect(canonToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.cpanel')).toHaveAttribute('data-layout', 'side');
    await expect.poll(() => aboveFold(frame)).toBe(true);
    await expect(page.getByRole('button', { name: 'Pick this' })).toBeInViewport({ ratio: 1 });
    const box = await frame.boundingBox();
    expect(box).not.toBeNull();
    if (box) expect(Math.abs(box.width / box.height - 1.6)).toBeLessThanOrEqual(0.02);

    // Toggling Canon open folds RoundVotePanel cleanly below the stage.
    await canonToggle.click();
    await expect(page.locator('.design-canon')).toBeVisible();
    await expect(page.locator('.cpanel')).toHaveAttribute('data-layout', 'below');
    const [viewBox, panelBox] = await Promise.all([page.locator('.studio-view').boundingBox(), page.locator('.cpanel').boundingBox()]);
    expect(viewBox && panelBox && panelBox.y >= viewBox.y + viewBox.height - 1).toBe(true);
  });

  test('shows a long option label in full in the strip', async ({ page }) => {
    const long = 'Quiet board with a per-source lag column and a pinned summary row';
    await serveSnapshot(page, (s) => {
      const first = s.gates.find((g) => g.name === 'look')?.request.options?.[0];
      if (first) first.label = long;
    });
    await page.goto(urlFor('concepts', '#/design/~round?round=look'));
    const label = roundStrip(page).locator('.clabel').first();
    await expect(label).toHaveText(long);
    expect(await label.evaluate((el) => getComputedStyle(el).textOverflow)).not.toBe('ellipsis');
    expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
  });

  for (const [width, height] of [
    [1920, 1080],
    [2560, 1440],
  ] as const) {
    test(`fits the open round in a ${width}x${height} window, the frame at 16:10`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
      const frame = page.locator('.studio-stage iframe.cframe');
      await expect(frame).toHaveAttribute('title', 'Lag bars');
      await expect.poll(() => aboveFold(frame)).toBe(true);
      await expect(page.getByRole('button', { name: 'Pick this' })).toBeInViewport({ ratio: 1 });
      const box = await frame.boundingBox();
      expect(box).not.toBeNull();
      if (box) expect(Math.abs(box.width / box.height - 1.6)).toBeLessThanOrEqual(0.02);
    });
  }

  test('fits the round again once its outcome shows in the panel', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    const frame = page.locator('.studio-stage iframe.cframe');
    await expect(frame).toHaveAttribute('title', 'Lag bars');
    await expect.poll(() => aboveFold(frame)).toBe(true);
    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Lag bars');
    await expect(page.getByRole('link', { name: 'See it in Chosen' })).toBeVisible();
    await expect.poll(() => aboveFold(frame)).toBe(true);
  });

  test('keeps the frame at least 360 tall in a 1280x800 window', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    const frame = page.locator('.studio-stage iframe.cframe');
    await expect(frame).toHaveAttribute('title', 'Lag bars');
    await expect.poll(async () => (await frame.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(360);
  });

  test('compares two options without Signal Red, and keeps RoundVotePanel clear of the stage', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    expect(await signalUses(page, '.studio-stage')).toEqual([]);
    await stageModes(page).getByRole('button', { name: 'Side by side' }).click();
    await expect(page.locator('.cpair iframe')).toHaveCount(2);
    expect(await signalUses(page, '.studio-stage')).toEqual([]);
    await stageModes(page).getByRole('button', { name: 'Swipe' }).click();
    await expect(page.locator('.cswipe iframe')).toHaveCount(2);
    expect(await signalUses(page, '.studio-stage')).toEqual([]);
    await expect(page.getByRole('slider', { name: 'Reveal' })).toBeInViewport({ ratio: 1 });
  });

  test('puts no frame inside a button, and selects an option from its thumbnail', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    const strip = roundStrip(page);
    await expect(strip.locator('iframe')).toHaveCount(2);
    await expect(page.locator('button iframe')).toHaveCount(0);
    for (const label of ['Lag bars', 'Lag dots']) await expect(strip.getByRole('button', { name: label, exact: true })).toBeVisible();
    await clickThumb(page, strip.locator('li').filter({ hasText: 'Lag dots' }).locator('.cthumb-box'));
    await expect(strip.getByRole('button', { name: 'Lag dots', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.studio-stage iframe.cframe')).toHaveAttribute('title', 'Lag dots');
  });

  test('shows loose pages in ~loose through StudioStage with zero Signal Red', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~loose'));
    await expect(page.getByRole('heading', { level: 1, name: 'Loose pages' })).toBeVisible();
    const strip = looseStrip(page);
    await expect(strip.getByRole('button')).toHaveCount(2);
    await strip.getByRole('button', { name: 'Scratch', exact: true }).click();
    await expect(page).toHaveURL(/page=concepts\/scratch\.html/);
    const frame = page.locator('.studio-stage iframe.cframe');
    await expect(frame).toHaveAttribute('title', 'Scratch');
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
    await expect(frame).toHaveAttribute('src', /concepts\/scratch\.html\?nexus-bridge=1/);
    // Loose concept pages omit Pin mode and FeedbackLedger entirely (no persistence target).
    await expect(page.locator('button.studio-pin-toggle')).toHaveCount(0);
    await expect(page.locator('.feedback-ledger')).toHaveCount(0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('p');
    await expect(page.locator('.pin-overlay')).toHaveCount(0);
    await expect(page.locator('.feedback-ledger')).toHaveCount(0);
    expect(await signalUses(page, '.view')).toEqual([]);
  });

  test('attaches visual pins to a concept-pick vote, preserves draft note across Full view, persists pins[], and replays read-only', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    await expect(page.getByRole('heading', { level: 1, name: 'Pick the lag legend' })).toBeVisible();

    const noteField = page.getByLabel('Note to the agent (needed for none of these)');
    await noteField.fill('Keep the bar scale tight');

    // Enter Pin mode and drop pin #1 on Lag bars.
    await page.getByRole('button', { name: 'Pin', exact: true }).click();
    const overlay = page.locator('.pin-overlay');
    await expect(overlay).toHaveAttribute('data-mode', 'pin');
    const ovBox = await overlay.boundingBox();
    await overlay.click({ position: { x: Math.round(ovBox!.width * 0.3), y: Math.round(ovBox!.height * 0.3) } });
    const composer = page.locator('.pin-composer');
    await composer.getByRole('radio', { name: '! Fix' }).click();
    await composer.getByLabel('Pin note').fill('Align bar labels vertically');
    await composer.getByRole('button', { name: 'Save pin' }).click();

    await expect(page.locator('.round-pins-summary')).toHaveText('1 visual pin will be attached to this vote');

    // Full view <-> Back preserves the RoundVotePanel draft note.
    await page.getByRole('button', { name: 'Full view' }).click();
    await expect(page.locator('.studio-stage')).toHaveAttribute('data-full', 'true');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(noteField).toHaveValue('Keep the bar scale tight');

    // Drop pin #2 on Lag dots.
    await roundStrip(page).getByRole('button', { name: 'Lag dots', exact: true }).click();
    const ovBox2 = await overlay.boundingBox();
    await overlay.click({ position: { x: Math.round(ovBox2!.width * 0.6), y: Math.round(ovBox2!.height * 0.45) } });
    await composer.getByRole('radio', { name: '+ Keep' }).click();
    await composer.getByLabel('Pin note').fill('Dot weight reads clearly');
    await composer.getByRole('button', { name: 'Save pin' }).click();

    await expect(page.locator('.round-pins-summary')).toHaveText('2 visual pins will be attached to this vote');
    await expect(page.locator('.feedback-ledger .feedback-row')).toHaveCount(2);
    expect(await signalUses(page, '.view')).toEqual([]);

    // Submit vote and verify pins[] persisted in gate answers JSON.
    await page.getByRole('button', { name: 'Pick this' }).click();
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Lag dots');
    const recorded = answers('legend-1') as { choice?: string; note?: string; pins?: Array<{ page: string; kind: string; note: string }> };
    expect(recorded.choice).toBe('lag-dots');
    expect(recorded.note).toBe('Keep the bar scale tight');
    expect(recorded.pins).toHaveLength(2);
    expect(recorded.pins!.map((p) => ({ page: p.page, kind: p.kind, note: p.note }))).toEqual([
      { page: 'concepts/legend/lag-bars.html', kind: 'fix', note: 'Align bar labels vertically' },
      { page: 'concepts/legend/lag-dots.html', kind: 'keep', note: 'Dot weight reads clearly' },
    ]);

    // Reload answered round and verify pins replay read-only (no Pin toggle, Resolve, or Delete).
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked Lag dots');
    await expect(page.locator('button.studio-pin-toggle')).toHaveCount(0);
    const ledger = page.locator('.feedback-ledger');
    await expect(ledger.locator('.feedback-row')).toHaveCount(2);
    await expect(page.locator('.pin-overlay .pin-marker')).toHaveCount(1); // the picked page's own pin; the other sits on its page
    await expect(ledger.getByRole('button', { name: 'Resolve' })).toHaveCount(0);
    await expect(ledger.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    await expect(ledger.getByRole('button', { name: 'Jump' })).toHaveCount(2);
    await expect(ledger.getByRole('button', { name: 'Copy feedback as prompt' })).toBeEnabled();
    expect(await signalUses(page, '.view')).toEqual([]);
  });

  test('loads the font, module and data beside a loose page', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~loose'));
    await looseStrip(page).getByRole('button', { name: 'Page', exact: true }).click();
    await expect(page.locator('.studio-stage iframe.cframe')).toHaveAttribute('src', /assets-check\/page\.html\?nexus-bridge=1/);
    const found = () => page.frames().find((f) => (f.url().split('?')[0] ?? '').endsWith('/assets-check/page.html'));
    await expect.poll(() => found() !== undefined).toBe(true);
    const frame = found();
    if (!frame) throw new Error('the assets-check frame is gone');
    await expect
      .poll(() => frame.evaluate(() => (window as unknown as { check?: Record<string, unknown> }).check))
      .toEqual({ font: true, module: 'module loaded', data: { data: 'fetched' } });
  });

  test('says when nothing waits, and Chosen says when nothing was chosen', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      s.gates = s.gates.filter((g) => g.request.type !== 'concept-pick');
    });
    await page.goto(urlFor('concepts', '#/design/~round'));
    await expect(page.getByText('Nothing to choose right now')).toBeVisible();
    await page.goto(urlFor('concepts', '#/design/~chosen'));
    await expect(page.getByText('Nothing chosen yet')).toBeVisible();
  });
});

test.describe('Design Studio ~chosen', () => {
  test('See it in Chosen lands on the round’s topic with zero Signal Red', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round?round=status-look-3'));
    const link = page.getByRole('link', { name: 'See it in Chosen' });
    await expect(link).toHaveAttribute('href', /#\/design\/~chosen\?.*topic=status-look/);
    await link.click();
    await expect(page.locator('h2.ctopic')).toHaveText(STATUS_TITLE);
    await expect(page.locator('.cpick .cpick-label')).toHaveText('Board top');
    expect(await signalUses(page, '.view')).toEqual([]);
  });

  test('counts a topic’s rounds in the selected phase only', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=dashboard&topic=status-look'));
    await expect(topics(page).getByRole('button', { name: new RegExp(STATUS_TITLE) })).toContainText('0 rounds');
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=all&topic=status-look'));
    await expect(topics(page).getByRole('button', { name: new RegExp(STATUS_TITLE) })).toContainText('3 rounds');
  });

  test('shows the pick and the lineage of its rounds with zero Signal Red', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(railLink(page, /^Chosen/)).toHaveAttribute('aria-current', 'page');
    await expect(topics(page).getByRole('button')).toHaveCount(1);
    await expect(topics(page).getByRole('button')).toContainText(STATUS_TITLE);
    await expect(topics(page).getByRole('button')).toContainText('3 rounds');
    expect(await signalUses(page, '.view')).toEqual([]);

    const pick = page.locator('.cpick');
    await expect(pick.locator('.cpick-label')).toHaveText('Board top');
    await expect(pick.locator('.src')).toHaveText('self');
    await expect(pick.getByRole('link', { name: 'Open its gate' })).toHaveAttribute('href', '#/gate/status-look-3');
    await expect(pick.locator('time[data-volatile]')).toHaveCount(1);

    await expect(lineage(page)).toHaveCount(3);
    await expect(lineage(page).locator('.lout')).toHaveText(['Round 1 · None of these', 'Round 2 · Combined 2 of 3', 'Round 3 · Picked Board top']);
    await expect(lineage(page).locator('.ltitle')).toHaveText([STATUS_TITLE, STATUS_TITLE, STATUS_TITLE]);
    await expect(lineage(page).locator('q')).toHaveText(['Too cold for an ops screen', 'The calm board with the split detail']);
    const second = lineage(page).nth(1).getByRole('button');
    await expect(second).toHaveCount(3);
    const kept = await Promise.all((await second.all()).map((b) => b.getAttribute('data-kept')));
    expect(kept).toEqual(['true', 'false', 'true']);
    await expect(page.locator('.view iframe:not([sandbox="allow-scripts allow-same-origin"])')).toHaveCount(0);

    // Inspect round link jumps into ~round.
    await expect(lineage(page).nth(0).getByRole('link', { name: 'Inspect round' })).toHaveAttribute('href', /#\/design\/~round\?(?:build=relay-rebuild&)?round=status-look-1$/);

    await lineage(page).nth(1).getByRole('button', { name: 'Stacked list' }).click();
    const full = page.locator('.cfull');
    await expect(full).toBeVisible();
    await expect(full.locator('iframe.cframe')).toHaveAttribute('title', 'Stacked list');
    await expect(full.locator('iframe.cframe')).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
    await expect(full.getByRole('button', { name: 'Back' })).toBeFocused();
    await expect(full.locator('.chint')).toHaveText('Back or Esc to return');
    await page.keyboard.press('Escape');
    await expect(full).toHaveCount(0);
    await lineage(page).nth(0).getByRole('button', { name: 'Ledger' }).click();
    await page.locator('.cfull').getByRole('button', { name: 'Back' }).click();
    await expect(page.locator('.cfull')).toHaveCount(0);
  });

  test('puts no frame inside a button, and opens a page from its thumbnail', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(lineage(page)).toHaveCount(3);
    await expect(page.locator('.chosen iframe')).not.toHaveCount(0);
    await expect(page.locator('button iframe')).toHaveCount(0);
    const options = lineage(page).nth(1).locator('.lthumbs > li');
    await expect(options).toHaveCount(3);
    for (const li of await options.all()) {
      const label = (await li.locator('.clabel').textContent()) ?? '';
      await expect(li.getByRole('button', { name: new RegExp(`^${label}\\s*, (kept|dropped)$`) })).toBeVisible();
    }
    await clickThumb(page, options.filter({ hasText: 'Stacked list' }).locator('.cthumb-box'));
    await expect(page.locator('.cfull iframe.cframe')).toHaveAttribute('title', 'Stacked list');
    await page.keyboard.press('Escape');
    await expect(page.locator('.cfull')).toHaveCount(0);
    await clickThumb(page, page.locator('.cpick .cthumb-box'));
    await expect(page.locator('.cfull iframe.cframe')).toHaveAttribute('title', 'Board top');
  });

  test('shows a topic’s own page after Back', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      const legend = s.gates.find((g) => g.name === 'legend-1');
      if (legend) legend.answers = { gate: 'legend-1', submitted: '2026-10-02T19:10:00Z', choice: 'lag-dots' };
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay&topic=legend'));
    const shown = async () => (await (await page.locator('.cpick iframe').elementHandle())?.contentFrame())?.url().split('?')[0]?.split('/').pop();
    await expect.poll(shown).toBe('lag-dots.html');
    await topics(page).getByRole('button', { name: new RegExp(STATUS_TITLE) }).click();
    await expect.poll(shown).toBe('board-top.html');
    await page.goBack();
    await expect(page.locator('.cpick-label')).toHaveText('Lag dots');
    await expect.poll(shown).toBe('lag-dots.html');
  });

  test('closes the full page when the address moves to another topic', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      const legend = s.gates.find((g) => g.name === 'legend-1');
      if (legend) legend.answers = { gate: 'legend-1', submitted: '2026-10-02T19:10:00Z', choice: 'lag-dots' };
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay&topic=legend'));
    await expect(page.locator('.cpick-label')).toHaveText('Lag dots');
    await topics(page).getByRole('button', { name: new RegExp(STATUS_TITLE) }).click();
    await expect(page.locator('.cpick-label')).toHaveText('Board top');
    await clickThumb(page, page.locator('.cpick .cthumb-box'));
    await expect(page.locator('.cfull')).toBeVisible();
    await page.evaluate(() => (window.location.hash = '#/design/~chosen?phase=replay&topic=legend'));
    await expect(page.locator('.cpick-label')).toHaveText('Lag dots');
    await expect(page.locator('.cfull')).toHaveCount(0);
  });

  test('closes the full page when a new answer puts another topic in its place', async ({ page }) => {
    let answered = false;
    await serveSnapshot(page, (s) => {
      const legend = s.gates.find((g) => g.name === 'legend-1');
      if (answered && legend) legend.answers = { gate: 'legend-1', submitted: '2026-10-02T19:10:00Z', choice: 'lag-dots' };
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.locator('.cpick-label')).toHaveText('Board top');
    await clickThumb(page, page.locator('.cpick .cthumb-box'));
    await expect(page.locator('.cfull')).toBeVisible();
    answered = true;
    const touch = join(buildDir('concepts'), 'notes', 'touch.md');
    mkdirSync(join(buildDir('concepts'), 'notes'), { recursive: true });
    try {
      writeFileSync(touch, 'A change, so the cockpit reads the build again.\n');
      await expect(page.locator('.cpick-label')).toHaveText('Lag dots');
      await expect(page.locator('.cfull')).toHaveCount(0);
    } finally {
      rmSync(touch, { force: true });
    }
  });

  test('tells assistive tech which options each round kept and dropped', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    const second = page.locator('.lineage > li').nth(1).locator('.lthumbs');
    await expect(second.getByRole('button', { name: /, kept$/ })).toHaveCount(2);
    await expect(second.getByRole('button', { name: /, dropped$/ })).toHaveCount(1);
    await expect(second.locator('button .clabel').first()).not.toContainText('kept');
  });

  test('keeps a dropped option’s label as readable as a kept one’s, in the dark', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('nexus.theme', 'dark'));
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const second = '.lineage > li:nth-child(2) .lthumbs > li';
    const kept = `${second}:has(button[data-kept="true"]) .clabel`;
    const dropped = `${second}:has(button[data-kept="false"]) .clabel`;
    await expect(page.locator(dropped)).toHaveCount(1);
    expect(await shownOpacity(page, dropped)).toBe(1);
    const colour = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).color);
    expect(await colour(dropped)).toBe(await colour(kept));
  });

  test('shows the example look, once answered, as a one-round topic with no source tag', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round'));
    await answer(page, 'look', { choice: 'dense-table' });
    await page.goto(urlFor('concepts', '#/design/~chosen?topic=look&phase=all'));
    await expect(topics(page).getByRole('button')).toHaveCount(2);
    const entry = topics(page).getByRole('button', { name: new RegExp(LOOK_TITLE) });
    await expect(entry).toHaveAttribute('aria-current', 'true');
    await expect(entry.locator('.cnum')).toHaveText('1 round');
    await expect(page.locator('.ctopic')).toHaveText(LOOK_TITLE);
    const pick = page.locator('.cpick');
    await expect(pick.locator('.cpick-label')).toHaveText('Dense table');
    await expect(pick.locator('.src')).toHaveCount(0);
    await expect(pick.getByRole('link', { name: 'Open its gate' })).toHaveAttribute('href', '#/gate/look');
    await expect(lineage(page)).toHaveCount(1);
    await expect(lineage(page).locator('.lout')).toHaveText('Round 1 · Picked Dense table');
    await expect(lineage(page).locator('.ltitle')).toHaveText(LOOK_TITLE);
  });

  test('selects a topic from the address', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      const legend = s.gates.find((g) => g.name === 'legend-1');
      if (legend) legend.answers = { gate: 'legend-1', submitted: '2026-10-02T19:10:00Z', choice: 'lag-dots' };
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(topics(page).getByRole('button')).toHaveCount(2);
    await expect(topics(page).getByRole('button').nth(0)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('.cpick-label')).toHaveText('Lag dots');
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay&topic=status-look'));
    await expect(topics(page).getByRole('button', { name: new RegExp(STATUS_TITLE) })).toHaveAttribute('aria-current', 'true');
    await expect(topics(page).getByRole('button', { name: /Pick the lag legend/ })).not.toHaveAttribute('aria-current', 'true');
    await expect(page.locator('.cpick-label')).toHaveText('Board top');
    await expect(topics(page).getByRole('button', { name: /Pick the lag legend/ })).toContainText('1 round');
  });

  test('says when a topic waits for the next round', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      s.gates = s.gates.filter((g) => g.name !== 'status-look-3');
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.getByText("Waiting for the agent's next round")).toBeVisible();
    await expect(page.locator('.cpick-label')).toHaveCount(0);
    await expect(lineage(page)).toHaveCount(2);
  });

  test('links a topic with an open round to it in ~round', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      const third = s.gates.find((g) => g.name === 'status-look-3');
      if (third) third.answers = null;
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    const link = page.getByRole('link', { name: 'Round 3 is waiting for you' });
    await expect(link).toHaveAttribute('href', /#\/design\/~round\?(?:build=relay-rebuild&)?round=status-look-3$/);
    await expect(lineage(page).nth(2)).toHaveAttribute('data-outcome', 'open');
    expect(await signalUses(page, '.view')).toEqual([]);
    await link.click();
    await expect(page.getByRole('heading', { level: 1, name: STATUS_TITLE })).toBeVisible();
    await expect(railLink(page, new RegExp(`^${STATUS_TITLE}`))).toHaveAttribute('aria-current', 'page');
  });

  test('lists the topic’s refinements in its rounds’ phase, the later phase’s behind Show all phases', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    const refinements = page.locator('.crefine');
    await expect(refinements.getByRole('heading', { name: 'Refinements' })).toBeVisible();
    await expect(refinements.locator('li')).toHaveCount(1);
    await expect(refinements.locator('li p')).toHaveText('Warmed the legend colours after trying a live variant');
    await expect(refinements.locator('li .cmeta')).toContainText('live 14:02');
    await expect(refinements.locator('li .cmeta')).toContainText('changes');
    await expect(refinements.locator('li time[data-volatile]')).toHaveCount(1);
    await page.getByRole('link', { name: 'Show all phases' }).click();
    await expect(page).toHaveURL(/phase=all/);
    await expect(refinements.locator('li p')).toHaveText(['Warmed the legend colours after trying a live variant', 'Tightened the row spacing on the dashboard']);
    await expect(page.getByRole('link', { name: 'Show all phases' })).toHaveCount(0);
  });

  test('lists a topic refined in a later phase under that phase: its pick and refinement, none of its rounds', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~chosen'));
    await expect(page.locator('.phase-select select')).toHaveValue('dashboard');
    await expect(topics(page).getByRole('button')).toHaveCount(1);
    await expect(topics(page).getByRole('button')).toContainText(STATUS_TITLE);
    await expect(page.locator('.cpick .cpick-label')).toHaveText('Board top');
    await expect(lineage(page)).toHaveCount(0);
    const refinements = page.locator('.crefine li');
    await expect(refinements.locator('p')).toHaveText(['Tightened the row spacing on the dashboard']);
    await page.getByRole('link', { name: 'Show all phases' }).click();
    await expect(page).toHaveURL(/phase=all/);
    await expect(lineage(page)).toHaveCount(3);
    await expect(refinements).toHaveCount(2);
  });

  test('a topic without refinements has no Refinements heading', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      s.logs.changes = s.logs.changes.filter((e) => e.topic !== 'status-look');
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.locator('.cpick')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Refinements' })).toHaveCount(0);
  });

  test('shows only the selected phase’s rounds, and open rounds in the rail under every phase', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      s.build?.phases?.unshift({ name: 'design', branch: 'build/relay-rebuild-design', started: '2026-10-02T10:00:00Z', finished: '2026-10-02T11:00:00Z' });
      const first = s.gates.find((g) => g.name === 'status-look-1');
      if (first) first.request.phase = 'design';
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.locator('.phase-select select')).toHaveValue('replay');
    await expect(lineage(page)).toHaveCount(2);
    await expect(lineage(page).locator('.lout')).toHaveText(['Round 2 · Combined 2 of 3', 'Round 3 · Picked Board top']);
    await page.getByRole('link', { name: 'Show all phases' }).click();
    await expect(page).toHaveURL(/phase=all/);
    await expect(lineage(page)).toHaveCount(3);
    await expect(page.getByRole('link', { name: 'Show all phases' })).toHaveCount(0);

    for (const phase of ['replay', 'design']) {
      await page.goto(urlFor('concepts', `#/design/~round?phase=${phase}`));
      await expect(railLink(page, /^Pick the lag legend/)).toBeVisible();
    }
  });

  test('lists a topic in Chosen only under a phase it has rounds or refinements in', async ({ page }) => {
    await serveSnapshot(page, (s) => {
      s.build?.phases?.unshift({ name: 'design', branch: 'build/relay-rebuild-design', started: '2026-10-02T10:00:00Z', finished: '2026-10-02T11:00:00Z' });
      for (const g of s.gates) if (g.name.startsWith('status-look-')) g.request.phase = 'design';
      const third = s.gates.find((g) => g.name === 'status-look-3');
      if (third) third.answers = null;
      s.logs.changes = s.logs.changes.filter((e) => e.phase !== 'replay');
    });
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
    await expect(page.getByText('Nothing chosen in this phase')).toBeVisible();
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=design'));
    await expect(lineage(page)).toHaveCount(3);
    await page.goto(urlFor('concepts', '#/design/~chosen?phase=dashboard'));
    await expect(lineage(page)).toHaveCount(0);
    await expect(page.locator('.crefine li')).toHaveCount(1);
    await page.goto(urlFor('concepts', '#/design/~round'));
    await expect(railLink(page, new RegExp(`^${STATUS_TITLE}`))).toBeVisible();
  });
});

test('the Design rail marks open rounds until both are answered and clears red', async ({ page }) => {
  await page.goto(urlFor('concepts', '#/design/~round'));
  await expect(rail(page).locator('.cnt.needs')).toHaveCount(2);
  await answer(page, 'legend-1', { choice: 'lag-dots' });
  await answer(page, 'look', { choice: 'quiet-board' });
  await expect(rail(page).locator('.cnt.needs')).toHaveCount(0);
  await expect(railLink(page, /^Chosen/).locator('.cnt')).toHaveText('3');
});

/** Every iframe under the selector: its src is on another origin than the cockpit, and it keeps that origin. */
async function expectOwnOrigin(page: Page, selector: string): Promise<void> {
  const frames = page.locator(`${selector} iframe`);
  await expect(frames).not.toHaveCount(0);
  const here = new URL(page.url()).origin;
  for (const f of await frames.all()) {
    await expect(f).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
    const src = (await f.getAttribute('src')) ?? '';
    expect(new URL(src, page.url()).origin).not.toBe(here);
  }
}

test('serves every concept frame from an origin of its own', async ({ page }) => {
  await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
  await expect(page.locator('.studio-stage iframe.cframe')).toHaveCount(1);
  await expectOwnOrigin(page, '.view');
  await page.goto(urlFor('concepts', '#/design/~loose?page=concepts/scratch.html'));
  await expect(page.locator('.studio-stage iframe.cframe')).toHaveCount(1);
  await expectOwnOrigin(page, '.view');
  await page.goto(urlFor('concepts', '#/design/~chosen?phase=replay'));
  await expect(lineage(page)).toHaveCount(3);
  await lineage(page).nth(1).getByRole('button', { name: 'Stacked list' }).click();
  await expect(page.locator('.cfull iframe.cframe')).toHaveCount(1);
  await expectOwnOrigin(page, '.view');
  await page.goto(urlFor('concepts', '#/gate/status-look-3'));
  await expect(page.locator('.cgate-card')).toBeVisible();
  await expectOwnOrigin(page, '.cgate-card');
});

test.describe('the Gate view handoff card', () => {
  test('links a later round to its topic in Chosen and shows the answered summary card', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/gate/status-look-3'));
    const crumb = page.locator('.crumb');
    await expect(crumb).toHaveText(`Earlier rounds: ${STATUS_TITLE}`);
    await expect(crumb.getByRole('link')).toHaveAttribute('href', /#\/design\/~chosen\?(?:build=relay-rebuild&)?topic=status-look$/);
    const card = page.locator('.cgate-card');
    await expect(card).toHaveAttribute('data-answered', 'true');
    await expect(card.locator('.cgate-count')).toHaveText('2 options');
    await expect(card.locator('.cgate-status')).toHaveText('Picked Board top');
    await expect(card.locator('.cgate-opt[data-kept="true"]')).toContainText('Board top');
    await expect(card.getByRole('link', { name: 'Open in Design Studio →' })).toHaveAttribute('href', /#\/design\/~round\?.*round=status-look-3/);
    await expect(card.getByRole('link', { name: 'See it in Chosen' })).toHaveAttribute('href', /#\/design\/~chosen\?.*topic=status-look/);
    await expect(card.getByRole('button', { name: /^Pick|Combine|None/ })).toHaveCount(0);
    await crumb.getByRole('link').click();
    await expect(railLink(page, /^Chosen/)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.cpick-label')).toHaveText('Board top');
  });

  test('opens an answered round in Design Studio ~round and compares two options with no Pick', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/design/~round?round=status-look-1'));
    const strip = roundStrip(page);
    await expect(page.locator('.cpanel .ccombine')).toContainText('Compare');
    for (const label of ['Signal wall', 'Ledger']) {
      await strip.getByRole('button', { name: label, exact: true }).click();
      await page.locator('.cpanel').getByRole('checkbox', { name: 'Compare' }).check();
    }
    await stageModes(page).getByRole('button', { name: 'Side by side' }).click();
    await expect(page.locator('.cpair iframe')).toHaveCount(2);
    await expect(page.locator('.cpair figcaption')).toContainText(['Signal wall', 'Ledger']);
    await expect(page.locator('.cpanel').getByRole('button', { name: /^Pick/ })).toHaveCount(0);
    await stageModes(page).getByRole('button', { name: 'Swipe' }).click();
    await expect(page.locator('.cswipe iframe')).toHaveCount(2);
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toHaveText('Signal wall');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toHaveText('Ledger');
    await page.getByRole('button', { name: 'Swap A/B' }).click();
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toHaveText('Ledger');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toHaveText('Signal wall');
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: '1440' }).click();
    await expect(page.locator('.cswipe[data-scaled="true"]')).toBeVisible();
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: 'Fit' }).click();
    await expect(page.locator('.cpanel').getByRole('button', { name: /^Pick/ })).toHaveCount(0);
  });

  test('fits the frame again when the problems notice appears above it', async ({ page }) => {
    const scratch = join(rootOf('concepts'), '.scratch');
    const badStudy = join(scratch, 'design', 'bad-study');
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
    const frame = page.locator('.studio-stage iframe.cframe');
    await expect.poll(() => aboveFold(frame)).toBe(true);
    try {
      mkdirSync(badStudy, { recursive: true });
      writeFileSync(join(badStudy, 'study.json'), '{ not json');
      await expect(page.getByRole('region', { name: 'Design study problems' })).toBeVisible({ timeout: 6000 });
      await expect.poll(() => aboveFold(frame)).toBe(true);
    } finally {
      rmSync(badStudy, { recursive: true, force: true });
    }
  });

  test('shows no earlier-rounds line for a one-round topic, or on a first round', async ({ page }) => {
    await page.goto(urlFor('concepts', '#/gate/legend-1'));
    await expect(page.locator('.cgate-card')).toBeVisible();
    await expect(page.locator('.crumb')).toHaveCount(0);
    await page.goto(urlFor('concepts', '#/gate/status-look-1'));
    await expect(page.locator('.cgate-card .cgate-status')).toHaveText('None of these');
    await expect(page.locator('.crumb')).toHaveCount(0);
    await page.goto(urlFor('concepts', '#/gate/status-look-2'));
    await expect(page.locator('.crumb')).toHaveText(`Earlier rounds: ${STATUS_TITLE}`);
  });
});

test.describe('Active-build raster concept-pick round', () => {
  test('renders raster thumbnails in Gate, supports pinning and voting in ~round, and opens full-view raster in ~chosen', async ({ page }) => {
    const cleanup = seedRasterConceptRound(rootOf('concepts'), 'relay-rebuild', 'worlds-1');
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    try {
      await page.setViewportSize({ width: 1920, height: 1080 });

      // 1. Build › Gate renders <img> thumbnails inside ConceptGateCard with zero <iframe>.
      await page.goto(urlFor('concepts', '#/gate/worlds-1'));
      const card = page.locator('.cgate-card');
      await expect(card).toBeVisible();
      await expect(card.locator('img.cthumb-img')).toHaveCount(2);
      await expect(card.locator('iframe')).toHaveCount(0);
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.cgate-card img.cthumb-img')).every(
          (img) => img.complete && img.naturalWidth === 1200 && img.naturalHeight === 750,
        ),
      );

      // 2. Design › ~round renders raster options natively via <img>, allows pinning and voting.
      await card.getByRole('link', { name: 'Open in Design Studio →' }).click();
      await expect(page).toHaveURL(/#\/design\/~round\?.*round=worlds-1/);
      await expect(page.getByRole('heading', { level: 1, name: 'Pick a visual world' })).toBeVisible();

      const stage = page.locator('.studio-stage');
      await expect(stage.locator('.cframe-img-wrap img.cframe-img')).toBeVisible();
      await expect(stage.locator('iframe')).toHaveCount(0);
      await expect(roundStrip(page).locator('img.cthumb-img')).toHaveCount(2);
      await expect(roundStrip(page).locator('iframe')).toHaveCount(0);
      await expect.poll(() =>
        stage.locator('img.cframe-img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 1200 && el.naturalHeight === 750),
      ).toBe(true);
      await expect(stageModes(page).getByRole('button', { name: 'Light × Dark' })).toBeDisabled();
      await expect(stageModes(page).getByRole('button', { name: 'Matrix' })).toBeDisabled();
      await expect(stageModes(page).getByRole('button', { name: 'Sheet' })).toBeEnabled();

      // Drop a pin on World A and vote for World B.
      await page.getByRole('button', { name: 'Pin', exact: true }).click();
      const overlay = page.locator('.pin-overlay');
      await expect(overlay).toHaveAttribute('data-mode', 'pin');
      const ovBox = await overlay.boundingBox();
      expect(ovBox).not.toBeNull();
      await overlay.click({ position: { x: Math.round(ovBox!.width * 0.4), y: Math.round(ovBox!.height * 0.35) } });
      const composer = page.locator('.pin-composer');
      await expect(composer).toBeVisible();
      await expect(composer.locator('.pin-composer-meta')).not.toContainText('viewport-locked');
      await composer.getByLabel('Pin note').fill('Brighten horizon contrast');
      await composer.getByRole('button', { name: 'Save pin' }).click();
      await expect(page.locator('.round-pins-summary')).toHaveText('1 visual pin will be attached to this vote');

      await roundStrip(page).getByRole('button', { name: 'World B', exact: true }).click();
      await page.getByRole('button', { name: 'Pick this' }).click();
      await expect(page.locator('.cpanel .coutcome')).toHaveText('Picked World B');
      expect(answers('worlds-1')).toMatchObject({
        choice: 'world-b',
        pins: [{ page: 'concepts/worlds/world-a.png', note: 'Brighten horizon contrast' }],
      });

      // 3. Design › Chosen renders chosen raster thumbnails cleanly and opens full-view <img> overlay.
      await page.getByRole('link', { name: 'See it in Chosen' }).click();
      await expect(page.locator('.cpick .cpick-label')).toHaveText('World B');
      await expect(page.locator('.cpick img.cthumb-img')).toHaveCount(1);
      await expect(page.locator('.cpick iframe')).toHaveCount(0);
      await expect(lineage(page).locator('img.cthumb-img')).toHaveCount(2);
      await expect(lineage(page).locator('iframe')).toHaveCount(0);

      await clickThumb(page, page.locator('.cpick .cthumb-box'));
      const full = page.locator('.cfull');
      await expect(full).toBeVisible();
      await expect(full.locator('img.cframe-img')).toBeVisible();
      await expect(full.locator('iframe')).toHaveCount(0);
      await expect.poll(() =>
        full.locator('img.cframe-img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 1200 && el.naturalHeight === 750),
      ).toBe(true);
      await page.keyboard.press('Escape');
      await expect(full).toHaveCount(0);

      expect(await signalUses(page, '.view')).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    } finally {
      cleanup();
    }
  });
});
