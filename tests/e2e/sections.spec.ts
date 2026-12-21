import { expect, test } from '@playwright/test';
import { urlFor } from './fixtures';

test('redirects legacy #/concepts into #/design/~round with bridged preview and unbridged Open raw URL', async ({ page }) => {
  await page.goto(urlFor('visual', '#/concepts'));
  await expect(page).toHaveURL(/#\/design\/~round$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Pick a direction for the status page' })).toBeVisible();
  const frame = page.locator('.studio-stage iframe.cframe');
  await expect(frame).toHaveAttribute('title', 'Quiet board');
  await expect(frame).toHaveAttribute('src', /nexus-bridge=1/);
  await expect(page.locator('.view iframe:not([sandbox="allow-scripts allow-same-origin"])')).toHaveCount(0);
  const raw = page.locator('.view a[target="_blank"]', { hasText: 'Open raw' });
  await expect(raw).toHaveCount(1);
  await expect(raw).toHaveAttribute('rel', 'noopener noreferrer');
  const rawHref = (await raw.getAttribute('href')) ?? '';
  expect(rawHref).toMatch(/concepts\/quiet-board\.html$/);
  expect(rawHref).not.toContain('nexus-bridge');
  const rawRes = await page.request.get(rawHref);
  expect(rawRes.status()).toBe(200);
  expect(await rawRes.text()).not.toContain('data-nexus-bridge');
});

test('the plan section says when a phase has no approved plan, and points to plans in documents', async ({ page }) => {
  await page.goto(urlFor('visual', '#/plan'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plan');
  await expect(page.getByText('No approved plan for replay yet')).toBeVisible();
  await page.getByRole('link', { name: 'Documents › Plans' }).click();
  await expect(page.getByRole('tab', { name: /Plans/ })).toHaveAttribute('aria-selected', 'true');
});
