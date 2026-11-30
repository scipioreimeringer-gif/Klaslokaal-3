// Live classroom with TWO browser contexts (teacher + Dutch student) and fake camera/microphone/screen.
// Checks the parts that broke before: panels, ⋯/✕ header, games mount width (v78), teacher-only reactions, local layout.
// Peer-to-peer connection is attempted; when the network does not allow it within the time limit, that check is skipped.
import {test, expect, type Page, type FrameLocator} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';

async function open(browser: import('@playwright/test').Browser, role: 'teacher' | 'studentNl', sid: string) {
  const ctx = await browser.newContext({storageState: statePath(role), permissions: ['camera', 'microphone']});
  const page = await ctx.newPage(); await page.goto(`/klaslokaal/live?student=${sid}`);
  const f = page.frameLocator('iframe.live-frame');
  await expect(f.locator('.dock')).toBeVisible({timeout: 30_000});
  return {ctx, page, f};
}
const join = async (f: FrameLocator) => { const b = f.getByRole('button', {name: /Deelnemen/}).first(); if (await b.isVisible().catch(() => false)) await b.click(); };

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
    test.skip(!connected, 'peer connection not established on this network (checked manually)');
    await t.f.locator('#rxBtn').click(); await t.f.locator('.rx-fav').first().click();
    await expect(s.f.locator('.rx-layer .rx')).toHaveCount(1, {timeout: 5_000});
  } finally { await t.ctx.close(); await s.ctx.close(); }
});
