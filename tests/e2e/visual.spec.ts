import { expect, test } from '@playwright/test';
import { rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReviewState } from '../../core/types.ts';
import { buildDir, guarded, rootOf, seedLivingCanon, seedMixedMediaStudy, seedVerifyStudy, serveRepo, serveSnapshot, urlFor } from './fixtures';

const VIEWPORTS = [
  { width: 960, height: 1080 },
  { width: 1280, height: 1440 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
] as const;
const VIEWS = [
  { name: 'gate', hash: '', ready: 'li.row' },
  { name: 'logs', hash: '#/logs/decisions', ready: '.erow' },
  { name: 'documents', hash: '#/documents/specs', ready: '.md-mermaid svg' },
] as const;

for (const theme of ['light', 'dark'] as const) {
  for (const viewport of VIEWPORTS) {
    for (const view of VIEWS) {
      test(`${view.name} in ${theme} at ${viewport.width}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.addInitScript((t) => {
          try {
            localStorage.setItem('nexus.theme', t);
          } catch {
            // storage blocked: the default theme is fine for this run
          }
        }, theme);
        await page.goto(urlFor('visual', view.hash));
        await expect(page.locator(view.ready).first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${view.name}-${theme}-${viewport.width}.png`, { mask: [page.locator('[data-volatile]')] });
      });
    }
  }
}

const GUIDE = [
  { name: 'overview', hash: 'overview', ready: '.gp-parts' },
  { name: 'flow', hash: 'flow?h=a-phase-start-to-close-out', ready: '.gm-mini .n' },
  { name: 'wall', hash: 'flow?h=the-wall', ready: '.gm-mini .n' },
  { name: 'commands', hash: 'commands?h=gate-apply', ready: '.gp-doc pre' },
  { name: 'reference', hash: 'reference', ready: '.gp-doc li' },
] as const;

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 1920] as const) {
    for (const guide of GUIDE) {
      test(`guidance ${guide.name} in ${theme} at ${width}`, async ({ page }) => {
        await page.setViewportSize(VIEWPORTS.find((v) => v.width === width) ?? { width, height: 1080 });
        await page.addInitScript((t) => {
          try {
            localStorage.setItem('nexus.theme', t);
          } catch {
            // storage blocked: the default theme is fine for this run
          }
        }, theme);
        await page.goto(urlFor('visual', `#/guidance/${guide.hash}`));
        await expect(page.locator(guide.ready).first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`guidance-${guide.name}-${theme}-${width}.png`, { mask: [page.locator('[data-volatile]')] });
      });
    }
  }
}

for (const theme of ['light', 'dark'] as const) {
  test(`gate list with phases in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    // gate-notes.spec answers these gates on the shared fixture and runs first in `pnpm e2e`; put them back open so
    // the Gate rail reads the same in any order. Only files other specs create: the seeded gates keep their answers.
    for (const gate of ['notes-check', 'notes-blank', 'notes-keys']) rmSync(join(buildDir('gates'), 'gates', `${gate}.answers.json`), { force: true });
    await page.goto(urlFor('gates', '#/gate?tab=guardrails&phase=all'));
    await expect(page.getByRole('list', { name: 'Gates in this tab' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`gate-list-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
  });
}

// The Decommission tab on a finished build: the draft final report above the gate's two rows, none marked yet.
for (const theme of ['light', 'dark'] as const) {
  test(`gate-decommission in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    // decommission.spec submits this gate and removes the answers after each test; removed here too, so the gate is
    // open in any order.
    rmSync(join(buildDir('finished'), 'gates', 'decommission-relay-rebuild.answers.json'), { force: true });
    await page.goto(urlFor('finished', '#/gate/decommission-relay-rebuild'));
    await expect(page.locator('.gate-doc .md h1')).toBeVisible();
    await expect(page.locator('li.row')).toHaveCount(2);
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`gate-decommission-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
  });
}

for (const theme of ['light', 'dark'] as const) {
  for (const mode of ['list', 'board'] as const) {
    test(`plan ${mode} in ${theme} at 1280`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1440 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('plan', mode === 'board' ? '#/plan?mode=board' : '#/plan'));
      await expect(page.locator(mode === 'board' ? '.bcard' : '.prow').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`plan-${mode}-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
    });
    if (mode === 'board') {
      test(`plan board with a card open in ${theme} at 1280`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 1440 });
        await page.addInitScript((t) => {
          try {
            localStorage.setItem('nexus.theme', t);
          } catch {
            // storage blocked: the default theme is fine for this run
          }
        }, theme);
        await page.goto(urlFor('plan', '#/plan?mode=board'));
        await page.getByRole('button', { name: /^Lag per source/ }).click();
        await expect(page.locator('.board-detail')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`plan-board-open-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
      });
    }
  }
}

for (const theme of ['light', 'dark'] as const) {
  for (const view of [
    { name: 'design-round', hash: '#/design/~round?round=legend-1' },
    { name: 'design-chosen', hash: '#/design/~chosen?phase=replay&topic=status-look' },
  ] as const) {
    test(`${view.name} in ${theme} at 1280`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1440 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('concepts', view.hash));
      await expect(page.locator('.view iframe').first()).toBeVisible();
      // Every concept page in view is its own frame: wait for each to load before the shot.
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      if (view.name === 'design-round') {
        await expect(page.locator('.telemetry-strip')).toContainText('theme: data-attr');
      }
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${view.name}-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
    });
  }
}

for (const theme of ['light', 'dark'] as const) {
  for (const mode of ['side', 'swipe'] as const) {
    test(`design compare ${mode} in ${theme} at 1280`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1440 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('concepts', '#/design/~round?round=legend-1'));
      await page.getByRole('group', { name: 'Stage view mode' }).getByRole('button', { name: mode === 'side' ? 'Side by side' : 'Swipe' }).click();
      if (mode === 'swipe') {
        await expect(page.getByRole('slider', { name: 'Reveal' })).toHaveValue('50');
      }
      await expect(page.locator(mode === 'swipe' ? '.cswipe iframe' : '.cpair iframe')).toHaveCount(2);
      // Every concept page in view is its own frame: wait for each to load before the shot.
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      if (mode === 'side') {
        await expect(page.locator('.telemetry-strip')).toContainText('theme: data-attr');
      }
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`design-compare-${mode}-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
    });
  }
}

const REPO_VIEWS = [
  { name: 'repo-overview', hash: '#/repo/overview', ready: '.repo-item' },
  { name: 'repo-memory', hash: '#/repo/memory', ready: '.repo-reader .md' },
  { name: 'view-table', hash: '#/repo/views?view=traffic-load', ready: 'table.vtable' },
  { name: 'view-chart', hash: '#/repo/views?view=lag-trend', ready: '.chart-view svg path' },
  { name: 'view-gallery', hash: '#/repo/views?view=screens', ready: '.gallery img' },
  { name: 'view-markdown', hash: '#/repo/views?view=runbook', ready: '.md-mermaid > svg' },
] as const;

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 1920] as const) {
    for (const view of REPO_VIEWS) {
      test(`${view.name} in ${theme} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 1280 ? 1440 : 1080 });
        await page.addInitScript((t) => {
          try {
            localStorage.setItem('nexus.theme', t);
          } catch {
            // storage blocked: the default theme is fine for this run
          }
        }, theme);
        await page.goto(urlFor('repo', view.hash));
        await page.locator(view.ready).first().waitFor();
        // Wait for useCockpit to load the open look round so the Design TopBar pip renders deterministically.
        await expect(page.getByRole('group', { name: 'Mode' }).getByRole('button', { name: /^Design/ }).locator('.mode-pip')).toHaveCount(1);
        // Every image must be loaded and decoded before the shot (gallery image cards).
        await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0));
        await page.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined))));
        await page.evaluate(() => document.fonts.ready);
        // The repo's title and a memory file's location carry its temporary folder's name (and the user's), which change every run.
        await expect(page).toHaveScreenshot(`${view.name}-${theme}-${width}.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong'), page.locator('.repo-reader .facts dt:first-of-type + dd'), page.locator('.repo-item[data-kind="memory"] small')] });
      });
    }
  }
}

// An open review part-way through: one row kept, one set to revise with its note written, one unmarked, so the
// banner's count, the tally, a pressed and an unpressed mark, the note field and the "add note" link all show.
// Marks live in the page only, so nothing is written and the reviews fixture stays open.
for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 1920] as const) {
    test(`repo-review in ${theme} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1280 ? 1440 : 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('reviews', '#/repo/overview'));
      const list = page.locator('.repo-list');
      await list.getByRole('group', { name: 'Review: CLAUDE.md: the working agreement' }).getByRole('button', { name: 'Keep' }).click();
      await list.getByRole('group', { name: 'Review: Web rules: still needed?' }).getByRole('button', { name: 'Revise' }).click();
      await list.getByRole('textbox', { name: 'Note on: Web rules: still needed?' }).fill('Fold it into the vault rule on charts.');
      // Focus leaves the note, so no caret blinks in the shot.
      await page.locator('#repo-title').evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.locator('.repo-reader .md').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`repo-review-${theme}-${width}.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong'), page.locator('.repo-reader .facts dt:first-of-type + dd'), page.locator('.repo-item[data-kind="memory"] small')] });
    });
  }
}

// The same review once sent: the status line, no submit bar, the recorded marks dimmed and a recorded note. The
// answer is added to the reviews read rather than sent, so nothing is written and its time is fixed.
for (const theme of ['light', 'dark'] as const) {
  test(`repo-review-sent in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.route(
      /\/api\/reviews$/,
      guarded(async (route) => {
        const res = await route.fetch();
        const body = (await res.json()) as { reviews: ReviewState[]; problems: string[] };
        for (const r of body.reviews) {
          r.answers = { gate: r.request.name, submitted: '2026-10-10T16:00:00Z', marks: { 'keep-agreement': 'accepted', 'web-rules': 'revise', 'replay-caps': 'declined' }, notes: { 'web-rules': 'Fold it into the vault rule on charts.' } };
        }
        await route.fulfill({ response: res, json: body });
      }),
    );
    await page.goto(urlFor('reviews', '#/repo/overview'));
    await page.locator('.review-line .row-note').waitFor();
    await page.locator('.repo-reader .md').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`repo-review-sent-${theme}-1280.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong'), page.locator('.repo-reader .facts dt:first-of-type + dd'), page.locator('.repo-item[data-kind="memory"] small')] });
  });
}

// Subfolder instruction files under their folders: two folders, one holding two files, and a review row inside a
// folder group with its marks. No fixture repo holds subfolder files, so they are added to the repo read.
for (const theme of ['light', 'dark'] as const) {
  test(`repo-folders in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await serveRepo(page, (r) => {
      const base = r.inventory.items.find((i) => i.kind === 'instructions');
      const web = r.inventory.items.find((i) => i.kind === 'rule-file' && i.location.endsWith('web.md'));
      if (!base || !web) throw new Error('the reviews fixture lists no instruction file or no web rule file');
      // The reviewed rule file, as if it sat in a subfolder: its row keeps its marks there.
      web.folder = 'packages/web';
      const when = (folder: string) => `loads when Claude Code reads, writes or edits a file in ${folder}/`;
      r.inventory.items.push(
        { ...base, id: 'a1b2c3d4e5f6', title: 'API package', location: 'packages/api/CLAUDE.md', scope: 'on-demand', folder: 'packages/api', conditional: when('packages/api') },
        { ...base, id: 'a2b2c3d4e5f6', title: 'API package, local', location: 'packages/api/CLAUDE.local.md', scope: 'on-demand', folder: 'packages/api', conditional: when('packages/api') },
        { ...base, id: 'b1b2c3d4e5f6', title: 'Worker', location: 'services/worker/AGENTS.md', scope: 'on-demand', folder: 'services/worker', conditional: when('services/worker') },
      );
    }, 'reviews');
    await page.goto(urlFor('reviews', '#/repo/instructions'));
    await expect(page.locator('.repo-folder h3')).toHaveText(['In packages/web/', 'In packages/api/', 'In services/worker/']);
    await page.locator('.repo-reader .md').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`repo-folders-${theme}-1280.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong'), page.locator('.repo-reader .facts dt:first-of-type + dd')] });
  });
}

test('reduced motion turns transitions off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(urlFor('visual'));
  const duration = await page.locator('li.row .mark .solid').first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(duration).toBe('0s');
});

for (const theme of ['light', 'dark'] as const) {
  test(`phases in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await serveSnapshot(page, (s) => {
      s.phases = [
        { name: 'replay', description: 'Replay events from the archive, at the speed they arrived or faster.' },
        { name: 'replay-board', description: 'A board of the replayed events, grouped by source, with the lag each one shows.' },
        { name: 'archive-search', description: 'Search the archive by sender and time.' },
      ];
    });
    await page.goto(urlFor('visual', '#/phases'));
    await expect(page.locator('.phases-table tbody tr').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`phases-${theme}-1280.png`, { mask: [page.locator('[data-volatile]')] });
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`design empty in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('empty', '#/design'));
    await expect(page.locator('.empty strong')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`design-empty-${theme}-1280.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
  });

  test(`design studio with canon pane in ${theme} at 1920`, async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('design', '#/design/lag-study'));
    await expect(page.locator('.design-canon')).toBeVisible();
    await expect(page.locator('.studio-stage iframe.cframe').first()).toBeVisible();
    for (const frame of page.frames()) await frame.waitForLoadState('load');
    await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
    await expect(page.locator('.telemetry-strip')).toContainText(theme === 'dark' ? '#181818' : '#E8EEF2');
    await expect(page.locator('.telemetry-strip')).toContainText('theme: listener');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`design-studio-${theme}-1920.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
  });

  test(`design pins and feedback ledger in ${theme} at 1280`, async ({ page }) => {
    const singleDir = join(rootOf('design'), '.scratch', 'design', 'single-scroll');
    const feedbackPath = join(singleDir, 'feedback.json');
    const origTime = new Date('2026-10-10T15:00:00Z');
    try {
      writeFileSync(
        feedbackPath,
        JSON.stringify({
          version: 1,
          updated: '2026-10-10T15:31:00Z',
          pins: [
            {
              id: 'p-a1b2c3d4',
              page: 'overview.html',
              viewport: 'fit',
              theme,
              xPct: 28.5,
              yPct: 22,
              scrollY: 0,
              docH: 2280,
              kind: 'fix',
              note: 'Tighten the opening heading measure for faster scanning.',
              created: '2026-10-10T15:30:00Z',
            },
            {
              id: 'p-e5f6a7b8',
              page: 'overview.html',
              viewport: 'fit',
              theme,
              xPct: 64,
              yPct: 58.5,
              scrollY: 0,
              docH: 2280,
              kind: 'keep',
              note: 'Hairline divider weight between bands feels balanced.',
              created: '2026-10-10T15:31:00Z',
            },
          ],
        }),
      );
      utimesSync(singleDir, origTime, origTime);
      await page.setViewportSize({ width: 1280, height: 1440 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/single-scroll'));
      await expect(page.locator('.pin-overlay .pin-marker')).toHaveCount(2);
      await expect(page.locator('.feedback-ledger .feedback-row')).toHaveCount(2);
      await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
      await expect(page.locator('.telemetry-strip')).toContainText(theme === 'dark' ? '#141414' : '#F5F5F3');
      await expect(page.locator('.telemetry-strip')).toContainText('theme: listener');
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`design-pins-${theme}-1280.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
    } finally {
      rmSync(feedbackPath, { force: true });
      utimesSync(singleDir, origTime, origTime);
    }
  });

  test(`design matrix in ${theme} at 1920`, async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('design', '#/design/lag-study'));
    await page.getByRole('group', { name: 'Stage view mode' }).getByRole('button', { name: 'Matrix' }).click();
    await expect(page.locator('.matrix-grid iframe')).toHaveCount(3);
    for (const frame of page.frames()) await frame.waitForLoadState('load');
    await expect(page.frameLocator('.matrix-grid iframe').first().locator('#theme-readout')).toHaveText(theme);
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`design-matrix-${theme}-1920.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
  });

  test(`design list mode in ${theme} at 1280`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('design', '#/design/five-pages'));
    await expect(page.locator('ul.cstrip-list')).toBeVisible();
    await expect(page.locator('.studio-stage iframe.cframe').first()).toBeVisible();
    for (const frame of page.frames()) await frame.waitForLoadState('load');
    await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
    await expect(page.locator('.telemetry-strip')).toContainText(theme === 'dark' ? '#181818' : '#F0EFE9');
    await expect(page.locator('.telemetry-strip')).toContainText('theme: listener');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`design-list-${theme}-1280.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
  });

  test(`design stage worlds contact sheet in ${theme} at 1920`, async ({ page }) => {
    const cleanup = seedMixedMediaStudy(rootOf('design'), 'folio-v3');
    try {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/folio-v3'));
      await expect(page.locator('.stage-bar')).toBeVisible();
      await expect(page.locator('.contact-sheet .sheet-card')).toHaveCount(3);
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.contact-sheet img.sheet-card-img')).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      );
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`design-stage-worlds-${theme}-1920.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
    } finally {
      cleanup();
    }
  });

  test(`design stage plates and kit in ${theme} at 1920`, async ({ page }) => {
    const cleanup = seedMixedMediaStudy(rootOf('design'), 'folio-v3');
    try {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/folio-v3?beat=kit'));
      await expect(page.locator('.stage-bar')).toBeVisible();
      await expect(page.locator('.plates-tray .plate-card')).toHaveCount(2);
      await expect(page.locator('.studio-stage iframe.cframe').first()).toBeVisible();
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.plates-tray img.plate-img')).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      );
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`design-stage-kit-${theme}-1920.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
    } finally {
      cleanup();
    }
  });

  test(`design canon kit in ${theme} at 1920`, async ({ page }) => {
    const cleanup = seedLivingCanon(rootOf('design'));
    try {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/lag-study'));
      const canon = page.locator('.design-canon');
      await expect(canon).toBeVisible();
      await canon.getByRole('button', { name: 'Kit', exact: true }).click();
      await expect(page.locator('.studio-stage iframe.cframe').first()).toBeVisible();
      await expect(canon.locator('.canon-kit-stage iframe.cframe')).toBeVisible();
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
      await expect(canon.locator('.canon-kit-stage iframe.cframe').contentFrame().locator('#theme-readout')).toHaveText(theme);
      await expect(page.locator('.telemetry-strip')).toContainText(theme === 'dark' ? '#181818' : '#E8EEF2');
      await expect(page.locator('.telemetry-strip')).toContainText('theme: listener');
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`design-canon-kit-${theme}.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
    } finally {
      cleanup();
    }
  });

  test(`design canon plates in ${theme} at 1920`, async ({ page }) => {
    const cleanup = seedLivingCanon(rootOf('design'));
    try {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/lag-study'));
      const canon = page.locator('.design-canon');
      await expect(canon).toBeVisible();
      await canon.getByRole('button', { name: 'Plates', exact: true }).click();
      await expect(canon.locator('.plates-tray .plate-card')).toHaveCount(2);
      await expect(page.locator('.studio-stage iframe.cframe').first()).toBeVisible();
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      await expect(page.frameLocator('.studio-stage iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
      await expect(page.locator('.telemetry-strip')).toContainText(theme === 'dark' ? '#181818' : '#E8EEF2');
      await expect(page.locator('.telemetry-strip')).toContainText('theme: listener');
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.plates-tray img.plate-img')).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      );
      await page.evaluate(async () => {
        await Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined)));
        const tiles = Array.from(document.querySelectorAll<HTMLElement>('.plates-tray .plate-texture-tile'));
        await Promise.all(
          tiles.map((el) => {
            const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(el).backgroundImage);
            if (!m?.[1]) return Promise.resolve();
            return new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => resolve();
              img.onerror = () => resolve();
              img.src = m[1]!;
            });
          }),
        );
        await document.fonts.ready;
      });
      await expect(page).toHaveScreenshot(`design-canon-plates-${theme}.png`, { mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')] });
    } finally {
      cleanup();
    }
  });

  test(`design verify ledger in ${theme} at 1920`, async ({ page }) => {
    const { cleanup } = seedVerifyStudy(rootOf('design'), 'verify-v3');
    try {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('nexus.theme', t);
        } catch {
          // storage blocked: the default theme is fine for this run
        }
      }, theme);
      await page.goto(urlFor('design', '#/design/verify-v3'));
      await expect(page.locator('.stage-bar')).toBeVisible();
      await expect(page.locator('.verify-bar')).toBeVisible();
      await expect(page.locator('.cswipe')).toBeVisible();
      await expect(page.locator('.evidence-ledger')).toBeVisible();
      for (const frame of page.frames()) await frame.waitForLoadState('load');
      await expect(page.frameLocator('.cswipe iframe.cframe').first().locator('#theme-readout')).toHaveText(theme);
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.cswipe img.cswipe-img')).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      );
      await page.evaluate(() => document.fonts.ready);
      await page.locator('main').evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(page).toHaveScreenshot(`design-verify-ledger-${theme}.png`, {
        mask: [page.locator('[data-volatile]'), page.locator('.build-name strong')],
      });
    } finally {
      cleanup();
    }
  });

  test(`gate mobile in ${theme} at 375`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('visual'));
    await expect(page.locator('li.row').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`gate-${theme}-375.png`, { mask: [page.locator('[data-volatile]')] });
  });

  test(`repo mobile in ${theme} at 375`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('nexus.theme', t);
      } catch {
        // storage blocked: the default theme is fine for this run
      }
    }, theme);
    await page.goto(urlFor('repo', '#/repo/overview'));
    await expect(page.locator('.repo-item').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`repo-overview-${theme}-375.png`, {
      mask: [page.locator('[data-volatile]'), page.locator('.build-name strong'), page.locator('.repo-reader .facts dt:first-of-type + dd'), page.locator('.repo-item[data-kind="memory"] small')],
    });
  });
}
