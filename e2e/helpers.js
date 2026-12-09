// Shared helpers for the atlas browser tests.
import { expect } from '@playwright/test';

export const ATLAS = '/sacred-moral-atlas';

/** True for the 390px phone project, where tables render as labelled cards. */
export const isPhone = (testInfo) => testInfo.project.name === 'phone';

/** Open an atlas section and wait for the lazy chunk to render. */
export async function openSection(page, section) {
  await page.goto(`${ATLAS}?section=${encodeURIComponent(section)}`);
  await expect(page.getByRole('navigation', { name: 'Atlas sections' }).first()).toBeVisible();
}

export const sectionParam = (page) => new URL(page.url()).searchParams.get('section');

/**
 * Fail the test on any uncaught page error or console error. Call before
 * navigating; check `errors` at the end.
 */
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** The page must not scroll sideways. */
export async function expectNoHorizontalOverflow(page) {
  const [scrollWidth, innerWidth] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(scrollWidth, 'page scrolls sideways').toBeLessThanOrEqual(innerWidth);
}

/** A control must be on screen horizontally (not clipped off either edge). */
export async function expectWithinViewport(page, locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  const width = page.viewportSize().width;
  expect(box.x, 'clipped on the left').toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, 'clipped on the right').toBeLessThanOrEqual(width + 0.5);
}

/** Save a CSV download triggered by `click` and return its text. */
export async function downloadText(page, click) {
  const [download] = await Promise.all([page.waitForEvent('download'), click()]);
  const path = await download.path();
  const { readFile } = await import('node:fs/promises');
  return { name: download.suggestedFilename(), text: await readFile(path, 'utf8') };
}

/** Minimal RFC 4180 parse (the app's CSV), BOM stripped. */
export function parseCsv(text) {
  const body = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && body[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else field += ch;
  }
  return rows;
}
