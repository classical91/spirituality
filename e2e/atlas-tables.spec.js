// Sacred Moral Atlas tables: Angelology (with tradition-specific canonical
// status), Prayer Themes, dialog focus management, and the existing tables'
// sorting and empty states.
import { expect, test } from '@playwright/test';
import { collectErrors, downloadText, isPhone, openSection, parseCsv } from './helpers.js';

// The atlas's own Cards / Table toggle (the Tailwind DataTable sections).
async function showTable(page) {
  await page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Table' }).click();
}
const tableRows = (page, phone, caption) =>
  phone ? page.locator(`ul[aria-label="${caption}"] > li`) : page.locator('main table tbody tr');

test.describe('Angelology table', () => {
  test('shows source type and tradition-specific canonical status', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    const phone = isPhone(testInfo);
    await openSection(page, 'angels');
    await showTable(page);
    await expect(tableRows(page, phone, 'Angelology')).toHaveCount(32);
    const raphael = tableRows(page, phone, 'Angelology').filter({ hasText: 'Raphael' }).first();
    await expect(raphael).toContainText('Deuterocanonical scripture: Catholic, Eastern Orthodox');
    await expect(raphael).toContainText('Apocrypha (not canonical): Protestant');
    const metatron = tableRows(page, phone, 'Angelology').filter({ hasText: 'Metatron' }).first();
    await expect(metatron).toContainText('Scripture cited only by interpretation (Genesis 5:24)');
    await expect(metatron).not.toContainText('Scripture: Judaism');
    expect(errors).toEqual([]);
  });

  test('opens a detail dialog from the table, traps focus, and returns it', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'angels');
    await showTable(page);
    const opener = tableRows(page, phone, 'Angelology').getByRole('button', { name: /^Metatron/ }).first();
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Metatron' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Canonical status, by tradition');
    await expect(dialog).toContainText('Names Enoch, not Metatron');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    for (let i = 0; i < 12; i += 1) await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement)), 'Tab escaped the dialog').toBe(true);
    await page.keyboard.press('Shift+Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('sorts by canonical status and searches in table view', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'header sorting is the wide-screen control');
    await openSection(page, 'angels');
    await showTable(page);
    const header = page.getByRole('button', { name: 'Canonical status, by tradition', exact: true });
    await header.click();
    await expect(page.locator('th', { has: page.getByRole('button', { name: 'Canonical status, by tradition' }) })).toHaveAttribute('aria-sort', 'ascending');
    await page.getByRole('textbox', { name: 'Search Angelology' }).fill('zoroastrian');
    await expect(tableRows(page, false, 'Angelology')).toHaveCount(6);
    await page.getByRole('textbox', { name: 'Search Angelology' }).fill('zzqx');
    await expect(page.getByText('No entries match your search.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(tableRows(page, false, 'Angelology')).toHaveCount(32);
  });

  test('cards view still groups angels and opens the same dialog', async ({ page }) => {
    await openSection(page, 'angels');
    await expect(page.getByRole('group', { name: 'Display as' }).getByRole('button', { name: 'Cards' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('main table')).toHaveCount(0);
    await page.getByRole('button', { name: /Raphael Divine Healer/ }).click();
    await expect(page.getByRole('dialog', { name: 'Raphael' })).toContainText('Deuterocanonical scripture');
  });
});

test.describe('Prayer Themes table', () => {
  test('lists every theme once and opens the existing prayer dialog', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'prayers');
    await showTable(page);
    const rows = tableRows(page, phone, 'Prayer themes');
    await expect(rows).toHaveCount(42);
    const pure = rows.filter({ hasText: 'Pure in Heart' }).first();
    await expect(pure).toContainText('Matthew 5:8');
    await pure.getByRole('button', { name: /Open Prayers/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Pure in Heart');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.getByRole('textbox', { name: 'Search Prayer Themes' }).fill('peace');
    await expect(rows).toHaveCount(3);
  });

  test('narrows by category and exports only those rows', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'prayers');
    await showTable(page);
    await page.getByLabel('Filter by category').selectOption('beatitudes');
    await expect(tableRows(page, phone, 'Prayer themes')).toHaveCount(8);
    const { name, text } = await downloadText(page, () => page.getByRole('button', { name: /Export 8 rows of Prayer themes/ }).click());
    expect(name).toBe('prayer-themes.csv');
    const csv = parseCsv(text);
    expect(csv[0]).toEqual(['Prayer theme', 'Category', 'Spiritual focus', 'Scripture']);
    expect(csv.slice(1).map((r) => r[3])).toEqual(['5:3', '5:4', '5:5', '5:6', '5:7', '5:8', '5:9', '5:10'].map((v) => `Matthew ${v}`));
  });
});

test.describe('existing tables keep working', () => {
  test('Sin Map sorts and opens a sin; phones sort with the menu', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'map');
    const rows = tableRows(page, phone, 'Each deadly sin with its antidote, commandment, Dante layer, and demonology association');
    await expect(rows).toHaveCount(7);
    if (phone) {
      await page.getByLabel('Sort').selectOption('sin:asc');
    } else {
      await page.getByRole('button', { name: 'Sin', exact: true }).click();
    }
    await expect(rows.first()).toContainText('Envy');
    await rows.first().getByRole('button', { name: 'Envy' }).click();
    await expect(page.getByRole('dialog', { name: 'Envy' })).toBeVisible();
  });

  test('the demon-prince comparison shows Satan for Binsfeld’s wrath', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'demons');
    const rows = tableRows(page, phone, 'Seven deadly sins mapped to demon princes by Binsfeld and the Lanterne of Light');
    const wrath = rows.filter({ hasText: 'Wrath' }).first();
    await expect(wrath).toContainText('Satan');
    await expect(wrath).not.toContainText('Amon');
  });
});
