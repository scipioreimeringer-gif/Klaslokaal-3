// Live classroom with TWO browser contexts (teacher + Dutch student) and fake camera/microphone/screen.
// Checks the parts that broke before: panels, ⋯/✕ header, games mount width (v78), teacher-only reactions, local layout.
// The peer-to-peer connection must come up (until v112 a test header blocked the signalling server and this was skipped).
import {test, expect, type Page, type FrameLocator} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';

async function open(browser: import('@playwright/test').Browser, role: 'teacher' | 'studentNl', sid: string) {
  // v112: no extra headers here — the Vercel bypass header on requests to the signalling server fails its CORS check, so
  // the two never connected; the bypass cookie stored at sign-in is enough for the Preview itself
  const ctx = await browser.newContext({storageState: statePath(role), extraHTTPHeaders: {}, permissions: ['camera', 'microphone']});
  const page = await ctx.newPage(); await page.goto(`/klaslokaal/live?student=${sid}`);
  const f = page.frameLocator('iframe.live-frame');
  await expect(f.locator('.dock')).toBeVisible({timeout: 30_000});
  return {ctx, page, f};
}
const join = async (f: FrameLocator) => {
  const b = f.locator('#preJoin');
  if (!await b.waitFor({timeout: 8_000}).then(() => true, () => false)) await f.locator('#joinBtn').click();
  await expect(f.locator('#preCam option').first()).toBeAttached(); await expect(f.locator('#preMic')).toBeVisible(); // v112: choose devices
  await b.click();
};

test('classroom: panels, header, games mount, teacher-only reactions', async ({browser}) => {
  const {nl} = await relations();
  const t = await open(browser, 'teacher', nl), s = await open(browser, 'studentNl', nl);
  try {
    await join(t.f); await join(s.f);
    // teacher has the reaction button, the student does not
    await expect(t.f.locator('#rxBtn')).toBeVisible();
    await expect(s.f.locator('#rxBtn')).toHaveCount(0);
    // panels open with one ⋯/✕ header each
    await t.f.locator('.dock [data-open="cv"]').click();
    await expect(t.f.locator('#pCv .v79hdr .v79dots')).toBeVisible();
    await t.f.locator('#pCv .v79dots').click();
    await expect(t.f.locator('.v79menu button', {hasText: 'Maximaliseren'})).toBeVisible();
    await t.page.keyboard.press('Escape');
    // games: the mount point must have a real width (the v78 "empty panel" bug)
    await t.f.locator('.dock [data-open="games"]').click();
    await expect.poll(async () => t.f.locator('#gamesHost').evaluate(el => el.getBoundingClientRect().width), {timeout: 15_000}).toBeGreaterThan(200);
    // layout is local: the student's Canvas is not maximised by the teacher
    await expect(s.f.locator('#pCv.v72max')).toHaveCount(0);
    // reaction reaches the student when the peer connection is up
    const connected = await expect.poll(async () => t.f.locator('.conn.ok').count(), {timeout: 20_000}).toBeGreaterThan(0).then(() => true, () => false);
    expect(connected, 'teacher and student are connected').toBe(true);
    await t.f.locator('#rxBtn').click(); await t.f.locator('.rx-fav').first().click();
    await expect(s.f.locator('.fx-host .fx-badge').first()).toBeAttached({timeout: 5_000});
  } finally { await t.ctx.close(); await s.ctx.close(); }
});
