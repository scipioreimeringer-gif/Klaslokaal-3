// v160: the learner's daily challenge with the new exercises. They are switched off for everyone, so the switch, the
// exercises and every save are played here: nothing is stored.
import {test, expect, type Page} from '@playwright/test';
import {relations} from './db';

const id = (n: number) => '00000000-0000-4000-8000-0000000160' + String(n).padStart(2, '0');
test.setTimeout(75_000);
type Make = (n: number, o: object) => Record<string, unknown>;
async function play(page: Page, enabled: boolean, own?: (ex: Make) => Record<string, unknown>[], schedule: object[] = []) {
  const {nl} = await relations(); const saved = {run: null as null | {questions: {id: string}[]; answers: {ok: boolean}[]}, answers: [] as {p_id: string; p_ok: boolean | null}[], sessions: [] as {score: number; total: number}[], ai: 0, reported: 0};
  const ex = (n: number, o: object) => ({id: id(n), student_id: nl, vocab_id: id(90 + n), lang: 'nl', level: 'A2', term: 'x', topic: null, form: 'word', variant: 'v', instruction: 'Vul het ontbrekende woord in.', cue: '', hints: [], options: [], forms: [], notes: [], status: 'active', used_on: null, created_at: '2026-12-25T10:00:00Z', ...o});
  const rows = [ex(1, {term: 'opbellen', topic: 'nl-inversion', form: 'order', instruction: 'Maak de zin af. Gebruik alleen deze woorden.', sentence: 'Morgen ___.', cue: 'ik / om tien uur / de tandarts / opbellen', answers: [['bel ik om tien uur de tandarts op'], ['bel ik de tandarts om tien uur op']], forms: ['bel op', 'belt op'], notes: [{k: 'Na “{0}” komt eerst het werkwoord en dan pas “{1}”: {2}.', a: ['Morgen', 'ik', 'Morgen bel ik']}]}),
    ex(2, {term: 'de knoop doorhakken', form: 'expression', instruction: 'Vul het ontbrekende woord van de uitdrukking in.', sentence: 'We moeten nu kiezen. Laten we de ___ doorhakken.', answers: [['knoop']], notes: [{k: '{0} = {1}', a: ['de knoop doorhakken', 'to decide']}]})];
  const list = own ? own(ex) : rows;
  const single = (r: {request(): {headers(): Record<string, string>}}, x: unknown) => (r.request().headers()['accept'] || '').includes('vnd.pgrst.object') ? {json: x} : {json: x ? [x] : []};
  await page.route('**/rest/v1/word_practice*', r => r.fulfill(single(r, {enabled, per_day: 10})));
  await page.route('**/rest/v1/word_exercises*', r => r.fulfill({json: list})); await page.route('**/rest/v1/student_topics*', r => r.fulfill({json: [{topic: 'nl-inversion'}, {topic: 'nl-past'}]})); await page.route('**/rest/v1/word_schedule*', r => r.fulfill({json: schedule}));
  await page.route('**/rest/v1/daily_runs*', r => { const m = r.request().method(), b = m === 'GET' ? null : r.request().postDataJSON(); if (m === 'POST') { saved.run = b; return r.fulfill({status: 201, body: ''}); } if (m === 'PATCH') { if (saved.run) Object.assign(saved.run, b); return r.fulfill({status: 204, body: ''}); } return r.fulfill(single(r, saved.run)); });
  await page.route('**/rest/v1/practice_sessions*', r => { if (r.request().method() === 'POST') { saved.sessions.push(r.request().postDataJSON()); return r.fulfill({status: 201, body: ''}); } return r.fulfill({json: []}); });
  await page.route('**/rest/v1/rpc/answer_word_exercise', r => { saved.answers.push(r.request().postDataJSON()); return r.fulfill({json: '2026-12-28'}); }); await page.route('**/rest/v1/rpc/record_practice', r => r.fulfill({json: null}));
  await page.route('**/rest/v1/rpc/report_word_exercise', r => { saved.reported++; return r.fulfill({status: 204, body: ''}); }); await page.route('**/api/**', r => { if (r.request().method() === 'POST' && /word-exercises|daily|practice/.test(r.request().url())) saved.ai++; return r.fulfill({json: {status: 'ready', questions: []}}); });
  await page.goto(`/oefenen/dagelijks?student=${nl}`); return saved;
}
test('v160: word order and expression in the daily challenge; a refresh continues; phone width; no AI', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812}); const saved = await play(page, true), p = page.locator('.we-player');
  await page.getByRole('button', {name: 'Nu beginnen'}).click({timeout: 25_000}); await expect(p).toBeVisible(); expect(saved.run!.questions).toHaveLength(2);
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-leerling-${n}.png`}); };
  for (let n = 0; n < 2; n++) {
    if (await p.getByText('Morgen').count()) { await expect(p.locator('.we-cue')).toContainText('ik / om tien uur / de tandarts / opbellen'); await shot('volgorde'); await p.getByRole('textbox').fill('bel ik de tandarts om tien uur op'); await p.locator('button[type=submit]').click(); await expect(p.locator('.dp-feedback.ok')).toContainText('Morgen bel ik om tien uur de tandarts op.'); await shot('volgorde-goed'); }
    else { await p.getByRole('textbox').fill('boom'); await p.locator('button[type=submit]').click(); await expect(p.locator('.dp-feedback.bad')).toContainText('Laten we de knoop doorhakken.'); await expect(p.locator('.dp-notes li')).toHaveCount(1); await p.locator('.we-report button').click(); await expect(p.locator('.we-report [role=status]')).toBeVisible(); await shot('uitdrukking-fout'); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true);
    await expect.poll(() => saved.answers.length).toBe(n + 1);
    if (n === 0) { await page.reload(); await expect(p).toContainText(/2/, {timeout: 25_000}); await expect(p.locator('.dp-feedback')).toHaveCount(0); } else await p.locator('.dp-feedback .button').click();
  }
  await expect.poll(() => saved.sessions.length).toBe(1); expect(saved.sessions[0]).toMatchObject({score: 1, total: 2}); expect(saved.answers.map(a => a.p_ok).sort()).toEqual([false, true]); expect(saved.reported).toBe(1); expect(saved.ai, 'no AI for the learner').toBe(0);
});
test('v165: three steps per word, Hulp and "Goede zin, maar …"; also on a phone', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  const near = [{k: 'tense', a: ['heeft', 'opgebeld']}, {k: 'verb', a: ['ging', 'opbellen']}], word = (n: number, o: object) => ({term: 'de tandarts', sentence: 'Ik heb kiespijn. Morgen ga ik naar de ___.', cue: 'dentist', answers: [['tandarts']], notes: [{k: '{0} = {1}', a: ['de tandarts', 'dentist']}], extra: {meaning: 'dentist', alone: true}, ...o});
  const saved = await play(page, true, ex => [ex(1, {term: 'opbellen', topic: 'nl-past', form: 'conjugate', instruction: 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', sentence: 'Vorige week ___ mijn zus de tandarts ___.', cue: 'opbellen', hints: ['verleden tijd'], answers: [['belde', 'op']], forms: ['belt op', 'belde op'], notes: [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: ['opbellen', 'belde … op', 'belden … op']}], extra: {meaning: 'to call', near}}),
    ex(2, word(2, {})), ex(3, word(3, {term: 'de paraplu', sentence: 'Het regent. Neem een ___ mee.', cue: 'umbrella', answers: [['paraplu']], extra: {meaning: 'umbrella', alone: true}})), ex(4, word(4, {term: 'het station', sentence: 'De trein staat al op het ___.', cue: 'station', answers: [['station']], extra: {meaning: 'train station', alone: true}}))],
    [{vocab_id: id(93), topic: '', step: 1, due_on: '2026-12-01', done_at: null}, {vocab_id: id(94), topic: '', step: 3, due_on: '2026-12-01', done_at: null}]);
  await page.getByRole('button', {name: 'Nu beginnen'}).click({timeout: 25_000}); const p = page.locator('.we-player'), check = p.locator('button[type=submit]'), help = p.getByRole('button', {name: /^Hulp/}); await expect(p).toBeVisible(); expect(saved.run!.questions).toHaveLength(4);
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-stap-${n}.png`}); };
  for (let n = 0; n < 4; n++) {
    if (await p.getByText('Vorige week').count()) {
      await expect(p.locator('.we-sentence')).toContainText('(opbellen, verleden tijd) mijn zus de tandarts'); await p.getByRole('textbox', {name: 'Deel 1'}).fill('heeft'); await p.getByRole('textbox', {name: 'Deel 2'}).fill('opgebeld'); await check.click();
      await expect(p.locator('.dp-hintbox')).toContainText('Good sentence, but use the past tense here.')   /* explanation language of this learner */; await shot('goede-zin'); expect(saved.answers.length, 'not counted').toBe(n);
      await p.getByRole('textbox', {name: 'Deel 1'}).fill('ging'); await p.getByRole('textbox', {name: 'Deel 2'}).fill('opbellen'); await check.click(); await expect(p.locator('.dp-hintbox')).toContainText('use only the verb “opbellen”');
      await p.getByRole('textbox', {name: 'Deel 1'}).fill('belde'); await p.getByRole('textbox', {name: 'Deel 2'}).fill('op'); await check.click(); await expect(p.locator('.dp-feedback.ok')).toBeVisible();
    } else if (await p.getByText('kiespijn').count()) { await expect(p.locator('.we-cue')).toHaveText('(dentist)'); await expect(p.locator('.we-letter')).toHaveCount(0); await shot('nieuw'); await p.getByRole('textbox').fill('tandarts'); await check.click(); await expect(p.locator('.dp-feedback.ok')).toBeVisible(); }
    else if (await p.getByText('regent').count()) { await expect(p.locator('.we-cue')).toHaveCount(0); await expect(p.locator('.we-letter')).toHaveText('p'); const at = async (x: string) => (await p.locator(x).boundingBox())!, l = await at('.we-letter'), g = await at('.we-gap'); expect(l.y + l.height > g.y && l.y < g.y + g.height && l.x < g.x, 'the letter stands in front of its box').toBe(true); await shot('letter'); await p.getByRole('textbox').fill('araplu'); await check.click(); await expect(p.locator('.dp-feedback.ok')).toBeVisible(); }
    else { await expect(p.locator('.we-cue')).toHaveCount(0); await expect(p.locator('.we-letter')).toHaveCount(0); await help.click(); await expect(p.locator('.we-help')).toContainText('train station'); await help.click(); await expect(p.locator('.we-help')).toContainText('First letter: s'); await shot('hulp'); await help.click(); await expect(p.locator('.dp-feedback.bad')).toContainText(/Morgen komt het terug|tomorrow/i); await shot('getoond'); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scrolling').toBe(true); await expect.poll(() => saved.answers.length).toBe(n + 1); await p.locator('.dp-feedback .button').click();
  }
  await expect.poll(() => saved.sessions.length).toBe(1); expect(saved.sessions[0]).toMatchObject({score: 3, total: 4}); expect(saved.answers.map(a => a.p_ok).filter(x => x === null)).toHaveLength(1); expect(saved.answers.filter(a => a.p_ok === true)).toHaveLength(3); expect(saved.ai).toBe(0);
});
test('v160: switched off (as it is now) → the ten questions of before', async ({page}) => {
  await play(page, false); await expect(page.locator('.dp-intro, .dp-player, .lc-empty').first()).toBeVisible({timeout: 25_000}); await expect(page.locator('.we-player')).toHaveCount(0); await expect(page.getByText('Zinnen met je eigen woorden en de grammatica die je docent koos.')).toHaveCount(0);
});
test('v163: the homework tab starts the daily exercises', async ({page}) => {
  const {nl} = await relations(); await page.route('**/rest/v1/practice_sessions*', r => r.request().method() === 'GET' && r.request().url().includes('kind=eq.daily') ? r.fulfill({json: []}) : r.fallback());
  await page.goto(`/mijn-profiel?student=${nl}&tab=huiswerk`); const box = page.locator('.wk-ready > li', {hasText: 'Oefeningen van vandaag'}); await expect(box).toBeVisible({timeout: 25_000}); await expect(page.getByText('Zelf extra huiswerk geven')).toHaveCount(0);
  await box.getByRole('link', {name: 'Start', exact: true}).click(); await expect(page).toHaveURL(/oefenen\/dagelijks/);
});
