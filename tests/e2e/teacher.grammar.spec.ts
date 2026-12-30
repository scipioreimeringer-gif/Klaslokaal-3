// v145: who chooses the grammar of the daily practice. The database part is in tests/db/v145; here its answers are played.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v145: AI chooses, together or I choose; suggestions, search, wish and save', async ({page}) => {
  const {nl} = await relations(); const sent: {p_student: string; p_mode: string; p_goals: string[]; p_note: string}[] = []; let row: object[] = [];
  await page.route('**/rest/v1/daily_grammar*', r => r.fulfill({json: row}));
  await page.route('**/rest/v1/rpc/set_daily_grammar', r => { const b = r.request().postDataJSON(); sent.push(b); row = [{mode: b.p_mode, goal_ids: b.p_goals, note: b.p_note}]; return r.fulfill({json: sent.length === 1 ? 'today' : 'tomorrow'}); });
  // v147: a lesson report with mistakes and a canvas page with grammar
  const err = (id: string, original: string, corrected: string, category: string, category_key: string, repeats = 1) => ({id, utterance_id: id, original, corrected, why: '', type: 'grammar', category, category_key, topic_id: null, start: null, certainty: 'certain', kind: 'error', repeats, later: false, word: null, word_en: null, status: 'approved', times: Array.from({length: repeats}, (_, i) => i)});
  await page.route('**/rest/v1/rpc/student_lesson_summaries', r => r.fulfill({json: [{id: 'a', lesson_date: new Date().toISOString().slice(0, 10), approved_at: null, final: {version: 2, errors: [err('1', 'de huis', 'het huis', 'Lidwoorden', 'articles', 3), err('2', 'morgen ik ga', 'morgen ga ik', 'Inversie', 'inversion'), err('3', 'winkel', 'markt', 'Woordkeuze', 'word_choice', 5)]}}]}));
  await page.route('**/rest/v1/classroom_states*', r => r.request().method() === 'GET' ? r.fulfill({json: {board: null, canvas: {pages: [{title: 'Les', html: '<div data-t="h">Scheidbare werkwoorden</div><div data-t="p">opbellen: ik bel op</div>', created: '2026-12-20'}]}, updated_at: null}}) : r.continue());
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-grammatica-${n}.png`, fullPage: true}); };
  await page.goto('/leerlingen?student=' + nl); const c = page.locator('.gram'); await page.getByText('Grammatica en instellingen', {exact: true}).click({timeout: 20_000});   // v230: folded
  await expect(c.getByRole('radio', {name: 'AI kiest'})).toHaveAttribute('aria-checked', 'true', {timeout: 20_000}); await expect(c.getByRole('button', {name: 'Opslaan'})).toHaveCount(0);
  await expect(c.locator('.gram-errs li')).toHaveCount(2); await expect(c.locator('.gram-errs li').first()).toContainText('Lidwoorden 3×'); await expect(c.locator('.gram-errs')).not.toContainText('Woordkeuze');
  await c.getByRole('radio', {name: 'Samen'}).click(); await expect(c.getByRole('button', {name: /Lidwoorden.*3× fout/})).toBeVisible(); await expect(c.getByRole('button', {name: /Scheidbare werkwoorden.*Van de canvas/})).toBeVisible(); await expect(c.getByRole('button', {name: 'Opslaan'})).toBeDisabled(); await expect(c.getByText('De AI stelt voor')).toBeVisible();
  await c.locator('.gram-pick button').first().click(); await expect(c.getByText('Jouw onderwerpen (1 van 5)')).toBeVisible();
  await c.getByRole('searchbox').fill('perfectum'); await c.locator('.gram-pick').last().getByRole('button').first().click(); await expect(c.getByText('Jouw onderwerpen (2 van 5)')).toBeVisible();
  await c.getByLabel('Wens voor de AI').fill('Zinnen over reizen'); await shot('samen'); await c.getByRole('button', {name: 'Opslaan'}).click();
  await expect(c.getByRole('status')).toContainText('volgende dagelijkse oefening'); expect(sent[0]).toMatchObject({p_student: nl, p_mode: 'mix', p_note: 'Zinnen over reizen'}); expect(sent[0].p_goals).toHaveLength(2);
  await page.reload(); await page.getByText('Grammatica en instellingen', {exact: true}).click({timeout: 20_000}); await expect(c.getByRole('radio', {name: 'Samen'})).toHaveAttribute('aria-checked', 'true', {timeout: 20_000}); await expect(c.locator('.gram-pick .on')).toHaveCount(2);
  await c.locator('.gram-pick .on').first().click(); await c.getByRole('radio', {name: 'Ik kies'}).click(); await c.getByRole('button', {name: 'Opslaan'}).click();
  await expect(c.getByRole('status')).toContainText('vanaf morgen'); expect(sent[1].p_mode).toBe('teacher'); expect(sent[1].p_goals).toHaveLength(1);
  await page.setViewportSize({width: 375, height: 812}); await shot('mobiel'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
