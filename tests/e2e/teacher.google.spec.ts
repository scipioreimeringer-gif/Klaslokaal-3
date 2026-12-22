// v137: own Google appointments with title, refreshed when the teacher comes back. Google itself is played; nothing is stored.
import {test, expect} from '@playwright/test';

test('v137: choose the titles, see the appointment by name, and it refreshes by itself', async ({page}) => {
  let titles = false, syncs = 0; const sent: unknown[] = [];
  const day = new Date(); day.setHours(12, 0, 0, 0); const end = new Date(+day + 3600e3);
  await page.route('**/api/calendar/**', r => { const a = new URL(r.request().url()).pathname.replace('/api/calendar/', '');
    if (a === 'status') return r.fulfill({json: {configured: true, migration: true, connected: true, email: 'zaak@teachyrooms.test', calendar_id: 'les', calendar_name: 'Lessen', status: 'ok', confirmed: true, is_teacher: true, sync_teaching: true, busy_only: true, push: true, shield: false,
      busy: {calendars: [{id: 'prive', name: 'Privé', ...(titles ? {titles} : {})}], at: null, error: null}, import: null}});
    if (a === 'calendars') return r.fulfill({json: {calendars: [{id: 'les', name: 'Lessen', primary: false}], readable: [{id: 'les', name: 'Lessen'}, {id: 'prive', name: 'Privé'}]}});
    if (a === 'busy-from') { const b = r.request().postDataJSON(); sent.push(b); titles = b.titles; return r.fulfill({json: {ok: true}}); }
    if (a === 'sync') { syncs++; return r.fulfill({json: {applied: 0}}); }
    return r.fulfill({json: {migration: false, connected: false}}); });
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: [{id: '00000000-0000-4000-8000-000000000137', owner_id: 'x', kind: 'busy', external_id: 'g:1:0', title: titles ? 'Tandarts' : 'Bezet', notes: '', starts_at: day.toISOString(), ends_at: end.toISOString(), timezone: 'UTC', blocks_lessons: true}]}));
  await page.goto('/agenda'); const item = page.locator('.agenda-item.k-block');
  await expect(item.first()).toContainText('Bezet', {timeout: 20_000});
  await page.getByRole('button', {name: /Google Calendar verbonden/}).click(); const box = page.getByLabel(/Ook de titel tonen/);
  await expect(page.getByRole('checkbox', {name: 'Privé'})).toBeChecked(); await expect(box).not.toBeChecked();
  await box.click(); await expect(box).toBeChecked(); expect(sent).toEqual([{ids: ['prive'], titles: true}]);
  await expect(item.first()).toContainText('Tandarts'); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-titles.png', fullPage: true});
  await item.first().click(); await expect(page.getByRole('dialog')).toContainText('Tandarts'); await page.keyboard.press('Escape');
  const before = syncs; await page.evaluate(() => { const n = Date.now; Date.now = () => n() + 60e3; window.dispatchEvent(new Event('focus')); }); await expect.poll(() => syncs, {timeout: 10_000}).toBeGreaterThan(before);
});
