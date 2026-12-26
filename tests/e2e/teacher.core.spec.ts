// Teacher: navigation, students, homework (multiple choice with four fields, validation before publishing), agenda.
// Creates only a fictional homework draft on the TEST project and removes it again.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';

test('teacher dashboard and grouped navigation', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {name: /Welkom terug/})).toBeVisible();
  for (const l of ['Dashboard', 'Leerlingen', 'Agenda']) await expect(page.locator('.navlinks a', {hasText: l}).first()).toBeVisible();
  await expect(page.locator('a.top-room')).toBeVisible(); // v115: the classroom is the button top right
  await expect(page.locator('.navlinks a', {hasText: 'Klaslokaal'})).toHaveCount(0);
  // v162: one flat list; Lesmateriaal has its pages as tabs, the rest of the admin is under Instellingen
  await expect(page.locator('.side .navlinks a')).toHaveText(['Dashboard', 'Agenda', 'Leerlingen', 'Lesmateriaal', 'Proeflessen', 'Betalingen', 'Instellingen']);
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-menu.png'});
  await page.locator('.side .navlinks a', {hasText: 'Lesmateriaal'}).click(); await page.locator('.page-tabs a', {hasText: 'Bibliotheek'}).click();
  await expect(page).toHaveURL(/bibliotheek/); await expect(page.locator('.page-tabs a[aria-current]')).toHaveText(/Bibliotheek/); await expect(page.locator('.side .navlinks a.active')).toHaveText('Lesmateriaal');
  await page.locator('.side .navlinks a', {hasText: 'Instellingen'}).click(); await expect(page.getByRole('heading', {name: 'Instellingen'})).toBeVisible();
  await expect(page.locator('.set-links a', {hasText: 'Accounts beheren'})).toHaveCount(0); // not an admin
  await page.getByRole('button', {name: 'Account verwijderen'}).click(); await expect(page.locator('.del-box')).toBeVisible(); // v166: deletes in the app; the flow itself: multi.account
  if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-settings.png', fullPage: true});
});

test('students list shows the two seeded relations', async ({page}) => {
  await page.goto('/leerlingen');
  await expect(page.getByText('Lisa Test').first()).toBeVisible();
  await expect(page.getByText('João Teste').first()).toBeVisible();
});

test('homework multiple choice: four fields, blocked when invalid, published when valid', async ({page}) => {
  const {nl} = await relations(); const teacher = await as('teacher');
  const title = 'E2E-huiswerk ' + Date.now();
  const set = {title, items: [{type: 'multiple_choice', prompt: 'Ik ___ gisteren naar huis gegaan.', passage: '', options: ['ben', 'heb', '', ''], answer: '', accept: [], explanation: 'Gaan → zijn.'}]};
  const ins = await teacher.from('assignments').insert({student_id: nl, title, instructions: 'test', exercises: set, origin: 'teacher'});
  expect(ins.error, ins.error?.message).toBeNull();
  try {
    await page.goto(`/leerlingen?student=${nl}&tab=huiswerk`);
    const card = page.locator('.hw-card44', {hasText: title});
    await expect(card.locator('.mc-opt')).toHaveCount(4, {timeout: 20_000});
    await card.getByRole('button', {name: 'Klaarzetten voor je leerling'}).click();
    await expect(card.getByText('Vul alle vier de antwoordmogelijkheden in.')).toBeVisible();
    const fields = card.locator('.mc-opt input.field');
    await fields.nth(2).fill('is'); await fields.nth(3).fill('was');
    await card.locator('.mc-opt').nth(0).locator('input[type=radio]').check();
    await card.getByRole('button', {name: 'Klaarzetten voor je leerling'}).click();
    await expect.poll(async () => (await teacher.from('assignments').select('published_at,exercises').eq('title', title).single()).data?.published_at).not.toBeNull();
    const saved = (await teacher.from('assignments').select('exercises').eq('title', title).single()).data!.exercises as {items: {options: string[]; answer: string}[]};
    expect(saved.items[0].options).toEqual(['ben', 'heb', 'is', 'was']); expect(saved.items[0].answer).toBe('ben');
  } finally { await teacher.from('assignments').delete().eq('title', title); }
});

test('v106: Oefenresultaten in the student profile — four views, only stored data, no horizontal overflow', async ({page}) => {
  const {nl} = await relations();
  await page.goto(`/leerlingen?student=${nl}&tab=resultaten`);
  await expect(page.getByRole('heading', {name: 'Oefenresultaten'})).toBeVisible();
  for (const v of ['Overzicht', 'Grammatica', 'Woordenschat', 'Foutdetails']) { await page.locator('.pres-tabs').getByRole('tab', {name: v}).click(); await expect(page.locator('.pres')).toBeVisible(); }
  await page.setViewportSize({width: 390, height: 800});
  await page.locator('.pres-tabs').getByRole('tab', {name: 'Overzicht'}).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('v107: Leertraject shows the learning line with practice and advice kept apart from the official status', async ({page}) => {
  const {nl} = await relations();
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`/leerlingen?student=${nl}&tab=doelen`);
  await expect(page.getByRole('heading', {name: 'Leertraject'})).toBeVisible();
  await expect(page.locator('.learning-path .nt2-stage').first()).toBeVisible({timeout: 20000});
  expect(await page.locator('.learning-path').getByRole('combobox', {name: 'Status'}).count()).toBeGreaterThan(0); // official status: teacher's select per topic (stages may be collapsed)
  await page.setViewportSize({width: 390, height: 800});
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('agenda opens (no lesson is created)', async ({page}) => {
  await page.goto('/agenda');
  await expect(page.locator('main')).toContainText(/Agenda|Vandaag|Week/);
});

// v111: a fictional lesson next month is dragged one day further, moved back with "Ongedaan maken", and removed again.
test('agenda: drag a lesson to another day and undo; a chosen student closes the list; the length is typed', async ({page}) => {
  const db = await as('teacher'), {nl} = await relations();
  const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1); const month = d.toISOString().slice(0, 7);
  const {data, error} = await db.rpc('schedule_lessons', {p_student: nl, p_local_start: `${month}-14 06:10`, p_tz: 'Europe/Amsterdam', p_minutes: 50, p_weeks: 1, p_language: 'nl', p_notes: ''});
  expect(error, error?.message).toBeNull();
  const id = (data as {id: string}[])[0].id;
  const day = async () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Amsterdam', dateStyle: 'short'}).format(new Date((await db.from('lessons').select('starts_at').eq('id', id).single()).data!.starts_at));
  try {
    await page.addInitScript(() => {localStorage.setItem('teachy-agenda-view', 'month'); localStorage.setItem('teachy-agenda-tz', 'Europe/Amsterdam')});
    await page.goto('/agenda');
    await page.getByRole('button', {name: 'Volgende', exact: true}).click();
    const item = page.locator(`[data-day="${month}-14"] .agenda-item.can-drag`, {hasText: '06:10'});
    await item.dragTo(page.locator(`[data-day="${month}-15"]`));
    await expect(page.locator('.agenda-moved')).toContainText('Verplaatst naar');
    await expect(page.locator(`[data-day="${month}-15"] .agenda-item`, {hasText: '06:10'})).toBeVisible();
    expect(await day()).toBe(`${month}-15`);
    await page.getByRole('button', {name: 'Ongedaan maken'}).click();
    await expect(item).toBeVisible();
    expect(await day()).toBe(`${month}-14`);
    // v133: start time and length changed in the lesson's own window; up to 30 minutes = half the height
    const long = (await item.boundingBox())!.height; await item.click();
    const detail = page.getByRole('dialog', {name: 'Les', exact: true}); await detail.getByRole('button', {name: 'Tijd wijzigen'}).click();
    await detail.getByLabel('Begintijd').fill('06:20'); await detail.getByLabel('Aantal minuten').fill('25');
    if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-form.png'});
    await detail.getByRole('button', {name: 'Opslaan', exact: true}).first().click(); await expect(detail).toHaveCount(0);
    const short = page.locator(`[data-day="${month}-14"] .agenda-item.is-short`, {hasText: '06:20'}); await expect(short).toContainText('06:45');
    expect(Math.abs((await short.boundingBox())!.height * 2 + 4 - long)).toBeLessThanOrEqual(2);
    if (process.env.ZZ_SHOT) await page.screenshot({path: process.env.ZZ_SHOT + '-month.png', fullPage: true});
    const row = (await db.from('lessons').select('starts_at,ends_at').eq('id', id).single()).data!; expect(Date.parse(row.ends_at) - Date.parse(row.starts_at)).toBe(25 * 60e3); expect(await day()).toBe(`${month}-14`);
    await page.evaluate(() => localStorage.setItem('teachy-durations', '[25,50]')); await page.goto('/agenda?nieuw=1');
    const form = page.getByRole('dialog', {name: 'Les inplannen'});
    // v131: the length is typed; last used lengths are one click away and go with a right click
    const min = form.getByLabel('Aantal minuten'); await expect(min).toHaveValue('25'); await min.fill('35'); await expect(form.locator('.dur-end')).toContainText('10:35');
    const chip = form.locator('.dur-chips button', {hasText: /^50$/}); await chip.click(); await expect(min).toHaveValue('50');
    await chip.click({button: 'right'}); await form.getByRole('button', {name: 'Verwijderen', exact: true}).click(); await expect(chip).toHaveCount(0); await expect(min).toHaveValue('50');
    expect(await page.evaluate(() => localStorage.getItem('teachy-durations'))).toBe('[25]');
    await form.getByText('Meer opties').click();
    await form.getByRole('combobox').nth(1).click(); // language: a list inside a <label>
    await page.getByRole('option').nth(1).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole('listbox')).toHaveCount(0);
  } finally { await db.from('lessons').delete().eq('id', id); }
});

test('v113: homework review — each exercise with the student\'s answer below it (blue), right/wrong and a clear "done" line', async ({page}) => {
  const {nl} = await relations(); const teacher = await as('teacher'), student = await as('studentNl');
  const title = 'E2E-nakijken ' + Date.now();
  const items = [{type: 'multiple_choice', prompt: 'Kies het juiste woord.\nIk houd ____ het strand.', passage: '', options: ['van', 'op', 'met', 'aan'], answer: 'van', accept: [], explanation: ''},
    {type: 'fill_in', prompt: 'Vul in.\nWij ___ morgen naar de markt. (gaan)', passage: '', options: [], answer: 'gaan', accept: [], explanation: ''}];
  const ins = await teacher.from('assignments').insert({student_id: nl, title, instructions: 'test', exercises: {title, items}, origin: 'teacher'});
  expect(ins.error, ins.error?.message).toBeNull();
  const id = (await teacher.from('assignments').select('id').eq('title', title).single()).data!.id as string;
  const pub = await teacher.from('assignments').update({published_at: new Date().toISOString()}).eq('id', id); expect(pub.error, pub.error?.message).toBeNull();
  try {
    const uid = (await student.auth.getUser()).data.user!.id;
    const answer = 'Interactief gemaakt: 1/2 automatisch goed.\n\n' + items.map((it, i) => `${i + 1}. ${it.prompt}\n   Antwoord: ${['op', 'gaan'][i]}`).join('\n');
    const sub = await student.from('homework_submissions').insert({assignment_id: id, student_user_id: uid, answer});
    expect(sub.error, sub.error?.message).toBeNull();
    await page.goto(`/leerlingen?student=${nl}&tab=huiswerk`);
    const card = page.locator('.hw-card44', {hasText: title});
    await expect(card.locator('.hw-done')).toContainText('Gemaakt door de leerling', {timeout: 20_000});
    await expect(card.locator('.hw-done')).toContainText('1 van 2 goed');
    await expect(card.locator('.hw-item')).toHaveCount(2);
    await expect(card.locator('.hw-item').nth(0).locator('.hw-given-text')).toHaveText('op');
    await expect(card.locator('.hw-item').nth(0).locator('.hw-opt.right')).toHaveText('van');
    await expect(card.locator('.hw-item').nth(1).locator('.hw-given-text')).toHaveText('gaan');
    await expect(card.locator('.hw-item').nth(0).locator('.hw-verdict')).toHaveText('✗ Fout');
    await expect(card.locator('.hw-item').nth(1).locator('.hw-verdict')).toHaveText('✓ Goed');
    expect(await card.locator('.hw-done').evaluate(d => !!(d.compareDocumentPosition(d.parentElement!.querySelector('.hw-items')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true); // the done line comes first
    await card.scrollIntoViewIfNeeded(); await page.screenshot({path: 'test-results/v113-homework-review.png', fullPage: false});
  } finally { await teacher.from('assignments').delete().eq('title', title); }
});
