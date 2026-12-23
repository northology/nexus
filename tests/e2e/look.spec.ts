import { expect, test, type Page } from '@playwright/test';
import type { Snapshot } from '../../core/types.ts';
import { serveSnapshot, urlFor } from './fixtures.ts';

/** A token's colour as the browser reports it, so a test never repeats a hex value. */
const colour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const seen = getComputedStyle(probe).color;
    probe.remove();
    return seen;
  }, token);

/** Every visible piece of text below 4.5:1 (3:1 when large) against what is really painted behind it. */
const faintText = (page: Page) =>
  page.evaluate(() => {
    const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    const paint = (layers: string[]) => {
      x.clearRect(0, 0, 1, 1);
      for (const c of layers) {
        x.fillStyle = c;
        x.fillRect(0, 0, 1, 1);
      }
      const lin = [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * (lin[0] ?? 0) + 0.7152 * (lin[1] ?? 0) + 0.0722 * (lin[2] ?? 0);
    };
    const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
    const found: string[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = (walk.currentNode as Text).data.trim();
      const el = walk.currentNode.parentElement;
      if (!text || !el || el.closest('svg, .visually-hidden, option, iframe, script, style, :disabled')) continue;
      if (!el.getBoundingClientRect().width || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const layers: string[] = [];
      let skip = false; // over a picture, a gradient or dimmed: what's behind isn't one colour
      for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (Number(s.opacity) < 1 || (s.backgroundImage !== 'none' && !p.matches('.tx, select'))) skip = true;
        if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') layers.unshift(s.backgroundColor);
      }
      if (skip) continue;
      const s = getComputedStyle(el);
      const [a = 0, b = 0] = [paint([ground, ...layers, s.color]), paint([ground, ...layers])].sort((p, q) => q - p);
      const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700);
      const ratio = (a + 0.05) / (b + 0.05);
      if (ratio < (large ? 3 : 4.5)) found.push(`${ratio.toFixed(2)} "${text.slice(0, 30)}" .${el.className}`);
    }
    return found;
  });

const SCREENS: [string, string, string][] = [
  ['a gate', urlFor('visual', '#/gate'), 'li.row'],
  ['the gate list', urlFor('gates', '#/gate?tab=guardrails&phase=all'), '.gate-list'],
  ['the plan board', urlFor('plan', '#/plan?mode=board'), '.bcard'],
  ['a log', urlFor('visual', '#/logs/decisions'), '.erow'],
  ['a document', urlFor('visual', '#/documents/specs'), '.md-mermaid svg'],
  ['a concept round', urlFor('concepts', '#/design/~round?round=legend-1'), '.studio-stage'],
  ['the Repo overview', urlFor('repo', '#/repo/overview'), '.repo-item'],
  ['a review', urlFor('reviews', '#/repo/overview'), '.review-banner'],
  ['Guidance: Start here', urlFor('live', '#/guidance/overview?h=gates'), '.gp-parts'],
  ['Guidance: a map', urlFor('live', '#/guidance/flow'), '.gm-mini .n'],
  ['Guidance: Commands', urlFor('live', '#/guidance/commands?h=gate-apply'), '.gp-doc pre'],
];

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('nexus.theme', t), theme);
    });

    test('all text reads at AA contrast against what is painted behind it', async ({ page }) => {
      for (const [name, url, ready] of SCREENS) {
        await page.goto('about:blank');
        await page.goto(url);
        await expect(page.locator(ready).first()).toBeAttached();
        expect(await faintText(page), name).toEqual([]);
      }
    });

    test('where you are carries the accent, never the red that means "needs you"', async ({ page }) => {
      await page.goto(urlFor('gates', '#/gate?tab=guardrails&phase=all'));
      const accent = await colour(page, '--accent');
      const current = page.locator('.gate-list button[aria-current="true"]');
      await expect(current).toHaveCSS('box-shadow', `${accent} 3px 0px 0px 0px inset`);
      expect(await page.locator('.rail a[aria-current="page"]').evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe(accent);
      expect(await page.locator('.runner button[aria-selected="true"]').evaluate((el) => getComputedStyle(el, '::after').backgroundColor)).toBe(accent);
      await expect(page.locator(`.theme button[aria-pressed="true"]`)).toHaveCSS('background-color', await colour(page, '--raise'));
    });

    test('a diagram draws its borders solid', async ({ page }) => {
      await page.goto(urlFor('repo', '#/repo/views?view=runbook'));
      const box = page.locator('.md-mermaid g.node rect').first();
      await expect(box).toHaveCSS('stroke', await colour(page, '--line'));
      await expect(page.locator('.md-mermaid [data-look="neo"]')).toHaveCount(0);
    });
  });
}

test('declining a statement strikes every line it wraps to, not only the first', async ({ page }) => {
  const long = 'Replays keep the original order within a source, and a source that fails twice in a row is set aside for a person to look at before anything else from it is sent.';
  await serveSnapshot(page, (s: Snapshot) => {
    for (const g of s.gates) {
      const items = (g.request as { items?: { text: string; quote?: string }[] }).items ?? [];
      const [first, second] = items;
      if (first && second) {
        Object.assign(first, { text: long, quote: 'Order matters.' }); // opens its quote: the statement is a button
        Object.assign(second, { text: long });
        delete second.quote;
      }
    }
  });
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto(urlFor('visual', '#/gate/pause-scope'));
  for (const i of [0, 1]) {
    const row = page.locator('li.row').nth(i);
    const text = row.locator('.tx');
    await expect(text).toHaveText(long);
    // Inline, so its background is laid along all its lines; a wrapped button or block would be struck once.
    await expect(text).toHaveCSS('display', 'inline');
    expect(await text.evaluate((el) => el.getClientRects().length)).toBeGreaterThan(1);
    await expect(text).toHaveCSS('background-size', '0% 1.5px');
    await row.getByRole('button', { name: 'Decline' }).click();
    await expect(text).toHaveCSS('background-size', '100% 1.5px');
  }
});

test('a link in an empty message carries the accent, like any other', async ({ page }) => {
  await page.goto(urlFor('empty', '#/gate'));
  const link = page.getByRole('link', { name: 'Read the Guidance' });
  const accent = await page.evaluate(() => {
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'color: var(--accent)' }));
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
  await expect(link).toHaveCSS('color', accent);
});

test('the sheet leaves a gutter of ground on a desktop, and fills a phone edge to edge', async ({ page }) => {
  await page.goto(urlFor('visual', '#/gate'));
  await expect(page.locator('li.row').first()).toBeVisible();
  const main = page.locator('.app > main');
  expect(await main.evaluate((el) => [innerWidth - el.getBoundingClientRect().right, innerHeight - el.getBoundingClientRect().bottom])).toEqual([14, 14]);
  for (const width of [768, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await main.evaluate((el) => [el.getBoundingClientRect().left, innerWidth - el.getBoundingClientRect().right]), `at ${width}`).toEqual([0, 0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `at ${width}`).toBe(0);
  }
});
