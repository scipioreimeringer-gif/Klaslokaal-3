// v155: word exercises on the teacher's page. The rules are in tests/unit/v155 and tests/db/v155; here the database and the
// AI are played, nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';

const id = (n: number) => '00000000-0000-4000-8000-0000000155' + String(n).padStart(2, '0');
test.setTimeout(75_000);
test('v155: choose grammar, make exercises, try them as a student, report; also on a phone', async ({page}) => {
  const {nl} = await relations(); const chosen: string[][] = [], reported: string[] = [], patched: {url: string; body: Record<string, unknown>}[] = []; let topics = ['nl-past'], made = 0;
  const ex = (n: number, o: object) => ({id: id(n), student_id: nl, vocab_id: id(90), lang: 'nl', level: 'A2', term: 'x', topic: 'nl-past', form: 'conjugate', variant: 'v', instruction: 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', extra: {}, cue: '', hints: [], options: [], forms: [], notes: [], status: 'active', created_at: '2026-12-25T10:00:00Z', ...o});
  const rows = [ex(1, {term: 'opbellen', sentence: 'Vorige week ___ mijn zus de tandarts ___.', cue: 'opbellen', answers: [['belde', 'op']], forms: ['belt op', 'belden op'], notes: [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: ['opbellen', 'belde … op', 'belden … op']}]}),
    ex(2, {vocab_id: id(91), term: 'maken', sentence: 'Zij ___ gisteren een afspraak.', cue: 'maken', hints: ['meervoud'], answers: [['maakten']], forms: ['maakte', 'maken'], notes: [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: ['maken', 'maakte', 'maakten']}]}),
    ex(3, {vocab_id: id(92), term: 'het water', topic: 'nl-article', form: 'choice', instruction: 'Kies de of het.', sentence: 'In de zomer is ___ water warm.', options: ['de', 'het'], answers: [['het']], notes: [{k: 'Het is: {0}.', a: ['het water']}]})];
  await page.route('**/rest/v1/student_topics*', r => r.fulfill({json: topics.map(topic => ({topic}))}));
  await page.route('**/rest/v1/rpc/set_practice_topics', r => { topics = r.request().postDataJSON().p_topics; chosen.push(topics); return r.fulfill({json: topics.length}); });
  await page.route('**/rest/v1/rpc/report_word_exercise', r => { reported.push(r.request().postDataJSON().p_id); return r.fulfill({status: 204, body: ''}); });
  await page.route('**/rest/v1/word_exercises*', r => { if (r.request().method() === 'PATCH') { patched.push({url: r.request().url(), body: r.request().postDataJSON()}); return r.fulfill({json: []}); } return r.fulfill({json: made ? rows : []}); });
  await page.route('**/rest/v1/vocab_items*', r => r.request().method() !== 'GET' ? r.abort() : r.fulfill({json: [{id: id(90), student_id: nl, term: 'maken', translation: 'to make', example: '', kind: 'word', status: 'new', source: 'teacher', lang: 'nl', pos: 'ww.', approved_at: '2026-12-01T10:00:00Z', created_at: '2026-12-01T10:00:00Z', due_at: '2026-12-01T10:00:00Z', correct_count: 0, wrong_count: 0, streak: 0,
    grammar: {pos: 'verb', base: 'maken', conj_present: ['maak', 'maakt', 'maakt', 'maken', 'maken', 'maken'], past_sg: 'maakte', past_pl: 'maakten', participle: 'gemaakt', aux: 'H', separable: 'no'}}]}));
  const sizes: number[] = []; await page.route('**/rest/v1/word_schedule*', r => r.fulfill({json: []})); await page.route('**/rest/v1/word_practice*', r => r.fulfill({json: [{per_day: 10}]}));
  await page.route('**/rest/v1/rpc/set_word_practice_size', r => { sizes.push(r.request().postDataJSON().p_per_day); return r.fulfill({status: 204, body: ''}); });
  const added: string[][] = []; await page.route('**/api/vocab/level', r => { added.push(r.request().postDataJSON().terms); return r.fulfill({json: {added: 5}}); });
  await page.route('**/api/word-exercises', r => { made++; return r.fulfill({json: {made: 3, asked: 10, few: true, saved: true, exercises: [], dropped: []}}); });
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.locator('.card:has(.we), .card:has(.we-player)').first().screenshot({path: `${process.env.ZZ_SHOT}-oefeningen-${n}.png`}); };
  await page.goto(`/leerlingen?student=${nl}`);
  const box = page.locator('.we'); await page.getByText('Grammatica en instellingen', {exact: true}).click({timeout: 25_000}); await expect(box).toBeVisible({timeout: 25_000});
  const topic = (name: string) => box.getByRole('button', {name, exact: true});
  // at most three topics; what comes later cannot be chosen
  await expect(topic('Verleden tijd')).toHaveAttribute('aria-pressed', 'true'); await expect(box.getByText('komt later')).toHaveCount(0);   // v160: word order is there
  await topic('De of het').click(); await expect(box.getByText('Voor “De of het” zijn er nog geen passende goedgekeurde woorden.')).toBeVisible(); await topic('Hebben of zijn').click();
  await expect.poll(() => chosen.length).toBe(2); expect(chosen[1]).toEqual(['nl-past', 'nl-article', 'nl-aux']); await expect(topic('Tegenwoordige tijd')).toBeDisabled();
  // make
  await box.getByRole('button', {name: '10 oefeningen maken'}).click(); await expect(box.getByText('3 nieuwe oefeningen gemaakt.', {exact: false})).toContainText('te weinig goedgekeurde woorden'); await expect(box.locator('.we-list > li')).toHaveCount(3);
  await expect(box.locator('.we-list > li').nth(1)).toContainText('(maken, meervoud)'); await expect(box.locator('.we-list > li').first()).toContainText('belde … op'); await expect(box.getByText(/Klaar voor vandaag: 3 van 10/)).toBeVisible(); await expect(box.getByText(/korter dan 10/)).toBeVisible();
  const day = box.getByRole('combobox', {name: 'Oefeningen per dag'}); await day.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);   // the list closes when the page scrolls
  await day.click(); await page.getByRole('option', {name: '5', exact: true}).click(); await expect.poll(() => sizes).toEqual([5]); await shot('lijst');
  await expect(box.locator('.we-new')).toContainText('Nieuwe woorden op niveau'); await box.getByRole('button', {name: 'Goedkeuren en toevoegen'}).click(); await expect(box.getByText('5 nieuwe woorden toegevoegd.')).toBeVisible(); expect(added[0]).toHaveLength(5);
  // as a student: two gaps, a typo, a hint, a wrong answer with one explanation
  await box.getByRole('button', {name: 'Proberen als leerling'}).click(); const p = page.locator('.we-player');
  await page.setViewportSize({width: 375, height: 812});
  for (let n = 0; n < 3; n++) {   // the order of the day differs
    if (await p.getByRole('textbox', {name: 'Deel 1'}).count()) { await p.getByRole('textbox', {name: 'Deel 1'}).fill('Bedle'); await p.getByRole('textbox', {name: 'Deel 2'}).fill('op'); await p.getByRole('button', {name: 'Controleren'}).click(); await expect(p.locator('.dp-hintbox')).toBeVisible(); await expect(p.locator('.dp-feedback')).toHaveCount(0); await p.getByRole('textbox', {name: 'Deel 1'}).fill('Belde'); await p.getByRole('button', {name: 'Controleren'}).click(); await expect(p.locator('.dp-feedback.ok')).toBeVisible(); await p.locator('.dp-feedback .button').click(); }
    else if (await p.getByRole('button', {name: 'meervoud'}).count()) { await p.getByRole('button', {name: 'meervoud'}).click(); await expect(p.locator('.we-hint-text')).toContainText('meervoud = plural'); await expect(p.locator('.we-cue')).toContainText(/\(maken, meervoud\)/); await shot('hint-telefoon'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true); await p.getByRole('textbox').fill('maakte'); await p.getByRole('button', {name: 'Controleren'}).click(); await expect(p.locator('.dp-feedback.bad')).toContainText('Zij maakten gisteren een afspraak.'); await expect(p.locator('.dp-notes li')).toHaveCount(1); await shot('fout-telefoon'); await p.locator('.dp-feedback .button').click(); }
    else { await p.getByRole('button', {name: 'het', exact: true}).click(); await expect(p.locator('.dp-feedback.ok')).toBeVisible(); await p.locator('.we-report button').click(); await expect(p.locator('.we-report [role=status]')).toBeVisible(); expect(reported).toEqual([id(3)]); await p.locator('.dp-feedback .button').click(); }
  }
  await expect(p).toContainText('2 van 3 goed'); await p.getByRole('button', {name: 'Sluiten'}).click();
  await expect(box.getByText('Gemeld: bekijk deze')).toBeVisible(); await shot('gemeld-telefoon'); await box.getByRole('button', {name: 'Weer gebruiken'}).click(); await expect.poll(() => patched.length).toBe(1); expect(patched[0].body).toMatchObject({status: 'active'});
});
test('v160: before the SQL has been run there is no trial card and the page works', async ({page}) => {
  const {nl} = await relations(); let asked = 0; await page.route('**/rest/v1/student_topics*', r => { asked++; return r.fulfill({status: 404, json: {code: 'PGRST205', message: 'Could not find the table'}}); });
  await page.goto(`/leerlingen?student=${nl}`); await expect.poll(() => asked, {timeout: 25_000}).toBeGreaterThan(0); await expect(page.locator('.we')).toHaveCount(0); await expect(page.locator('.card').first()).toBeVisible();
});
