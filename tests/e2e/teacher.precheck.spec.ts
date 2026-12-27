// v193: before the lesson: choose camera and microphone, or put them off; in the lesson the pin lets the camera float or puts it back.
import {test, expect} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';
test('v193: off before the lesson stays off in it, one click puts it on; pin, settings and close on the camera', async ({browser}) => {
  test.setTimeout(80_000);
  const {nl} = await relations(); const ctx = await browser.newContext({storageState: statePath('teacher'), extraHTTPHeaders: {}, permissions: ['camera', 'microphone'], viewport: {width: 1600, height: 850}});
  await ctx.addInitScript(() => { for (const k of ['klas-v121-t', 'klas-v186-t', 'klas-dev-t', 'klas-self-t']) localStorage.removeItem(k); });
  const page = await ctx.newPage(), shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
  try {
    await page.goto('/klaslokaal/live?student=' + nl); const f = page.frameLocator('iframe.live-frame'), body = f.locator('body'), video = f.locator('#vwin'), cam = f.locator('#preCamOn'), mic = f.locator('#preMicOn');
    if (!await f.locator('#preJoin').waitFor({timeout: 10_000}).then(() => true, () => false)) await f.locator('#joinBtn').click();
    await expect(f.locator('#preCam')).toBeVisible({timeout: 15_000}); await expect(f.locator('#preMic')).toBeVisible(); await expect(f.locator('#preNoCam')).toBeHidden(); await expect(cam).toHaveAttribute('aria-pressed', 'true'); await shot('start');
    await cam.click(); await mic.click(); await expect(cam).toHaveAttribute('aria-pressed', 'false'); await expect(mic).toHaveAttribute('aria-pressed', 'false'); await expect(f.locator('#prePh')).toBeVisible(); await shot('start-uit');
    // another microphone while it is off: it stays off
    const mics = f.locator('#preMic option'); if (await mics.count() > 1) { await f.locator('#preMic').selectOption({index: 1}); await expect(f.locator('#preMic')).toBeEnabled(); await expect(mic).toHaveAttribute('aria-pressed', 'false'); }
    await f.locator('#preJoin').click(); await expect(f.locator('#leaveBtn')).toBeVisible({timeout: 20_000});
    for (const b of ['#micBtn', '#camBtn']) { await expect(f.locator(b), b).toHaveClass(/\boff\b/); await f.locator(b).click(); await expect(f.locator(b), b).not.toHaveClass(/\boff\b/); }
    await expect.poll(() => f.locator('#selfV').evaluate(v => ((v as HTMLVideoElement).srcObject as MediaStream).getTracks().every(t => t.enabled && t.readyState === 'live'))).toBe(true);
    // one thing open: pinned; the pin lets it float and puts it back
    const pin = f.locator('#v121Dock'); await expect(pin).toBeHidden();
    await f.getByRole('button', {name: 'Canvas', exact: true}).first().click(); await expect(pin).toBeVisible(); await expect(pin).toHaveAttribute('aria-pressed', 'true'); await expect(body).not.toHaveClass(/cam-float/); await page.waitForTimeout(500); await shot('vast');
    expect(await f.locator('#vhead button:visible').evaluateAll(l => l.map(b => b.id))).toEqual(['v121Dock', 'camSet', 'vClose']);
    await pin.click(); await expect(body).toHaveClass(/cam-float/); await expect.poll(async () => (await video.boundingBox())!.width).toBeLessThan(260); const cv = (await f.locator('#pCv').boundingBox())!; expect(cv.width, 'the Canvas gets the room').toBeGreaterThan(1400); await shot('los');
    await pin.click(); await expect(body).not.toHaveClass(/cam-float/); await expect.poll(async () => { const b = (await video.boundingBox())!; return b.x + b.width; }).toBeGreaterThan(1570);
    // yourself on or off: in the settings
    await f.locator('#camSet').click(); const me = f.locator('#v193Self'); await expect(me).toBeChecked(); await shot('instellingen'); const own = f.locator('#selfBtn'); /* alone in the lesson your own picture always stays (v101): check the choice */ await me.click(); await expect(own).toHaveAttribute('aria-pressed', 'false'); await me.click(); await expect(own).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape'); await f.locator('#vClose').click(); await expect(video).toBeHidden(); await f.locator('#vShow').click(); await expect(video).toBeVisible();
  } finally { await ctx.close(); }
});
