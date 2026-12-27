// v185: in the classroom one click on "Leerlinglink" copies the link; the popover only confirms it and goes away by itself.
import {test, expect} from '@playwright/test';
import {relations} from './db';

test('v185: classroom: one click copies the student link', async ({page}) => {
  const {nl} = await relations(); await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/klaslokaal/live?student=' + nl); const f = page.frameLocator('iframe.live-frame'), pop = f.locator('.v51-link');
  await expect(f.locator('.dock')).toBeVisible({timeout: 40_000}); if (await f.locator('#preJoin').waitFor({timeout: 10_000}).then(() => true, () => false)) await f.locator('#preJoin').click(); // the window with camera and microphone lies on top
  await f.locator('#v51Link').click();
  await expect(pop).toContainText('Link gekopieerd'); expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/klaslokaal/live?student=' + nl);
  if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-room.png`});
  await page.mouse.move(5, 500); await expect(pop).toBeHidden({timeout: 9_000});
});
