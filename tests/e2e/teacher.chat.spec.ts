// v149: bell and chat. Notifications and messages are played; nothing is stored.
import {test, expect, type Page} from '@playwright/test';
import {relations} from './db';

async function play(page: Page) {
  const {nl} = await relations(), now = Date.now(), iso = (m: number) => new Date(now + m * 60e3).toISOString();
  const sent: Record<string, unknown>[] = [], calls: string[] = [];
  const msg = (id: string, o: object) => ({id, student_id: nl, sender_id: null, from_teacher: false, body: '', file_path: null, file_name: null, file_size: null, assignment_id: null, created_at: iso(-60), read_at: null, assignments: null, ...o});
  const list = [msg('m1', {body: 'Hoi! Kijk eens op https://voorbeeld.nl/oefening. <b>x</b>'}), msg('m2', {file_path: nl + '/x/y.pdf', file_name: 'Werkblad verleden tijd.pdf', file_size: 240000, created_at: iso(-50)})];
  await page.route('**/rest/v1/notifications*', r => r.fulfill({json: [
    {id: 'n1', student_id: nl, kind: 'lesson_cancelled', ref_id: null, data: {starts_at: iso(3000)}, created_at: iso(-5), read_at: null},
    {id: 'n2', student_id: nl, kind: 'lesson_moved', ref_id: null, data: {starts_at: iso(6000), from: iso(5000)}, created_at: iso(-90), read_at: iso(-80)}]}));
  await page.route('**/rest/v1/rpc/{notifications_seen,notification_read,notifications_read_all,chat_read}', r => { calls.push(r.request().url().split('/').pop()!); return calls.at(-1) === 'notifications_seen' ? r.fulfill({json: []}) : r.fulfill({status: 204, body: ''}); });
  await page.route('**/rest/v1/rpc/chat_overview', r => r.fulfill({json: [{student_id: nl, last_at: iso(-50), last_body: '', last_file: 'Werkblad verleden tijd.pdf', last_homework: false, last_mine: false, unread: 2}]}));
  await page.route('**/rest/v1/chat_messages*', r => {
    if (r.request().method() !== 'POST') return r.fulfill({json: [...list].reverse()});
    const b = r.request().postDataJSON(); sent.push(b); list.push(msg('s' + sent.length, {...b, from_teacher: true, created_at: iso(0), assignments: b.assignment_id ? {title: 'Werkwoorden', due_at: null} : null})); return r.fulfill({status: 201, body: ''}); });
  await page.route('**/rest/v1/assignments?select=id%2Ctitle&*', r => r.fulfill({json: [{id: '00000000-0000-4000-8000-000000000149', title: 'Werkwoorden'}]}));
  await page.route('**/storage/v1/object/sign/chat-files', r => r.fulfill({json: [{path: nl + '/x/y.pdf', signedURL: '/object/sign/chat-files/y.pdf?token=t', error: null}]}));
  await page.route('**/storage/v1/object/chat-files/**', r => r.fulfill({json: {Key: 'k', Id: 'i'}}));
  return {sent, calls, nl};
}
const shot = async (page: Page, n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-' + n + '.png'}); };

for (const [size, viewport] of [['phone', {width: 393, height: 852}], ['desktop', {width: 1280, height: 800}]] as const) test('v149: bell and chat on a ' + size, async ({page}) => {
  await page.setViewportSize(viewport); const {sent, calls, nl} = await play(page); await page.goto('/');
  const inside = async (sel: string) => { const b = (await page.locator(sel).boundingBox())!; expect(b.x, sel).toBeGreaterThanOrEqual(0); expect(b.x + b.width, sel).toBeLessThanOrEqual(viewport.width); };
  const bell = page.getByRole('button', {name: /^Meldingen en taken/}), chat = page.getByRole('button', {name: /^Berichten/});
  await expect(chat.locator('.top-count')).toHaveText('2', {timeout: 20_000}); await inside('.langpick'); const lp=(await page.locator('.langpick').boundingBox())!; expect(viewport.width-lp.x-lp.width,'top right').toBeLessThan(40); await shot(page, size + '-top');
  await bell.click(); const panel = page.locator('.bell-panel');
  await expect(panel.getByText('Les geannuleerd')).toBeVisible(); await expect(panel.getByText('Les verplaatst')).toBeVisible(); await expect(panel.getByText('Lisa Test').first()).toBeVisible();
  await expect(panel.getByRole('link', {name: 'Alle taken'})).toHaveAttribute('href', '/taken'); await inside('.bell-panel'); await shot(page, size + '-bell');
  // v173: looking at the list marks nothing; the button does, at once
  expect(calls).toEqual([]); await expect(bell.locator('.top-count')).toHaveText('1'); await expect(panel.locator('.bell-row.fresh')).toHaveCount(1); await expect(panel.getByText('5 minuten geleden')).toBeVisible();
  await panel.getByRole('button', {name: 'Alles als gelezen markeren'}).click(); await expect(bell.locator('.top-count')).toHaveCount(0); await expect(panel.getByText('Je bent helemaal bij!')).toBeVisible(); expect(calls).toEqual(['notifications_read_all']);
  await expect(panel.getByRole('link', {name: 'Alle meldingen bekijken'})).toHaveAttribute('href', '/meldingen');
  await page.keyboard.press('Escape'); await expect(panel).toHaveCount(0);

  await chat.click(); const box = page.getByRole('dialog', {name: 'Berichten'}); await expect(box.locator('.chat-list button').first()).toContainText('Lisa Test'); await shot(page, size + '-list');
  await box.locator('.chat-list button').first().click();
  const link = box.getByRole('link', {name: 'https://voorbeeld.nl/oefening'}); await expect(link).toHaveAttribute('href', 'https://voorbeeld.nl/oefening'); await expect(link).toHaveAttribute('rel', /noopener/);
  await expect(box.locator('.bubble').first()).toContainText('<b>x</b>'); await expect(box.locator('a.chat-file')).toHaveAttribute('href', /token=t/); await expect.poll(() => calls.includes('chat_read')).toBe(true);
  await box.getByRole('textbox').fill('Goed gedaan!'); await box.getByRole('button', {name: 'Versturen', exact: true}).click(); await expect(box.locator('.bubble.mine')).toContainText('Goed gedaan!'); await expect(box.getByRole('textbox')).toHaveValue('');
  await box.getByRole('button', {name: 'Huiswerk delen'}).click(); await box.locator('.chat-hw button').click(); await expect(box.locator('.bubble.mine a.chat-file')).toHaveAttribute('href', new RegExp('student=' + nl + '&tab=huiswerk'));
  const up = box.locator('input[type=file]'); await up.setInputFiles({name: 'x.html', mimeType: 'text/html', buffer: Buffer.from('x')}); await expect(box.getByRole('alert')).toContainText('Dit soort bestand kan niet');
  await up.setInputFiles({name: 'Les 3.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4')}); await expect.poll(() => sent.length).toBe(3);
  expect(sent[2].file_name).toBe('Les 3.pdf'); expect(String(sent[2].file_path)).toMatch(new RegExp('^' + nl + '/[0-9a-f-]{36}/[0-9a-f-]{36}\\.pdf$'));
  await inside('.chat'); await inside('.chat-form'); await expect(box.getByText('Les 3.pdf')).toBeInViewport(); await shot(page, size + '-chat');
  await page.keyboard.press('Escape'); await expect(box).toHaveCount(0);
});
test('v149: before the database update there is no chat button and the bell still shows the tasks', async ({page}) => {
  const gone = (r: import('@playwright/test').Route) => r.fulfill({status: 404, json: {code: 'PGRST202', message: 'not found'}});
  await page.route('**/rest/v1/rpc/chat_overview', gone); await page.route('**/rest/v1/notifications*', gone);
  await page.goto('/'); await page.getByRole('button', {name: /^Meldingen en taken/}).click(); await expect(page.locator('.bell-panel').getByText('Meldingen laden lukt nu niet. Probeer het zo opnieuw.')).toBeVisible();
  await expect(page.getByRole('button', {name: /^Berichten/})).toHaveCount(0);
});
