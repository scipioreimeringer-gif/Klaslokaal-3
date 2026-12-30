// v199: Oefenen shows every exercise at once, without a fold; a tile starts the game and stopping brings the tiles back.
import {test, expect} from '@playwright/test';
test('v199: the exercises stand on the page at once, on a computer and on a phone', async ({page}) => {
  test.setTimeout(75_000); await page.goto('/oefenen'); const box = page.locator('.oef-choose'), tiles = box.locator('.game-tile:not(.whole)');
  await expect(tiles).toHaveCount(7, {timeout: 25_000}); await expect(tiles.last()).toBeVisible(); await expect(page.locator('#zelf, .foryou')).toHaveCount(0); await expect(box.locator('summary')).toHaveCount(0);
  for (const [n, w, h] of [['pc', 1600, 900], ['tablet', 820, 1100], ['telefoon', 375, 812]] as const) {
    await page.setViewportSize({width: w, height: h}); await box.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + ': no sideways scrolling').toBe(true);
    expect(await box.locator('.game-tile').evaluateAll(a => a.filter(e => e.scrollWidth > e.clientWidth + 40 || [...e.querySelectorAll('b,small')].some(x => x.getBoundingClientRect().right > e.getBoundingClientRect().right)).length), n + ': text stays inside its tile').toBe(0);
    expect(await box.locator('.game-grid').evaluateAll(g => g.every(x => new Set([...x.children].map(e => Math.round(e.getBoundingClientRect().width))).size === 1)), n + ': v227: every tile is equally wide').toBe(true);
    if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-oefenen-${n}.png`, fullPage: true});
  }
  await box.locator('.gt-flashcards').click(); await expect(box.locator('.game')).toBeVisible(); await expect(tiles).toHaveCount(0);
  await box.getByRole('button', {name: 'Stoppen'}).click(); await expect(tiles).toHaveCount(7);
});
