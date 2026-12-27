// v163: the teacher sees done or not done; nothing to approve. Reading is played here, nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

test('v163: homework tab = daily exercises done or not; old AI drafts are gone from view; also on a phone', async ({page}) => {
  const {nl} = await relations(); const day = (back: number) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('en-CA'); }; let rows = [2, 3].map(n => ({id: '00000000-0000-4000-8000-00000001700' + n, student_id: nl, created_at: day(n) + 'T15:00:00Z', score: 7, total: 10, kind: 'daily', assignment_id: null, details: {day: day(n)}}));
  await page.route('**/rest/v1/practice_sessions*', r => r.request().method() === 'GET' && r.request().url().includes('student_id=') ? r.fulfill({json: rows}) : r.fallback());
  const hw = (id: string, title: string, o: object) => ({id: '00000000-0000-4000-8000-0000000163' + id, student_id: nl, title, instructions: 'x', published_at: null, due_at: null, origin: 'ai_analysis', exercises: {title, items: [{type: 'fill_in', prompt: 'Ik ___ (zijn) thuis.', passage: '', options: [], answer: 'ben', accept: [], explanation: ''}]}, ...o});
  await page.route('**/rest/v1/assignments*', r => r.request().method() === 'GET' ? r.fulfill({json: [hw('01', 'Oud concept na de les', {}), hw('02', 'Eerder gegeven huiswerk', {published_at: '2026-12-01T10:00:00Z'})]}) : r.abort());
  await page.goto(`/leerlingen?student=${nl}&tab=huiswerk`); const box = page.locator('.wk');
  await expect(box.getByText('Dagelijkse oefeningen: vandaag nog niet gemaakt')).toBeVisible({timeout: 25_000}); await expect(box.getByText('2 van de laatste 7 dagen geoefend')).toBeVisible();
  await expect(box.getByText('Eerder gegeven huiswerk').first()).toBeVisible(); await expect(box.getByText('Oud concept na de les')).toHaveCount(0); await expect(box.getByText(/publiceren|goedkeuren/i)).toHaveCount(0); await expect(box.getByRole('link', {name: 'Nu beginnen'})).toHaveCount(0);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-huiswerk.png'});
  rows = [{id: '00000000-0000-4000-8000-000000017009', student_id: nl, created_at: new Date().toISOString(), score: 8, total: 10, kind: 'daily', assignment_id: null, details: {day: day(0)}}, ...rows]; await page.setViewportSize({width: 375, height: 812}); await page.reload();
  await expect(box.getByText(/vandaag gemaakt om/)).toBeVisible({timeout: 25_000}); await expect(box.locator('.wk-big')).toHaveText('8/10'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-huiswerk-telefoon.png'});
  await page.goto('/leerlingen'); const card = (name: string) => page.locator('.profile-student', {hasText: name}); await expect(card('Lisa Test').getByText('Vandaag geoefend')).toBeVisible({timeout: 25_000}); await expect(card('João Teste').getByText('Vandaag nog niet geoefend')).toBeVisible();
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-lijst.png'});
});
