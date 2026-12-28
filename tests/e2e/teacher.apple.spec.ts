// v202: Apple Calendar on the agenda. The database answers are played here (the update may not be in the test project yet).
import {test, expect} from '@playwright/test';
test('v202: connect, copy the private link, names off by default, disconnect; also on a phone', async ({page, request, baseURL}) => {
  test.setTimeout(75_000); const token = 'ab'.repeat(32), sent: {p_on: boolean; p_names: boolean}[] = []; let feed: Record<string, unknown> = {on: false};
  await page.route('**/rest/v1/rpc/my_calendar_feed', r => r.fulfill({json: feed}));
  await page.route('**/rest/v1/rpc/set_calendar_feed', r => { const b = r.request().postDataJSON(); sent.push(b); feed = b.p_on ? {on: true, token, names: b.p_names, read_at: null} : {on: false}; return r.fulfill({json: feed}); });
  await page.goto('/agenda'); const bar = page.locator('.gcal-bar', {hasText: 'Apple Agenda'});
  await bar.getByRole('button', {name: 'Verbind met Apple Agenda'}).click({timeout: 25_000}); const pop = bar.locator('.apple-pop');
  await expect(pop).toContainText('Nog één stap'); expect(sent).toEqual([{p_on: true, p_names: false}]);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']); await pop.getByRole('button', {name: 'Link kopiëren'}).click(); await expect(pop.getByRole('button', {name: 'Link gekopieerd'})).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL!.replace('https:', 'webcal:')}/api/calendar/feed/${token}.ics`);
  for (const [n, w, h] of [['pc', 1440, 900], ['telefoon', 375, 812]] as const) {
    await page.setViewportSize({width: w, height: h}); await pop.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); const b = (await pop.boundingBox())!;
    expect(b.x >= 0 && b.x + b.width <= w, n + ': fits').toBe(true); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n).toBe(true);
    if (process.env.ZZ_SHOT) { await pop.getByRole('button', {name: 'Ontkoppelen'}).scrollIntoViewIfNeeded(); await page.screenshot({path: `${process.env.ZZ_SHOT}-apple-${n}.png`}); }
  }
  await pop.getByRole('checkbox').check(); await expect.poll(() => sent.length).toBe(2); expect(sent[1]).toEqual({p_on: true, p_names: true});
  page.once('dialog', d => void d.accept()); await pop.getByRole('button', {name: 'Ontkoppelen'}).click(); await expect(bar.getByRole('button', {name: 'Verbind met Apple Agenda'})).toBeVisible(); expect(sent[2].p_on).toBe(false);
  expect((await request.get('/api/calendar/feed/niet-echt.ics')).status(), 'a made-up code opens nothing').toBe(404);
});
