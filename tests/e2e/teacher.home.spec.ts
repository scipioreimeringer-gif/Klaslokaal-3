// v150: the dashboard on a phone: next lesson compact, figures in one card. Lessons are played; nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

for (const [size, width, height] of [['phone', 393, 852], ['small', 360, 740], ['desktop', 1280, 800]] as const) test('v150: compact next lesson and figures on a ' + size, async ({page}) => {
  const {nl} = await relations(); await page.setViewportSize({width, height});
  const L = (n: number, h: number, x = {}) => { const s = Date.now() + h * 3600e3; return {id: '00000000-0000-4000-8000-00000000015' + n, student_id: nl, teacher_id: 'x', starts_at: new Date(s).toISOString(), ends_at: new Date(s + 50 * 60e3).toISOString(), timezone: 'UTC', status: 'scheduled', language: 'nl', series_id: null, price_cents: null, currency: null, payment_status: null, ...x}; };
  await page.route(/profiles\?select=billing_enabled/, r => r.fulfill({json: [{billing_enabled: true}]}));
  await page.route('**/rest/v1/lesson_sessions*', r => r.fulfill({json: [{student_id: nl, started_at: new Date(Date.now() - 3600e3).toISOString(), joint_seconds: 4320, lesson_id: null, registered_at: new Date().toISOString()}]}));
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'HEAD' ? r.fulfill({status: 200, headers: {'content-range': '*/28', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range'}})
    : r.request().method() === 'GET' ? r.fulfill({json: [L(0, -1, {status: 'completed', payment_status: 'paid', price_cents: 139547, currency: 'USD', payment_confirmed_at: new Date().toISOString()}), L(1, 37), L(2, 66), L(3, 85), L(4, 88)]}) : r.abort());
  await page.goto('/'); const hero = page.locator('.th-hero .next-lesson'), figs = page.locator('.fig-row');
  await expect(hero.locator('.after-row')).toHaveCount(3, {timeout: 20_000}); await expect(figs.getByText('28', {exact: true})).toBeVisible(); if (new Date().getUTCDate() > 1) await expect(figs.locator('.fig')).toHaveCount(4);
  if (new Date().getUTCDate() > 1) await expect(figs.getByText('0 u 50 min')).toBeVisible(); // v151: a lesson of 50 minutes that ran 72 minutes counts as 50
  await expect(hero.getByRole('link', {name: 'Klaslokaal openen'}).first()).toBeVisible(); await expect(hero.getByRole('link', {name: 'Naar de agenda'})).toHaveCount(1);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-home-' + size + '.png'});
  const h = (await hero.boundingBox())!, f = (await figs.boundingBox())!; if (width < 640) { expect(h.height).toBeLessThan(232); expect(f.height).toBeLessThan(230); } else expect(h.height, 'v164: a low bar').toBeLessThan(180);
  for (const l of await page.locator('.fig b, .fig span, .next-open, .ar-when').all()) expect(await l.evaluate(e => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'), await l.innerText()).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
