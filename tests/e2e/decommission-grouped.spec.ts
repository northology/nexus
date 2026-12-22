import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { rootOf, urlFor } from './fixtures';

test('grouped Decommission gate shows Jump to marks, ruled sections, click-only closure safety, and submits cleanly', async ({ page }) => {
  const root = rootOf('gates');
  const buildDir = join(root, '.build', 'relay-rebuild');
  const gateName = 'decommission-grouped-test';
  const gateFile = join(buildDir, 'gates', `${gateName}.json`);
  const ansFile = join(buildDir, 'gates', `${gateName}.answers.json`);
  const reportFile = join(buildDir, 'documents', 'reports', 'grouped-report.md');
  mkdirSync(join(buildDir, 'documents', 'reports'), { recursive: true });
  writeFileSync(reportFile, '# Final Report\n\nSummary of grouped decommission changes.\n');
  writeFileSync(
    gateFile,
    JSON.stringify({
      name: gateName,
      step: 'decommission',
      type: 'mark-list',
      title: 'Decommission relay-rebuild',
      why: 'Review guardrails, retirements, earlier-build closures, and queued repo changes.',
      opened: '2026-12-20T12:00:00Z',
      document: 'documents/reports/grouped-report.md',
      items: [
        { name: 'promote-rule-one', text: 'Promote explicit staging', group: 'guardrail' },
        { name: 'retire-rule-old', text: 'Retire legacy rule', group: 'retire-guardrail', refBuild: 'earlier-build' },
        { name: 'close-old-issue', text: 'Close resolved issue', group: 'close-issue', refBuild: 'earlier-build' },
        { name: 'supersede-old-dec', text: 'Supersede old decision', group: 'supersede-decision', refBuild: 'earlier-build' },
        { name: 'apply-queue-item', text: 'Apply queued wording fix', group: 'repo-change' },
      ],
    }),
  );
  rmSync(ansFile, { force: true });

  try {
    await page.goto(urlFor('gates', `#/gate/${gateName}`));
    await expect(page.getByRole('button', { name: /Jump to marks/ })).toBeVisible();

    // All 5 ruled sections appear with worded buttons.
    for (const heading of [
      'Guardrails to promote',
      'Existing rules to retire',
      'Earlier-build issues to close',
      'Earlier-build decisions to supersede',
      'Queued repo changes',
    ]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }

    // Bare A/D/X/K shortcuts MUST NOT mark closure/retire groups, and J/K navigates cleanly across groups.
    const retireRow = page.locator('li.row[data-group="retire-guardrail"]');
    await retireRow.focus();
    for (const k of ['a', 'd', 'x', 'k']) {
      await page.keyboard.press(k);
    }
    await expect(retireRow).toHaveAttribute('data-state', 'unmarked');

    const closeRow = page.locator('li.row[data-group="close-issue"]');
    await closeRow.focus();
    await page.keyboard.press('a');
    await page.keyboard.press('d');
    await expect(closeRow).toHaveAttribute('data-state', 'unmarked');

    // Pressing R opens & focuses the note box; typing A inside the textarea does not mark anything.
    await page.keyboard.press('r');
    const noteBox = closeRow.locator('textarea.row-note-field');
    await expect(noteBox).toBeFocused();
    await noteBox.fill('Confirm commit hash before closing');
    await expect(closeRow).toHaveAttribute('data-state', 'revise');

    // Mark remaining rows by click with worded labels and submit.
    await page.locator('li.row[data-group="guardrail"]').getByRole('button', { name: 'Promote', exact: true }).click();
    await retireRow.getByRole('button', { name: 'Retire', exact: true }).click();
    await page.locator('li.row[data-group="supersede-decision"]').getByRole('button', { name: 'Supersede', exact: true }).click();
    await page.locator('li.row[data-group="repo-change"]').getByRole('button', { name: 'Apply', exact: true }).click();

    await page.getByRole('button', { name: 'Submit marks' }).click();
    await expect(page.locator('.outcome')).toBeVisible();
    expect(existsSync(ansFile)).toBe(true);
    const saved = JSON.parse(readFileSync(ansFile, 'utf8')) as { marks: Record<string, string>; notes?: Record<string, string> };
    expect(saved.marks).toEqual({
      'promote-rule-one': 'accepted',
      'retire-rule-old': 'accepted',
      'close-old-issue': 'revise',
      'supersede-old-dec': 'accepted',
      'apply-queue-item': 'accepted',
    });
    expect(saved.notes?.['close-old-issue']).toBe('Confirm commit hash before closing');

    // Portrait mobile (375x812) has zero horizontal overflow on grouped decommission gates.
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  } finally {
    rmSync(gateFile, { force: true });
    rmSync(ansFile, { force: true });
    rmSync(reportFile, { force: true });
  }
});

test('decommission gate splits bucketed guardrails into recommended for retention and build-scoped point-in-time slots', async ({ page }) => {
  const root = rootOf('gates');
  const buildDir = join(root, '.build', 'relay-rebuild');
  const gateName = 'decommission-bucketed-test';
  const gateFile = join(buildDir, 'gates', `${gateName}.json`);
  const ansFile = join(buildDir, 'gates', `${gateName}.answers.json`);
  const reportFile = join(buildDir, 'documents', 'reports', 'bucketed-report.md');
  mkdirSync(join(buildDir, 'documents', 'reports'), { recursive: true });
  writeFileSync(reportFile, '# Final Report\n\nBucketed guardrails report.\n');
  writeFileSync(
    gateFile,
    JSON.stringify({
      name: gateName,
      step: 'decommission',
      type: 'mark-list',
      title: 'Decommission relay-rebuild',
      why: 'Review lasting invariants separately from point-in-time build guards.',
      opened: '2026-12-22T12:00:00Z',
      document: 'documents/reports/bucketed-report.md',
      items: [
        { name: 'temp-phase-guard', text: 'Do not touch billing module during phase 2', group: 'guardrail', bucket: 'point-in-time' },
        { name: 'permanent-invariant', text: 'All write endpoints enforce CSRF tokens', group: 'guardrail', bucket: 'retain' },
      ],
    }),
  );
  rmSync(ansFile, { force: true });

  try {
    await page.goto(urlFor('gates', `#/gate/${gateName}`));
    const retainSection = page.locator('section.gate-group[data-bucket="retain"]');
    const pitSection = page.locator('section.gate-group[data-bucket="point-in-time"]');
    await expect(retainSection.getByRole('heading', { name: /Guardrails — recommended for retention/ })).toBeVisible();
    await expect(pitSection.getByRole('heading', { name: /Guardrails — build-scoped \/ point-in-time/ })).toBeVisible();
    await expect(retainSection.locator('.gate-group-hint')).toBeVisible();
    await expect(pitSection.locator('.gate-group-hint')).toBeVisible();

    await retainSection.getByRole('button', { name: 'Promote', exact: true }).click();
    await pitSection.getByRole('button', { name: 'Leave', exact: true }).click();
    await page.getByRole('button', { name: 'Submit marks' }).click();
    await expect(page.locator('.outcome')).toBeVisible();

    const saved = JSON.parse(readFileSync(ansFile, 'utf8')) as { marks: Record<string, string> };
    expect(saved.marks).toEqual({
      'permanent-invariant': 'accepted',
      'temp-phase-guard': 'declined',
    });
  } finally {
    rmSync(gateFile, { force: true });
    rmSync(ansFile, { force: true });
    rmSync(reportFile, { force: true });
  }
});
