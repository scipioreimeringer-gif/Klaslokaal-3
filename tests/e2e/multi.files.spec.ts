// Files in the chat with the fictional accounts (test project): both ways, on a phone too, nobody else, and gone when removed.
import {test, expect, type Browser} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
import {as, relations} from './db';
import {env, statePath, type Role} from './env';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const mark = 'e2e-bestand ' + Date.now(), PDF = Buffer.from('%PDF-1.4 ' + mark);
async function chat(browser: Browser, role: Role, who: string, phone = false) {
  const c = await browser.newContext({locale: 'nl-NL', storageState: statePath(role), ...(phone ? {viewport: {width: 390, height: 664}, isMobile: true, hasTouch: true} : {})}), p = await c.newPage();
  await p.goto('/'); await p.getByRole('button', {name: /^Berichten/}).click(); const box = p.getByRole('dialog', {name: 'Berichten'}), row = box.locator('.chat-list button', {hasText: who});
  await expect(row.or(box.locator('.chat-form')).first()).toBeVisible({timeout: 20_000}); if (await row.count()) await row.first().click(); await expect(box.locator('.chat-form')).toBeVisible();
  return {p, box, pick: (name: string, mimeType: string, buffer: Buffer) => box.locator('input[type=file]').setInputFiles({name, mimeType, buffer})};
}
test.afterEach(async () => {
  for (const r of ['teacher', 'studentNl'] as Role[]) { const d = await as(r), me = (await d.auth.getUser()).data.user!.id, {data} = await d.from('chat_messages').select('id,file_path').eq('sender_id', me).like('file_name', 'e2e-bestand%');
    for (const m of data || []) { await d.from('chat_messages').delete().eq('id', m.id); await d.storage.from('chat-files').remove([m.file_path]); } }
});
test('chat files: teacher ↔ student, the same bytes, an image on a phone; removed = gone', async ({browser}) => {
  const T = await as('teacher'), S = await as('studentNl'), t = await chat(browser, 'teacher', 'Lisa Test'), s = await chat(browser, 'studentNl', 'Test', true);
  await t.pick(mark + '.pdf', 'application/pdf', PDF); await expect(t.box.locator('.bubble.mine a.chat-file', {hasText: mark})).toHaveAttribute('href', /token=/);
  const got = s.box.locator('.bubble:not(.mine) a.chat-file', {hasText: mark}); await expect(got).toHaveAttribute('href', /token=/, {timeout: 15_000});
  const url = (await got.getAttribute('href'))!, r = await s.p.request.get(url); expect(r.status()).toBe(200); expect(r.headers()['content-type']).toContain('application/pdf'); expect(await r.body()).toEqual(PDF);
  expect((await s.p.request.get(url.replace(/token=.*/, ''))).ok(), 'without the link there is no file').toBe(false);
  await s.pick(mark + '.png', 'image/png', PNG); const img = t.box.locator(`.bubble:not(.mine) img[alt="${mark}.png"]`); await expect(img).toBeVisible({timeout: 15_000}); await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  expect(await s.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const path = (await T.from('chat_messages').select('file_path').eq('file_name', mark + '.pdf').single()).data!.file_path as string;
  t.p.on('dialog', d => void d.accept()); await t.box.locator('.bubble.mine', {hasText: mark}).getByRole('button', {name: 'Bericht verwijderen'}).click(); await expect(t.box.locator('.bubble.mine', {hasText: mark})).toHaveCount(0); await expect(got).toHaveCount(0, {timeout: 15_000});
  await expect.poll(async () => !!(await S.storage.from('chat-files').download(path)).error).toBe(true); await t.p.context().close(); await s.p.context().close();
});
test('chat files: another student and a visitor cannot read, add or remove; wrong kinds and too large are refused', async ({browser}) => {
  test.setTimeout(100_000); // sends a file of 20 MB
  const T = await as('teacher'), S = await as('studentNl'), O = await as('studentPt'), {nl} = await relations(), id = async (d: typeof T) => (await d.auth.getUser()).data.user!.id;
  const t = await chat(browser, 'teacher', 'Lisa Test'); await t.pick(mark + '-2.pdf', 'application/pdf', PDF); await expect(t.box.locator('.bubble.mine a.chat-file', {hasText: mark})).toHaveAttribute('href', /token=/);
  const path = (await T.from('chat_messages').select('file_path').eq('file_name', mark + '-2.pdf').single()).data!.file_path as string, anon = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
  const put = (d: typeof T, who: string, ext = 'pdf', type = 'application/pdf', body: Buffer = PDF) => d.storage.from('chat-files').upload(`${nl}/${who}/${crypto.randomUUID()}.${ext}`, new Blob([new Uint8Array(body)], {type}), {contentType: type});
  for (const d of [O, anon]) { const f = d.storage.from('chat-files'); expect((await f.download(path)).error).not.toBeNull(); expect((await f.createSignedUrl(path, 60)).error).not.toBeNull(); expect((await f.list(path.split('/').slice(0, 2).join('/'))).data || []).toEqual([]); await f.remove([path]); expect((await put(d, await id(O))).error).not.toBeNull(); }
  await S.storage.from('chat-files').remove([path]); expect((await S.storage.from('chat-files').download(path)).error, 'still there: only the sender can remove it').toBeNull();
  expect((await put(S, await id(T))).error, 'not in the name of the teacher').not.toBeNull(); expect((await put(S, await id(S), 'html', 'text/html')).error).not.toBeNull(); expect((await put(S, await id(S), 'pdf', 'application/pdf', Buffer.alloc(20 * 1024 * 1024 + 1))).error).not.toBeNull();
  await t.pick('e2e-bestand.exe', 'application/octet-stream', PDF); await expect(t.box.getByRole('alert')).toContainText('Dit soort bestand kan niet');
  await t.pick('e2e-bestand-leeg.pdf', 'application/pdf', Buffer.alloc(0)); await expect(t.box.getByRole('alert')).toContainText('te groot'); await t.p.context().close();
});
