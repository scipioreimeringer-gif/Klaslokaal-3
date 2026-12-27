// v182: Lesmateriaal is one page: the learning line per level, with the lessons at each topic. The library is played: nothing is stored.
import {test, expect} from '@playwright/test';
const item = (level: string, no: number, title: string) => ({id: `00000000-0000-4000-8000-0000000${level.charCodeAt(0)}${level[1]}0${String(no).padStart(2, '0')}`, subject: 'nl', level, lesson_no: no, title, pdf_path: 'x/' + level + no + '.pdf', pptx_path: null, shared: true, owner_teacher: '00000000-0000-4000-8000-000000000001', created_at: '2026-12-01T00:00:00Z'});
test('v182: choose a level, the lessons stand at the topic; search, put ready, also on a phone', async ({page}) => {
  const given: unknown[] = [], bad: string[] = []; page.on('pageerror', e => bad.push(e.message));
  await page.route('**/rest/v1/library_items*', r => r.fulfill({json: [item('A1', 1, 'Persoonlijke voornaamwoorden'), item('A1', 10, 'Lidwoorden deel 1'), item('A1', 11, 'Lidwoorden deel 2'), item('A1', 31, 'Een kort bericht schrijven'), item('A2', 1, 'Vragen stellen'), item('B1', 1, 'De bijzin')]}));
  await page.route('**/rest/v1/library_access*', r => { if (r.request().method() === 'POST') { given.push(r.request().postDataJSON()); return r.fulfill({status: 201, body: ''}); } return r.fulfill({json: []}); });
  await page.goto('/bibliotheek'); await expect(page).toHaveURL(/leerlijnen/); await expect(page.getByRole('heading', {name: 'Lesmateriaal', level: 1})).toBeVisible({timeout: 20_000});
  const topic = page.locator('.mat-topic', {hasText: 'Lidwoorden deel 1'}).first(); await expect(topic).toBeVisible({timeout: 20_000}); await expect(topic).toContainText('Lidwoorden deel 2');
  await expect(page.getByRole('heading', {name: 'Andere lessen'})).toBeVisible(); await expect(page.locator('.mat')).not.toContainText('Gepland voor');
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-materiaal.png', fullPage: true});
  await page.locator('.mat-tools').getByRole('combobox').click(); await page.getByRole('option', {name: 'Lisa Test'}).click(); await topic.getByRole('button', {name: 'Klaarzetten'}).first().click(); await expect(topic.getByRole('button', {name: 'Klaargezet'})).toBeVisible(); expect(given).toHaveLength(1);
  await page.getByRole('searchbox', {name: 'Zoek een les'}).fill('bijzin'); await expect(page.locator('.mat-lessons li')).toHaveCount(1); await page.getByRole('searchbox').fill('');
  await page.locator('.mat-levels').getByRole('button', {name: /^A2/}).click(); await expect(page.locator('.mat-lessons li').filter({hasText: 'Vragen stellen'}).first()).toBeVisible(); await page.reload(); await expect(page.locator('.mat-levels button[aria-pressed=true]')).toContainText('A2', {timeout: 20_000});
  await page.setViewportSize({width: 375, height: 812}); await page.waitForTimeout(500); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-materiaal-telefoon.png'});
  expect(bad).toEqual([]); await page.unrouteAll({behavior: 'ignoreErrors'});
});
