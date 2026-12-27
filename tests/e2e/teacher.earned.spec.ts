// v164: the "Verdiend" card: week, month and year, planned money, the expected total, hidden amounts. Lessons are played; nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

for (const [size, width, height] of [['desktop', 1366, 850], ['phone', 393, 852], ['small', 360, 740]] as const) test('v164: earned, planned and expected with a chart on a ' + size, async ({page}) => {
  const {nl} = await relations(); await page.setViewportSize({width, height}); await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  const L = (n: number, day: string, cents: number | null, x = {}) => ({id: '00000000-0000-4000-8000-' + String(164000 + n).padStart(12, '0'), student_id: nl, teacher_id: 'x', starts_at: day + 'T09:00:00Z', ends_at: day + 'T10:00:00Z', timezone: 'UTC', status: 'scheduled', language: 'nl', series_id: null, price_cents: cents, currency: 'EUR', payment_status: 'open', ...x});
  const dec = [1, 2, 4, 7, 9, 11, 14, 15].map((d, i) => L(i, '2026-12-' + String(d).padStart(2, '0'), 5000)), plan = [17, 18, 21, 23, 29].map((d, i) => L(20 + i, '2026-12-' + d, 4000));
  const all = [...['01', '03', '05', '06', '09', '10'].map((m, i) => L(40 + i, `2026-${m}-10`, 20000 + 9000 * i)), L(60, '2026-11-05', 30000), L(61, '2026-11-28', 70000), ...dec, ...plan, L(70, '2026-12-10', 9900, {status: 'cancelled'})];
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'GET' ? r.fulfill({json: all}) : r.request().method() === 'HEAD' ? r.fulfill({status: 200, headers: {'content-range': '*/5', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range'}}) : r.abort());
  await page.route('**/rest/v1/preply_prices*', r => r.fulfill({json: [{student: 'testpersoon', external_id: '', valid_from: '1970-01-01T00:00:00+00:00', price_cents: 10000, minutes: 60, currency: 'EUR', fee_pct: 18, trial: null}]}));
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [{id: '00000000-0000-4000-8000-000000164900', owner_id: 'x', kind: 'preply', external_id: 'p', title: 'Testpersoon - Preply lesson', notes: '', starts_at: '2026-12-08T09:00:00Z', ends_at: '2026-12-08T10:00:00Z', timezone: 'UTC', blocks_lessons: true}]}));
  await page.route(/\/rest\/v1\/profiles\?select=billing_enabled/, r => r.fulfill({json: {billing_enabled: true}}));
  await page.addInitScript(() => { if (!sessionStorage.getItem('zz')) { sessionStorage.setItem('zz', '1'); for (const k of ['teachy-earn-view', 'teachy-money-hide', 'teachy-money-view']) localStorage.removeItem(k); } });
  await page.goto('/'); const c = page.locator('.earn2'), shot = async (n: string) => { if (process.env.ZZ_SHOT) { await page.waitForTimeout(1300); await c.scrollIntoViewIfNeeded(); await page.screenshot({path: process.env.ZZ_SHOT + `-earn-${size}-${n}.png`, fullPage: n === 'month'}); } };
  const fits = async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); for (const b of await c.locator('button, .et-list li, .eg-nav b').all()) { const x = (await b.boundingBox())!; expect(x.x + x.width, await b.innerText()).toBeLessThanOrEqual(width); } };
  // month: 8 × 50 own + 82 Preply after commission = 482; 5 × 40 planned; a cancelled lesson does not count
  await expect(c.locator('.et-big')).toHaveText(/€\s?482,00/, {timeout: 20_000}); await expect(c.locator('.et-list')).toContainText(/Lingavio€\s?400,00/); await expect(c.locator('.et-list')).toContainText(/Preply€\s?82,00/);
  await expect(c.locator('.et-list')).toContainText(/Nog gepland€\s?200,00/); await expect(c.locator('.sum')).toContainText(/€\s?682,00/);
  await expect(c.locator('.et-up'), 'on 16 November only 300 had been earned').toContainText('€182 meer dan vorige maand op dit moment'); await fits(); await shot('month');
  await c.locator('.ec-plot').focus(); await page.keyboard.press('ArrowRight'); await expect(c.locator('.ec-tip')).toContainText('woensdag 16 december'); await page.keyboard.press('ArrowRight'); await expect(c.locator('.ec-tip')).toContainText('donderdag 17 december'); await expect(c.locator('.ec-tip')).toContainText('Totaal tot dan: €522'); await fits(); await shot('tip');
  await c.getByRole('button', {name: 'Vorige periode'}).click(); await expect(c.locator('.et-big')).toHaveText(/€\s?1\.000,00/); await expect(c.locator('.sum')).toHaveCount(0);
  await c.getByRole('button', {name: 'Week', exact: true}).click(); await expect(c.locator('.et-big')).toHaveText(/€\s?100,00/); await expect(c.locator('.ec-bars i.todo')).toHaveCount(2); await fits(); await shot('week');
  await c.getByRole('button', {name: 'Jaar', exact: true}).click(); await expect(c.locator('.ec-bars > div')).toHaveCount(12); await fits(); await shot('year');
  // no amounts: lesson hours instead, also after a reload
  await page.getByRole('button', {name: 'Bedragen verbergen'}).click(); await expect(c.locator('h3')).toContainText('Lesuren'); await expect(page.locator('.th-home')).not.toContainText('€'); await expect(page.locator('.fin-part')).not.toContainText('Openstaand');
  await page.reload(); await c.getByRole('button', {name: 'Maand', exact: true}).click({timeout: 20_000}); await expect(c.locator('.et-big')).toHaveText('9 u'); await expect(c.locator('.ec-axis')).toHaveText('0 u5 u10 u15 u'); await expect(page.locator('.th-home')).not.toContainText('€'); await fits(); await shot('hours');
  await page.getByRole('button', {name: 'Bedragen tonen'}).click(); await expect(c.locator('.et-big')).toHaveText(/€\s?482,00/);
});
