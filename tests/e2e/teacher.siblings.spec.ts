// v183: a lesson for both brothers/sisters or for one of them. The second profile and the lesson are played: nothing is stored.
import {test, expect, type Page} from '@playwright/test';
import {relations} from './db';
const LARS = '00000000-0000-4000-8000-000000001831', LES = '00000000-0000-4000-8000-000000001832';
type Row = Record<string, unknown> & {id: string};
async function family(page: Page, nl: string, only: string | null = null) {
  const saved: unknown[] = [], state = {only, me: ''}; const start = new Date(Date.now() + 5 * 60e3), end = new Date(+start + 3600e3);
  await page.route('**/rest/v1/students*', async r => { if (r.request().method() !== 'GET') return r.abort(); const u = new URL(r.request().url()), lars = u.searchParams.get('id') === 'eq.' + LARS; if (lars) u.searchParams.set('id', 'eq.' + nl);
    const x = await r.fetch({url: u.href}), j = await x.json() as Row | Row[], t = (Array.isArray(j) ? j : [j]).find(s => s?.teacher_id)?.teacher_id; if (t) state.me = String(t); const v = (s: Row) => s.id === nl ? {...s, name: 'Valerie'} : s, l = (s: Row) => ({...s, id: LARS, name: 'Lars'});
    if (!Array.isArray(j)) return r.fulfill({response: x, json: j?.id ? lars ? l(j) : v(j) : j}); const me = j.find(s => s.id === nl); return r.fulfill({response: x, json: me && !u.searchParams.get('id') ? [...j.map(v), l(me)] : j.map(lars ? l : v)}); });
  await page.route('**/rest/v1/lessons*', async r => { const m = r.request().method(); if (m === 'PATCH') { const b = r.request().postDataJSON(); saved.push(b); state.only = b.only_student; return r.fulfill({status: 204, body: ''}); } if (m !== 'GET') return r.abort();
    const row = {id: LES, student_id: nl, teacher_id: state.me, starts_at: start.toISOString(), ends_at: end.toISOString(), timezone: 'Europe/Amsterdam', language: 'nl', status: 'scheduled', series_id: null, cancelled_at: null, only_student: state.only, payment_status: null, price_cents: null, currency: null};
    return r.fulfill({json: /vnd\.pgrst\.object/.test(r.request().headers().accept || '') ? row : [row]}); });
  return saved;
}
test('v183: the agenda says both names; choose one child and back', async ({page}) => {
  const {nl} = await relations(); const saved = await family(page, nl); await page.goto('/agenda');
  const les = page.locator('.agenda-item.k-teach').first(); await expect(les).toContainText('Valerie & Lars', {timeout: 20_000}); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-samen.png'});
  await les.click(); const d = page.getByRole('dialog'); await expect(d.getByRole('button', {name: 'Valerie & Lars'})).toHaveAttribute('aria-pressed', 'true'); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-voorwie.png'});
  await d.getByRole('button', {name: 'Alleen Lars'}).click(); await expect(les).toContainText('Lars'); await expect(les).not.toContainText('Valerie'); expect(saved).toEqual([{only_student: LARS}]);
  await les.click(); await expect(d.getByRole('link', {name: /klaslokaal/i}).first()).toHaveAttribute('href', new RegExp('student=' + LARS)); await d.getByRole('button', {name: 'Valerie & Lars'}).click(); await expect(les).toContainText('Valerie & Lars'); expect(saved[1]).toEqual({only_student: null});
  await page.goto('/'); await expect(page.locator('.next-lesson')).toContainText('Valerie & Lars', {timeout: 20_000}); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-samen-dashboard.png'});
  await page.unrouteAll({behavior: 'ignoreErrors'});
});
test('v183: both classrooms know the lesson for both, only the planned one links it; the names are at the top', async ({page}) => {
  const {nl} = await relations(); await family(page, nl); const at = () => page.evaluate(() => { const b = (window as unknown as {teachyBridge?: {lessonStartsAt?: string | null; lessonId?: string | null}}).teachyBridge; return b ? [!!b.lessonStartsAt, b.lessonId || null] : null; });
  await page.goto('/klaslokaal/live?student=' + LARS); await expect.poll(at, {timeout: 25_000}).toEqual([true, null]);
  const f = page.frameLocator('iframe.live-frame'); await expect(f.getByRole('button', {name: 'Valerie'}).first()).toBeVisible({timeout: 25_000}); if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-klas-lars.png'});
  await f.getByLabel('Klaslokaal van').selectOption({label: 'Valerie (A2)'}); // the window before the lesson: here you say whose turn it is await expect(page).toHaveURL(new RegExp('student=' + nl)); await expect.poll(at, {timeout: 25_000}).toEqual([true, LES]);
  await page.unrouteAll({behavior: 'ignoreErrors'});
});
test('v183: a lesson for Lars alone is not in the classroom of Valerie', async ({page}) => {
  const {nl} = await relations(); await family(page, nl, LARS); await page.goto('/klaslokaal/live?student=' + nl);
  await expect.poll(() => page.evaluate(() => { const b = (window as unknown as {teachyBridge?: {lessonStartsAt?: string | null}}).teachyBridge; return b ? !!b.lessonStartsAt : null; }), {timeout: 25_000}).toBe(false); await page.unrouteAll({behavior: 'ignoreErrors'});
});
