// v151: the student on a phone in a real lesson: the teacher fills the screen, material on top with the Canvas below, the
// teacher's camera floats and can be dragged; the hand goes up at the teacher and down again.
import {test, expect, devices} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';

test('v151: simple classroom on the student’s phone, raise a hand', async ({browser}) => {
  const {nl} = await relations();
  const open = async (role: 'teacher' | 'studentNl', phone: boolean) => {
    const ctx = await browser.newContext({...(phone ? devices['Pixel 5'] : {}), storageState: statePath(role), extraHTTPHeaders: {}, permissions: ['camera', 'microphone']});
    const page = await ctx.newPage(); await page.goto(`/klaslokaal/live?student=${nl}`); const f = page.frameLocator('iframe.live-frame');
    await expect(f.locator('.dock')).toBeVisible({timeout: 30_000});
    const b = f.locator('#preJoin'); if (!await b.waitFor({timeout: 8_000}).then(() => true, () => false)) await f.locator('#joinBtn').click(); await b.click();
    return {ctx, page, f};
  };
  const t = await open('teacher', false), s = await open('studentNl', true);
  try {
    await expect(s.f.locator('#remotes video')).toHaveCount(1, {timeout: 25_000});
    const shot = async (n: string) => { if (process.env.ZZ_SHOT) await s.page.screenshot({path: process.env.ZZ_SHOT + '-phone-' + n + '.png'}); };
    // the lesson of an earlier test can have the Canvas open: close it at the teacher, then open it again
    const cv = t.f.locator('.dock [data-open="cv"]'); if (await cv.getAttribute('aria-pressed') === 'true') await cv.click();
    await expect(s.f.locator('body.sp.cam-full')).toHaveCount(1); await expect(s.f.locator('#selfV')).toBeHidden(); await shot('full');
    await cv.click(); await expect(s.f.locator('body.sp-one.cam-float')).toHaveCount(1); await expect(s.f.locator('#cv')).toBeVisible();
    await expect(s.f.locator('.dock button:visible')).toHaveCount(3); await shot('canvas');
    await t.f.locator('.dock [data-open="wb"]').click(); await expect(s.f.locator('body.sp-two.sp-wb')).toHaveCount(1); await s.page.waitForTimeout(500); await shot('board');
    const top = (await s.f.locator('#pWb').boundingBox())!, low = (await s.f.locator('#pCv').boundingBox())!; expect(low.y).toBeGreaterThanOrEqual(top.y + top.height);
    const v = (await s.f.locator('#vwin').boundingBox())!; await s.page.mouse.move(v.x + 40, v.y + 40); await s.page.mouse.down(); await s.page.mouse.move(60, 200, {steps: 5}); await s.page.mouse.up();
    await expect.poll(async () => (await s.f.locator('#vwin').boundingBox())!.x).toBeLessThan(40);
    await s.f.locator('#handBtn').click(); await expect(t.f.locator('.v151hand')).toBeVisible(); await t.f.locator('.v151hand button').click();
    await expect(s.f.locator('#handBtn')).toHaveAttribute('aria-pressed', 'false'); await expect(t.f.locator('.v151hand')).toBeHidden();
    await t.f.locator('.dock [data-open="wb"]').click(); await expect(s.f.locator('body.sp-one')).toHaveCount(1);
  } finally { await t.ctx.close(); await s.ctx.close(); }
});
