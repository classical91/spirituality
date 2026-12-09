// Layout at a 390px phone, a tablet and a desktop: no sideways page scroll,
// table controls on screen and not covered by the sticky header, and no
// console errors.
import { expect, test } from '@playwright/test';
import { collectErrors, expectNoHorizontalOverflow, expectWithinViewport, isPhone, openSection } from './helpers.js';

// A control must be the topmost element at its centre once scrolled to the
// middle of the screen (nothing — e.g. the sticky section bar — covers it).
async function expectNotCovered(locator) {
  await locator.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const covered = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(top && (top === el || el.contains(top)));
  });
  expect(covered, 'control is covered by another element').toBe(false);
}

async function useTable(page) {
  await page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Table' }).click();
}

const PAGES = [
  {
    name: 'Infernal Codex table',
    section: 'infernal-codex',
    setup: useTable,
    controls: (page) => [page.locator('.ic-table').getByRole('button', { name: /as CSV/ })],
  },
  {
    name: 'Angelology table',
    section: 'angels',
    setup: useTable,
    controls: (page) => [page.getByRole('button', { name: /as CSV/ }), page.getByRole('group', { name: 'Display as' })],
  },
  {
    name: 'Prayer Themes table',
    section: 'prayers',
    setup: useTable,
    controls: (page) => [page.getByRole('button', { name: /as CSV/ }), page.getByRole('button', { name: /Surprise Me/ })],
  },
  {
    name: 'Demonology timeline table',
    section: 'demonology-atlas',
    setup: (page) => page.getByRole('group', { name: 'Show the timeline as' }).getByRole('button', { name: 'Table' }).click(),
    controls: (page) => [page.locator('#dm-tl-track'), page.locator('#dm-tl-period'), page.locator('.dm-intro-card .rt').getByRole('button', { name: /as CSV/ }).first()],
  },
  {
    name: 'Ars Goetia article',
    section: 'ars-goetia',
    controls: (page) => [page.getByRole('button', { name: /Ars Goetia — the 72 spirits as CSV/ })],
  },
  { name: 'Overview', section: 'overview', controls: () => [] },
];

for (const target of PAGES) {
  test(`${target.name}: no sideways scroll, controls reachable`, async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    if (target.section === 'overview') await page.goto('/sacred-moral-atlas');
    else await openSection(page, target.section);
    if (target.setup) await target.setup(page);
    await expectNoHorizontalOverflow(page);
    for (const control of target.controls(page)) {
      await expectNotCovered(control);
      await expectWithinViewport(page, control);
    }
    if (isPhone(testInfo) && target.setup && target.section !== 'demonology-atlas' && target.section !== 'infernal-codex') {
      // The phone sort menu replaces the column headers.
      await expectWithinViewport(page, page.getByLabel('Sort'));
    }
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}

test('section strip and table never overlap on a phone', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone layout only');
  await openSection(page, 'angels');
  await useTable(page);
  const firstCard = page.locator('ul[aria-label="Angelology"] > li').first();
  await expectNotCovered(firstCard.getByRole('button').first());
  await expect(page.locator('main table').first()).toBeHidden();
});
