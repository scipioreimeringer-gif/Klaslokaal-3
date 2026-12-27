// v191: Oefenen shows the exercises to choose from at once; the block can still be folded.
import {test, expect} from '@playwright/test';
test('v191: the choices are open at once and can be folded', async ({page}) => {
  await page.goto('/oefenen'); const box = page.locator('.oef-more'), games = page.locator('.oef-more .games-card');
  await expect(games).toBeVisible({timeout: 25_000}); await page.waitForTimeout(1500); await expect(games).toBeVisible();
  await box.locator('summary').first().click(); await expect(games).toBeHidden(); await page.waitForTimeout(1500); await expect(games, 'stays folded').toBeHidden();
  await box.locator('summary').first().click(); await expect(games).toBeVisible(); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-oefenen.png'});
});
