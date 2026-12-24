// v145: who chooses the grammar of the daily practice. The database part is in tests/db/v145; here its answers are played.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v145: AI chooses, together or I choose; suggestions, search, wish and save', async ({page}) => {
  const {nl} = await relations(); const sent: {p_student: string; p_mode: string; p_goals: string[]; p_note: string}[] = []; let row: object[] = [];
  await page.route('**/rest/v1/daily_grammar*', r => r.fulfill({json: row}));
  await page.route('**/rest/v1/rpc/set_daily_grammar', r => { const b = r.request().postDataJSON(); sent.push(b); row = [{mode: b.p_mode, goal_ids: b.p_goals, note: b.p_note}]; return r.fulfill({json: sent.length === 1 ? 'today' : 'tomorrow'}); });
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-grammatica-${n}.png`, fullPage: true}); };
  await page.goto('/leerlingen?student=' + nl); const c = page.locator('.gram');
  await expect(c.getByRole('radio', {name: 'AI kiest'})).toHaveAttribute('aria-checked', 'true', {timeout: 20_000}); await expect(c.getByRole('button', {name: 'Opslaan'})).toHaveCount(0);
  await c.getByRole('radio', {name: 'Samen'}).click(); await expect(c.getByRole('button', {name: 'Opslaan'})).toBeDisabled(); await expect(c.getByText('De AI stelt voor')).toBeVisible();
  await c.locator('.gram-pick button').first().click(); await expect(c.getByText('Jouw onderwerpen (1 van 5)')).toBeVisible();
  await c.getByRole('searchbox').fill('perfectum'); await c.locator('.gram-pick').last().getByRole('button').first().click(); await expect(c.getByText('Jouw onderwerpen (2 van 5)')).toBeVisible();
  await c.getByLabel('Wens voor de AI').fill('Zinnen over reizen'); await shot('samen'); await c.getByRole('button', {name: 'Opslaan'}).click();
  await expect(c.getByRole('status')).toContainText('volgende dagelijkse oefening'); expect(sent[0]).toMatchObject({p_student: nl, p_mode: 'mix', p_note: 'Zinnen over reizen'}); expect(sent[0].p_goals).toHaveLength(2);
  await page.reload(); await expect(c.getByRole('radio', {name: 'Samen'})).toHaveAttribute('aria-checked', 'true', {timeout: 20_000}); await expect(c.locator('.gram-pick .on')).toHaveCount(2);
  await c.locator('.gram-pick .on').first().click(); await c.getByRole('radio', {name: 'Ik kies'}).click(); await c.getByRole('button', {name: 'Opslaan'}).click();
  await expect(c.getByRole('status')).toContainText('vanaf morgen'); expect(sent[1].p_mode).toBe('teacher'); expect(sent[1].p_goals).toHaveLength(1);
  await page.setViewportSize({width: 375, height: 812}); await shot('mobiel'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
