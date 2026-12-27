// v150 → v172: the dashboard per screen size: the next lesson first, the list after it, then the figures; the money last. Lessons are played; nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

for (const [size, width, height] of [['phone', 393, 852], ['small', 360, 740], ['desktop', 1280, 800]] as const) test('v150: compact next lesson and figures on a ' + size, async ({page}) => {
  const {nl} = await relations(); await page.setViewportSize({width, height});
  const L = (n: number, h: number, x = {}) => { const s = Date.now() + h * 3600e3; return {id: '00000000-0000-4000-8000-00000000015' + n, student_id: nl, teacher_id: 'x', starts_at: new Date(s).toISOString(), ends_at: new Date(s + 50 * 60e3).toISOString(), timezone: 'UTC', status: 'scheduled', language: 'nl', series_id: null, price_cents: null, currency: null, payment_status: null, ...x}; };
  await page.route(/profiles\?select=billing_enabled/, r => r.fulfill({json: [{billing_enabled: true}]}));
  await page.route('**/rest/v1/lesson_sessions*', r => r.fulfill({json: [{student_id: nl, started_at: new Date(Date.now() - 3600e3).toISOString(), joint_seconds: 4320, lesson_id: null, registered_at: new Date().toISOString()}]}));
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'HEAD' ? r.fulfill({status: 200, headers: {'content-range': '*/28', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range'}})
    : r.request().method() === 'GET' ? r.fulfill({json: [L(0, -1, {status: 'completed', payment_status: 'paid', price_cents: 139547, currency: 'USD', payment_confirmed_at: new Date().toISOString()}), L(1, 37), L(2, 66), L(3, 85), L(4, 88)]}) : r.abort());
  await page.goto('/'); const hero = page.locator('.th-hero .next-lesson'), figs = page.locator('.ft-row');
  await expect(hero.locator('.up-item')).toHaveCount(3, {timeout: 20_000}); await expect(figs.getByText('4', {exact: true})).toBeVisible(); await expect(figs.locator('.ft')).toHaveCount(4);
  if (new Date().getUTCDate() > 1) await expect(figs.getByText('0 u 50 min')).toBeVisible(); // v151: a lesson of 50 minutes that ran 72 minutes counts as 50
  await expect(hero.getByRole('link', {name: 'Klaslokaal openen'}).first()).toBeVisible(); await expect(hero.getByRole('link', {name: 'Volledige agenda'})).toHaveCount(1);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-home-' + size + '.png'});
  const top = async (s: string) => (await page.locator(s).boundingBox())!, h = await hero.boundingBox(), f = (await figs.boundingBox())!;
  expect(h!.height, 'v172: next lesson and three rows').toBeLessThan(width < 640 ? 600 : 460); if (width < 640) expect(f.height).toBeLessThan(330);
  expect(h!.y).toBeLessThan(f.y); expect(f.y).toBeLessThan((await top('.th-students')).y); expect((await top('.th-students')).y).toBeLessThan((await top('.fin-part')).y);
  for (const l of await page.locator('.ft b, .ft span, .next-open, .up-when b').all()) expect(await l.evaluate(e => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'), await l.innerText()).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  // v172: a row opens to its actions, one at a time; the whole planning unfolds per day and folds again
  const rows = hero.locator('.up-row'); await rows.first().click(); const open = hero.locator('.up-item.open');
  for (const n of ['Klaslokaal openen', 'Leerlingprofiel', 'Laatste lesnotities', 'Huiswerk', 'Verplaatsen of beheren']) await expect(open.getByRole('link', {name: n})).toBeVisible();
  await rows.nth(1).click(); await expect(open).toHaveCount(1); await expect(rows.first()).toHaveAttribute('aria-expanded', 'false');
  await expect(hero.getByRole('button', {name: 'Toon alle lessen'})).toHaveCount(0);   // there are only three
});
