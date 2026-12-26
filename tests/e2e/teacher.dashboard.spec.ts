// v139: the dashboard shows the same money as the agenda, and one click changes everything. Data is played; nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

test('v139: dashboard = agenda: standard price and Preply count; one click changes all amounts', async ({page}) => {
  const {nl} = await relations(), s = new Date(Date.now() - 60e3).toISOString(), e = new Date(Date.now() - 1e3).toISOString(), g = new Date(Date.now() + 2 * 86400e3), pg = [s, new Date(Date.parse(s) + 50 * 60e3).toISOString()];
  const lesson = {id: '00000000-0000-4000-8000-000000000139', student_id: nl, starts_at: s, ends_at: e, timezone: 'Europe/Amsterdam', status: 'completed', language: 'nl', price_cents: null, currency: null, payment_status: null, series_id: null};
  await page.route('**/api/fx', r => r.fulfill({json: {date: '2026-12-22', rates: {USD: 1.25, EUR: 1}}}));
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'GET' ? r.fulfill({json: /student_id=in/.test(r.request().url()) ? [] : [{...lesson, teacher_id: new URL(r.request().url()).searchParams.get('teacher_id')?.replace('eq.', '')}]}) : r.request().method() === 'HEAD' ? r.fulfill({status: 200, headers: {'content-range': '*/3', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range'}}) : r.abort());
  await page.route('**/rest/v1/student_billing*', r => r.request().method() === 'GET' ? r.fulfill({json: [{student_id: nl, price_cents: 5000, currency: 'USD'}]}) : r.abort());
  await page.route('**/rest/v1/preply_prices*', r => r.fulfill({json: [{student: 'testpersoon', external_id: '', valid_from: '1970-01-01T00:00:00+00:00', price_cents: 6000, minutes: 50, currency: 'USD', fee_pct: 18, trial: null}]}));
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [{id: '00000000-0000-4000-8000-000000000140', owner_id: 'x', kind: 'preply', external_id: 'p1', title: 'Testpersoon - Preply lesson', notes: '', starts_at: pg[0], ends_at: pg[1], timezone: 'UTC', blocks_lessons: true},
    {id: '00000000-0000-4000-8000-000000000141', owner_id: 'x', kind: 'preply', external_id: 'p2', title: 'Ander - Preply trial lesson', notes: '', starts_at: g.toISOString(), ends_at: new Date(+g + 50 * 60e3).toISOString(), timezone: 'UTC', blocks_lessons: true}]}));
  await page.goto('/'); await page.evaluate(() => localStorage.removeItem('teachy-money-view')); await page.reload();
  const c = page.locator('.earn2'), big = c.locator('.et-big'), planned = c.locator('.et-list li', {hasText: 'Nog gepland'}).locator('b');
  await expect(big).toHaveText(/US\$\s?50,00/, {timeout: 20_000}); await expect(planned).toHaveText(/US\$\s?49,20/); await expect(c).not.toContainText('zonder prijs');
  await c.getByRole('button', {name: 'Week', exact: true}).click(); await expect(big).toHaveText(/US\$\s?50,00/); await c.getByRole('button', {name: 'Maand', exact: true}).click(); await expect(big).toHaveText(/US\$\s?50,00/);
  await expect(page.locator('.fig', {hasText: 'Geplande lessen'}).locator('b')).toHaveText('4');   // 3 own + 1 Preply still to come
  // v161: the Preply lesson that is going on comes first, without a classroom button; "received" has its own split only with billing on
  await expect(page.locator('.next-main.is-preply .who-name')).toHaveText('Testpersoon'); await expect(page.locator('.next-main.is-preply a[href*="klaslokaal"]')).toHaveCount(0); await expect(page.locator('.next-main .next-open')).toHaveAttribute('href', '/agenda');
  await big.getByRole('button').click(); await expect(big).toHaveText(/≈ €\s?40,00/); await expect(planned).toHaveText(/≈ €\s?39,36/); await expect(c.locator('.ec-axis')).toContainText('€');
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-dashboard.png', fullPage: true});
  await page.goto('/agenda'); await expect(page.locator('.period-money .pm-text').last()).toHaveText(/≈ €\s?40\s*\/\s*€\s?79/, {timeout: 20_000});
});
