import { expect, test, type Page } from '@playwright/test';
import { signalUses, urlFor } from './fixtures';

const rail = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const canvas = (page: Page) => page.locator('.gm-canvas');
const panel = (page: Page) => page.getByRole('complementary', { name: 'Selected step' });
const drawn = (page: Page) => expect(page.locator('.gm-canvas > svg')).toBeVisible();
/** What the canvas shows, in the drawing's own units: x, y, width, height. */
const view = (page: Page) => page.locator('.gm-canvas > svg').evaluate((el) => (el.getAttribute('viewBox') ?? '').split(' ').map(Number) as [number, number, number, number]);
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });

const MAPS = [
  ['How the parts talk', 'how-the-parts-talk', 10],
  ['A phase, start to close-out', 'a-phase-start-to-close-out', 13],
  ["A gate's round trip", 'a-gates-round-trip', 8],
  ['Concept rounds', 'concept-rounds', 6],
  ['The wall', 'the-wall', 10],
  ['Picking a phase back up', 'picking-a-phase-back-up', 11],
] as const;

test('Guidance is last in the rail and opens on Start here, with four tabs', async ({ page }) => {
  await page.goto(urlFor('live', '#/gate'));
  const links = rail(page).getByRole('link');
  await expect(links.last()).toHaveText(/Guidance/);
  await links.last().click();
  await expect(page).toHaveURL(/#\/guidance$/);
  await expect(page.getByRole('tab')).toHaveText([/Start here/, /How it works/, /Commands/, /Reference/]);
  await expect(tab(page, 'Start here')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { level: 2, name: 'What nexus is' })).toBeVisible();
  await tab(page, 'How it works').click();
  await expect(page).toHaveURL(/#\/guidance\/flow$/);
  await expect(page.getByRole('region', { name: 'Map: How the parts talk' })).toBeVisible();
});

test('a map is drawn the same way every time', async ({ page }) => {
  const shapes = [];
  for (let i = 0; i < 2; i++) {
    await page.goto('about:blank');
    await page.goto(urlFor('live', '#/guidance/flow?h=a-phase-start-to-close-out'));
    await drawn(page);
    shapes.push(await page.locator('.gm-canvas .node path').evaluateAll((paths) => paths.map((p) => p.getAttribute('d'))));
  }
  expect(shapes[0]?.length).toBeGreaterThan(0);
  expect(shapes[1]).toEqual(shapes[0]);
});

test('opens with no build in the checkout, from the empty message', async ({ page }) => {
  await page.goto(urlFor('empty', '#/gate'));
  await expect(rail(page).getByRole('link')).toHaveText([/Build/, /Guidance/]);
  await page.getByRole('link', { name: 'Read the Guidance' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'What nexus is' })).toBeVisible();
  await expect(rail(page).getByRole('link', { name: /Guidance/ })).toHaveAttribute('aria-current', 'page');
});

test('opens when the server is unreachable, maps included', async ({ page }) => {
  await page.route('**/api/**', (r) => r.abort());
  await page.goto(urlFor('live', '#/guidance/flow?h=the-wall'));
  await drawn(page);
  await expect(panel(page)).toContainText('Before each of the agent’s writes'.replace('’', "'"));
  await expect(rail(page).getByRole('link')).toHaveText([/Build/, /Guidance/]);
});

test('the guide stays put when the build becomes ready under it', async ({ page }) => {
  await page.route('**/api/**', (r) => r.abort());
  await page.goto(urlFor('live', '#/guidance/flow'));
  await drawn(page);
  await page.locator('.guide').evaluate((el) => el.setAttribute('data-kept', 'yes'));
  await page.unroute('**/api/**');
  await expect(rail(page).getByRole('link')).toHaveCount(6, { timeout: 15_000 });
  await expect(page.locator('.guide[data-kept="yes"]')).toHaveCount(1);
});

test('the rail leads back to the build picker from the Guidance', async ({ page }) => {
  await page.goto(urlFor('two', '#/guidance'));
  await expect(page.getByRole('heading', { level: 2, name: 'What nexus is' })).toBeVisible();
  await rail(page).getByRole('link', { name: /Builds/ }).click();
  await expect(page.getByText('This checkout has 2 builds')).toBeVisible();
});

test.describe('Start here', () => {
  test('walks a first build in four steps, each leading to its map or command', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance'));
    await expect(page.locator('.gp-start .md > ol > li')).toHaveCount(4);
    await page.getByRole('link', { name: 'Follow one gate there and back' }).click();
    await expect(page).toHaveURL(/#\/guidance\/flow\?h=a-gates-round-trip$/);
    await expect(page.getByRole('region', { name: "Map: A gate's round trip" })).toBeVisible();
    await page.goBack();
    await page.getByRole('link', { name: 'What decommission moves' }).click();
    await expect(page.getByRole('heading', { level: 2, name: '/nexus:decommission' })).toBeVisible();
  });

  test('keeps the parts closed to a line each, and an address opens one', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance/overview?h=the-parts'));
    await expect(page.getByRole('heading', { level: 2, name: 'The parts' })).toBeInViewport();
    await expect(page.locator('.gp-parts details[open]')).toHaveCount(0);
    await page.locator('summary', { hasText: 'Gates' }).first().click();
    await expect(page.locator('#gates')).toContainText('There are five kinds');
    await page.goto(urlFor('live', '#/guidance/overview?h=the-logs'));
    await expect(page.locator('#the-logs')).toHaveAttribute('open', '');
    await expect(page.locator('#the-logs')).toBeInViewport();
  });

  test('once the reader scrolls, a late change leaves them where they are instead of going back to the linked heading', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(urlFor('live', '#/guidance/overview?h=the-parts'));
    const heading = page.getByRole('heading', { level: 2, name: 'The parts' });
    await expect(heading).toBeInViewport();
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, -3000);
    await expect(heading).not.toBeInViewport();
    await page.locator('.gp-start > div').evaluate((el) => {
      (el as HTMLElement).style.maxWidth = '420px';
    });
    // Two frames: the resize lays out, then the size observer runs.
    await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    await expect(heading).not.toBeInViewport();
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`draws every map, with its steps read back, no label cut off and nothing in red, in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('nexus.theme', t), theme);
    for (const [title, id, count] of MAPS) {
      await page.goto(urlFor('live', `#/guidance/flow?h=${id}`));
      await expect(page.getByRole('region', { name: `Map: ${title}` })).toBeVisible();
      await drawn(page);
      await expect(page.locator('.md-mermaid-error')).toHaveCount(0);
      await expect(page.locator('.gm-mini .n'), title).toHaveCount(count);
      await expect(page.locator('.gm-list a[aria-current]')).toContainText(`${count} ${id === 'a-gates-round-trip' ? 'messages' : 'steps'}`);
      const clipped = await page.locator('.gm-canvas .node foreignObject').evaluateAll((objects) =>
        objects.filter((o) => (o.firstElementChild?.getBoundingClientRect().height ?? 0) - o.getBoundingClientRect().height > 1).map((o) => o.textContent),
      );
      expect(clipped, title).toEqual([]);
      expect(await signalUses(page, '.guide'), title).toEqual([]);
    }
  });

  test(`no line runs through a stage's title, in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('nexus.theme', t), theme);
    await page.goto(urlFor('live', '#/guidance/flow?h=a-phase-start-to-close-out'));
    await drawn(page);
    await page.evaluate(() => document.fonts.ready);
    const found = await page.locator('.gm-canvas > svg').evaluate((svg) => {
      const titles = Array.from(svg.querySelectorAll('.cluster-label')).map((label) => {
        const r = (label.querySelector('foreignObject > div, text') ?? label).getBoundingClientRect();
        return { text: (label.textContent ?? '').trim(), left: r.left + 1, right: r.right - 1, top: r.top + 1, bottom: r.bottom - 1 };
      });
      const hits: string[] = [];
      for (const edge of Array.from(svg.querySelectorAll<SVGPathElement>('path.flowchart-link'))) {
        const m = edge.getScreenCTM();
        if (!m) continue;
        for (let at = 0; at <= edge.getTotalLength(); at += 1) {
          const p = edge.getPointAtLength(at).matrixTransform(m);
          for (const t of titles) if (p.x > t.left && p.x < t.right && p.y > t.top && p.y < t.bottom) hits.push(`${t.text}: ${edge.getAttribute('data-id')}`);
        }
      }
      return { titles: titles.map((t) => t.text), hits };
    });
    expect(found).toEqual({ titles: expect.arrayContaining(['Planning', 'Plan', 'Build', 'Close-out']), hits: [] });
  });
}

test.describe('moving around a map', () => {
  test.beforeEach(async ({ page }) => {
    await calm(page);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(urlFor('live', '#/guidance/flow?h=the-wall'));
    await drawn(page);
  });

  test('a long map opens at reading size on its first step', async ({ page }) => {
    await expect(page.locator('.gm-zoom output')).toHaveText('115%');
    await expect(panel(page).locator('.step')).toHaveText('The agent writes a file or runs a shell command');
    await expect(page.locator('.gm-canvas .step-on')).toBeInViewport();
  });

  test('drag and scroll move it, Ctrl and scroll zoom around the pointer, and the page behind never moves', async ({ page }) => {
    const start = await view(page);
    await canvas(page).hover();
    await page.mouse.wheel(40, 200);
    await expect.poll(async () => (await view(page))[1]).toBeCloseTo(start[1] + 200 / 1.15, 0);
    const box = (await canvas(page).boundingBox())!;
    await page.mouse.move(box.x + 400, box.y + 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 300, box.y + 250, { steps: 4 });
    await page.mouse.up();
    const dragged = await view(page);
    expect(dragged[0]).toBeCloseTo(start[0] + 140 / 1.15, 0);
    // The point under the pointer stays put while the scale changes.
    const at = { x: 200, y: 150 };
    await page.mouse.move(box.x + at.x, box.y + at.y);
    const under = (v: number[]) => (v[0] ?? 0) + (at.x / box.width) * (v[2] ?? 0);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -200);
    await page.keyboard.up('Control');
    const zoomed = await view(page);
    expect(zoomed[2]).toBeLessThan(dragged[2]);
    expect(under(zoomed)).toBeCloseTo(under(dragged), 0);
    expect(await page.locator('#main').evaluate((m) => [m.scrollTop, m.scrollHeight - m.clientHeight])).toEqual([0, 0]);
  });

  test('the keyboard moves, zooms and fits it, and so do the buttons', async ({ page }) => {
    const start = await view(page);
    await canvas(page).focus();
    await page.keyboard.press('ArrowDown');
    expect((await view(page))[1]).toBeCloseTo(start[1] + 60 / 1.15, 0);
    await page.keyboard.press('+');
    await expect(page.locator('.gm-zoom output')).toHaveText('144%');
    await expect(page.locator('.gm-mini')).toBeVisible();
    await page.keyboard.press('0');
    // The whole map shows, so the small one has nothing to add.
    await expect(page.locator('.gm-mini')).toBeHidden();
    await page.getByRole('button', { name: 'Selected step' }).click();
    await expect(page.locator('.gm-zoom output')).toHaveText('115%');
    await page.getByRole('button', { name: 'Zoom out' }).click();
    await expect(page.locator('.gm-zoom output')).toHaveText('92%');
  });

  test('the panel says where a step comes from and goes to, and following it moves the map along', async ({ page }) => {
    await panel(page).getByRole('button', { name: /Is there a \.build/ }).click();
    await expect(panel(page).locator('.step')).toHaveText('Is there a .build folder near this work?');
    await expect(panel(page).locator('.who')).toHaveText('A check: the answer picks the path');
    await expect(panel(page).getByRole('button')).toHaveText([/The agent writes a file/, /Allowed.*no, and it isn't a shell command/, /Does the guard run\?.*yes, or a shell command/]);
    // Walk to the far end without touching the map: each step comes into view and its own links light up.
    for (const next of [/Does the guard run/, /Does it touch a protected file/, /Is it a standing rule/, /Is there a permit/, /Refused, naming the file/]) {
      await panel(page).getByRole('button', { name: next }).click();
      await expect(page.locator('.gm-canvas .step-on')).toBeInViewport({ ratio: 1 });
    }
    await expect(panel(page)).toContainText('Nothing: the chain ends here');
    await expect(page.locator('.gm-canvas .flowchart-link.link-on')).toHaveCount(2);
  });

  test('from the keyboard, following a link moves the focus on to the new step, so the next link is one Tab away', async ({ page }) => {
    await panel(page).getByRole('button', { name: /Is there a \.build/ }).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).locator('.step')).toBeFocused();
    await expect(panel(page).locator('.step')).toHaveText(/^Is there a \.build/);
    await page.keyboard.press('Tab');
    await expect(panel(page).getByRole('button').first()).toBeFocused();
  });

  test('after Fit map, a press on any step chooses it without moving the map', async ({ page }) => {
    await page.getByRole('button', { name: 'Fit map' }).click();
    const whole = await view(page);
    for (const name of ['The agent writes', 'Allowed', 'Refused']) {
      await page.locator('.gm-canvas .node', { hasText: name }).first().click();
      await expect(panel(page).locator('.step')).toHaveText(new RegExp(`^${name}`));
      expect(await view(page), name).toEqual(whole);
    }
  });

  test("it can't be scrolled away, and its hint leaves once it has been moved", async ({ page }) => {
    await expect(page.locator('.gm-tip')).toBeVisible();
    await canvas(page).hover();
    for (let i = 0; i < 12; i++) await page.mouse.wheel(3000, 3000);
    await expect(page.locator('.gm-tip')).toBeHidden();
    await expect(page.locator('.gm-canvas .nodes')).toBeInViewport();
    expect(Number(await page.locator('.gm-mini .v').getAttribute('width'))).toBeGreaterThan(0);
  });

  test('the small map never covers the controls, however narrow the map', async ({ page }) => {
    for (const width of [1920, 1280, 1000, 800]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator('.gm-mini')).toBeVisible();
      const [small, controls] = [(await page.locator('.gm-mini').boundingBox())!, (await page.locator('.gm-zoom').boundingBox())!];
      expect(small.x >= controls.x + controls.width || small.y + small.height <= controls.y, `at ${width}`).toBe(true);
    }
  });

  test('an arrow with a head at each end goes both ways in the panel', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance/flow?h=how-the-parts-talk'));
    await drawn(page);
    await page.locator('.gm-canvas .node', { hasText: '.build folder' }).click();
    await expect(panel(page).locator('section', { hasText: 'Goes to' }).getByRole('button')).toHaveText(['nexus server', 'nexus CLI']);
    await panel(page).locator('section', { hasText: 'Goes to' }).getByRole('button', { name: 'nexus server' }).click();
    await expect(panel(page).locator('section', { hasText: 'Goes to' })).toContainText('Cockpit');
  });

  test('a press on a step chooses it; a drag that starts on one does not', async ({ page }) => {
    const guard = page.locator('.gm-canvas .node', { hasText: 'Is there a .build' });
    const box = (await guard.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 3 });
    await page.mouse.up();
    await expect(panel(page).locator('.step')).toHaveText(/^The agent writes/);
    await page.mouse.click(x + 60, y);
    await expect(panel(page).locator('.step')).toHaveText(/^Is there a \.build/);
  });

  test('a theme change redraws the map where it was, with the same step chosen', async ({ page }) => {
    await panel(page).getByRole('button', { name: /Is there a \.build/ }).click();
    const before = await view(page);
    const id = await page.locator('.gm-canvas > svg').getAttribute('id');
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('.gm-canvas > svg')).not.toHaveAttribute('id', id ?? '');
    expect(await view(page)).toEqual(before);
    await expect(page.locator('.gm-canvas .step-on')).toContainText('Is there a .build');
  });

  test("a gate's round trip is followed message by message", async ({ page }) => {
    await page.getByRole('navigation', { name: 'Maps' }).getByRole('link', { name: /round trip/ }).click();
    await expect(panel(page).getByRole('heading', { name: 'Message 1 of 8' })).toBeVisible();
    await expect(panel(page).locator('.who')).toHaveText('Agent to .build');
    await panel(page).getByRole('button', { name: 'gate shown, live' }).click();
    await expect(panel(page).locator('.who')).toHaveText('.build to Cockpit');
    await expect(panel(page).getByRole('button')).toHaveText(['gate open', 'the question']);
  });
});

test.describe('Commands and Reference', () => {
  test('a command opens beside the list, and the address keeps it', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance/commands'));
    await expect(page.getByRole('heading', { level: 2, name: 'Running a command' })).toBeVisible();
    await page.getByRole('link', { name: 'phase status', exact: true }).click();
    await expect(page).toHaveURL(/#\/guidance\/commands\?h=phase-status$/);
    await expect(page.getByRole('heading', { level: 2, name: 'phase status' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: 'phase status' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'phase status', exact: true })).toBeInViewport();
    await expect(page.locator('.gp-doc')).not.toContainText('generated:commands');
  });

  test('search puts names before mentions, opens the first hit, and says when nothing matches', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance/commands'));
    const list = page.getByRole('navigation', { name: 'Commands' });
    await page.getByRole('searchbox', { name: 'Search commands' }).fill('gate apply');
    await expect(list.getByRole('heading')).toHaveText(['Name matches', 'Mentions']);
    await expect(list.getByRole('link').first()).toHaveText('gate apply');
    await expect(page.getByRole('heading', { level: 2, name: 'gate apply' })).toBeVisible();
    await page.getByRole('searchbox').fill('zzzz');
    await expect(list).toContainText('Nothing matches');
    await expect(page.getByRole('status')).toHaveText(/^0 of \d+ entries$/);
  });

  test('a link keeps the chosen build in a checkout with several', async ({ page }) => {
    await page.goto(urlFor('two', '#/guidance/commands?build=relay-rebuild'));
    await page.getByRole('link', { name: 'gate apply', exact: true }).click();
    await expect(page).toHaveURL(/build=relay-rebuild/);
    await expect(page.getByRole('heading', { level: 2, name: 'gate apply' })).toBeVisible();
    await expect(rail(page).getByRole('link')).toHaveCount(6);
  });

  test('Reference holds the glossary, the wall, the hooks and a recipe for each view type', async ({ page }) => {
    await page.goto(urlFor('live', '#/guidance/reference'));
    await expect(page.locator('.gp-doc li').first()).toContainText('Agent:');
    for (const topic of ['Table view', 'Markdown view', 'Chart view', 'Gallery view']) {
      await page.getByRole('link', { name: topic, exact: true }).click();
      await expect(page.getByRole('heading', { level: 2, name: topic })).toBeVisible();
      await expect(page.locator('.gp-doc pre')).toContainText(`type: ${topic.split(' ')[0]!.toLowerCase()}`);
    }
    await page.getByRole('link', { name: 'Hooks', exact: true }).click();
    await expect(page.getByRole('heading', { level: 3 })).toContainText([/UserPromptSubmit/, /PreToolUse/, /PostToolUse/]);
  });

  test('code blocks wrap instead of scrolling, so no line is clipped at 1280', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1440 });
    for (const place of ['reference?h=chart-view', 'commands?h=convert-sanitize']) {
      await page.goto(urlFor('visual', `#/guidance/${place}`));
      await expect(page.locator('.guide pre').first()).toBeVisible();
      expect(await page.locator('.guide pre').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth || getComputedStyle(e).overflowX !== 'visible').length), place).toBe(0);
    }
  });
});

test('addresses saved before the tabs changed still land', async ({ page }) => {
  for (const [old, heading] of [
    ['views', 'Glossary'],
    ['views?h=table', 'Table view'],
    ['overview?h=glossary', 'Glossary'],
    ['commands?h=nope', 'Running a command'],
    ['nope', 'What nexus is'],
  ] as const) {
    await page.goto('about:blank');
    await page.goto(urlFor('live', `#/guidance/${old}`));
    await expect(page.getByRole('heading', { level: 2, name: heading }), old).toBeVisible();
  }
  await page.goto(urlFor('live', '#/guidance/overview?h=how-the-parts-talk'));
  await expect(tab(page, 'How it works')).toHaveAttribute('aria-selected', 'true');
});

test('on a phone Commands is a list, then the entry, and back to the same place', async ({ page }) => {
  await calm(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(urlFor('live', '#/guidance/commands'));
  const nav = page.getByRole('navigation', { name: 'Commands' });
  const entry = page.locator('.gp-doc');
  await expect(nav).toBeVisible();
  await expect(entry).toBeHidden();
  // The list has the screen: well over the three entries it used to show.
  const seen = await nav.locator('a').evaluateAll((all) => all.filter((a) => a.getBoundingClientRect().bottom < innerHeight).length);
  expect(seen).toBeGreaterThanOrEqual(9);
  await nav.getByRole('link', { name: 'gate apply', exact: true }).click();
  await expect(page).toHaveURL(/h=gate-apply/);
  await expect(nav).toBeHidden();
  await expect(entry.getByRole('heading', { name: 'gate apply' })).toBeInViewport();
  await expect(entry).toBeFocused();
  await entry.getByRole('link', { name: 'All commands' }).click();
  await expect(entry).toBeHidden();
  await expect(nav.getByRole('link', { name: 'gate apply', exact: true })).toBeInViewport();
  await expect(nav.getByRole('link', { name: 'gate apply', exact: true })).toBeFocused();
  // A wider window shows both again, with no way back needed.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(nav).toBeVisible();
  await expect(entry).toBeVisible();
  await expect(page.getByRole('link', { name: 'All commands' })).toBeHidden();
});

test('on a phone each tab fits the width, and the open tab and map are in sight', async ({ page }) => {
  await calm(page);
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 760 });
    for (const sub of ['overview', 'flow?h=picking-a-phase-back-up', 'commands?h=gate-apply', 'reference']) {
      await page.goto('about:blank');
      await page.goto(urlFor('live', `#/guidance/${sub}`));
      await expect(page.locator('.guide')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${sub} at ${width}`).toBe(0);
      await expect(page.locator('.runner [aria-selected="true"]')).toBeInViewport({ ratio: 0.95 });
    }
    await page.goto(urlFor('live', '#/guidance/flow?h=picking-a-phase-back-up'));
    await expect(page.locator('.gm-list a[aria-current]')).toBeInViewport({ ratio: 0.9 });
    // The whole map fits clear of the controls, and following its chain from there comes back to a size to read.
    await drawn(page);
    await page.getByRole('button', { name: 'Fit map' }).click();
    const [all, controls] = [(await page.locator('.gm-canvas .nodes').boundingBox())!, (await page.locator('.gm-zoom').boundingBox())!];
    expect(all.y + all.height).toBeLessThan(controls.y);
    await panel(page).locator('section', { hasText: 'Goes to' }).getByRole('button').first().click();
    await expect(page.locator('.gm-zoom output')).toHaveText('115%');
  }
});

test("a document's diagram opens larger, to move around and follow, and gives the focus back", async ({ page }) => {
  await calm(page);
  await page.goto(urlFor('visual', '#/documents/specs'));
  const open = page.getByRole('button', { name: 'Open larger' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Diagram' });
  await expect(dialog.locator('.gm-canvas > svg')).toBeVisible();
  await expect(dialog.locator('.step')).toHaveText('Replay queue store');
  // It opens whole, in the middle of its own room.
  const [drawing, room] = [(await dialog.locator('.gm-canvas .nodes').boundingBox())!, (await dialog.locator('.gm-stage').boundingBox())!];
  expect(Math.abs(drawing.x + drawing.width / 2 - (room.x + room.width / 2))).toBeLessThan(4);
  await expect(dialog.locator('.gm-mini')).toBeHidden();
  await dialog.getByRole('button', { name: 'Automatic retry' }).click();
  await expect(dialog.locator('.gm-canvas .step-on')).toContainText('Automatic retry');
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});
