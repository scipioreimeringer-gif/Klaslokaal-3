// v143: a click on a student card opens the profile at once; nothing folds open.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v143: student card → profile; the classroom button keeps its own link', async ({page}) => {
  const {nl} = await relations(); await page.goto('/leerlingen');
  const card = page.locator('.profile-student.sc', {has: page.locator(`a.sc-head[href$="student=${nl}"]`)});
  await expect(card).toBeVisible({timeout: 20_000}); await expect(card.getByRole('link', {name: 'Klaslokaal'})).toHaveAttribute('href', '/klaslokaal/live?student=' + nl);
  const gap = await card.evaluate(e => e.getBoundingClientRect().bottom - e.querySelector('.sc-q')!.getBoundingClientRect().bottom); expect(gap).toBeGreaterThan(8);
  expect((await card.boundingBox())!.height, 'compact').toBeLessThan(150);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-kaarten.png'});
  await card.getByText('Lisa Test').click(); await expect(page).toHaveURL(new RegExp('/leerlingen\\?student=' + nl)); await expect(page.getByRole('heading', {name: 'Lisa Test', level: 1})).toBeVisible({timeout: 20_000});
  await page.locator('.ph-gear').click(); await expect(page.locator('.student-price')).toContainText('Lesprijs');
});
test('v187: the level is chosen on the card, gives the colour and filters the list; also on a phone', async ({page}) => {
  const {nl} = await relations(); const saved: unknown[] = [];
  await page.route('**/rest/v1/students*', async r => { if (r.request().method() === 'PATCH') { saved.push(r.request().postDataJSON()); return r.fulfill({status: 204, body: ''}); }   // nothing is stored
    if (r.request().method() !== 'GET') return r.abort(); const x = await r.fetch(), rows = await x.json(); if (!Array.isArray(rows) || rows.length < 2) return r.fulfill({response: x, json: rows});
    const lv = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2', null, null], more = lv.map((level, i) => ({...rows[0], id: '00000000-0000-4000-8000-00000000178' + i, name: 'Test ' + i, user_id: null, level})); return r.fulfill({response: x, json: [...rows.map((s: {id: string}) => s.id === nl ? {...s, level: null} : s), ...more]}); });
  await page.goto('/leerlingen'); const card = page.locator('.profile-student.sc', {has: page.locator(`a.sc-head[href$="student=${nl}"]`)}); await expect(card).toHaveClass(/lvl-none/, {timeout: 20_000});
  await card.getByRole('combobox').click(); await page.getByRole('option', {name: 'B1', exact: true}).click(); await expect(card).toHaveClass(/lvl-b1/); expect(saved).toEqual([{level: 'B1'}]); await expect(page).toHaveURL(/\/leerlingen$/);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-niveaus.png', fullPage: true});
  await page.locator('.lvl-bar').getByRole('button', {name: /^B1/}).click(); await expect(page.locator('.profile-student.sc')).toHaveCount(2); await page.locator('.lvl-bar').getByRole('button', {name: /^Alle/}).click();
  await page.getByRole('searchbox', {name: 'Zoek een leerling'}).fill('lisa'); await expect(card).toBeVisible(); await expect(page.locator('.profile-student.sc').filter({hasText: 'Test 1'})).toHaveCount(0); await page.getByRole('searchbox').fill('');
  await page.setViewportSize({width: 375, height: 812}); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-niveaus-telefoon.png'});
  await page.unrouteAll({behavior: 'ignoreErrors'});
});
