// v146: the agenda on a phone. Lessons, prices and rates are played; nothing is stored.
import {test, expect} from '@playwright/test';
test.use({viewport: {width: 393, height: 852}, hasTouch: true, isMobile: true});

test('v146: the add menu fits on the screen; the month shows a price per lesson and per day', async ({page}) => {
  const at = (h: number) => { const s = new Date(); s.setHours(h, 0, 0, 0); return s; };
  const ev = (n: number, h: number, min: number) => ({id: '00000000-0000-4000-8000-00000000014' + n, owner_id: 'x', kind: 'preply', external_id: 'p' + n, title: 'Testpersoon - Preply lesson', notes: '', starts_at: at(h).toISOString(), ends_at: new Date(+at(h) + min * 60e3).toISOString(), timezone: 'UTC', blocks_lessons: true});
  await page.route('**/api/fx', r => r.fulfill({json: {date: '2026-12-22', rates: {USD: 1.25, EUR: 1}}}));
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [ev(1, 10, 50), ev(2, 12, 25)]}));
  await page.route('**/rest/v1/preply_prices*', r => r.fulfill({json: [{student: 'testpersoon', external_id: '', valid_from: '1970-01-01T00:00:00+00:00', price_cents: 6000, minutes: 50, currency: 'USD', fee_pct: 18, trial: null}]}));
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'GET' ? r.fulfill({json: []}) : r.abort());
  await page.route('**/api/calendar/**', r => r.fulfill({json: {migration: false, connected: false}}));
  await page.goto('/agenda'); await page.evaluate(() => { localStorage.removeItem('teachy-money-view'); localStorage.setItem('teachy-agenda-view', 'month'); }); await page.reload();
  const price = page.locator('.agenda-item.k-preply .ai-price'), day = page.locator('.ag-money');
  await expect(price).toHaveCount(2, {timeout: 20_000}); await expect(price.first()).toBeVisible(); await expect(price.first()).toHaveText('$49'); await expect(day).toBeVisible(); await expect(day).toHaveText(/^\$\d+\+?$/);
  const fits = async () => { for (const l of [price.first(), price.last(), day]) expect(await l.evaluate(e => e.scrollWidth <= e.clientWidth + 1), 'not cut off').toBe(true); };
  await fits();
  await page.getByRole('button', {name: 'Toevoegen'}).click();
  const menu = page.locator('.add-menu .add-cal-menu'), box = (await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(393);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-phone-menu.png'});
  await page.locator('h1').click(); await expect(menu).toHaveCount(0);
  await day.evaluate(e => e.scrollIntoView({block: 'center'}));
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-phone-month.png'});
  await day.click(); await expect(price.first()).toHaveText('≈€39'); await fits();
  await price.first().click({force: true}); await expect(page.getByRole('dialog')).toBeVisible(); // force: the price lets the tap through to the lesson
});
