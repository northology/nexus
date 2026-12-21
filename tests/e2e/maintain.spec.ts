import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, urlFor } from './fixtures';

test('type: maintain gate shows inactive Repo pip, grouped lens panel, suppresses targeted queue buttons, and submits permit-free', async ({ page }) => {
  const root = rootOf('repo');
  const reviewsDir = join(root, '.nexus', 'reviews');
  const name = 'maintain-e2e-sweep';
  const reqFile = join(reviewsDir, `${name}.json`);
  const ansFile = join(reviewsDir, `${name}.answers.json`);
  const idxFile = join(reviewsDir, 'index.json');
  const prevIdx = existsSync(idxFile) ? readFileSync(idxFile, 'utf8') : null;

  mkdirSync(reviewsDir, { recursive: true });
  writeFileSync(
    reqFile,
    JSON.stringify({
      name,
      type: 'maintain',
      title: 'Repository maintenance sweep',
      why: 'Approve, revise, or skip each proposed maintenance action.',
      opened: '2026-12-20T12:00:00Z',
      items: [
        {
          name: 'close-stale-issue',
          text: 'Close stale issue already resolved in code',
          lens: 'issues',
          action: 'close-issue',
          target: 'docs/governance/issues/slow-hook.md',
          evidence: 'commit deadbeef',
        },
        {
          name: 'add-worker-note',
          text: 'Add system note for scripts/worker.ts',
          lens: 'graph',
          action: 'add-note',
          target: 'docs/dev/systems/worker.md',
          evidence: 'scripts/worker.ts:1',
        },
      ],
    }),
  );
  rmSync(ansFile, { force: true });
  writeFileSync(idxFile, JSON.stringify({ [name]: { opened: '2026-12-20T12:00:00Z', read: null } }));

  try {
    // From Build space, the inactive Repo mode button shows the Signal-Red pip (never on active ink tab).
    await page.goto(urlFor('repo', '#/gate'));
    const repoBtn = page.locator('.mode button', { hasText: 'Repo' });
    await expect(repoBtn.locator('.mode-pip')).toBeVisible();

    // Switch to Repo: active ink Repo button hides the pip, and MaintainPanel renders grouped lenses.
    await repoBtn.click();
    await expect(repoBtn.locator('.mode-pip')).toHaveCount(0);
    const panel = page.locator('.maintain-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Issues' })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Graph & notes' })).toBeVisible();
    await expect(panel).toContainText('evidence: commit deadbeef');
    // I3 regression: standard ReviewSubmitBar must NOT render alongside MaintainPanel.
    await expect(page.locator('.repo-review-foot')).toHaveCount(0);

    // Targeted item (slow-hook.md) has ad-hoc Repo Change Queue triggers suppressed while maintain gate is open.
    await page.goto(urlFor('repo', '#/repo/issues'));
    const targetedRow = page.locator('.repo-list li', { hasText: 'slow-hook.md' });
    await expect(targetedRow).toHaveCount(1);
    await expect(targetedRow.locator('.qrow-acts')).toHaveCount(0);

    // Portrait phone (375x812) has zero horizontal overflow on MaintainPanel.
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1280, height: 900 });

    // Mark rows with Revise (verifying styled note textarea opens) and Skip, then Approve and submit.
    const rows = panel.locator('.maintain-row');
    await rows.nth(0).getByRole('button', { name: 'Revise' }).click();
    await expect(rows.nth(0).locator('textarea.row-note-field')).toBeVisible();
    await rows.nth(0).getByRole('button', { name: 'Approve' }).click();
    await rows.nth(1).getByRole('button', { name: 'Skip' }).click();
    await panel.getByRole('button', { name: 'Submit maintenance' }).click();

    await expect(panel).toContainText('permit-free');
    expect(existsSync(ansFile)).toBe(true);
    const saved = JSON.parse(readFileSync(ansFile, 'utf8')) as { marks: Record<string, string>; targets?: unknown };
    expect(saved.marks).toEqual({ 'close-stale-issue': 'accepted', 'add-worker-note': 'declined' });
    // Permit-free: server stamps zero targets.
    expect(saved.targets).toBeUndefined();
  } finally {
    rmSync(reqFile, { force: true });
    rmSync(ansFile, { force: true });
    if (prevIdx !== null) writeFileSync(idxFile, prevIdx);
    else rmSync(idxFile, { force: true });
  }
});
