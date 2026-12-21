import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, urlFor } from './fixtures';

test('Repo Change Queue stages Revise and + Suggest and saves to active build .build/relay-rebuild/change-queue.json', async ({ page }) => {
  const root = rootOf('repo');
  const queueFile = join(root, '.build', 'relay-rebuild', 'change-queue.json');
  rmSync(queueFile, { force: true });

  await page.goto(urlFor('repo', '#/repo/rules'));
  // Click Revise in RepoReader header and stage a direction.
  const reader = page.locator('.repo-reader');
  await expect(reader).toBeVisible();
  await reader.getByRole('button', { name: 'Revise', exact: true }).click();
  const noteBox = reader.locator('.queue-inline-form textarea');
  await expect(noteBox).toBeFocused();
  await noteBox.fill('Tighten wording for multi-harness rules.');
  await reader.getByRole('button', { name: 'Stage revise' }).click();

  // Stage a new suggestion via + Suggest in ViewBar.
  await page.getByRole('button', { name: '+ Suggest' }).click();
  await page.locator('.queue-suggest-form input[type="text"]').fill('Keep bundles tiny');
  await page.locator('.queue-suggest-form textarea').fill('Document a 500 KB bundle ceiling.');
  await page.getByRole('button', { name: 'Stage suggestion' }).click();

  const bar = page.getByRole('region', { name: 'Repo change queue' });
  await expect(bar).toContainText('2 changes queued');
  await bar.getByRole('button', { name: 'Save queue' }).click();
  await expect(bar).toContainText('saved · .build/relay-rebuild/change-queue.json');

  expect(existsSync(queueFile)).toBe(true);
  const saved = JSON.parse(readFileSync(queueFile, 'utf8')) as { items: Array<{ action: string; title: string; note: string }> };
  expect(saved.items).toHaveLength(2);
  expect(saved.items.map((i) => i.action)).toEqual(['revise', 'suggest']);

  // Clear queue requires two-step confirmation when items are saved.
  await bar.getByRole('button', { name: 'Clear' }).click();
  await expect(bar.getByRole('button', { name: 'Confirm clear' })).toBeVisible();
  await bar.getByRole('button', { name: 'Confirm clear' }).click();
  await expect(bar).toHaveCount(0);
  rmSync(queueFile, { force: true });
});

test('Repo Change Queue saves to idle .nexus/change-queue.json when no build is active', async ({ page }) => {
  const root = rootOf('empty');
  const queueFile = join(root, '.nexus', 'change-queue.json');
  rmSync(queueFile, { force: true });

  try {
    await page.goto(urlFor('empty', '#/repo/rules'));
    await page.getByRole('button', { name: '+ Suggest' }).click();
    await page.locator('.queue-suggest-form input[type="text"]').fill('Seed a baseline rule');
    await page.locator('.queue-suggest-form textarea').fill('Capture release freeze.');
    await page.getByRole('button', { name: 'Stage suggestion' }).click();

    const bar = page.getByRole('region', { name: 'Repo change queue' });
    await bar.getByRole('button', { name: 'Save queue' }).click();
    await expect(bar).toContainText('saved · .nexus/change-queue.json');
    expect(existsSync(queueFile)).toBe(true);
    await bar.getByRole('button', { name: 'Clear' }).click();
    await bar.getByRole('button', { name: 'Confirm clear' }).click();
    await expect(bar).toHaveCount(0);
  } finally {
    rmSync(queueFile, { force: true });
  }
});

test('Repo Change Queue suppresses triggers on rows targeted by an open review gate', async ({ page }) => {
  await page.goto(urlFor('reviews', '#/repo/overview'));
  await expect(page.getByRole('region', { name: 'Tidy the standing instructions' })).toBeVisible();
  // The reviewed memory item has ReviewMarks, NOT queue Revise/Remove buttons.
  const reviewedRow = page.locator('.repo-list li.reviewed').first();
  await expect(reviewedRow.locator('.qrow-acts')).toHaveCount(0);
});
