// v184: while sharing the button says "Stop delen", without a red dot. The class is set by hand: nothing is really shared.
import {test, expect} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';
test('v184: no red dot on the share button', async ({page}) => {
  const {nl} = await relations(); await page.goto('/klaslokaal/live?student=' + nl); const b = page.frameLocator('iframe.live-frame').locator('#v69Share'); await expect(b).toBeVisible({timeout: 25_000});
  expect(await b.evaluate(e => { const look = () => getComputedStyle(e, '::before').content; e.classList.add('live'); const on = look(); e.classList.remove('live'); return on; })).toBe('none');
});
test('v186: sharing the screen: cameras narrow and under each other; stopping brings back the own choice', async ({browser}) => {
  const {nl} = await relations(); const ctx = await browser.newContext({storageState: statePath('teacher'), extraHTTPHeaders: {}, permissions: ['camera', 'microphone'], viewport: {width: 1600, height: 850}});
  // the choice of the owner: side by side in a wide column; a drawn picture stands in for the shared screen
  await ctx.addInitScript(() => { localStorage.setItem('klas-camset-t', '{"view":"side","fit":"contain","mirror":true}'); localStorage.setItem('klas-cam-t', '{"w":0.45,"last":"right"}'); localStorage.removeItem('klas-v186-t');
    const md = navigator.mediaDevices as MediaDevices | undefined; if (md) md.getDisplayMedia = async () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const d = c.getContext('2d')!; setInterval(() => { d.fillStyle = '#245a78'; d.fillRect(0, 0, 1280, 720); }, 100); return c.captureStream(10); }; });
  const page = await ctx.newPage();
  try {
    await page.goto('/klaslokaal/live?student=' + nl); const f = page.frameLocator('iframe.live-frame'), body = f.locator('body'), video = f.locator('#vwin'), width = async () => Math.round((await video.boundingBox())!.width);
    if (!await f.locator('#preJoin').waitFor({timeout: 10_000}).then(() => true, () => false)) await f.locator('#joinBtn').click(); await expect(f.locator('#preCam option').first()).toBeAttached(); await f.locator('#preJoin').click(); await expect(f.locator('.v101card')).toContainText('Wachten tot', {timeout: 20_000}); // the lesson has started
    // v188: the Bord or the Canvas: the same narrow strip; two things open: small and floating; closed again: the big video with the own choice
    const press = (n: string) => f.getByRole('button', {name: n, exact: true}).first().click(), strip = async (n: string) => { await expect.poll(width, {timeout: 10_000, message: n}).toBeLessThan(370); await expect(body).toHaveClass(/cv-stack/); await expect(body).not.toHaveClass(/cam-float/); const b = (await video.boundingBox())!; expect(b.x + b.width).toBeGreaterThan(1570); expect(b.height).toBeGreaterThan(b.width); if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
    const floats = async (n: string) => { await expect(body, n).toHaveClass(/cam-float/); await expect.poll(width, {timeout: 10_000, message: n}).toBeLessThan(260); if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
    await press('Bord'); await strip('bord'); await press('Canvas'); await floats('bord-canvas'); await press('Bord'); await strip('canvas'); await press('Canvas'); await expect.poll(width, {timeout: 10_000}).toBeGreaterThan(1000); await expect(body).toHaveClass(/cv-side/);
    await f.locator('#v69Share').click(); await expect(f.locator('#v69Share')).toContainText('Stop delen', {timeout: 15_000}); await expect.poll(width, {timeout: 10_000}).toBeLessThan(370);
    await expect(body).toHaveClass(/cv-stack/); await expect(body).not.toHaveClass(/cv-side/); const v = (await video.boundingBox())!, s = (await f.locator('#pSl').boundingBox())!; expect(v.x).toBeGreaterThan(s.x + s.width - 5); expect(v.height).toBeGreaterThan(v.width);
    if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-delen.png'});
    await f.locator('#v69Share').click(); await expect(body).toHaveClass(/cv-side/); await expect.poll(width, {timeout: 10_000}).toBeGreaterThan(1000);
  } finally { await ctx.close(); }
});
