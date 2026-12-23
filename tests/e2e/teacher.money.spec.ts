// v138: a click on one amount changes the lesson, the day and the week/month together. Data and rates are played; nothing is stored.
import {test, expect} from '@playwright/test';

test('v138: click a lesson price: lesson, day, week and month change together', async ({page}) => {
  const s = new Date(); s.setHours(12, 0, 0, 0); const e = new Date(+s + 50 * 60e3);
  await page.route('**/api/fx', r => r.fulfill({json: {date: '2026-12-22', rates: {USD: 1.25, EUR: 1}}}));
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [{id: '00000000-0000-4000-8000-000000000138', owner_id: 'x', kind: 'preply', external_id: 'p1', title: 'Testpersoon - Preply lesson', notes: '', starts_at: s.toISOString(), ends_at: e.toISOString(), timezone: 'UTC', blocks_lessons: true}]}));
  await page.route('**/rest/v1/preply_prices*', r => r.fulfill({json: [{student: 'testpersoon', external_id: '', valid_from: '1970-01-01T00:00:00+00:00', price_cents: 6000, minutes: 50, currency: 'USD', fee_pct: 18, trial: null}]}));
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'GET' ? r.fulfill({json: []}) : r.abort());
  await page.route('**/api/calendar/**', r => r.fulfill({json: {migration: false, connected: false}}));
  await page.goto('/agenda'); await page.evaluate(() => localStorage.removeItem('teachy-money-view')); await page.reload();
  const price = page.locator('.agenda-item.k-preply .ai-price'), day = page.locator('.ag-money'), bars = page.locator('.period-money .pm-text');
  await expect(price).toHaveText(/US\$\s?49,20/, {timeout: 20_000}); await expect(day).toHaveText(/US\$\s?49,20/); await expect(bars).toHaveCount(2);
  const all = async (re: RegExp, bar: RegExp) => { await expect(price).toHaveText(re); await expect(day).toHaveText(re); for (const i of [0, 1]) await expect(bars.nth(i)).toHaveText(bar); };
  await price.click(); await all(/≈ €\s?39,36/, /^≈ .*€\s?39/); await expect(page.getByRole('dialog')).toHaveCount(0);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-money.png'});
  await page.reload(); await all(/≈ €\s?39,36/, /€\s?39/);
  await day.click(); await all(/^US\$\s?49,20/, /US\$\s?49/); await bars.first().click(); await bars.first().click(); await all(/≈ €\s?39,36/, /€\s?39/);
  await page.locator('.agenda-item.k-preply .ai-name').click(); await expect(page.getByRole('dialog')).toBeVisible();
});
