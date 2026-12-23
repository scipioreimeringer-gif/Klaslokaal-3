// v141: colours and check marks in the agenda. Data is played; nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

test('v141: trial grey/blue, paid green, not paid orange, Preply pink; a check mark on every lesson that is over', async ({page}) => {
  const {nl} = await relations(), H = 3600e3, noon = new Date(); noon.setHours(12, 0, 0, 0); const day = (d: number, h: number) => new Date(+noon + d * 24 * H + h * H).toISOString();
  const L = (n: number, d: number, h: number, o: object) => ({id: '00000000-0000-4000-8000-0000000014' + String(10 + n), student_id: nl, starts_at: day(d, h), ends_at: day(d, h + 0.9), timezone: 'Europe/Amsterdam', status: 'scheduled', language: 'nl', price_cents: 1000, currency: 'EUR', payment_status: null, series_id: null, created_via: 'teacher', ...o});
  const lessons = [L(0, -1, -4, {payment_status: 'open'}), L(1, -1, -2, {payment_status: 'paid'}), L(2, -1, 0, {payment_status: 'na'}), L(3, 1, -4, {created_via: 'website', payment_status: 'open'}), L(4, 1, -2, {created_via: 'website', payment_status: 'paid'}), L(5, 1, 0, {payment_status: 'paid'}), L(6, 1, 2, {payment_status: 'open'})];
  await page.route('**/rest/v1/lessons*', r => { const t = new URL(r.request().url()).searchParams.get('teacher_id')?.replace('eq.', ''); return r.request().method() === 'GET' ? r.fulfill({json: t ? lessons.map(l => ({...l, teacher_id: t})) : []}) : r.abort(); });
  await page.route('**/rest/v1/preply_prices*', r => r.fulfill({json: []}));
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [-1, 1].map(d => ({id: '00000000-0000-4000-8000-00000000142' + (d + 1), owner_id: 'x', kind: 'preply', external_id: 'p' + d, title: 'Testpersoon - Preply lesson', notes: '', starts_at: day(d, 4), ends_at: day(d, 4.8), timezone: 'UTC', blocks_lessons: true}))
    .concat([{id: '00000000-0000-4000-8000-000000001430', owner_id: 'x', kind: 'personal', external_id: 'q', title: 'Sporten', notes: '', starts_at: day(1, 6), ends_at: day(1, 7), timezone: 'UTC', blocks_lessons: true}])}));
  await page.route('**/api/calendar/**', r => r.fulfill({json: {migration: false, connected: false}}));
  await page.goto('/agenda'); await page.evaluate(() => localStorage.setItem('teachy-agenda-view', 'month')); await page.reload();
  const a = page.locator('.agenda-grid'); await expect(a.locator('.agenda-item')).toHaveCount(10, {timeout: 20_000});
  const bg = (s: string) => a.locator(s).first().evaluate(e => getComputedStyle(e).backgroundColor);
  await expect(a.locator('.pay-trial')).toHaveCount(1); await expect(a.locator('.pay-trial-paid')).toHaveCount(1); await expect(a.locator('.pay-paid')).toHaveCount(2); await expect(a.locator('.pay-open')).toHaveCount(2);
  expect(await bg('.pay-trial')).toBe('rgb(236, 239, 242)'); expect(await bg('.pay-trial-paid')).toBe('rgb(227, 238, 251)'); expect(await bg('.pay-paid')).toBe('rgb(230, 246, 236)'); expect(await bg('.pay-open')).toBe('rgb(255, 241, 222)'); expect(await bg('.k-preply')).toBe('rgb(253, 234, 241)');
  await expect(a.locator('.done-check')).toHaveCount(3);   // yesterday: not paid, paid and Preply; not the one with "Niet van toepassing"
  await expect(a.locator('.pay-trial-paid')).toHaveAttribute('aria-label', /Proefles.*Betaald/);
  if (process.env.ZZ_SHOT) { await page.screenshot({path: process.env.ZZ_SHOT + '-kleuren-maand.png', fullPage: true}); await page.getByRole('group', {name: 'Weergave'}).getByRole('button', {name: 'Week'}).click(); await expect(a.locator('.agenda-item').first()).toBeVisible(); await page.screenshot({path: process.env.ZZ_SHOT + '-kleuren-week.png', fullPage: true}); }
});
