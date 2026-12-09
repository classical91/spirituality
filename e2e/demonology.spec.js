// Demonology Atlas: the timeline table, article-level URLs, Back/Forward, and
// the existing section navigation and legacy routes.
import { expect, test } from '@playwright/test';
import { DEMONOLOGY_TIMELINE } from '../src/data/demonologyTimeline.js';
import { ATLAS, collectErrors, downloadText, isPhone, openSection, parseCsv, sectionParam } from './helpers.js';

const timelineCard = (page) => page.locator('.dm-intro-card', { has: page.getByRole('heading', { name: /Timeline/ }) });
const timelineRows = (page, phone) =>
  phone ? timelineCard(page).locator('.rt-cards > li') : timelineCard(page).locator('.rt-table tbody tr');
// The topic index collapses behind a toggle at ≤900px (phones and tablets).
async function openTopicIndex(page) {
  // Wait for the lazily loaded atlas before deciding whether the toggle shows.
  await expect(page.getByRole('searchbox', { name: 'Search the Demonology Atlas' })).toBeVisible();
  const toggle = page.getByRole('button', { name: /Browse all topics/ });
  if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}
const firstCell = async (page, phone) => (await timelineRows(page, phone).locator('.rt-primary').first().innerText()).trim();

test.describe('timeline table', () => {
  test('keeps the parallel lanes and adds a chronological table', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    const phone = isPhone(testInfo);
    await openSection(page, 'demonology-atlas');
    const toggle = page.getByRole('group', { name: 'Show the timeline as' });
    await expect(toggle.getByRole('button', { name: 'Parallel lanes' })).toHaveAttribute('aria-pressed', 'true');
    await expect(timelineCard(page).locator('.dm-lane').first()).toBeVisible();

    await toggle.getByRole('button', { name: 'Table' }).click();
    await expect(timelineRows(page, phone)).toHaveCount(DEMONOLOGY_TIMELINE.length);
    await expect(timelineCard(page)).toContainText('does not mean one tradition borrowed from or grew out of another');
    expect(await firstCell(page, phone)).toBe('c. early 2nd millennium BCE');
    expect(errors).toEqual([]);
  });

  test('filters by tradition and period, shows an empty state, and resets', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'demonology-atlas');
    await page.getByRole('group', { name: 'Show the timeline as' }).getByRole('button', { name: 'Table' }).click();
    await page.locator('#dm-tl-track').selectOption('Japan');
    await expect(timelineRows(page, phone)).toHaveCount(DEMONOLOGY_TIMELINE.filter((t) => t.track === 'Japan').length);
    await page.locator('#dm-tl-period').selectOption('1500-1799');
    await expect(timelineRows(page, phone)).toHaveCount(1);
    await expect(timelineRows(page, phone).first()).toContainText('Toriyama Sekien');
    await page.locator('#dm-tl-period').selectOption('before-1000-bce');
    await expect(timelineCard(page).getByText('No timeline rows match that tradition and period.')).toBeVisible();
    await page.getByRole('button', { name: 'Reset filters' }).click();
    await expect(timelineRows(page, phone)).toHaveCount(DEMONOLOGY_TIMELINE.length);
  });

  test('sorts by period and opens a linked article', async ({ page }, testInfo) => {
    const phone = isPhone(testInfo);
    await openSection(page, 'demonology-atlas');
    await page.getByRole('group', { name: 'Show the timeline as' }).getByRole('button', { name: 'Table' }).click();
    if (phone) await timelineCard(page).getByLabel('Sort').selectOption('era:desc');
    else {
      await timelineCard(page).getByRole('button', { name: 'Period', exact: true }).click();
      await timelineCard(page).getByRole('button', { name: 'Period', exact: true }).click();
    }
    await expect.poll(() => firstCell(page, phone)).toBe('20th c. – present');
    await timelineRows(page, phone).filter({ hasText: 'Plasencia' }).getByRole('button', { name: 'Manananggal' }).click();
    await expect.poll(() => sectionParam(page)).toBe('manananggal');
    await expect(page.getByRole('heading', { level: 2, name: 'Manananggal' })).toBeVisible();
    await expect(page.getByText(/without his head or entrails/)).toBeVisible();
  });

  test('exports the filtered timeline as CSV', async ({ page }) => {
    await openSection(page, 'demonology-atlas');
    await page.getByRole('group', { name: 'Show the timeline as' }).getByRole('button', { name: 'Table' }).click();
    await page.locator('#dm-tl-track').selectOption('Buddhism');
    const { text } = await downloadText(page, () => timelineCard(page).getByRole('button', { name: /as CSV/ }).click());
    const csv = parseCsv(text);
    expect(csv[0]).toEqual(['Period', 'Tradition / region', 'Source', 'Source type', 'Development', 'Linked articles', 'Approximate start year (negative = BCE)']);
    expect(csv.slice(1).map((r) => r[1])).toEqual(['Buddhism', 'Buddhism']);
    expect(csv[1][6]).toBe('-400');
    expect(csv[2][2]).toBe('Aśvaghoṣa, "Buddhacarita"');
  });
});

test.describe('article-level URLs', () => {
  test('opening an article updates the URL; Back returns to the filtered list', async ({ page }) => {
    const errors = collectErrors(page);
    await openSection(page, 'demonology-atlas');
    const islamic = page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: 'Islamic', exact: true });
    await islamic.click();
    await openTopicIndex(page);

    await page.getByRole('navigation', { name: 'Demonology topics' }).getByRole('button', { name: /Iblīs/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: /Iblīs/ })).toBeVisible();
    expect(sectionParam(page)).toBe('iblis');

    // The Atlas stays mounted between articles, so Back keeps the filter.
    await page.goBack();
    await expect.poll(() => sectionParam(page)).toBe('demonology-atlas');
    await expect(page.getByRole('heading', { level: 2, name: /Iblīs/ })).toBeHidden();
    await expect(islamic).toHaveAttribute('aria-pressed', 'true');
    const names = page.locator('.dm-grid .dm-card-name');
    await expect(names.filter({ hasText: /^Iblīs$/ })).toHaveCount(1);
    await expect(names.filter({ hasText: /^Oni$/ })).toHaveCount(0);

    await page.goForward();
    await expect(page.getByRole('heading', { level: 2, name: /Iblīs/ })).toBeVisible();
    await expect(islamic).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

  test('a shared article URL opens in a new session', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${ATLAS}?section=samael`);
    await expect(page.getByRole('heading', { level: 2, name: 'Samael' })).toBeVisible();
    await expect(page.getByText(/"ruler of this world" belongs to Beliar/)).toBeVisible();
    await context.close();
  });

  test('related links push history entries', async ({ page }) => {
    await page.goto(`${ATLAS}?section=naamah`);
    await expect(page.getByRole('heading', { level: 2, name: 'Naamah' })).toBeVisible();
    await page.locator('.dm-related').getByRole('button', { name: /Samael/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Samael' })).toBeVisible();
    expect(sectionParam(page)).toBe('samael');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 2, name: 'Naamah' })).toBeVisible();
  });

  test('typing in search closes the article in place and keeps focus', async ({ page }) => {
    await page.goto(`${ATLAS}?section=iblis`);
    await expect(page.getByRole('heading', { level: 2, name: /Iblīs/ })).toBeVisible();
    const box = page.getByRole('searchbox', { name: 'Search the Demonology Atlas' });
    await box.click();
    await box.pressSequentially('jinn');
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('jinn');
    expect(sectionParam(page)).toBe('demonology-atlas');
    await expect(page.getByRole('heading', { level: 2, name: /Iblīs/ })).toBeHidden();
  });

  test('selecting the open article again closes it with its own history entry', async ({ page }) => {
    await page.goto(`${ATLAS}?section=demonology-atlas`);
    await openTopicIndex(page);
    const lilith = page.getByRole('navigation', { name: 'Demonology topics' }).getByRole('button', { name: /Lilith/ });
    await lilith.click();
    await expect.poll(() => sectionParam(page)).toBe('lilith');
    await openTopicIndex(page);
    await lilith.click();
    await expect.poll(() => sectionParam(page)).toBe('demonology-atlas');
    await page.goBack();
    await expect.poll(() => sectionParam(page)).toBe('lilith');
  });
});

test.describe('existing navigation', () => {
  test('section chips change the URL and Back returns', async ({ page }) => {
    await openSection(page, 'virtues');
    await page.getByRole('navigation', { name: 'Atlas sections' }).getByRole('button', { name: /Angelology/ }).click();
    await expect.poll(() => sectionParam(page)).toBe('angels');
    await page.goBack();
    await expect.poll(() => sectionParam(page)).toBe('virtues');
  });

  test('legacy routes and Atlas ↔ Codex links still resolve', async ({ page }) => {
    await page.goto('/demonology');
    await expect.poll(() => sectionParam(page)).toBe('demonology-atlas');
    await page.goto(`${ATLAS}?section=asmodeus`);
    await expect(page.getByRole('heading', { level: 2, name: 'Asmodeus' })).toBeVisible();
    await page.getByRole('button', { name: 'Open the Codex card →' }).click();
    await expect.poll(() => sectionParam(page)).toBe('codex-asmodeus');
    await expect(page.locator('#ic-card-asmodeus')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 2, name: 'Asmodeus' })).toBeVisible();
  });
});
