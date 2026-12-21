import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, urlFor } from './fixtures';

test('Design Studio: Track B metadata, multi-file Side-by-Side/Swipe + Swap A/B, scaled Viewport+Swipe alignment, postMessage theme sync, Canon split pane, live SSE, and 375px mobile', async ({ page }) => {
  const root = rootOf('design');
  const liveFile = join(root, '.scratch', 'design', 'lag-study', 'bars.html');

  try {
    // 1. >=1600px: docked right-hand Canon split pane + validated flat hex swatches + stripped frontmatter.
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
    await expect(canon.locator('.canon-md')).toContainText('Design Canon');
    await expect(canon.locator('.canon-md')).not.toContainText('colors:');
    await expect(canon.locator('.canon-swatch')).toHaveCount(3);
    await expect(canon.locator('.canon-swatches')).toContainText('#F5F5F3');
    await expect(canon.locator('.canon-swatches')).toContainText('#11111122');
    await expect(canon.locator('.canon-swatches')).not.toContainText('#12345');

    // Switch Canon tab to PRODUCT.md (no swatches).
    await canon.getByRole('button', { name: 'PRODUCT.md' }).click();
    await expect(canon.locator('.canon-md')).toContainText('Product Canon');
    await expect(canon.locator('.canon-swatches')).toHaveCount(0);

    // 2. Open raw link + single-port opaque-origin CSP check.
    const rawLink = page.locator('.design-stage a', { hasText: 'Open raw' });
    await expect(rawLink).toHaveAttribute('target', '_blank');
    await expect(rawLink).toHaveAttribute('rel', 'noopener noreferrer');
    const sameOriginRes = await page.request.get(urlFor('design', 'api/design/lag-study/slope.html'));
    expect(sameOriginRes.status()).toBe(200);
    expect(sameOriginRes.headers()['content-security-policy']).toBe('sandbox allow-scripts allow-popups allow-forms');
    expect(sameOriginRes.headers()['content-security-policy']).not.toContain('allow-same-origin');

    // 3. postMessage Light/Dark theme sync inside iframe.
    const frame = page.frameLocator('.design-stage iframe').first();
    await expect(frame.locator('#theme-readout')).toHaveText('light');
    const shellTheme = page.getByRole('group', { name: 'Theme', exact: true });
    await shellTheme.getByRole('button', { name: 'Dark' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('dark');
    await shellTheme.getByRole('button', { name: 'Light' }).click();
    await expect(frame.locator('#theme-readout')).toHaveText('light');
    // Study-local theme switch overrides the study iframe without changing the cockpit shell.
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
    // C1 regression: Swipe in default Fit mode must have real 16:10 height (never 0px).
    const fitSwipeBox = await page.locator('.cswipe').boundingBox();
    expect(fitSwipeBox && fitSwipeBox.height > 200).toBe(true);
    // C2 regression: Full view + Swipe in Fit mode must stretch cleanly (never 0px).
    await page.getByRole('button', { name: 'Full view' }).click();
    const fullSwipeBox = await page.locator('.cswipe').boundingBox();
    expect(fullSwipeBox && fullSwipeBox.height > 300).toBe(true);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Swap A/B' }).click();
    await expect(page.locator('.cswipe-label[data-edge="start"]')).toHaveText('Slope chart');
    await expect(page.locator('.cswipe-label[data-edge="end"]')).toHaveText('Dot plot');

    // Activate 1440 preset inside Swipe mode and verify pixel-exact scaled box & zero phantom gap.
    await page.getByRole('group', { name: 'Viewport width' }).getByRole('button', { name: '1440' }).click();
    const swipe = page.locator('.cswipe[data-scaled="true"]');
    await expect(swipe).toBeVisible();
    const [wrapBox, swipeBox, revealBox] = await Promise.all([
      page.locator('.design-stage .vstage-wrap').boundingBox(),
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
    await expect(page.locator('.design-bar select option', { hasText: 'bars.html' })).toHaveCount(1, { timeout: 6000 });

    // 6. Portrait phone (375x812): zero horizontal overflow.
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  } finally {
    rmSync(liveFile, { force: true });
  }
});
