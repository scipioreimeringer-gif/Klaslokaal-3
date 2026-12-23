// v143: a click on a student card opens the profile at once; nothing folds open.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v143: student card → profile; the classroom button keeps its own link', async ({page}) => {
  const {nl} = await relations(); await page.goto('/leerlingen');
  const card = page.locator('.profile-student.sc', {has: page.locator(`a.sc-head[href$="student=${nl}"]`)});
  await expect(card).toBeVisible({timeout: 20_000}); await expect(card.getByRole('link', {name: 'Klaslokaal'})).toHaveAttribute('href', '/klaslokaal/live?student=' + nl);
  const gap = await card.evaluate(e => e.getBoundingClientRect().bottom - e.querySelector('.sc-q')!.getBoundingClientRect().bottom); expect(gap).toBeGreaterThan(10);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-kaarten.png'});
  await card.getByText('Lisa Test').click(); await expect(page).toHaveURL(new RegExp('/leerlingen\\?student=' + nl)); await expect(page.getByRole('heading', {name: 'Lisa Test', level: 1})).toBeVisible({timeout: 20_000});
  await expect(page.locator('.student-price')).toContainText('Lesprijs');
});
