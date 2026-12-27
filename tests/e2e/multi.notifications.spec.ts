// v175: notifications with the fictional accounts (test project): each opens its own content and is gone at once, on every
// device; seeing is never handing in or marking. What a test makes is removed again.
import {test, expect, devices, type Browser, type Page} from '@playwright/test';
import type {SupabaseClient} from '@supabase/supabase-js';
import {as, relations} from './db';
import {statePath, type Role} from './env';

const TAG = 'e2e-melding ', bell = (p: Page) => p.getByRole('button', {name: /^Meldingen en taken/}), badge = (p: Page) => bell(p).locator('.top-count'), panel = (p: Page) => p.locator('.bell-panel');
const shot = async (p: Page, n: string) => { if (process.env.ZZ_SHOT) await p.screenshot({path: process.env.ZZ_SHOT + '-' + n + '.png'}); };
const items = [{type: 'fill_in', prompt: 'Ik ___ naar huis.', answer: 'ga', accept: [], options: [], explanation: ''}];
const ANSWER = 'Interactief gemaakt: 0/1 automatisch goed.\n\n1. Ik ___ naar huis.\n   Antwoord: wandelde';
let T: SupabaseClient, S: SupabaseClient, P: SupabaseClient, nl = '', pt = '';
const uid = async (d: SupabaseClient) => (await d.auth.getUser()).data.user!.id;
async function clear() { for (const d of [T, S, P]) for (const p_learner of [true, false]) await d.rpc('notifications_read_all', {p_learner, p_until: new Date(Date.now() + 3600e3).toISOString()}); }
async function give(student: string, title: string) {
  const {error} = await T.from('assignments').insert({student_id: student, title: TAG + title, instructions: 'x', exercises: {title: TAG + title, items}, origin: 'teacher', published_at: new Date().toISOString()}); expect(error).toBeNull();
  return (await T.from('assignments').select('id').eq('title', TAG + title).eq('student_id', student).single()).data!.id as string;
}
async function handIn(d: SupabaseClient, id: string) { expect((await d.from('homework_submissions').insert({assignment_id: id, student_user_id: await uid(d), answer: ANSWER})).error).toBeNull(); return (await T.from('homework_submissions').select('id').eq('assignment_id', id).single()).data!.id as string; }
const feedback = async (sid: string, text: string) => expect((await T.rpc('save_homework_review', {sid, draft: null, feedback: text, publish: true})).error).toBeNull();
const unread = async (d: SupabaseClient) => ((await d.from('notifications').select('kind,ref_id,student_id').is('read_at', null)).data || []);
async function open(browser: Browser, role: Role, path = '/', phone = false) { const c = await browser.newContext({locale: 'nl-NL', storageState: statePath(role), ...(phone ? {...devices['iPhone 13'], defaultBrowserType: undefined} : {})}); const p = await c.newPage(); await p.goto(path); return p; }
const wipe = async () => { await T.from('assignments').delete().like('title', TAG + '%'); };

test.beforeAll(async () => { T = await as('teacher'); S = await as('studentNl'); P = await as('studentPt'); ({nl, pt} = await relations()); });
test.beforeEach(async () => { const probe = await T.rpc('notification_read', {p_id: '00000000-0000-4000-8000-000000000000'}); test.skip(probe.error?.code === 'PGRST202', 'v175.sql has not been run in the test project'); await wipe(); await clear(); });
test.afterEach(async () => { await wipe(); });

test('v175: new homework: the list marks nothing, a click opens it and it stays read after a refresh', async ({browser}) => {
  const a = await give(nl, 'een'), b = await give(nl, 'twee'), p = await open(browser, 'studentNl');
  await expect(badge(p)).toHaveText('2', {timeout: 20_000}); await bell(p).click(); await expect(panel(p).locator('.bell-row.fresh')).toHaveCount(2); await expect(panel(p).getByText('zojuist').first()).toBeVisible(); await shot(p, 'student-bell');
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); await expect(badge(p)).toHaveText('2'); expect((await unread(S)).length).toBe(2);
  let loads = 0; p.on('request', r => { if (r.isNavigationRequest()) loads++; });
  await bell(p).click(); await panel(p).getByRole('link', {name: /Nieuw huiswerk: e2e-melding een/}).click();
  await expect(p.locator('.wk-ready .playing')).toContainText(TAG + 'een', {timeout: 20_000}); await expect(p.locator('.wk-play .exercise-player')).toBeVisible(); await expect(badge(p)).toHaveText('1'); expect(loads, 'no page load').toBe(0);
  // the second one while the page is already open
  await bell(p).click(); await expect(panel(p).locator('.bell-row.fresh')).toHaveCount(1); await panel(p).getByRole('link', {name: /melding twee/}).first().click(); await expect(p.locator('.wk-ready .playing')).toContainText(TAG + 'twee'); await expect(badge(p)).toHaveCount(0);
  await bell(p).click(); await expect(panel(p).getByText('Je bent helemaal bij!')).toBeVisible(); await shot(p, 'student-calm');
  await p.reload(); await expect(p.locator('.wk-ready .playing')).toBeVisible({timeout: 20_000}); await p.waitForTimeout(800); await expect(badge(p)).toHaveCount(0); expect(await unread(S)).toEqual([]);
  expect((await S.from('homework_submissions').select('id').in('assignment_id', [a, b])).data).toEqual([]); expect((await S.from('homework_progress').select('assignment_id').in('assignment_id', [a, b])).data).toEqual([]);
  await p.context().close();
});
test('v175: homework opened from the dashboard, without the bell', async ({browser}) => {
  await give(nl, 'een'); await give(nl, 'twee'); const p = await open(browser, 'studentNl'); await expect(badge(p)).toHaveText('2', {timeout: 20_000});
  await p.locator('.ov-today').getByRole('link', {name: TAG + 'twee'}).click(); await expect(p.locator('.wk-ready .playing')).toContainText(TAG + 'twee', {timeout: 20_000}); await expect(badge(p)).toHaveText('1');
  await p.locator('.wk-ready > li', {hasText: TAG + 'een'}).getByRole('button', {name: 'Start'}).click(); await expect(badge(p)).toHaveCount(0); await p.context().close();
});
test('v175: two students hand in at the same time; the teacher looks through the profile, only that one goes, nothing is marked', async ({browser}) => {
  const a = await give(nl, 'nl'), b = await give(pt, 'pt'); await clear(); const [sa] = await Promise.all([handIn(S, a), handIn(P, b)]);
  const p = await open(browser, 'teacher'); await expect(badge(p)).toHaveText('2', {timeout: 20_000}); await bell(p).click(); await expect(panel(p).locator('.fresh', {hasText: 'Lisa Test heeft je huiswerk gemaakt'})).toBeVisible(); await expect(panel(p).locator('.fresh', {hasText: 'João Teste heeft je huiswerk gemaakt'})).toBeVisible(); await shot(p, 'teacher-bell');
  await p.goto(`/leerlingen?student=${nl}&tab=huiswerk`); await expect(p.locator('.wk-list')).toBeVisible({timeout: 20_000}); await expect(badge(p)).toHaveText('2');
  await p.locator('.wk-row', {hasText: TAG + 'nl'}).locator('.wk-head').click(); await expect(p.getByText('wandelde').first()).toBeVisible(); await expect(badge(p)).toHaveText('1');
  expect((await T.from('homework_submissions').select('feedback_published_at').eq('id', sa).single()).data!.feedback_published_at).toBeNull(); expect((await unread(T)).map(x => x.student_id)).toEqual([pt]);
  await p.goto('/taken'); await expect(p.getByText(new RegExp('Huiswerk nakijken.*' + TAG + 'nl')).first()).toBeVisible({timeout: 20_000});   // still to be marked
  await bell(p).click(); await panel(p).locator('.fresh', {hasText: 'João Teste'}).click(); await expect(p.getByRole('heading', {level: 1, name: 'João Teste'})).toBeVisible({timeout: 20_000}); await expect(p.locator('.wk-row.open')).toContainText('wandelde'); await expect(badge(p)).toHaveCount(0); await p.context().close();
});
test('v175: feedback opens the corrections; new feedback on seen homework is news again, the same text is not', async ({browser}) => {
  const a = await give(nl, 'fb'), sid = await handIn(S, a); await clear(); await feedback(sid, 'Goed gedaan, let op de inversie.');
  const p = await open(browser, 'studentNl'); await expect(badge(p)).toHaveText('1', {timeout: 20_000}); await bell(p).click(); await panel(p).getByRole('link', {name: /Feedback op je huiswerk/}).click();
  await expect(p.locator('.wk-row.open')).toContainText('let op de inversie', {timeout: 20_000}); await expect(badge(p)).toHaveCount(0); await shot(p, 'student-feedback');
  await feedback(sid, 'Goed gedaan, let op de inversie.'); expect(await unread(S)).toEqual([]);
  await feedback(sid, 'Kijk ook naar zin 3.'); await bell(p).click(); await expect(badge(p)).toHaveText('1'); await panel(p).locator('.bell-row.fresh').click(); await expect(p.locator('.wk-row.open')).toContainText('Kijk ook naar zin 3.'); await expect(badge(p)).toHaveCount(0); await p.context().close();
});
test('v175: read on the phone, gone on the laptop; also in another tab', async ({browser}) => {
  test.setTimeout(100_000); // three devices and three planned waits of 3 seconds: 45 seconds ran out while the last page was still loading
  await give(nl, 'mobiel'); const laptop = await open(browser, 'studentNl'); await expect(badge(laptop)).toHaveText('1', {timeout: 20_000}); const tab = await laptop.context().newPage(); await tab.goto('/voortgang'); await expect(badge(tab)).toHaveText('1', {timeout: 20_000});
  const phone = await open(browser, 'studentNl', '/', true); await expect(badge(phone)).toHaveText('1', {timeout: 20_000}); await bell(phone).tap(); await expect(panel(phone)).toBeVisible(); const box = (await panel(phone).boundingBox())!, w = phone.viewportSize()!.width; expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(w); expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w); await shot(phone, 'phone-bell');
  await panel(phone).locator('.bell-row.fresh').tap(); await expect(phone.locator('.wk-ready .playing')).toContainText(TAG + 'mobiel', {timeout: 20_000}); await expect(badge(phone)).toHaveCount(0);
  const top = async () => (await phone.locator('.wk-ready .playing').boundingBox())!.y; await expect.poll(top, {message: 'the homework itself is on the screen, below the bar'}).toBeLessThan(200); await phone.waitForTimeout(400); expect(await top()).toBeGreaterThan(55); await shot(phone, 'phone-homework');
  await laptop.waitForTimeout(3100); await laptop.evaluate(() => window.dispatchEvent(new Event('focus'))); await expect(badge(laptop)).toHaveCount(0);
  await give(nl, 'tab'); await laptop.waitForTimeout(3100); for (const x of [laptop, tab]) { await x.evaluate(() => window.dispatchEvent(new Event('focus'))); await expect(badge(x)).toHaveText('1'); }
  await laptop.locator('.ov-today').waitFor(); await laptop.reload(); await laptop.locator('.ov-today').getByRole('link', {name: TAG + 'tab'}).click(); await expect(badge(laptop)).toHaveCount(0, {timeout: 20_000}); await expect(badge(tab)).toHaveCount(0); await phone.context().close(); await laptop.context().close();
});
test('v175: homework that was deleted meanwhile: a calm text, and the notification does not come back', async ({browser}) => {
  await give(nl, 'weg'); await give(nl, 'blijft'); const p = await open(browser, 'studentNl'); await expect(badge(p)).toHaveText('2', {timeout: 20_000}); await bell(p).click(); await expect(panel(p).locator('.fresh', {hasText: 'melding weg'})).toBeVisible(); await p.waitForTimeout(500);
  await T.from('assignments').delete().eq('title', TAG + 'weg'); await panel(p).locator('.fresh', {hasText: 'melding weg'}).click(); await expect(p.getByText('Dit onderdeel bestaat niet meer.', {exact: false})).toBeVisible({timeout: 20_000}); await expect(badge(p)).toHaveText('1');
  await p.goto('/meldingen'); await expect(p.locator('.bell-row.gone').filter({hasText: 'melding weg'}).first()).toContainText('Niet meer beschikbaar', {timeout: 20_000}); await expect(badge(p)).toHaveText('1'); await shot(p, 'page'); await p.context().close();
});
test('v175: a lesson, a message and new words open at the right place; mark all', async ({browser}) => {
  const at = new Date(Date.now() + 47 * 86400e3); at.setUTCHours(3, 20, 0, 0); let lesson = '', msg = ''; const term = 'e2ewoord' + Date.now();
  try {
    expect((await T.from('lessons').insert({student_id: nl, teacher_id: await uid(T), starts_at: at.toISOString(), ends_at: new Date(+at + 1800e3).toISOString(), timezone: 'UTC'})).error).toBeNull(); lesson = (await T.from('lessons').select('id').eq('student_id', nl).eq('starts_at', at.toISOString()).single()).data!.id;
    msg = (await T.from('chat_messages').insert({student_id: nl, body: TAG}).select('id').single()).data!.id; expect((await T.from('vocab_items').insert({student_id: nl, term, translation: 'x', source: 'teacher'})).error).toBeNull();
    const p = await open(browser, 'studentNl'); await expect(badge(p)).toHaveText('3', {timeout: 20_000}); await bell(p).click(); await shot(p, 'student-kinds');
    await panel(p).getByRole('link', {name: /Nieuw bericht van/}).click(); await expect(p.locator('.bubble', {hasText: TAG.trim()}).last()).toBeVisible(); await expect(badge(p)).toHaveText('2'); await p.keyboard.press('Escape');
    await bell(p).click(); await panel(p).getByRole('link', {name: /Nieuw woord/}).click(); await expect(p.locator(`input[value="${term}"]`).or(p.getByText(term)).first()).toBeVisible({timeout: 20_000}); await expect(badge(p)).toHaveText('1');
    await bell(p).click(); await panel(p).getByRole('link', {name: /Nieuwe les gepland/}).click(); await expect(p.getByRole('dialog').first()).toBeVisible({timeout: 20_000}); await expect(badge(p)).toHaveCount(0); await shot(p, 'lesson');
    // moved after that: news again; opening the lesson from the agenda is enough
    const nw = new Date(+at + 3600e3); expect((await T.from('lessons').update({starts_at: nw.toISOString(), ends_at: new Date(+nw + 1800e3).toISOString()}).eq('id', lesson)).error).toBeNull(); expect((await unread(S)).map(x => x.kind)).toEqual(['lesson_moved']);
    await p.goto('/agenda?les=' + lesson); await expect(p.getByRole('dialog').first()).toBeVisible({timeout: 20_000}); await expect.poll(async () => (await unread(S)).length).toBe(0);
    await give(nl, 'a'); await give(nl, 'b'); await p.goto('/meldingen'); await expect(p.locator('.notes-page .bell-row.fresh')).toHaveCount(2, {timeout: 20_000}); await p.locator('.notes-page').getByRole('button', {name: 'Alles als gelezen markeren'}).click(); await expect(p.locator('.notes-page').getByText('Je bent helemaal bij!')).toBeVisible(); await expect(badge(p)).toHaveCount(0); expect(await unread(S)).toEqual([]); await p.context().close();
  } finally { if (lesson) await T.from('lessons').delete().eq('id', lesson); if (msg) await T.from('chat_messages').delete().eq('id', msg); await T.from('vocab_items').delete().eq('term', term); }
});
