// v142: lesson price on the student's page and, in the agenda, for one lesson, later ones, or the lessons you tick.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';
import {applyPrice, keepOldPrice} from '../../lib/pricing';

test('v142: prices in the test database: paid, past and website lessons keep theirs', async () => {
  const db = await as('teacher'), {data: {user}} = await db.auth.getUser(), uid = user!.id;
  // a fictional student of its own, removed again at the end
  const made = await db.from('students').insert({teacher_id: uid, name: 'Prijs Test', email: `prijs-${Date.now()}@teachyrooms.test`, subject: 'test'}).select('id').single();
  expect(made.error).toBeNull(); const student = made.data!.id as string;
  try {
    const at = (y: number, d: number) => new Date(Date.UTC(y, 0, d, 3)).toISOString(), end = (y: number, d: number) => new Date(Date.UTC(y, 0, d, 3, 30)).toISOString();
    const L = (y: number, d: number, o: object = {}) => ({student_id: student, teacher_id: uid, created_by: uid, starts_at: at(y, d), ends_at: end(y, d), timezone: 'Europe/Amsterdam', language: 'nl', ...o});
    // all with the same keys: one insert of several rows gives a missing key the value null
    const base = {status: 'scheduled', payment_status: 'open', price_cents: null as number | null, currency: null as string | null};
    const ins = await db.from('lessons').insert([L(2019, 5, base), L(2041, 1, base), L(2041, 2, {...base, payment_status: 'paid'}), L(2041, 3, {...base, price_cents: 2000, currency: 'EUR'}), L(2041, 4, base)]).select('id,starts_at').order('starts_at');
    expect(ins.error).toBeNull(); const ids = ins.data!.map(x => x.id as string);
    const prices = async () => (await db.from('lessons').select('price_cents,currency').eq('student_id', student).order('starts_at')).data!.map(x => x.price_cents);
    const tariff = async () => (await db.from('student_billing').select('price_cents,currency').eq('student_id', student).single()).data;
    expect(await applyPrice(db, {student, scope: 'new', cents: 5000, currency: 'USD'})).toEqual({error: '', count: 0});
    expect(await prices()).toEqual([null, null, null, 2000, null]);                                // shown with the standard price of 50
    expect(await applyPrice(db, {student, scope: 'coming', cents: 6000, currency: 'EUR'})).toEqual({error: '', count: 3});
    expect(await prices()).toEqual([5000, 6000, 5000, 6000, 6000]); expect(await tariff()).toEqual({price_cents: 6000, currency: 'EUR'});   // past and paid: still 50
    expect(await applyPrice(db, {student, scope: 'one', cents: 100, currency: 'EUR', lesson: {id: ids[1], starts_at: at(2041, 1)}})).toEqual({error: '', count: 1});
    expect(await applyPrice(db, {student, scope: 'pick', cents: 200, currency: 'EUR', ids: [ids[0], ids[4]]})).toEqual({error: '', count: 2});
    expect(await prices()).toEqual([200, 100, 5000, 6000, 200]); expect((await tariff())!.price_cents).toBe(6000);
    expect(await applyPrice(db, {student, scope: 'from', cents: 7000, currency: 'EUR', lesson: {id: ids[3], starts_at: at(2041, 3)}})).toEqual({error: '', count: 2});
    expect(await prices()).toEqual([200, 100, 5000, 7000, 7000]); expect((await tariff())!.price_cents).toBe(7000);
    expect(await keepOldPrice(db, student)).toBe('');
    // another account can change nothing here
    expect((await applyPrice(await as('studentNl'), {student, scope: 'pick', cents: 1, currency: 'EUR', ids})).count).toBe(0); expect(await prices()).toEqual([200, 100, 5000, 7000, 7000]);
  } finally { await db.from('lessons').delete().eq('student_id', student); await db.from('student_billing').delete().eq('student_id', student); await db.from('students').delete().eq('id', student); }
  expect((await db.from('students').select('id').eq('id', student)).data).toEqual([]);
});

test('v142: the screens: price with the student; in the agenda one lesson or the ones you tick', async ({page}) => {
  const {nl} = await relations(), noon = new Date(); noon.setHours(12, 0, 0, 0); const at = (d: number, h: number) => new Date(+noon + (d * 24 + h) * 3600e3).toISOString();
  const lessons = [0, 1, 2].map(n => ({id: '00000000-0000-4000-8000-00000000142' + n, student_id: nl, starts_at: at(0, n * 2 - 2), ends_at: at(0, n * 2 - 1), timezone: 'Europe/Amsterdam', status: 'scheduled', language: 'nl', price_cents: 2000, currency: 'EUR', payment_status: n === 2 ? 'paid' : 'open', series_id: null, created_via: 'teacher'}));
  const sent: {url: string; body: unknown}[] = [];
  await page.route('**/rest/v1/lessons*', r => { const q = new URL(r.request().url()).searchParams, m = r.request().method(), t = q.get('teacher_id')?.replace('eq.', '');
    if (m === 'GET') return r.fulfill({json: t || q.get('student_id') ? lessons.map(l => ({...l, teacher_id: t || 'x'})) : []});
    if (m !== 'PATCH') return r.abort(); sent.push({url: decodeURIComponent(r.request().url()), body: r.request().postDataJSON()}); return r.fulfill({json: lessons.slice(0, 2).map(l => ({id: l.id}))}); });
  await page.route('**/rest/v1/student_billing*', r => { if (r.request().method() === 'GET') return r.fulfill({json: r.request().headers().accept?.includes('object') ? {student_id: nl, price_cents: 2000, currency: 'EUR'} : [{student_id: nl, price_cents: 2000, currency: 'EUR'}]});
    sent.push({url: 'tariff', body: r.request().postDataJSON()}); return r.fulfill({status: 201, body: ''}); });
  await page.route('**/rest/v1/personal_events*', r => r.fulfill({json: []}));
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-prijs-${n}.png`}); };

  await page.goto('/leerlingen?student=' + nl); const p = page.locator('.student-price'); await page.locator('.ph-gear').click({timeout: 20_000});   // v230: behind Instellingen
  await expect(p).toContainText(/Lesprijs\s*€\s?20,00/, {timeout: 20_000}); await shot('leerling'); await p.getByRole('button', {name: 'Wijzigen'}).click();
  await p.getByLabel('Prijs per les').fill('27,50'); await shot('leerling-open'); await p.getByRole('button', {name: 'Opslaan'}).click();
  await expect(p.getByRole('status')).toContainText('2 lessen aangepast'); expect(sent.at(-1)).toMatchObject({url: 'tariff', body: {student_id: nl, price_cents: 2750, currency: 'EUR'}});

  await page.goto('/agenda'); sent.length = 0; const open = async () => { await page.locator('.agenda-item.k-teach').first().click(); await page.getByRole('dialog').getByRole('button', {name: 'Wijzigen', exact: true}).last().click(); };
  await expect(page.locator('.agenda-item.k-teach')).toHaveCount(3, {timeout: 20_000}); const d = page.getByRole('dialog'), form = d.locator('.ld-price-form');
  await open(); await form.getByLabel('Prijs per les').fill('30'); await form.getByRole('button', {name: 'Opslaan'}).click(); await expect(d).toHaveCount(0);
  expect(sent).toHaveLength(1); expect(sent[0].url).toContain('id=in.(' + lessons[0].id + ')'); expect(sent[0].body).toEqual({price_cents: 3000, currency: 'EUR'});   // only this lesson, standard price untouched
  sent.length = 0; await open(); await form.getByRole('button', {name: 'Geldt voor'}).or(form.locator('.sel-field button, .sel button')).first().click(); await page.getByRole('option', {name: 'Lessen die ik kies'}).click();
  await expect(form.getByRole('checkbox')).toHaveCount(3); await expect(form.getByRole('checkbox').first()).toBeChecked(); await form.getByRole('checkbox').nth(1).check(); await shot('agenda-kies');
  expect((await form.locator('.sel').first().boundingBox())!.width).toBeGreaterThan(200);   // the whole choice is readable
  await form.getByLabel('Prijs per les').fill('35'); await form.getByRole('button', {name: 'Opslaan'}).click(); await expect(d).toHaveCount(0);
  expect(sent).toHaveLength(1); expect(sent[0].url).toContain('id=in.(' + lessons[0].id + ',' + lessons[1].id + ')');
});
