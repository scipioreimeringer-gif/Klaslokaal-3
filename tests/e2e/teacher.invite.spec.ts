// v135: the invitation link brings a new student straight into the classroom and keeps working; an existing account still logs in.
// One fixed fictional account (e2e-proefles@teachyrooms.test, made by the link itself); the student profile is removed again.
import {test, expect, type Browser, type Page} from '@playwright/test';
import {as, relations} from './db';

const stranger = (browser: Browser) => browser.newContext({storageState: {cookies: [], origins: []}});
test('v135: invitation link', async ({browser, page}) => {
  test.setTimeout(150_000);
  const db = await as('teacher'), {nl} = await relations(), uid = (await db.auth.getUser()).data.user!.id, email = 'e2e-proefles@teachyrooms.test';
  await db.from('students').delete().eq('email', email);
  const ins = await db.from('students').insert({teacher_id: uid, name: 'E2E Proefles', email, subject: 'Nederlands', curriculum_subject: 'nl'}).select('id').single();
  expect(ins.error, ins.error?.message).toBeNull(); const sid = ins.data!.id as string;
  const link = async () => { await page.goto('/leerlingen?student=' + sid); await page.getByRole('button', {name: 'Uitnodigingslink'}).click(); return page.locator('.card.invite input').inputValue(); };
  try {
    const url = await link();
    if (process.env.ZZ_SHOT) await page.locator('.card.invite').screenshot({path: process.env.ZZ_SHOT + '-card.png'});
    const inRoom = async (p: Page) => { await expect(p).toHaveURL(new RegExp('/klaslokaal/live\\?student=' + sid), {timeout: 40_000}); await expect(p.frameLocator('iframe.live-frame').locator('.dock')).toBeVisible({timeout: 40_000}); };
    const a = await stranger(browser), p = await a.newPage(); await p.goto(url);
    await expect(p.getByRole('heading', {name: 'Ben jij E2E Proefles?'})).toBeVisible({timeout: 30_000}); await expect(p.getByText('e…@teachyrooms.test')).toBeVisible();
    if (process.env.ZZ_SHOT) await p.screenshot({path: process.env.ZZ_SHOT + '-ask.png'});
    await p.getByRole('button', {name: 'Ja, naar de les'}).click(); await inRoom(p);
    if (process.env.ZZ_SHOT) await p.screenshot({path: process.env.ZZ_SHOT + '-room.png'});
    await p.goto(url); await inRoom(p);                                                              // same device again
    await p.goto('/'); await expect(p.getByRole('heading', {name: 'Koppel je account'})).toBeVisible({timeout: 20_000}); // outside the classroom: connect first
    if (process.env.ZZ_SHOT) await p.screenshot({path: process.env.ZZ_SHOT + '-connect.png'});
    await p.goto('/koppelen?k=1766400000000.' + '0'.repeat(64)); await expect(p.getByText('Deze link is verlopen')).toBeVisible({timeout: 20_000}); // a made-up proof connects nothing
    await p.getByRole('link', {name: 'Terug naar de les'}).click(); await inRoom(p); await a.close();
    const b = await stranger(browser), q = await b.newPage(); await q.setViewportSize({width: 390, height: 800}); await q.goto(url);   // the same link on a phone
    await q.getByRole('button', {name: 'Ja, naar de les'}).click(); await inRoom(q); await b.close();
    // an address with its own account is never opened by a link
    const r = await db.rpc('create_student_invitation', {target_student: nl}); expect(r.error).toBeNull();
    const c = await stranger(browser), o = await c.newPage(); await o.goto('/uitnodiging?token=' + r.data); await o.getByRole('button', {name: 'Ja, naar de les'}).click();
    await expect(o.getByRole('button', {name: 'Inloggen met Google'})).toBeVisible({timeout: 20_000}); await c.close();
    await page.goto('/uitnodiging?token=' + r.data); await expect(page.getByRole('status')).toContainText('Je bent hier ingelogd als', {timeout: 20_000}); // the teacher tries the link
  } finally { await db.from('students').delete().eq('id', sid); }
});
