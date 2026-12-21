import { existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, signalUses, urlFor } from './fixtures';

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
    await ledger.getByRole('button', { name: 'Copy feedback as prompt' }).click();
    await expect(ledger).toContainText('Copied prompt');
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

  // ? opens hairline ShortcutLegend dialog; Esc closes legend first without exiting mode.
  await page.keyboard.press('?');
  const legend = page.getByRole('dialog', { name: 'Design Studio keyboard shortcuts' });
  await expect(legend).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(legend).toHaveCount(0);

  // P toggles Pin mode; typing inside pin <textarea> never fires shortcuts or toggles rail; layered Esc closes draft then Pin mode.
  await page.keyboard.press('p');
  const overlay = page.locator('.pin-overlay');
  await expect(overlay).toHaveAttribute('data-mode', 'pin');
  const ovBox = await overlay.boundingBox();
  await overlay.click({ position: { x: Math.round(ovBox!.width * 0.3), y: Math.round(ovBox!.height * 0.3) } });
  const textarea = page.locator('.pin-composer textarea');
  await expect(textarea).toBeFocused();
  await textarea.type('swmltpgvcf?[');
  await expect(textarea).toHaveValue('swmltpgvcf?[');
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
