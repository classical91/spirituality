// Infernal & Mythic Codex: Cards / Table toggle, sorting, filtering, search,
// row details, deep links and CSV export.
import { expect, test } from '@playwright/test';
import { codexEntries, groupCodexEntries } from '../src/data/infernalCodex.js';
import { sortRows } from '../src/lib/moralAtlas.js';
import { ATLAS, collectErrors, downloadText, isPhone, openSection, parseCsv, sectionParam } from './helpers.js';

const TOTAL = codexEntries.length;
const tableArea = (page) => page.locator('.ic-table');
const rows = (page, phone) =>
  phone ? tableArea(page).locator('.rt-cards > li') : tableArea(page).locator('.rt-table tbody tr:not(.rt-detail-row)');
const names = async (page, phone, n = 5) => (await rows(page, phone).locator('.rt-primary').allInnerTexts()).slice(0, n);

async function showTable(page) {
  await page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Table' }).click();
  await expect(tableArea(page)).toBeVisible();
}

async function sortBy(page, phone, label, direction) {
  if (phone) {
    const key = { Name: 'name', 'Goetia no. & rank': 'goetia' }[label];
    await tableArea(page).getByLabel('Sort').selectOption(direction ? `${key}:${direction}` : '');
    return;
  }
  // Header clicks cycle asc → desc → original.
  const header = tableArea(page).getByRole('button', { name: label, exact: true });
  const th = tableArea(page).locator('th', { has: page.getByRole('button', { name: label, exact: true }) });
  const target = { asc: 'ascending', desc: 'descending', null: null }[direction];
  for (let i = 0; i < 3; i += 1) {
    if ((await th.getAttribute('aria-sort')) === target) return;
    await header.click();
  }
  await expect(th).toHaveAttribute('aria-sort', target);
}

test.describe('Infernal Codex table', () => {
  test('switches between cards and table and remembers the choice', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await expect(page.locator('.ic-card')).toHaveCount(TOTAL);
    await showTable(page);
    await expect(page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true');
    await expect(rows(page, phone)).toHaveCount(TOTAL);
    await expect(page.locator('.ic-card')).toHaveCount(0);

    await page.reload();
    await expect(rows(page, phone)).toHaveCount(TOTAL);

    await page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Cards' }).click();
    await expect(page.locator('.ic-card')).toHaveCount(TOTAL);
    expect(errors).toEqual([]);
  });

  test('sorts ascending, descending and back to the original order', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await showTable(page);
    const original = groupCodexEntries(codexEntries).flatMap((g) => g.entries).map((e) => e.name);
    const byName = (dir) => sortRows(codexEntries, (e) => e.name, dir).map((e) => e.name);

    await expect.poll(() => names(page, phone)).toEqual(original.slice(0, 5));
    await sortBy(page, phone, 'Name', 'asc');
    await expect.poll(() => names(page, phone)).toEqual(byName('asc').slice(0, 5));
    await sortBy(page, phone, 'Name', 'desc');
    await expect.poll(() => names(page, phone)).toEqual(byName('desc').slice(0, 5));
    await sortBy(page, phone, 'Name', null);
    await expect.poll(() => names(page, phone)).toEqual(original.slice(0, 5));
  });

  test('works from the keyboard: sort headers and row details', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'phones sort with a native <select>');
    await openSection(page, 'infernal-codex');
    await showTable(page);
    const header = tableArea(page).getByRole('button', { name: 'Name', exact: true });
    const th = tableArea(page).locator('th', { has: page.getByRole('button', { name: 'Name', exact: true }) });
    await header.focus();
    await page.keyboard.press('Enter');
    await expect(th).toHaveAttribute('aria-sort', 'ascending');
    await page.keyboard.press('Space');
    await expect(th).toHaveAttribute('aria-sort', 'descending');

    const first = rows(page, false).first().getByRole('button').first();
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    const detailId = await first.getAttribute('aria-controls');
    await expect(page.locator(`[id="${detailId}"]`)).toContainText('Tradition / source family');
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  test('filters and sorting compose without duplicate rows', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await showTable(page);
    await page.getByRole('group', { name: 'Categories' }).getByRole('button', { name: 'Ars Goetia', exact: true }).click();
    // 72 spirits + the catalogue card; Asmodeus and Belial are listed once each.
    await expect(rows(page, phone)).toHaveCount(73);
    const ids = await rows(page, phone).evaluateAll((els) => els.map((el) => el.id));
    expect(new Set(ids).size).toBe(ids.length);

    await sortBy(page, phone, 'Goetia no. & rank', 'desc');
    await expect.poll(() => names(page, phone, 3)).toEqual(['Andromalius', 'Dantalion', 'Seere']);
    await sortBy(page, phone, 'Goetia no. & rank', 'asc');
    await expect.poll(() => names(page, phone, 2)).toEqual(['Baal', 'Agares']);
  });

  test('searches aliases and accents, shows an empty state, and resets', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await showTable(page);
    const search = page.getByRole('searchbox', { name: 'Search everything' });
    await search.fill('yokai');
    await expect(rows(page, phone).first().locator('.rt-primary')).toHaveText('Yōkai');
    await search.fill('Bael');
    await expect(rows(page, phone).first().locator('.rt-primary')).toHaveText('Baal');
    await search.fill('zzqx');
    await expect(page.getByText('No entries match those filters.')).toBeVisible();
    await page.locator('.ic-empty').getByRole('button', { name: 'Clear filters' }).click();
    await expect(search).toHaveValue('');
    await expect(rows(page, phone)).toHaveCount(TOTAL);
  });

  test('a deep link opens its row in table view', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await page.addInitScript(() => localStorage.setItem('sacred-pathways:infernal-codex-view', '"table"'));
    await page.goto(`${ATLAS}?section=codex-asmodeus`);
    const button = rows(page, phone).filter({ hasText: 'Asmodeus' }).first().getByRole('button', { name: 'Asmodeus' });
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).toBeInViewport();
  });

  test('opens the Atlas article from a table row', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await showTable(page);
    await page.getByRole('searchbox', { name: 'Search everything' }).fill('Baal');
    await rows(page, phone).first().getByRole('button', { name: 'Baal' }).click();
    await page.getByRole('button', { name: 'Full article →' }).click();
    await expect.poll(() => sectionParam(page)).toBe('baal');
    await expect(page.getByRole('heading', { level: 2, name: /Baal/ })).toBeVisible();
    await page.goBack();
    await expect.poll(() => sectionParam(page)).toBe('infernal-codex');
  });

  test('exports exactly the filtered, sorted rows as CSV', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'infernal-codex');
    await showTable(page);
    await page.getByRole('group', { name: 'Categories' }).getByRole('button', { name: 'Ars Goetia', exact: true }).click();
    await sortBy(page, phone, 'Goetia no. & rank', 'desc');
    const exportButton = tableArea(page).getByRole('button', { name: /Export 73 rows .* as CSV/ });
    const { name, text } = await downloadText(page, () => exportButton.click());
    expect(name).toBe('infernal-mythic-codex.csv');
    expect(text.startsWith('\uFEFF')).toBe(true);
    const csv = parseCsv(text);
    expect(csv[0]).toEqual([
      'Name', 'Alternate names', 'Classification', 'Tradition / source family', 'Category',
      'Goetia no. & rank', 'Documented source', 'Title / role', 'Explanation', 'Tags', 'Atlas article link',
    ]);
    expect(csv).toHaveLength(74);
    expect(csv.slice(1, 4).map((r) => r[0])).toEqual(['Andromalius', 'Dantalion', 'Seere']);
    expect(csv[1][5]).toBe('#72 · Earl');

    await page.getByRole('group', { name: 'Categories' }).getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search everything' }).fill('yokai');
    const { text: yokai } = await downloadText(page, () => tableArea(page).getByRole('button', { name: /as CSV/ }).click());
    expect(parseCsv(yokai)[1][0]).toBe('Yōkai');
  });
});
