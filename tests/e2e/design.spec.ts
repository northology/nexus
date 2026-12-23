import { existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, seedLegacyFlatStudy, seedLivingCanon, seedMixedMediaStudy, seedVerifyStudy, signalUses, urlFor } from './fixtures';

test('Design Studio: Canon Workbench, Track B metadata, comparator, theme sync, raw bytes vs bridge, live SSE, and 375px mobile', async ({ page, context }) => {
  const root = rootOf('design');
  const studyDir = join(root, '.scratch', 'design', 'lag-study');
  const liveFile = join(studyDir, 'bars.html');
  const studyTime = new Date('2026-10-10T15:30:00Z');

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  try {
    // 1. >=1600px: docked right-hand Canon Workbench opening on Tokens by default.
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design'));
    await expect(page.getByRole('heading', { level: 1, name: 'Lag Distribution Lab' })).toBeVisible();

    const meta = page.locator('.cmeta-strip');
    await expect(meta).toContainText('cleveland-dot');
    await expect(meta).toContainText('rank-change');
    await expect(meta).toContainText('42');
    await expect(meta).toContainText('sample.csv');

    const canon = page.locator('.design-canon');
    await expect(canon).toBeVisible();
    const [mainBox, canonBox] = await Promise.all([page.locator('.design-main').boundingBox(), canon.boundingBox()]);
    expect(mainBox && canonBox && canonBox.x >= mainBox.x + mainBox.width - 1).toBe(true);

    // Tokens tab: valid swatches paired, invalid hex dropped, click hex copy, WCAG 2.1 matrix zero Signal Red,
    // click-two-swatches ad-hoc pair checker, typography (capped 36px specimen), spacing, and radius scales.
    await expect(canon.getByRole('button', { name: 'Tokens' })).toHaveAttribute('aria-pressed', 'true');
    const colorSection = canon.getByRole('region', { name: 'Color tokens' });
    await expect(colorSection).toContainText('#F5F5F3');
    await expect(colorSection).toContainText('#141414');
    await expect(colorSection).toContainText('#11111122');
    await expect(colorSection).not.toContainText('#12345');
    await expect(colorSection).not.toContainText('#1234567');
    await expect(colorSection).not.toContainText('javascript:');

    await colorSection.getByRole('button', { name: 'Copy ground #F5F5F3' }).click();
    await expect(colorSection).toContainText('copied');
    const clipboardHex = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardHex).toBe('#F5F5F3');

    const matrix = canon.getByRole('region', { name: 'WCAG 2.1 contrast matrix' });
    await expect(matrix.locator('table.canon-matrix tbody tr').first()).toBeVisible();
    expect(await signalUses(page, '.view')).toEqual([]);
    await expect(matrix).toContainText('AAA');
    await matrix.getByRole('button', { name: 'Dark' }).click();
    await expect(matrix.locator('table.canon-matrix tbody tr').first()).toBeVisible();
    expect(await signalUses(page, '.view')).toEqual([]);

    // Ad-hoc pair check via two swatch Pair buttons (Dark matrix is active, so ground pairs its dark variant).
    await colorSection.getByRole('button', { name: 'Pair muted in contrast checker' }).click();
    await colorSection.getByRole('button', { name: 'Pair ground-dark in contrast checker' }).click();
    const pairCheck = canon.getByRole('region', { name: 'Ad-hoc WCAG pair checker' });
    await expect(pairCheck).toContainText(/:\d/);
    await expect(pairCheck).toContainText(/AA|AAA|<AA/);
    await pairCheck.getByRole('button', { name: 'Swap FG / BG' }).click();
    await expect(pairCheck.getByLabel('Foreground token')).toHaveValue(/^ground-dark\0/);

    // Typography (60px figure capped to 36px preview), spacing bars, and radius swatches.
    const typeSection = canon.getByRole('region', { name: 'Typography tokens' });
    await expect(typeSection).toContainText('60px');
    const figSampleSize = await typeSection.locator('.canon-type-row', { hasText: 'figure' }).locator('.canon-type-sample').evaluate((el) => getComputedStyle(el).fontSize);
    expect(figSampleSize).toBe('36px');
    await expect(canon.getByRole('region', { name: 'Spacing scale' })).toContainText('24px');
    await expect(canon.getByRole('region', { name: 'Radius scale' })).toContainText('2px');

    // DESIGN.md, PRODUCT.md, Brief (study-local .md), and Refs (designReferences) tabs.
    await canon.getByRole('button', { name: 'DESIGN.md' }).click();
    await expect(canon.locator('.canon-md')).toContainText('Design Canon');
    await expect(canon.locator('.canon-md')).not.toContainText('colors:');

    await canon.getByRole('button', { name: 'PRODUCT.md' }).click();
    await expect(canon.locator('.canon-md')).toContainText('Product Canon');

    await canon.getByRole('button', { name: 'Brief' }).click();
    await expect(canon.locator('.canon-md')).toContainText('Lag Study Brief');

    await canon.getByRole('button', { name: 'Refs' }).click();
    await expect(canon.locator('.canon-md')).toContainText('Chart Reference Notes');

    // 2. Open raw link serves untouched bytes (no data-nexus-bridge), studio iframe uses ?nexus-bridge=1,
    //    and single-port fallback keeps strict opaque-origin sandbox CSP.
    const stageFrameEl = page.locator('.studio-stage iframe.cframe').first();
    await expect(stageFrameEl).toHaveAttribute('src', /nexus-bridge=1/);
    const rawLink = page.locator('.studio-stage a', { hasText: 'Open raw' });
    await expect(rawLink).toHaveAttribute('target', '_blank');
    await expect(rawLink).toHaveAttribute('rel', 'noopener noreferrer');
    const rawHref = (await rawLink.getAttribute('href')) ?? '';
    expect(rawHref).not.toContain('nexus-bridge');
    const rawRes = await page.request.get(rawHref);
    expect(rawRes.status()).toBe(200);
    expect(await rawRes.text()).not.toContain('data-nexus-bridge');

    const sameOriginRes = await page.request.get(urlFor('design', 'api/design/lag-study/slope.html'));
    expect(sameOriginRes.status()).toBe(200);
    expect(sameOriginRes.headers()['content-security-policy']).toBe('sandbox allow-scripts allow-popups allow-forms');
    expect(sameOriginRes.headers()['content-security-policy']).not.toContain('allow-same-origin');
    expect(await sameOriginRes.text()).not.toContain('data-nexus-bridge');

    const bridgedSingleRes = await page.request.get(urlFor('design', 'api/design/lag-study/slope.html?nexus-bridge=1'));
    expect(bridgedSingleRes.status()).toBe(200);
    expect(bridgedSingleRes.headers()['content-security-policy']).toBe('sandbox allow-scripts allow-popups allow-forms');
    expect(await bridgedSingleRes.text()).toContain('data-nexus-bridge="1"');

    // 3. postMessage Light/Dark theme sync inside iframe.
    const frame = page.frameLocator('.studio-stage iframe.cframe').first();
    await expect(frame.locator('#theme-readout')).toHaveText('light');
    const shellTheme = page.getByRole('group', { name: 'Theme', exact: true });
    await shellTheme.getByRole('button', { name: 'Dark' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('dark');
    await shellTheme.getByRole('button', { name: 'Light' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('light');
    const studyTheme = page.getByRole('group', { name: 'Study theme' });
    await studyTheme.getByRole('button', { name: 'Dark' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('dark');
    await studyTheme.getByRole('button', { name: 'Auto' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('light');

    // 4. <1600px collapses Canon behind quiet toggle; multi-file Side by side + Swipe + Swap A/B + 1440 scaled Swipe alignment.
    await page.setViewportSize({ width: 1280, height: 860 });
    await expect(canon).toHaveCount(0);
    const canonToggle = page.getByRole('button', { name: 'Canon' });
    await expect(canonToggle).toHaveAttribute('aria-expanded', 'false');
    await canonToggle.click();
    await expect(canon).toBeVisible();
    await page.getByRole('button', { name: 'Hide canon' }).click();
    await expect(canon).toHaveCount(0);

    await page.getByRole('button', { name: 'Side by side' }).click();
    await expect(page.locator('.cpair figure')).toHaveCount(2);

    await page.getByRole('button', { name: 'Swipe' }).click();
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toHaveText('Dot plot');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toHaveText('Slope chart');
    const fitSwipeBox = await page.locator('.cswipe').boundingBox();
    expect(fitSwipeBox && fitSwipeBox.height > 200).toBe(true);
    await page.getByRole('button', { name: 'Full view' }).click();
    const fullSwipeBox = await page.locator('.cswipe').boundingBox();
    expect(fullSwipeBox && fullSwipeBox.height > 300).toBe(true);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Swap A/B' }).click();
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toHaveText('Slope chart');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toHaveText('Dot plot');

    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: '1440' }).click();
    const swipe = page.locator('.cswipe[data-scaled="true"]');
    await expect(swipe).toBeVisible();
    const [wrapBox, swipeBox, revealBox] = await Promise.all([
      page.locator('.studio-canvas .vstage-wrap').boundingBox(),
      swipe.boundingBox(),
      page.locator('.creveal-row').boundingBox(),
    ]);
    expect(wrapBox && swipeBox && revealBox).toBeTruthy();
    const expectedScale = Math.min(1, wrapBox!.width / 1440);
    expect(Math.abs(swipeBox!.width - Math.round(1440 * expectedScale))).toBeLessThanOrEqual(2);
    expect(Math.abs(swipeBox!.height - Math.round(900 * expectedScale))).toBeLessThanOrEqual(2);
    expect(Math.abs(revealBox!.width - swipeBox!.width)).toBeLessThanOrEqual(2);
    await page.getByRole('button', { name: 'Single' }).click();
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: 'Fit' }).click();

    // 5. Live watchDesign SSE refresh when a new page lands in .scratch/design/lag-study/.
    writeFileSync(liveFile, '<!doctype html><html><body><h1>Ranked Bars</h1></body></html>');
    await expect(page.getByRole('list', { name: 'Study pages' }).getByRole('button', { name: 'bars.html' })).toBeVisible({ timeout: 6000 });

    // 6. Portrait phone (375x812): zero horizontal overflow.
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  } finally {
    rmSync(liveFile, { force: true });
    utimesSync(studyDir, studyTime, studyTime);
  }
});

test('StudyFilmstrip: >4 pages defaults to List with zero thumbnail iframes and toggles to Strip', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 960 });
  await page.goto(urlFor('design', '#/design/five-pages'));
  await expect(page.getByRole('heading', { level: 1, name: 'Five Sheet Matrix' })).toBeVisible();
  const list = page.locator('ul.cstrip-list');
  await expect(list).toBeVisible();
  await expect(list.locator('li')).toHaveCount(5);
  await expect(list.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.cstrip-meta .ccount')).toHaveText('1 of 5');

  // On a phone the list takes the full width, with its switch on a line of its own.
  await page.setViewportSize({ width: 390, height: 844 });
  const [row, listBox] = [(await page.locator('.cstrip-row').boundingBox())!, (await list.boundingBox())!];
  expect(listBox.width).toBeGreaterThan(row.width - 2);
  await page.setViewportSize({ width: 1680, height: 960 });

  const toggle = page.getByRole('group', { name: 'Filmstrip presentation' });
  await expect(toggle.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
  await toggle.getByRole('button', { name: 'Strip' }).click();
  await expect(page.locator('ul.cstrip iframe')).toHaveCount(5);
  await toggle.getByRole('button', { name: 'List' }).click();
  await expect(page.locator('ul.cstrip-list iframe')).toHaveCount(0);
  await expect(page.locator('ul.cstrip')).toHaveCount(0);
});

test('Craft QA: single-page Light × Dark split/swipe, Matrix, CVD, Alignment Grid, and More ▾ presets', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(urlFor('design', '#/design/single-scroll'));
  await expect(page.getByRole('heading', { level: 1, name: 'Single Scroll Poster' })).toBeVisible();

  // Single-page study disables pair modes, keeps Light × Dark and Matrix enabled.
  const modes = page.getByRole('group', { name: 'Stage view mode' });
  await expect(modes.getByRole('button', { name: 'Side by side' })).toBeDisabled();
  await expect(modes.getByRole('button', { name: 'Swipe' })).toBeDisabled();
  await expect(modes.getByRole('button', { name: 'Light × Dark' })).toBeEnabled();
  await expect(modes.getByRole('button', { name: 'Matrix' })).toBeEnabled();

  // Light × Dark split on a single-page study: Layer A = light, Layer B = dark.
  await modes.getByRole('button', { name: 'Light × Dark' }).click();
  await expect(page.locator('.cpair figure')).toHaveCount(2);
  await expect(page.locator('.cpair figure').nth(0).locator('iframe').contentFrame().locator('#theme-readout')).toHaveText('light');
  await expect(page.locator('.cpair figure').nth(1).locator('iframe').contentFrame().locator('#theme-readout')).toHaveText('dark');
  expect(await signalUses(page, '.view')).toEqual([]);

  // Light × Dark swipe on the same single-page study.
  await page.getByRole('group', { name: 'Light and dark layout' }).getByRole('button', { name: 'Swipe' }).click();
  await expect(page.locator('.cswipe iframe')).toHaveCount(2);
  await expect(page.locator('.cswipe .cswipe-top iframe').contentFrame().locator('#theme-readout')).toHaveText('light');
  await expect(page.locator('.cswipe > iframe').contentFrame().locator('#theme-readout')).toHaveText('dark');
  expect(await signalUses(page, '.view')).toEqual([]);

  // Responsive Matrix: 1440 + 960 + 375 simultaneously visible with uniform physical zoom scale.
  await modes.getByRole('button', { name: 'Matrix' }).click();
  const matrix = page.locator('.matrix-grid');
  await expect(matrix.locator('.matrix-tile')).toHaveCount(3);
  await expect(matrix.locator('.matrix-tile[data-viewport="1440"] .matrix-cap')).toContainText(/^1440×900 · \d+%$/);
  await expect(matrix.locator('.matrix-tile[data-viewport="960"] .matrix-cap')).toContainText(/^960×800 · \d+%$/);
  await expect(matrix.locator('.matrix-tile[data-viewport="375"] .matrix-cap')).toContainText(/^375×812 · \d+%$/);
  const tileScales = await matrix.locator('.matrix-tile').evaluateAll((tiles) =>
    tiles.map((tile) => {
      const iframe = tile.querySelector('iframe.vframe') as HTMLIFrameElement | null;
      const cap = tile.querySelector('.matrix-cap')?.textContent ?? '';
      const pctMatch = /(\d+)%$/.exec(cap);
      const transform = iframe ? getComputedStyle(iframe).transform : 'none';
      const matrixMatch = /matrix\(([^,]+)/.exec(transform);
      return {
        vp: tile.getAttribute('data-viewport') ?? '',
        scale: matrixMatch ? Number(matrixMatch[1]) : 1,
        capPct: pctMatch ? Number(pctMatch[1]) : NaN,
      };
    }),
  );
  expect(tileScales).toHaveLength(3);
  const refScale = tileScales[0]!.scale;
  for (const t of tileScales) {
    expect(Math.abs(t.scale - refScale)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(Math.round(t.scale * 100) - t.capPct)).toBeLessThanOrEqual(1);
  }

  // Return to Single mode: CVD SVG filters exist in DOM and apply to .studio-canvas, never onto a scaled iframe.
  await modes.getByRole('button', { name: 'Single' }).click();
  for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'greyscale']) {
    await expect(page.locator(`svg.cvd-defs filter#nexus-cvd-${mode}`)).toHaveCount(1);
  }
  const cvd = page.getByLabel('Color vision deficiency simulation');
  await cvd.selectOption('protanopia');
  await expect(page.locator('.studio-canvas')).toHaveCSS('filter', /nexus-cvd-protanopia/);
  await expect(page.locator('.studio-canvas')).toHaveAttribute('data-cvd', 'protanopia');
  await cvd.selectOption('greyscale');
  await expect(page.locator('.studio-canvas')).toHaveCSS('filter', /nexus-cvd-greyscale/);
  await cvd.selectOption('normal');
  await expect(page.locator('.studio-canvas')).toHaveAttribute('data-cvd', 'normal');

  // More ▾ built-in publication presets + custom study.json preset ("Poster" 1080×1350).
  const vwGroup = page.getByRole('group', { name: 'Viewport width' });
  const moreBtn = vwGroup.getByRole('button', { name: /^More/ });
  await expect(moreBtn).not.toHaveAttribute('aria-pressed');
  await expect(moreBtn).not.toHaveAttribute('data-active');
  await moreBtn.click();
  const menu = page.getByRole('menu', { name: 'More viewport presets' });
  await expect(menu.locator(':scope > :not([role="menuitemradio"]):not([role="separator"])')).toHaveCount(0);
  await expect(menu.getByRole('menuitemradio', { name: /1920.*1920×1080/ })).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: /16:9.*1200×675/ })).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: /Letter.*816×1056/ })).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: /Poster.*1080×1350/ })).toBeVisible();
  await menu.getByRole('menuitemradio', { name: /Letter/ }).click();
  await expect(page.locator('.vstage[data-viewport="letter"]')).toBeVisible();
  const letterBtn = vwGroup.getByRole('button', { name: /^Letter/ });
  await expect(letterBtn).not.toHaveAttribute('aria-pressed');
  await expect(letterBtn).toHaveAttribute('data-active', 'true');
  await letterBtn.click();
  await page.getByRole('menu', { name: 'More viewport presets' }).getByRole('menuitemradio', { name: /Poster/ }).click();
  await expect(page.locator('.vstage[data-viewport="poster"]')).toBeVisible();

  // Alignment Grid overlay mounts inside .vstage with virtual viewport scaling in preset mode.
  const grid = page.getByLabel('Alignment grid overlay');
  await grid.selectOption('columns');
  await expect(page.locator('.vstage .align-overlay[data-grid="columns"][data-virtual="true"]')).toBeVisible();
  await grid.selectOption('baseline');
  await expect(page.locator('.vstage .align-overlay[data-grid="baseline"][data-virtual="true"]')).toBeVisible();
  await grid.selectOption('safe');
  await expect(page.locator('.vstage .align-overlay[data-grid="safe"][data-virtual="true"]')).toBeVisible();
  await grid.selectOption('off');
  await expect(page.locator('.align-overlay')).toHaveCount(0);
});

test('Bridge: Sync Scroll in Light × Dark Split and scroll-preserving live reload via ?v=<mtimeMs>', async ({ page }) => {
  const root = rootOf('design');
  const singleDir = join(root, '.scratch', 'design', 'single-scroll');
  const targetFile = join(singleDir, 'overview.html');
  const original = readFileSync(targetFile, 'utf8');
  const origTime = new Date('2026-10-10T15:00:00Z');

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/single-scroll'));
    await expect(page.getByRole('heading', { level: 1, name: 'Single Scroll Poster' })).toBeVisible();

    // Sync Scroll defaults ON in Light × Dark Split.
    await page.getByRole('group', { name: 'Stage view mode' }).getByRole('button', { name: 'Light × Dark' }).click();
    await expect(page.getByRole('button', { name: 'Sync scroll' })).toHaveAttribute('aria-pressed', 'true');
    const frameA = page.locator('.cpair figure').nth(0).locator('iframe').contentFrame();
    const frameB = page.locator('.cpair figure').nth(1).locator('iframe').contentFrame();
    await expect(frameA.locator('#theme-readout')).toHaveText('light');
    await expect(frameB.locator('#theme-readout')).toHaveText('dark');

    // Scrolling pane A updates pane B cleanly without oscillation.
    await frameA.locator('body').evaluate(() => window.scrollTo({ top: 640, behavior: 'instant' }));
    await expect.poll(() => frameB.locator('body').evaluate(() => Math.round(window.scrollY)), { timeout: 5000 }).toBeGreaterThanOrEqual(580);
    const settledA = await frameA.locator('body').evaluate(() => Math.round(window.scrollY));
    const settledB = await frameB.locator('body').evaluate(() => Math.round(window.scrollY));
    await page.waitForTimeout(250);
    expect(Math.abs((await frameA.locator('body').evaluate(() => Math.round(window.scrollY))) - settledA)).toBeLessThanOrEqual(2);
    expect(Math.abs((await frameB.locator('body').evaluate(() => Math.round(window.scrollY))) - settledB)).toBeLessThanOrEqual(2);

    // Scroll-preserving live reload in Single mode when file mtime advances (?v=<mtimeMs>).
    await page.getByRole('group', { name: 'Stage view mode' }).getByRole('button', { name: 'Single' }).click();
    const singleFrame = page.locator('.studio-stage iframe.cframe').contentFrame();
    await expect(singleFrame.locator('h1')).toHaveText('Overview');
    const beforeSrc = (await page.locator('.studio-stage iframe.cframe').getAttribute('src')) ?? '';
    await singleFrame.locator('body').evaluate(() => window.scrollTo({ top: 520, behavior: 'instant' }));
    // Give rAF + bridge postMessage a beat to record scrollY in StudioStage before mutating disk.
    await page.waitForTimeout(150);

    const updated = original.replace('<h1>Overview</h1>', '<h1>Overview Reloaded</h1>');
    writeFileSync(targetFile, updated);
    const nextTime = new Date(Date.now() + 2000);
    utimesSync(targetFile, nextTime, nextTime);

    await expect(singleFrame.locator('h1')).toHaveText('Overview Reloaded', { timeout: 6000 });
    const afterSrc = (await page.locator('.studio-stage iframe.cframe').getAttribute('src')) ?? '';
    expect(afterSrc).not.toBe(beforeSrc);
    expect(afterSrc).toContain('nexus-bridge=1');
    expect(afterSrc).toMatch(/[?&]v=\d+/);
    await expect.poll(() => singleFrame.locator('body').evaluate(() => Math.round(window.scrollY)), { timeout: 5000 }).toBeGreaterThanOrEqual(500);
    const restoredY = await singleFrame.locator('body').evaluate(() => Math.round(window.scrollY));
    expect(Math.abs(restoredY - 520)).toBeLessThanOrEqual(8);
  } finally {
    writeFileSync(targetFile, original);
    utimesSync(targetFile, origTime, origTime);
    utimesSync(singleDir, origTime, origTime);
  }
});

test('multi-build checkout at #/design without ?build= shows Choose build… placeholder until selected', async ({ page }) => {
  await page.goto(urlFor('two', '#/design'));
  const picker = page.getByRole('combobox', { name: /^Build/ });
  await expect(picker).toHaveValue('');
  await expect(picker.locator('option[disabled]')).toHaveText('Choose build…');
  await expect(page.getByRole('navigation', { name: 'Sections' }).locator('.rail-group-head', { hasText: 'This build' })).toHaveCount(0);

  await picker.selectOption('relay-rebuild');
  await expect(page).toHaveURL(/build=relay-rebuild/);
  await expect(page.getByRole('navigation', { name: 'Sections' }).locator('.rail-group-head', { hasText: 'This build' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: /Pick a direction for the status page/ })).toBeVisible();
});

test('says to pick a build, not that nothing waits, when several exist and none is open', async ({ page }) => {
  for (const sub of ['~round', '~chosen']) {
    await page.goto(urlFor('two', `#/design/${sub}`));
    await expect(page.locator('.empty strong')).toHaveText('No build open');
    await expect(page.locator('.empty')).toContainText('Choose one in the rail');
  }
  await page.goto(urlFor('two', '#/design/~chosen?build=relay-rebuild'));
  await expect(page.locator('.empty strong')).toHaveText('Nothing chosen yet');
});

test('loads a study’s pins once when the page opens', async ({ page }) => {
  let reads = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().endsWith('/api/design/single-scroll/feedback')) reads += 1;
  });
  const design = { reads: 0 };
  page.on('response', (r) => {
    if (r.url().endsWith('/api/design')) design.reads += 1;
  });
  await page.goto(urlFor('design', '#/design/single-scroll'));
  await expect(page.getByRole('heading', { level: 1, name: 'Single Scroll Poster' })).toBeVisible();
  // The second read of the studies is the one the event stream's first connection asks for.
  await expect.poll(() => design.reads).toBeGreaterThanOrEqual(2);
  await page.waitForLoadState('load');
  await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText('light');
  expect(reads).toBe(1);
});

test('the grid in Fit lies inside the frame’s border, in the theme’s own ink', async ({ page }) => {
  await page.goto(urlFor('design', '#/design/single-scroll'));
  await page.getByLabel('Alignment grid overlay').selectOption('safe');
  const grid = page.locator('.cframe-overlay-wrap > .align-overlay');
  await expect(grid).toBeVisible();
  const [g, f] = await Promise.all([grid.boundingBox(), page.locator('.cframe-overlay-wrap > iframe.cframe').boundingBox()]);
  expect(g && f && [g.x - f.x, g.y - f.y, f.width - g.width, f.height - g.height].map(Math.round)).toEqual([1, 1, 2, 2]);
  const [line, ink] = await page.locator('.align-safe-box').evaluate((el) => {
    const probe = document.createElement('i');
    probe.style.color = 'color-mix(in srgb, var(--ink) 12%, transparent)';
    el.append(probe);
    return [getComputedStyle(el).borderTopColor, getComputedStyle(probe).color];
  });
  expect(line).toBe(ink);
});

test('the pin composer moves its kinds by arrow key and stays inside the frame when its note is dragged taller', async ({ page }) => {
  await page.goto(urlFor('design', '#/design/single-scroll'));
  await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText('light');
  await page.locator('.studio-toolbar button.studio-pin-toggle').click();
  const overlay = page.locator('.pin-overlay');
  for (const y of [0.3, 0.8]) {
    const box = await overlay.boundingBox();
    await overlay.click({ position: { x: Math.round(box!.width * 0.3), y: Math.round(box!.height * y) } });
    const composer = page.locator('.pin-composer');
    await expect(composer).toBeVisible();
    const kinds = composer.getByRole('radio');
    await expect(composer.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
    await composer.locator('[role="radio"][tabindex="0"]').focus();
    const start = await kinds.evaluateAll((all) => all.indexOf(document.activeElement as HTMLElement));
    await page.keyboard.press('ArrowRight');
    await expect(kinds.nth((start + 1) % 4)).toBeFocused();
    await expect(kinds.nth((start + 1) % 4)).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(kinds.nth(start)).toBeFocused();
    await expect(kinds.nth(start)).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Tab');
    await expect(composer.getByLabel('Pin note')).toBeFocused();

    await composer.getByLabel('Pin note').evaluate((el) => ((el as HTMLElement).style.height = '1200px'));
    const [c, o] = await Promise.all([composer.boundingBox(), overlay.boundingBox()]);
    expect(c!.y).toBeGreaterThanOrEqual(o!.y + 7);
    expect(c!.y + c!.height).toBeLessThanOrEqual(o!.y + o!.height - 7);
    await page.keyboard.press('Escape');
    await expect(composer).toHaveCount(0);
  }
});

test('Visual pins: Pin mode, scroll anchoring, persistence, rail/header counts, ledger actions, and clipboard output', async ({ page, context }) => {
  const root = rootOf('design');
  const singleDir = join(root, '.scratch', 'design', 'single-scroll');
  const feedbackPath = join(singleDir, 'feedback.json');
  const origTime = new Date('2026-10-10T15:00:00Z');
  rmSync(feedbackPath, { force: true });
  utimesSync(singleDir, origTime, origTime);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/single-scroll'));
    await expect(page.getByRole('heading', { level: 1, name: 'Single Scroll Poster' })).toBeVisible();
    const frame = page.frameLocator('.studio-stage iframe.cframe').first();
    await expect(frame.locator('#theme-readout')).toHaveText('light');

    // Toggle Pin mode via P key.
    const pinBtn = page.locator('.studio-toolbar button.studio-pin-toggle');
    await expect(pinBtn).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('p');
    await expect(pinBtn).toHaveAttribute('aria-pressed', 'true');
    const overlay = page.locator('.pin-overlay');
    await expect(overlay).toHaveAttribute('data-mode', 'pin');
    await expect(page.locator('.feedback-ledger')).toContainText('Pin mode active');

    // Drop Pin #1 at scrollY=0.
    const ovBox = await overlay.boundingBox();
    expect(ovBox).not.toBeNull();
    await overlay.click({ position: { x: Math.round(ovBox!.width * 0.3), y: Math.round(ovBox!.height * 0.25) } });
    const composer = page.locator('.pin-composer');
    await expect(composer).toBeVisible();
    await composer.getByRole('radio', { name: '! Fix' }).click();
    await composer.getByLabel('Pin note').fill('Tighten header contrast');
    await composer.getByRole('button', { name: 'Save pin' }).click();

    // Pin mode remains active for consecutive drops; marker #1 is Swiss flat 20x20px with zero Signal Red.
    await expect(pinBtn).toHaveAttribute('aria-pressed', 'true');
    const marker1 = overlay.locator('.pin-marker').nth(0);
    await expect(marker1).toHaveText('1');
    const mBox = await marker1.boundingBox();
    expect(mBox && Math.round(mBox.width) === 20 && Math.round(mBox.height) === 20).toBe(true);
    expect(await signalUses(page, '.view')).toEqual([]);

    // Scroll iframe down and verify pin #1 tracks scroll upward.
    const beforeY = mBox!.y;
    await frame.locator('body').evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
    await expect.poll(async () => Math.round(beforeY - ((await marker1.boundingBox())?.y ?? beforeY)), { timeout: 5000 }).toBeGreaterThanOrEqual(550);

    // Drop Pin #2 while scrolled (scrollY > 0).
    await overlay.click({ position: { x: Math.round(ovBox!.width * 0.55), y: Math.round(ovBox!.height * 0.4) } });
    await expect(composer).toBeVisible();
    await expect(composer.locator('.pin-composer-meta')).toContainText(/y=\d+/);
    await composer.getByRole('radio', { name: '+ Keep' }).click();
    await composer.getByLabel('Pin note').fill('Middle band spacing works');
    await composer.getByLabel('Pin note').press('Control+Enter');

    const ledger = page.locator('.feedback-ledger');
    await expect(ledger.locator('.feedback-row')).toHaveCount(2);
    await expect(ledger.locator('.feedback-row').nth(1)).toContainText(/y=[5-9]\d\d|y=\d{4}/);

    // Exit Pin mode via P key.
    await page.keyboard.press('p');
    await expect(overlay).toHaveAttribute('data-mode', 'interact');

    // Verify persistence on disk, rail countLabel, header count, and zero Signal Red after reload.
    await expect.poll(() => existsSync(feedbackPath), { timeout: 5000 }).toBe(true);
    const saved = JSON.parse(readFileSync(feedbackPath, 'utf8')) as { version: number; pins: Array<{ note: string; scrollY?: number }> };
    expect(saved.version).toBe(1);
    expect(saved.pins).toHaveLength(2);
    expect(saved.pins[1]!.scrollY ?? 0).toBeGreaterThanOrEqual(550);

    await page.reload();
    await expect(page.locator('.feedback-ledger .feedback-row')).toHaveCount(2);
    const railLink = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: /single-scroll/ });
    await expect(railLink.locator('.cnt')).toHaveText('1 · 2p');
    await expect(railLink).toHaveAccessibleName(/\(1 page, 2 open pins\)$/); // the count read once, in words
    await expect(railLink).not.toHaveAccessibleName(/2p/);
    await expect(railLink.locator('.cnt')).not.toHaveClass(/needs/);
    await expect(page.locator('.chead')).toContainText('· 2 open pins');
    expect(await signalUses(page, '.view')).toEqual([]);
    expect(await signalUses(page, 'aside.rail')).toEqual([]);

    // Jump restores scrolled position of Pin #2.
    const reloadedFrame = page.frameLocator('.studio-stage iframe.cframe').first();
    await expect(reloadedFrame.locator('#theme-readout')).toHaveText('light');
    await expect.poll(() => reloadedFrame.locator('body').evaluate(() => Math.round(window.scrollY))).toBe(0);
    await ledger.locator('.feedback-row').nth(1).getByRole('button', { name: 'Jump' }).click();
    await expect.poll(() => reloadedFrame.locator('body').evaluate(() => Math.round(window.scrollY)), { timeout: 5000 }).toBeGreaterThanOrEqual(550);

    // Copy feedback as prompt and Stage direction clipboard output.
    await expect(ledger.locator('.feedback-status[aria-live="polite"]')).toHaveText('');
    await ledger.getByRole('button', { name: 'Copy feedback as prompt' }).click();
    await expect(ledger.locator('.feedback-status')).toHaveText('Copied prompt');
    const promptText = await page.evaluate(() => navigator.clipboard.readText());
    expect(promptText).toContain('# Design feedback — Single Scroll Poster');
    expect(promptText).toContain('.scratch/design/single-scroll/feedback.json');
    expect(promptText).toContain('Tighten header contrast');
    expect(promptText).toContain('Middle band spacing works');

    await ledger.getByRole('button', { name: 'Stage direction' }).click();
    await expect(ledger).toContainText('Copied direction');
    const dirText = await page.evaluate(() => navigator.clipboard.readText());
    expect(dirText).toContain('# Direction — Single Scroll Poster');
    expect(dirText).toContain('overview.html');
    expect(dirText).toContain('Canon:');
    expect(dirText).toContain('## Open pins');
    expect(dirText).toContain('`/nexus:plan`');

    // Resolve and Reopen update ledger, rail countLabel, and header count.
    await ledger.locator('.feedback-row').nth(0).getByRole('button', { name: 'Resolve' }).click();
    await expect(ledger.locator('.feedback-counts')).toContainText('1 open · 1 resolved');
    await expect(railLink.locator('.cnt')).toHaveText('1 · 1p');
    await expect(page.locator('.chead')).toContainText('· 1 open pin');
    await ledger.getByRole('group', { name: 'Filter pins' }).getByRole('button', { name: 'All' }).click();
    const resolvedRow = ledger.locator('.feedback-row[data-resolved="true"]');
    await expect(resolvedRow).toHaveCount(1);
    await resolvedRow.getByRole('button', { name: 'Reopen' }).click();
    await expect(ledger.locator('.feedback-counts')).toHaveText('2 open');
    await expect(railLink.locator('.cnt')).toHaveText('1 · 2p');

    // Delete removes one pin.
    await ledger.locator('.feedback-row').nth(0).getByRole('button', { name: 'Delete' }).click();
    await expect(ledger.locator('.feedback-row')).toHaveCount(1);
    await expect(railLink.locator('.cnt')).toHaveText('1 · 1p');

    // Inline two-step Clear all confirmation (Cancel preserves, Confirm deletes feedback.json).
    await ledger.getByRole('button', { name: 'Clear all' }).click();
    await expect(ledger.getByRole('button', { name: 'Confirm clear?' })).toBeVisible();
    await ledger.getByRole('button', { name: 'Cancel' }).click();
    await expect(ledger.locator('.feedback-row')).toHaveCount(1);

    // Resolving the last open pin withdraws the question, and reopening it doesn't bring it back.
    await ledger.getByRole('button', { name: 'Clear all' }).click();
    await ledger.getByRole('button', { name: 'Resolve', exact: true }).click();
    await expect(ledger.locator('.feedback-counts')).toContainText('0 open · 1 resolved');
    await expect(ledger.getByRole('button', { name: 'Confirm clear?' })).toHaveCount(0);
    await ledger.getByRole('group', { name: 'Filter pins' }).getByRole('button', { name: 'All' }).click();
    await ledger.getByRole('button', { name: 'Reopen' }).click();
    await expect(ledger.locator('.feedback-counts')).toHaveText('1 open');
    await expect(ledger.getByRole('button', { name: 'Clear all' })).toBeVisible();

    await ledger.getByRole('button', { name: 'Clear all' }).click();
    await ledger.getByRole('button', { name: 'Confirm clear?' }).click();
    await expect(ledger).toHaveCount(0);
    await expect(railLink.locator('.cnt')).toHaveText('1');
    await expect(page.locator('.chead')).not.toContainText('open pin');
    await expect.poll(() => existsSync(feedbackPath), { timeout: 5000 }).toBe(false);
  } finally {
    rmSync(feedbackPath, { force: true });
    utimesSync(singleDir, origTime, origTime);
  }
});

test('Craft telemetry strip & runtime error badge: healthy study silent vs deliberate errors captured', async ({ page, context }) => {
  const root = rootOf('design');
  const errDir = join(root, '.scratch', 'design', 'error-study');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  try {
    // Healthy study: telemetry strip displays computed font, size, bgHex, and theme: listener; error badge absent.
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/single-scroll'));
    const strip = page.locator('.telemetry-strip');
    await expect(strip).toBeVisible();
    await expect(strip).toContainText('sans-serif');
    await expect(strip).toContainText('16px');
    await expect(strip).toContainText('#F5F5F3');
    await expect(strip).toContainText('theme: listener');
    await expect(page.locator('.runtime-err-badge')).toHaveCount(0);

    // Study with deliberate console.error + uncaught JS error (and no nexus-theme-ready -> theme: data-attr).
    mkdirSync(errDir, { recursive: true });
    writeFileSync(
      join(errDir, 'index.html'),
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Error Study</title>
<style>html, body { margin: 0; font-family: Georgia, serif; font-size: 15px; background: #f4f1ea; color: #111; }</style></head>
<body><main><h1>Error Study</h1></main>
<script>
  console.error('Deliberate console error', { code: 42 });
  setTimeout(() => { throw new Error('Deliberate uncaught failure'); }, 0);
</script></body></html>`,
    );
    writeFileSync(join(errDir, 'study.json'), JSON.stringify({ title: 'Error Probe', pages: { 'index.html': { label: 'Error probe' } } }));

    const errLink = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: /error-study/ });
    await expect(errLink).toBeVisible({ timeout: 6000 });
    await errLink.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Error Probe' })).toBeVisible();

    await expect(strip).toContainText('Georgia');
    await expect(strip).toContainText('15px');
    await expect(strip).toContainText('#F4F1EA');
    await expect(strip).toContainText('theme: data-attr');

    const badge = page.locator('.runtime-err-badge');
    await expect(badge).toBeVisible({ timeout: 5000 });
    await expect(badge).toContainText('! 2 runtime errors');
    await expect(badge).toHaveAttribute('aria-expanded', 'false');
    expect(await signalUses(page, '.view')).toEqual([]);

    await badge.click();
    await expect(badge).toHaveAttribute('aria-expanded', 'true');
    const panel = page.locator('.runtime-err-panel');
    await expect(panel).toContainText('[console]');
    await expect(panel).toContainText('Deliberate console error');
    await expect(panel).toContainText('[js]');
    await expect(panel).toContainText('Deliberate uncaught failure');
    expect(await signalUses(page, '.view')).toEqual([]);

    await panel.getByRole('button', { name: 'Copy errors for agent' }).click();
    await expect(panel).toContainText('Copied errors');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('Runtime errors captured in `index.html` (2):');
    expect(copied).toContain('[console]');
    expect(copied).toContain('Deliberate console error');
    expect(copied).toContain('[js]');
    expect(copied).toContain('Deliberate uncaught failure');
  } finally {
    rmSync(errDir, { recursive: true, force: true });
  }
});

test('Studio shortcuts & ? legend: single-key bindings, layered Esc, editable guard, and global [ rail toggle', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 960 });
  await page.goto(urlFor('design', '#/design/lag-study'));
  await expect(page.getByRole('heading', { level: 1, name: 'Lag Distribution Lab' })).toBeVisible();
  const stage = page.locator('.studio-stage');
  // Blur any initial focus so single-key shortcuts target the document cleanly.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  // 1 / 2 item selection.
  await page.keyboard.press('2');
  await expect(stage.locator('iframe.cframe').first()).toHaveAttribute('title', 'Slope chart');
  await page.keyboard.press('1');
  await expect(stage.locator('iframe.cframe').first()).toHaveAttribute('title', 'Dot plot');

  // Mode shortcuts (S, W, M, L) + Esc returning to single.
  for (const [key, expected] of [
    ['s', 'side'],
    ['w', 'swipe'],
    ['m', 'matrix'],
    ['l', 'light-dark'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(stage).toHaveAttribute('data-mode', expected);
    await page.keyboard.press('Escape');
    await expect(stage).toHaveAttribute('data-mode', 'single');
  }

  // T cycles study theme (Auto -> Light -> Dark -> Auto).
  const themeGroup = page.getByRole('group', { name: 'Study theme' });
  await page.keyboard.press('t');
  await expect(themeGroup.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('t');
  await expect(themeGroup.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('t');
  await expect(themeGroup.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true');

  // G cycles alignment grid (off -> columns -> baseline -> safe -> off).
  const gridSelect = page.getByLabel('Alignment grid overlay');
  for (const expected of ['columns', 'baseline', 'safe', 'off']) {
    await page.keyboard.press('g');
    await expect(gridSelect).toHaveValue(expected);
  }

  // V cycles CVD simulation (normal -> protanopia -> deuteranopia -> tritanopia -> greyscale -> normal).
  const cvdSelect = page.getByLabel('Color vision deficiency simulation');
  for (const expected of ['protanopia', 'deuteranopia', 'tritanopia', 'greyscale', 'normal']) {
    await page.keyboard.press('v');
    await expect(cvdSelect).toHaveValue(expected);
  }

  // C toggles Canon pane.
  await expect(page.locator('.design-canon')).toBeVisible();
  await page.keyboard.press('c');
  await expect(page.locator('.design-canon')).toHaveCount(0);
  await page.keyboard.press('c');
  await expect(page.locator('.design-canon')).toBeVisible();

  // F enters Full view; Esc exits Full view.
  await page.keyboard.press('f');
  await expect(stage).toHaveAttribute('data-full', 'true');
  await page.keyboard.press('Escape');
  await expect(stage).not.toHaveAttribute('data-full', 'true');

  // ? opens hairline ShortcutLegend dialog; Tab stays in it; Esc closes the legend first, then exits the mode.
  await page.keyboard.press('s');
  await expect(stage).toHaveAttribute('data-mode', 'side');
  await page.keyboard.press('?');
  const legend = page.getByRole('dialog', { name: 'Design Studio keyboard shortcuts' });
  await expect(legend).toBeVisible();
  for (const key of ['Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    await expect(legend.getByRole('button', { name: 'Close' })).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(legend).toHaveCount(0);
  await expect(stage).toHaveAttribute('data-mode', 'side');
  await page.keyboard.press('Escape');
  await expect(stage).toHaveAttribute('data-mode', 'single');

  // P toggles Pin mode; typing inside pin <textarea> never fires shortcuts or toggles rail; layered Esc closes draft then Pin mode.
  await page.keyboard.press('p');
  const overlay = page.locator('.pin-overlay');
  await expect(overlay).toHaveAttribute('data-mode', 'pin');
  const ovBox = await overlay.boundingBox();
  await overlay.click({ position: { x: Math.round(ovBox!.width * 0.3), y: Math.round(ovBox!.height * 0.3) } });
  const textarea = page.locator('.pin-composer textarea');
  await expect(textarea).toBeFocused();
  await textarea.type('swmltpgvcf?[21');
  await expect(textarea).toHaveValue('swmltpgvcf?[21');
  await expect(stage.locator('iframe.cframe').first()).toHaveAttribute('title', 'Dot plot');
  await expect(stage).toHaveAttribute('data-mode', 'single');
  await expect(legend).toHaveCount(0);
  await expect(page.locator('aside.rail')).not.toHaveAttribute('aria-hidden', 'true');

  // Layered Esc: 1st cancels draft pin (still in Pin mode), 2nd exits Pin mode.
  await page.keyboard.press('Escape');
  await expect(page.locator('.pin-composer')).toHaveCount(0);
  await expect(overlay).toHaveAttribute('data-mode', 'pin');
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveAttribute('data-mode', 'interact');

  // Global [ rail toggle stays unaffected.
  await page.keyboard.press('[');
  await expect(page.locator('aside.rail')).toHaveAttribute('aria-hidden', 'true');
  await page.keyboard.press('[');
  await expect(page.locator('aside.rail')).not.toHaveAttribute('aria-hidden', 'true');
});

test('Legacy flat study parity: zero StageBar, zero art/ leakage, and zero runtime errors', async ({ page }) => {
  const root = rootOf('design');
  const cleanup = seedLegacyFlatStudy(root, 'flat-study');
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/flat-study'));
    await expect(page.getByRole('heading', { level: 1, name: 'flat-study' })).toBeVisible();

    // Flat studies render zero stage chrome.
    await expect(page.locator('.stage-bar')).toHaveCount(0);

    // Filmstrip contains only a.html and b.html (helper art/helper.jpg never leaks into files[]).
    const strip = page.getByRole('list', { name: 'Study pages' });
    await expect(strip.getByRole('button')).toHaveCount(2);
    await expect(strip.getByRole('button', { name: 'a.html', exact: true })).toBeVisible();
    await expect(strip.getByRole('button', { name: 'b.html', exact: true })).toBeVisible();
    await expect(strip).not.toContainText('helper.jpg');

    // Confirm /api/design payload keeps identical flat shape with zero stage/plates fields.
    const apiRes = await page.request.get(urlFor('design', 'api/design'));
    expect(apiRes.status()).toBe(200);
    const body = (await apiRes.json()) as {
      studies: Array<{ slug: string; stage?: unknown; plates?: unknown; files: Array<{ path: string }> }>;
    };
    const flat = body.studies.find((s) => s.slug === 'flat-study');
    expect(flat).toBeDefined();
    expect(flat?.stage).toBeUndefined();
    expect(flat?.plates).toBeUndefined();
    expect(flat?.files.map((f) => f.path)).toEqual(['a.html', 'b.html']);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Mixed-media stage-aware study: StageBar, ContactSheet, raster pinning & 1440 scroll, Image-vs-HTML Swipe, PlatesTray, Brief cross-beat jump, and shortcuts', async ({ page, context }) => {
  const root = rootOf('design');
  const slug = 'folio-v3';
  const studyDir = join(root, '.scratch', 'design', slug);
  const feedbackPath = join(studyDir, 'feedback.json');
  const cleanup = seedMixedMediaStudy(root, slug);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', `#/design/${slug}`));
    await expect(page.getByRole('heading', { level: 1, name: 'Folio v3' })).toBeVisible();

    // 1. StageBar renders all 5 beats + All with zero Signal Red.
    const stageBar = page.locator('.stage-bar');
    await expect(stageBar).toBeVisible();
    for (const label of ['1 Brief & Anti-Rut', '2 Worlds', '3 Plates & Kit', '4 Structural Proof', '5 Verify', 'All']) {
      await expect(stageBar.getByRole('button', { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toBeVisible();
    }
    await expect(stageBar.getByRole('button', { name: /2 Worlds/ })).toHaveAttribute('aria-current', 'step');
    expect(await signalUses(page, '.stage-bar')).toEqual([]);
    expect(await signalUses(page, '.view')).toEqual([]);

    // 2. Beat 2 (2 Worlds) opens automatically in Sheet mode with 3 raster cards and real pixel dimensions.
    const stage = page.locator('.studio-stage');
    await expect(stage).toHaveAttribute('data-mode', 'sheet');
    const sheet = page.locator('.contact-sheet');
    await expect(sheet).toBeVisible();
    const cards = sheet.locator('.sheet-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.filter({ hasText: 'worlds/world-01.png' })).toContainText('1200×750');
    await expect(cards.filter({ hasText: 'worlds/world-02.png' })).toContainText('1200×750');
    await expect(cards.filter({ hasText: 'worlds/world-03-tall.png' })).toContainText('800×1400');
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll<HTMLImageElement>('.contact-sheet img.sheet-card-img')).every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );

    // 3. Clicking a world opens Single mode inside .cframe-img-wrap with decoded <img>, zero <iframe>,
    //    HTML-only modes disabled, and Study theme / telemetry hidden.
    await cards.filter({ hasText: 'worlds/world-01.png' }).locator('button.sheet-card-btn').click();
    await expect(stage).toHaveAttribute('data-mode', 'single');
    const imgWrap = stage.locator('.cframe-img-wrap');
    await expect(imgWrap).toBeVisible();
    const stageImg = imgWrap.locator('img.cframe-img');
    await expect(stageImg).toBeVisible();
    const dims = await stageImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      nw: el.naturalWidth,
      nh: el.naturalHeight,
    }));
    expect(dims).toEqual({ complete: true, nw: 1200, nh: 750 });
    const imgBox = await stageImg.boundingBox();
    expect(imgBox).not.toBeNull();
    if (imgBox) expect(Math.abs(imgBox.width / imgBox.height - 1200 / 750)).toBeLessThanOrEqual(0.05);
    await expect(stage.locator('.studio-canvas iframe')).toHaveCount(0);

    const modes = page.getByRole('group', { name: 'Stage view mode' });
    await expect(modes.getByRole('button', { name: 'Light × Dark' })).toBeDisabled();
    await expect(modes.getByRole('button', { name: 'Matrix' })).toBeDisabled();
    await expect(page.getByRole('group', { name: 'Study theme' })).toHaveCount(0);
    await expect(page.locator('.telemetry-strip')).toHaveCount(0);

    // Open raw serves untouched binary PNG bytes with no bridge parameter.
    const rawHref = (await stage.locator('a', { hasText: 'Open raw' }).getAttribute('href')) ?? '';
    expect(rawHref).not.toContain('nexus-bridge');
    const rawRes = await page.request.get(rawHref);
    expect(rawRes.status()).toBe(200);
    const rawBytes = await rawRes.body();
    expect(rawBytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);

    // 4. Pin mode on raster persists to feedback.json without any "viewport-locked" hint.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('p');
    const overlay = page.locator('.pin-overlay');
    await expect(overlay).toHaveAttribute('data-mode', 'pin');
    const ovBox = await overlay.boundingBox();
    expect(ovBox).not.toBeNull();
    await overlay.click({ position: { x: Math.round(ovBox!.width * 0.4), y: Math.round(ovBox!.height * 0.35) } });
    const composer = page.locator('.pin-composer');
    await expect(composer).toBeVisible();
    await expect(composer.locator('.pin-composer-meta')).not.toContainText('viewport-locked');
    await composer.getByRole('radio', { name: '+ Keep' }).click();
    await composer.getByLabel('Pin note').fill('Strong focal crop on World 01');
    await composer.getByRole('button', { name: 'Save pin' }).click();
    await page.keyboard.press('p');
    await expect(overlay).toHaveAttribute('data-mode', 'interact');

    await expect.poll(() => existsSync(feedbackPath), { timeout: 5000 }).toBe(true);
    const saved = JSON.parse(readFileSync(feedbackPath, 'utf8')) as { pins: Array<{ page: string; note: string }> };
    expect(saved.pins).toHaveLength(1);
    expect(saved.pins[0]).toMatchObject({ page: 'worlds/world-01.png', note: 'Strong focal crop on World 01' });

    // 5. Tall raster (800×1400) in 1440 preset renders scrollable .vframe-img-scroll with scrollHeight > clientHeight.
    await page.getByRole('list', { name: 'World explorations' }).getByRole('button', { name: 'worlds/world-03-tall.png', exact: true }).click();
    await expect.poll(() =>
      stage.locator('img.cframe-img').evaluate((el: HTMLImageElement) => (el.complete ? el.naturalHeight : 0)),
    ).toBe(1400);
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: '1440' }).click();
    const scroller = page.locator('.vframe-img-scroll');
    await expect(scroller).toBeVisible();
    await expect.poll(() =>
      scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight })),
    ).toMatchObject({ ch: 900 });
    const scrollDims = await scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
    expect(scrollDims.sh).toBeGreaterThan(scrollDims.ch);
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: 'Fit' }).click();

    // 6. Keyboard shortcuts on raster: M, L, T ignored; ? shows O in ShortcutLegend; O switches cleanly to Sheet.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (const ignored of ['m', 'l', 't']) {
      await page.keyboard.press(ignored);
      await expect(stage).toHaveAttribute('data-mode', 'single');
    }
    await page.keyboard.press('?');
    const legend = page.getByRole('dialog', { name: 'Design Studio keyboard shortcuts' });
    await expect(legend).toBeVisible();
    await expect(legend).toContainText('O');
    await expect(legend).toContainText('Contact sheet grid');
    await page.keyboard.press('Escape');
    await expect(legend).toHaveCount(0);
    await page.keyboard.press('o');
    await expect(stage).toHaveAttribute('data-mode', 'sheet');
    await expect(page.locator('.contact-sheet')).toBeVisible();

    // 7. All beat: Image-vs-HTML Swipe (worlds/world-01.png + proofs/home.html) renders both <img> and <iframe>
    //    with Study theme visible and zero errors.
    await stageBar.getByRole('button', { name: /^All/ }).click();
    await expect(stageBar.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-current', 'step');
    await page.getByRole('checkbox', { name: 'Compare worlds/world-01.png' }).check();
    await page.getByRole('checkbox', { name: 'Compare proofs/home.html' }).check();
    await modes.getByRole('button', { name: 'Swipe' }).click();
    const swipe = page.locator('.cswipe');
    await expect(swipe).toBeVisible();
    await expect(swipe.locator('img')).toHaveCount(1);
    await expect(swipe.locator('iframe')).toHaveCount(1);
    await expect.poll(() =>
      swipe.locator('img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 1200),
    ).toBe(true);
    await expect(page.getByRole('group', { name: 'Study theme' })).toBeVisible();

    // 8. Beat 3 (3 Plates & Kit): PlatesTray renders both plates, backdrop toggles update data-bg,
    //    Copy path writes repo-relative path, and live kit.html renders directly below PlatesTray.
    await stageBar.getByRole('button', { name: /3 Plates & Kit/ }).click();
    const tray = page.locator('.plates-tray');
    await expect(tray).toBeVisible();
    const plateCards = tray.locator('.plate-card');
    await expect(plateCards).toHaveCount(2);
    const cutoutCard = plateCards.filter({ hasText: 'Hero cutout' });
    const grainCard = plateCards.filter({ hasText: 'plates/paper-grain-tile.webp' });
    await expect(cutoutCard).toContainText('Separated from World 01 focal layer');
    await expect(cutoutCard.locator('img.plate-img')).toBeVisible();
    await expect.poll(() =>
      cutoutCard.locator('img.plate-img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 400 && el.naturalHeight === 300),
    ).toBe(true);
    await expect(grainCard.locator('.plate-texture-tile')).toBeVisible();

    // Confirm lossless WebP grain tile genuinely decodes as 64×64 in Chromium.
    const grainUrl = (await grainCard.locator('a', { hasText: 'Open raw' }).getAttribute('href')) ?? '';
    const webpDims = await page.evaluate(
      (url) =>
        new Promise<{ nw: number; nh: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve({ nw: img.naturalWidth, nh: img.naturalHeight });
          img.onerror = () => reject(new Error('WebP failed to decode'));
          img.src = url;
        }),
      grainUrl,
    );
    expect(webpDims).toEqual({ nw: 64, nh: 64 });

    const bgGroup = tray.getByRole('group', { name: 'Plate preview background' });
    for (const [label, expectedBg] of [
      ['Light', 'light'],
      ['Dark', 'dark'],
      ['Check', 'check'],
    ] as const) {
      await bgGroup.getByRole('button', { name: label }).click();
      for (const preview of await tray.locator('.plate-preview').all()) {
        await expect(preview).toHaveAttribute('data-bg', expectedBg);
      }
    }

    await cutoutCard.getByRole('button', { name: 'Copy path' }).click();
    await expect(cutoutCard.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`.scratch/design/${slug}/plates/hero-cutout.png`);

    const kitFrame = page.locator('.studio-stage iframe.cframe').first();
    await expect(kitFrame).toBeVisible();
    await expect(kitFrame.contentFrame().locator('#theme-readout')).toHaveText('light');
    const [trayBox, kitBox] = await Promise.all([tray.boundingBox(), kitFrame.boundingBox()]);
    expect(trayBox && kitBox && kitBox.y >= trayBox.y + trayBox.height - 1).toBe(true);

    // 9. Beat 1 (1 Brief & Anti-Rut): renders .brief-reader markdown + study-wide FeedbackLedger below it;
    //    clicking Jump switches back to 2 Worlds and opens the pinned world in Single mode.
    await stageBar.getByRole('button', { name: /1 Brief & Anti-Rut/ }).click();
    const briefReader = page.locator('.brief-reader');
    await expect(briefReader).toBeVisible();
    await expect(briefReader).toContainText('Anti-Rut & Direction Brief');
    const briefLedger = page.locator('.feedback-ledger');
    await expect(briefLedger).toBeVisible();
    await expect(briefLedger.locator('.feedback-row')).toHaveCount(1);
    const [briefBox, ledgerBox] = await Promise.all([briefReader.boundingBox(), briefLedger.boundingBox()]);
    expect(briefBox && ledgerBox && ledgerBox.y >= briefBox.y + briefBox.height - 1).toBe(true);

    await briefLedger.locator('.feedback-row').first().getByRole('button', { name: 'Jump' }).click();
    await expect(stageBar.getByRole('button', { name: /2 Worlds/ })).toHaveAttribute('aria-current', 'step');
    await expect(stage).toHaveAttribute('data-mode', 'single');
    await expect(stage.locator('img.cframe-img')).toHaveAttribute('alt', 'worlds/world-01.png');
    await expect(page.locator('.pin-overlay .pin-marker[data-selected="true"]')).toHaveCount(1);

    // 10. Pin pointing at a deleted/missing page: clicking Jump is a clean no-op with zero errors.
    const existing = JSON.parse(readFileSync(feedbackPath, 'utf8')) as { version: number; updated: string; pins: unknown[] };
    existing.pins.push({
      id: 'p-missing1',
      page: 'worlds/deleted-world.png',
      viewport: 'fit',
      theme: 'light',
      xPct: 50,
      yPct: 50,
      kind: 'fix',
      note: 'Stale pin on deleted file',
      created: '2026-10-10T12:40:00Z',
    });
    writeFileSync(feedbackPath, JSON.stringify(existing, null, 2));
    await page.goto(urlFor('design', `#/design/${slug}?beat=brief`));
    await expect(page.locator('.brief-reader')).toBeVisible();
    const missingRow = page.locator('.feedback-ledger .feedback-row', { hasText: 'Stale pin on deleted file' });
    await expect(missingRow).toBeVisible();
    await missingRow.getByRole('button', { name: 'Jump' }).click();
    await expect(stageBar.getByRole('button', { name: /1 Brief & Anti-Rut/ })).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('.brief-reader')).toBeVisible();

    // Also verify missing-page Jump no-op from inside StudioStage (2 Worlds).
    await stageBar.getByRole('button', { name: /2 Worlds/ }).click();
    await page.locator('.contact-sheet .sheet-card', { hasText: 'worlds/world-01.png' }).locator('button.sheet-card-btn').click();
    const stageMissingRow = page.locator('.feedback-ledger .feedback-row', { hasText: 'Stale pin on deleted file' });
    await expect(stageMissingRow).toBeVisible();
    await stageMissingRow.getByRole('button', { name: 'Jump' }).click();
    await expect(stageBar.getByRole('button', { name: /2 Worlds/ })).toHaveAttribute('aria-current', 'step');
    await expect(stage.locator('img.cframe-img')).toHaveAttribute('alt', 'worlds/world-01.png');

    expect(await signalUses(page, '.view')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Living Canon Workbench: DTCG Tokens, Kit (Theme/Viewport/CVD/Expand/Open raw), and Plates', async ({ page, context }) => {
  const root = rootOf('design');
  const cleanup = seedLivingCanon(root);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('design', '#/design/lag-study'));
    await expect(page.getByRole('heading', { level: 1, name: 'Lag Distribution Lab' })).toBeVisible();
    await expect(page.locator('.studio-stage')).toBeVisible();

    const canon = page.locator('.design-canon');
    await expect(canon).toBeVisible();

    // Canon tabs render in order: Tokens, Kit, Plates, DESIGN.md (followed by repo's PRODUCT.md, Brief, Refs).
    const tabLabels = await canon.locator('.canon-tabs button').allTextContents();
    expect(tabLabels.slice(0, 4)).toEqual(['Tokens', 'Kit', 'Plates', 'DESIGN.md']);

    // Tokens tab: DTCG source badge, alias provenance, populated WCAG matrix, zero Signal Red.
    await expect(canon.getByRole('button', { name: 'Tokens', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(canon.locator('.canon-source')).toContainText('docs/design/tokens.json · DTCG');
    await expect(canon.locator('.canon-alias').first()).toContainText(/^→ /);
    await expect(canon.locator('.canon-alias', { hasText: '→ primitive.stone.50' })).toBeVisible();
    const matrixRows = canon.locator('table.canon-matrix tbody tr');
    await expect(matrixRows.first()).toBeVisible();
    expect(await matrixRows.count()).toBeGreaterThan(0);
    expect(await signalUses(page, '.view')).toEqual([]);

    // Kit tab: sandboxed iframe renders kit.html with companion kit.css applied.
    await canon.getByRole('button', { name: 'Kit', exact: true }).click();
    const kitIframe = canon.locator('.canon-kit-stage iframe.cframe');
    await expect(kitIframe).toBeVisible();
    await expect(kitIframe).toHaveAttribute('sandbox', /allow-scripts/);
    const kitFrame = kitIframe.contentFrame();
    await expect(kitFrame.locator('h1')).toHaveText('Living Primitive Kit');
    await expect(kitFrame.locator('#theme-readout')).toHaveText('light');
    await expect
      .poll(() =>
        kitFrame.locator('.kit-btn-primary').evaluate((el) => {
          const cs = getComputedStyle(el);
          return { bg: cs.backgroundColor, radius: cs.borderRadius };
        }),
      )
      .toEqual({ bg: 'rgb(47, 80, 104)', radius: '2px' });

    // Theme toggle: Dark syncs iframe data-theme="dark".
    const kitThemeGroup = canon.getByRole('group', { name: 'Kit theme' });
    await kitThemeGroup.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(kitFrame.locator('#theme-readout')).toHaveText('dark');
    await expect.poll(() => kitFrame.locator('html').evaluate((el) => el.dataset['theme'])).toBe('dark');
    await kitThemeGroup.getByRole('button', { name: 'Auto', exact: true }).click();
    await expect(kitFrame.locator('#theme-readout')).toHaveText('light');

    // Viewport presets: 1440 and 375.
    const kitVpGroup = canon.getByRole('group', { name: 'Kit viewport width' });
    await kitVpGroup.getByRole('button', { name: '1440', exact: true }).click();
    await expect(canon.locator('.canon-kit-stage .vstage[data-viewport="1440"]')).toBeVisible();
    await kitVpGroup.getByRole('button', { name: '375', exact: true }).click();
    await expect(canon.locator('.canon-kit-stage .vstage[data-viewport="375"]')).toBeVisible();
    await kitVpGroup.getByRole('button', { name: 'Fit', exact: true }).click();

    // CVD selector applies filter and strictly 1 .cvd-defs SVG exists across StudioStage + CanonPane.
    const kitCvd = canon.getByLabel('Kit color vision deficiency simulation');
    await kitCvd.selectOption('protanopia');
    await expect(canon.locator('.canon-kit-stage')).toHaveAttribute('data-cvd', 'protanopia');
    await expect(canon.locator('.canon-kit-stage')).toHaveCSS('filter', /nexus-cvd-protanopia/);
    await expect(page.locator('svg.cvd-defs')).toHaveCount(1);
    await kitCvd.selectOption('normal');

    // Open raw points to /_canon/kit/kit.html WITHOUT nexus-bridge=1 and streams raw untouched bytes.
    const rawKitLink = canon.locator('.canon-kit a', { hasText: 'Open raw' });
    await expect(rawKitLink).toHaveAttribute('target', '_blank');
    await expect(rawKitLink).toHaveAttribute('rel', 'noopener noreferrer');
    const rawKitHref = (await rawKitLink.getAttribute('href')) ?? '';
    expect(rawKitHref).toMatch(/\/_canon\/kit\/kit\.html$/);
    expect(rawKitHref).not.toContain('nexus-bridge');
    const rawKitRes = await page.request.get(rawKitHref);
    expect(rawKitRes.status()).toBe(200);
    expect(await rawKitRes.text()).not.toContain('data-nexus-bridge');

    // Expand opens full-stage modal with strictly 1 Kit iframe; single-key StudioStage shortcuts (e.g. `c`) do not
    // leak through the open modal; Esc closes and restores focus to Expand button.
    const expandBtn = canon.getByRole('button', { name: 'Expand', exact: true });
    await expandBtn.click();
    const dialog = page.locator('.canon-kit-full[role="dialog"][aria-modal="true"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-label', 'Expanded Living Primitive Kit');
    await expect(page.locator('.canon-kit iframe')).toHaveCount(1);
    await expect(dialog.locator('iframe.cframe').contentFrame().locator('h1')).toHaveText('Living Primitive Kit');
    await page.keyboard.press('c');
    await expect(dialog).toBeVisible();
    await expect(canon).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(expandBtn).toBeFocused();
    await expect(page.locator('.canon-kit iframe')).toHaveCount(1);

    // Plates tab: permanent plates render with dimensions & provenance, backdrop toggle, Copy path, Open raw.
    await canon.getByRole('button', { name: 'Plates', exact: true }).click();
    const tray = canon.locator('.plates-tray');
    await expect(tray).toBeVisible();
    const cards = tray.locator('.plate-card');
    await expect(cards).toHaveCount(2);

    const markCard = cards.filter({ hasText: 'Canon geometric mark' });
    const grainCard = cards.filter({ hasText: 'Warm paper grain tile' });
    await expect(markCard).toContainText('mark.png');
    await expect(markCard).toContainText('320×200');
    await expect(markCard).toContainText('Promoted from Folio v3 geometric study');
    await expect(grainCard).toContainText('grain.png');
    await expect(grainCard).toContainText('128×128');
    await expect(grainCard).toContainText('Promoted master surface tile (128px repeat)');

    await expect.poll(() =>
      markCard.locator('img.plate-img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 320 && el.naturalHeight === 200),
    ).toBe(true);

    const bgGroup = tray.getByRole('group', { name: 'Plate preview background' });
    for (const [label, expectedBg] of [
      ['Light', 'light'],
      ['Dark', 'dark'],
      ['Check', 'check'],
    ] as const) {
      await bgGroup.getByRole('button', { name: label, exact: true }).click();
      for (const preview of await tray.locator('.plate-preview').all()) {
        await expect(preview).toHaveAttribute('data-bg', expectedBg);
      }
    }
    await bgGroup.getByRole('button', { name: 'Auto', exact: true }).click();
    await expect(markCard.locator('.plate-preview')).toHaveAttribute('data-bg', 'check');
    await expect(grainCard.locator('.plate-preview')).toHaveAttribute('data-bg', 'light');

    await markCard.getByRole('button', { name: 'Copy path' }).click();
    await expect(markCard.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('docs/design/plates/mark.png');

    const rawPlateHref = (await markCard.locator('a', { hasText: 'Open raw' }).getAttribute('href')) ?? '';
    expect(rawPlateHref).toMatch(/\/_canon\/plates\/mark\.png$/);
    expect(rawPlateHref).not.toContain('nexus-bridge');
    const rawPlateRes = await page.request.get(rawPlateHref);
    expect(rawPlateRes.status()).toBe(200);
    const plateBytes = await rawPlateRes.body();
    expect(plateBytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);

    expect(await signalUses(page, '.view')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Empty-studies repo with docs/design/ Living Canon: docked Canon, Kit CVD, and strictly 1 .cvd-defs without StudioStage', async ({ page }) => {
  const root = rootOf('empty');
  const cleanup = seedLivingCanon(root);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('empty', '#/design'));
    await expect(page.locator('.empty strong')).toBeVisible();
    await expect(page.locator('.studio-stage')).toHaveCount(0);

    const canon = page.locator('.design-canon');
    await expect(canon).toBeVisible();
    expect(await canon.locator('.canon-tabs button').allTextContents()).toEqual(['Tokens', 'Kit', 'Plates', 'DESIGN.md']);

    await canon.getByRole('button', { name: 'Kit', exact: true }).click();
    const kitIframe = canon.locator('.canon-kit-stage iframe.cframe');
    await expect(kitIframe).toBeVisible();
    await expect(kitIframe.contentFrame().locator('h1')).toHaveText('Living Primitive Kit');

    await canon.getByLabel('Kit color vision deficiency simulation').selectOption('protanopia');
    await expect(canon.locator('.canon-kit-stage')).toHaveCSS('filter', /nexus-cvd-protanopia/);
    await expect(page.locator('svg.cvd-defs')).toHaveCount(1);

    expect(await signalUses(page, '.view')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Legacy repo without docs/design/: Canon shows only Tokens and DESIGN.md with zero Kit/Plates tabs, DTCG badge, or problem banners', async ({ page }) => {
  const root = rootOf('empty');
  const designMdPath = join(root, 'DESIGN.md');
  const prevDesignMd = existsSync(designMdPath) ? readFileSync(designMdPath, 'utf8') : null;
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    writeFileSync(
      designMdPath,
      [
        '---',
        'colors:',
        '  ground: "#F5F5F3"',
        '  ink: "#111111"',
        '---',
        '',
        '# Legacy Design Canon',
        '',
        'Root DESIGN.md only, with no docs/design/ directory.',
        '',
      ].join('\n'),
    );

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('empty', '#/design'));
    const canon = page.locator('.design-canon');
    await expect(canon).toBeVisible();
    expect(await canon.locator('.canon-tabs button').allTextContents()).toEqual(['Tokens', 'DESIGN.md']);
    await expect(canon.getByRole('button', { name: 'Kit', exact: true })).toHaveCount(0);
    await expect(canon.getByRole('button', { name: 'Plates', exact: true })).toHaveCount(0);
    await expect(canon.locator('.canon-source')).toHaveCount(0);
    await expect(page.locator('.problems')).toHaveCount(0);
    expect(await signalUses(page, '.view')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    if (prevDesignMd !== null) writeFileSync(designMdPath, prevDesignMd);
    else rmSync(designMdPath, { force: true });
  }
});

test('Beat 5 Verify: Target-vs-Live Swipe, graphite EvidenceCriticLedger, severity ordering, and zero Signal Red', async ({ page }) => {
  const root = rootOf('design');
  const { cleanup } = seedVerifyStudy(root, 'verify-v3');
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(urlFor('design', '#/design/verify-v3'));
    await expect(page.getByRole('heading', { level: 1, name: 'Verify Studio v3' })).toBeVisible();
    await expect(page.locator('.stage-bar').getByRole('button', { name: /5 Verify/ })).toHaveAttribute('aria-current', 'step');

    // Default mode is Target-vs-Live Swipe with explicit Target / Live capture labels and verify-bar metadata.
    const modes = page.getByRole('group', { name: 'Stage view mode' });
    await expect(modes.getByRole('button', { name: 'Swipe' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cswipe')).toBeVisible();
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toContainText('Target');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toContainText('Live capture');
    await expect(page.locator('.verify-bar')).toContainText('Target: proofs/hero.html');

    // Read-only graphite EvidenceCriticLedger: Verified status, Critic fix, TYPE/MATERIAL/GROUND, S3 before S1, Keep.
    const ledger = page.locator('.evidence-ledger');
    await expect(ledger).toBeVisible();
    await expect(ledger).toContainText('Verification & Critic');
    await expect(ledger).toContainText('Read-only · does not approve gates');
    await expect(ledger.locator('.evidence-badge')).toHaveText('Verified');
    await expect(ledger.locator('.critic-badge')).toHaveText('fix');

    const axes = ledger.locator('.critic-axes .critic-axis');
    await expect(axes).toHaveCount(3);
    await expect(axes.nth(0)).toContainText('TYPE');
    await expect(axes.nth(0).locator('.critic-axis-status')).toHaveText('pass');
    await expect(axes.nth(1)).toContainText('MATERIAL');
    await expect(axes.nth(1).locator('.critic-axis-status')).toHaveText('drift');
    await expect(axes.nth(2)).toContainText('GROUND');
    await expect(axes.nth(2).locator('.critic-axis-status')).toHaveText('pass');

    await expect(ledger.locator('.critic-findings .critic-sev')).toHaveText(['S3', 'S1']);
    const keeps = ledger.locator('.critic-keeps');
    await expect(keeps).toContainText('Strengths to protect');
    await expect(keeps).toContainText('Asymmetric masthead rhythm');

    // Strictly zero Signal Red anywhere inside .verify-bar or .evidence-ledger.
    expect(await signalUses(page, '.verify-bar')).toEqual([]);
    expect(await signalUses(page, '.evidence-ledger')).toEqual([]);
    const directRedHits = await page.evaluate(() => {
      const probe = document.createElement('span');
      document.body.append(probe);
      const resolve = (v: string) => {
        probe.style.color = `var(${v})`;
        return getComputedStyle(probe).color;
      };
      const reds = new Set([resolve('--signal'), resolve('--signal-text'), 'rgb(196, 62, 44)']);
      probe.remove();
      const hits: string[] = [];
      for (const sel of ['.verify-bar', '.evidence-ledger']) {
        const rootEl = document.querySelector(sel);
        if (!rootEl) continue;
        for (const el of [rootEl, ...rootEl.querySelectorAll('*')]) {
          const cs = getComputedStyle(el);
          for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'] as const) {
            if (reds.has(cs[prop])) hits.push(`${sel} ${el.tagName.toLowerCase()}.${el.className} ${prop}=${cs[prop]}`);
          }
        }
      }
      return hits;
    });
    expect(directRedHits).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Beat 5 Verify: a declared target that is gone is named, and the evidence’s page doesn’t stand in for it', async ({ page }) => {
  const { cleanup, studyDir } = seedVerifyStudy(rootOf('design'), 'verify-gone');
  try {
    const file = join(studyDir, 'study.json');
    const study = JSON.parse(readFileSync(file, 'utf8')) as { verify: { target: string } };
    study.verify.target = 'proofs/gone.html';
    writeFileSync(file, JSON.stringify(study));
    await page.goto(urlFor('design', '#/design/verify-gone'));
    await expect(page.locator('.verify-target')).toHaveText('Target can’t be shown: proofs/gone.html');
    await expect(page.locator('.studio-stage iframe[src*="hero.html"]')).toHaveCount(0);
    await expect(page.locator('.problems')).toContainText('proofs/gone.html) does not exist');
    expect(await signalUses(page, '.verify-bar')).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Beat 5 Verify: live SSE detects external-source tampering without page reload', async ({ page }) => {
  const root = rootOf('design');
  const { cleanup, sourceFile } = seedVerifyStudy(root, 'verify-v3');
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/verify-v3'));
    const ledger = page.locator('.evidence-ledger');
    await expect(ledger.locator('.evidence-badge')).toHaveText('Verified');
    await expect(ledger.locator('.evidence-details')).not.toHaveAttribute('open', '');

    // Mutate the external repo stylesheet hashed in visual-evidence.json without reloading the page.
    writeFileSync(sourceFile, ':root { --hero-measure: 58ch; --hero-rule: #999999; /* tampered */ }\n');

    await expect(ledger.locator('.evidence-badge')).toHaveText('Stale hash', { timeout: 6000 });
    await expect(ledger.locator('.evidence-details')).toHaveAttribute('open', '');
    const staleRow = ledger.locator('.evidence-file-row[data-status="stale"]');
    await expect(staleRow).toHaveCount(1);
    await expect(staleRow.locator('.evidence-file-status')).toHaveText('stale');
    await expect(staleRow.locator('.evidence-digest')).toContainText(/^[0-9a-f]{8} ≠ [0-9a-f]{8}$/);
    expect(await signalUses(page, '.evidence-ledger')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});

test('Beat 5 Verify: Live server loopback toggle, sandboxed iframe without bridge, and Pin guard', async ({ page }) => {
  const root = rootOf('design');
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html lang="en"><body><h1>Live Loopback Preview</h1></body></html>');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to bind local loopback server');
  }
  const liveUrl = `http://127.0.0.1:${addr.port}/live`;
  let cleanup: (() => void) | null = null;
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    ({ cleanup } = seedVerifyStudy(root, 'verify-v3', { liveUrl }));
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/verify-v3'));
    await expect(page.locator('.verify-bar')).toBeVisible();

    // Toggle Live server on: right pane renders sandboxed loopback iframe without ?nexus-bridge=1.
    const liveBtn = page.locator('.verify-bar button.verify-live-btn');
    await expect(liveBtn).toContainText(`Live server (127.0.0.1:${addr.port})`);
    await expect(liveBtn).toHaveAttribute('aria-pressed', 'false');
    await liveBtn.click();
    await expect(liveBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toContainText('unhashed · live preview');

    const liveFrame = page.locator('.cswipe > iframe.cframe');
    await expect(liveFrame).toBeVisible();
    await expect(liveFrame).toHaveAttribute('sandbox', /allow-scripts/);
    const liveSrc = (await liveFrame.getAttribute('src')) ?? '';
    expect(liveSrc).toBe(liveUrl);
    expect(liveSrc).not.toContain('nexus-bridge=1');

    // Single mode on Live server: Pin toggle disabled with explicit title.
    const modes = page.getByRole('group', { name: 'Stage view mode' });
    await modes.getByRole('button', { name: 'Single' }).click();
    await page.getByRole('list', { name: 'Verification' }).getByRole('button', { name: /^Live server/ }).click();
    const pinBtn = page.locator('.studio-toolbar button.studio-pin-toggle');
    await expect(pinBtn).toBeDisabled();
    await expect(pinBtn).toHaveAttribute('title', 'Capture a render to pin live output');

    // Side by side mode (Target on left, Live server on right): Pin activates cleanly on Target, absent on Live server.
    await page.getByRole('list', { name: 'Verification' }).getByRole('button', { name: /^proofs\/hero\.html/ }).click();
    await modes.getByRole('button', { name: 'Side by side' }).click();
    const pairFigures = page.locator('.cpair figure');
    await expect(pairFigures).toHaveCount(2);
    await expect(pairFigures.nth(0).locator('figcaption')).toContainText('proofs/hero.html');
    await expect(pairFigures.nth(1).locator('figcaption')).toContainText('Live server');
    await expect(pairFigures.nth(1).locator('.pin-overlay')).toHaveCount(0);

    await expect(pinBtn).toBeEnabled();
    await pinBtn.click();
    await expect(pinBtn).toHaveAttribute('aria-pressed', 'true');
    const targetOverlay = pairFigures.nth(0).locator('.pin-overlay');
    await expect(targetOverlay).toHaveAttribute('data-mode', 'pin');
    const ovBox = await targetOverlay.boundingBox();
    expect(ovBox).not.toBeNull();
    await targetOverlay.click({ position: { x: Math.round(ovBox!.width * 0.35), y: Math.round(ovBox!.height * 0.3) } });
    const composer = page.locator('.pin-composer');
    await expect(composer).toBeVisible();
    await composer.getByRole('radio', { name: '! Fix' }).click();
    await composer.getByLabel('Pin note').fill('Tighten hero hairline against live server');
    await composer.getByRole('button', { name: 'Save pin' }).click();

    await expect(page.locator('.feedback-ledger .feedback-row')).toHaveCount(1);
    await expect(page.locator('.feedback-ledger .feedback-row').first()).toContainText('Tighten hero hairline against live server');
    await expect(pairFigures.nth(1).locator('.pin-overlay')).toHaveCount(0);

    // Toggle Live server off: returns cleanly to Live capture in Swipe mode.
    await liveBtn.click();
    await expect(liveBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(modes.getByRole('button', { name: 'Swipe' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toContainText('Live capture');
    expect(await signalUses(page, '.verify-bar')).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup?.();
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Beat 5 Verify: legacy flat study without evidence renders zero verify-bar or evidence-ledger', async ({ page }) => {
  const root = rootOf('design');
  const cleanup = seedLegacyFlatStudy(root, 'flat-no-evidence');
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.setViewportSize({ width: 1680, height: 960 });
    await page.goto(urlFor('design', '#/design/flat-no-evidence'));
    await expect(page.getByRole('heading', { level: 1, name: 'flat-no-evidence' })).toBeVisible();
    await expect(page.locator('.studio-stage')).toBeVisible();
    await expect(page.locator('.verify-bar')).toHaveCount(0);
    await expect(page.locator('.evidence-ledger')).toHaveCount(0);
    await expect(page.locator('.stage-bar')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    cleanup();
  }
});
