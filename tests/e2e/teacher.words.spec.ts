// v148: the word list with approval. The database part is in tests/db/v148; here its answers are played, nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

const id = (n: number) => '00000000-0000-4000-8000-0000000148' + String(n).padStart(2, '0');
test.setTimeout(75_000);
test('v148: sources, approve, whole or separate, reject, correct a form; also on a phone', async ({page}) => {
  const {nl} = await relations(); const decided: {p_id: string; p_accept: boolean; p_items: {term: string; grammar?: {article?: string}}[]}[] = [], sources: object[] = [], prefs: object[] = [], patched: Record<string, unknown>[] = [];
  const base = {student_id: nl, example: '', lang: 'nl', lesson_date: null, lesson_id: null, created_at: '2026-12-01T10:00:00Z', seen: []};
  const sug = (n: number, o: {term: string; [k: string]: unknown}) => ({...base, id: id(n), translation: 'x', kind: 'word', origin: 'canvas', source_page: 'Les 1', status: 'pending', parts: null, ...o});
  let pending = [sug(1, {term: 'blauw', translation: 'blue', pos: 'bnw.', grammar: {pos: 'adjective', base: 'blauw', inflected: 'blauwe'}}), sug(2, {term: 'de water', translation: 'water', pos: 'znw. · de', grammar: {pos: 'noun', base: 'water', article: 'de', plural: 'waters'}}),
    sug(3, {term: 'een afspraak maken', kind: 'expression', pos: 'uitdrukking', parts: [{term: 'de afspraak', translation: 'appointment', kind: 'word', pos: null}, {term: 'maken', translation: 'to make', kind: 'word', pos: null}]}), sug(4, {term: 'de paraplu', pos: 'znw. · de'})];
  const rejected: typeof pending = [];
  const word = (n: number, o: object) => ({...base, id: id(n), translation: 'y', kind: 'word', status: 'new', source: 'canvas', approved_at: '2026-12-01T10:00:00Z', correct_count: 0, wrong_count: 0, streak: 0, due_at: '2026-12-01T10:00:00Z', last_practiced_at: null, difficult: false, pos: null, grammar: {pos: 'other', checked: true}, ...o});
  const words = [word(11, {term: 'zwemmen', pos: 'ww.', grammar: {pos: 'verb', base: 'zwemmen', past_sg: 'zwom', past_pl: 'zwommen', participle: 'gezwommen', aux: 'H/Z', checked: true, conj_present: ['zwem', 'zwemt', 'zwemt', 'zwemmen', 'zwemmen', 'zwemmen']}}), word(12, {term: 'gezellig', source: 'student', approved_at: null})];
  await page.route('**/rest/v1/vocab_suggestions*', r => { const q = r.request();
    if (q.method() === 'PATCH') { const b = q.postDataJSON(), s = pending.find(x => q.url().includes(x.id)); if (s && b.status === 'rejected') { rejected.push(s); pending = pending.filter(x => x !== s); } return r.fulfill({json: []}); }
    return r.fulfill({json: q.url().includes('rejected') ? rejected : pending}); });
  await page.route('**/rest/v1/rpc/vocab_decide', r => { const b = r.request().postDataJSON(); decided.push(b); pending = pending.filter(x => x.id !== b.p_id); return r.fulfill({json: b.p_items.length}); });
  await page.route('**/rest/v1/vocab_items*', r => { if (r.request().method() === 'PATCH') { patched.push(r.request().postDataJSON()); return r.fulfill({json: []}); } return r.request().method() === 'GET' ? r.fulfill({json: words}) : r.abort(); });
  for (const [t, a] of [['vocab_sources', sources], ['vocab_prefs', prefs]] as const) await page.route(`**/rest/v1/${t}*`, r => { if (r.request().method() === 'POST') { a.push(r.request().postDataJSON()); return r.fulfill({status: 201, json: []}); } return r.fulfill({json: []}); });
  await page.route('**/api/vocab/detect', r => r.fulfill({json: {updated: 0, remaining: 0}}));
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-woorden-${n}.png`, fullPage: true}); };
  await page.goto(`/leerlingen?student=${nl}&tab=woorden`);
  const tab = page.getByRole('tab', {name: 'Woorden', exact: true}).or(page.getByRole('button', {name: 'Woorden', exact: true})).first(); if (!await page.locator('.vocab-suggest').isVisible().catch(() => false)) await tab.click({timeout: 20_000});
  const box = page.locator('.vocab-suggest').first(); await expect(box.locator('.phrase-list > li')).toHaveCount(4, {timeout: 20_000});
  // sources and the setting (v230: behind the button Instellingen of the list)
  await page.locator('.vt').getByRole('button', {name: 'Instellingen'}).click();
  const canvas = page.getByRole('checkbox', {name: 'Ook woorden halen uit de tekst op het canvas'}); await expect(canvas).toBeChecked(); await expect(page.getByRole('radio', {name: 'eerst goedkeuren'})).toBeChecked();
  await canvas.uncheck(); await expect(box.getByRole('button', {name: 'Woorden van het canvas herkennen'})).toHaveCount(0); expect(sources[0]).toMatchObject({student_id: nl, from_canvas: false}); await canvas.check();
  await page.getByRole('radio', {name: 'direct toevoegen'}).check(); await expect.poll(() => prefs.length).toBe(1); expect(prefs[0]).toMatchObject({auto_add: true});
  await shot('voorstellen');
  // a wrong article corrected before approving
  const row = (n: number) => box.locator('.phrase-list > li').filter({has: page.locator(`input[value="${pending.find(x => x.id === id(n))!.term}"]`)});
  const water = row(2); await water.getByRole('button', {name: 'Vormen bewerken'}).click(); await water.evaluate(e => e.scrollIntoView({block: 'center', behavior: 'instant'}));
  await expect(async () => { await water.getByRole('combobox', {name: 'lidwoord'}).click(); await page.getByRole('option', {name: 'het', exact: true}).click({timeout: 1500}); }).toPass({timeout: 12_000}); // the list closes while the page scrolls
  await shot('vormen'); await water.getByRole('button', {name: 'Vormen opslaan'}).click();
  await box.locator('.phrase-list > li').filter({has: page.locator('input[value="het water"]')}).getByRole('button', {name: 'Goedkeuren'}).click();
  await expect.poll(() => decided.length).toBe(1); expect(decided[0].p_items[0]).toMatchObject({term: 'het water', grammar: {article: 'het'}});
  // whole or separate
  await row(3).getByRole('button', {name: 'Los: de afspraak, maken'}).click(); await expect.poll(() => decided.length).toBe(2); expect(decided[1].p_items.map(x => x.term)).toEqual(['de afspraak', 'maken']);
  // reject → in the list of rejected words
  await row(4).getByRole('button', {name: 'Afwijzen'}).click(); await expect(box.locator('.phrase-list > li')).toHaveCount(1);
  await box.getByText('Afgewezen en verwijderde woorden').click(); await expect(box.locator('.vocab-no')).toContainText('de paraplu');
  // the student's own word
  await page.getByRole('button', {name: 'Nog goedkeuren (1)'}).click(); await expect(page.locator('table.vocab tbody tr:not(.pos-group)')).toHaveCount(1);
  await page.locator('table.vocab').getByRole('button', {name: 'Goedkeuren'}).click(); await expect.poll(() => patched.some(p => p.approved_at)).toBe(true);
  await page.setViewportSize({width: 375, height: 812}); await box.getByRole('button', {name: 'Vormen bewerken'}).click(); await shot('telefoon');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true);
});
