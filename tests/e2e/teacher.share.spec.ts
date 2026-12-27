// v184: while sharing the button says "Stop delen", without a red dot. The class is set by hand: nothing is really shared.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v184: no red dot on the share button', async ({page}) => {
  const {nl} = await relations(); await page.goto('/klaslokaal/live?student=' + nl); const b = page.frameLocator('iframe.live-frame').locator('#v69Share'); await expect(b).toBeVisible({timeout: 25_000});
  expect(await b.evaluate(e => { const look = () => getComputedStyle(e, '::before').content; e.classList.add('live'); const on = look(); e.classList.remove('live'); return on; })).toBe('none');
});
