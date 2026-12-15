// v113: 30 Seconds with TWO browsers — long words stay whole above their button, words can be ticked after the time is up,
// and score and result are the same for teacher and student. Fictional words only, removed afterwards.
import {test, expect, type Browser, type Locator} from '@playwright/test';
import {as, relations} from './db';
import {statePath} from './env';

const TERMS = ['de aansprakelijkheidsclaim', 'onvoorwaardelijkheid', 'de levensverzekering', 'het maakt niet uit', 'rekening houden met'], SENTENCE = 'ik heb geen spijt';
async function open(browser: Browser, role: 'teacher' | 'studentNl', sid: string, viewport?: {width: number; height: number}) {
  const ctx = await browser.newContext({storageState: statePath(role), extraHTTPHeaders: {}, permissions: ['camera', 'microphone'], ...(viewport ? {viewport} : {})});
  const page = await ctx.newPage(); await page.goto(`/klaslokaal/live?student=${sid}`);
  const f = page.frameLocator('iframe.live-frame'); await expect(f.locator('.dock')).toBeVisible({timeout: 30_000});
  const b = f.locator('#preJoin'); if (!await b.waitFor({timeout: 8_000}).then(() => true, () => false)) await f.locator('#joinBtn').click();
  await b.click(); return {ctx, page, f};
}
/** Every word is completely visible inside its card, not broken inside a word, and the button stands below it. */
async function whole(cards: Locator) {
  for (const c of await cards.all()) {
    const r = await c.evaluate(el => { const w = el.querySelector('.gx-word') as HTMLElement, b = el.querySelector('button.gx-good,button.gx-ticked') as HTMLElement, R = (x: Element) => x.getBoundingClientRect();
      const range = document.createRange(); range.selectNodeContents(w); const t = range.getBoundingClientRect(), lines = new Set([...range.getClientRects()].map(x => Math.round(x.top))).size;
      return {term: w.textContent, inside: t.left >= R(el).left && t.right <= R(el).right && w.scrollWidth <= w.clientWidth + 1, below: R(b).top >= t.bottom - 1, seen: t.width > 20, lines, words: w.textContent!.split(' ').length}; });
    expect(r.seen, r.term + ' visible').toBe(true); expect(r.inside, r.term + ' inside the card').toBe(true); expect(r.below, r.term + ': button below').toBe(true); expect(r.lines, r.term + ' not broken').toBeLessThanOrEqual(r.words);
  }
}

test('30 Seconds: whole words, check after the time is up, same score on both sides', async ({browser}, info) => {
  test.setTimeout(240_000);
  const {nl} = await relations(), db = await as('teacher'); const day = '2027-12-31';
  await db.from('vocab_items').delete().eq('student_id', nl).eq('lesson_date', day);
  const ins = await db.from('vocab_items').insert([...TERMS, SENTENCE].map(term => ({student_id: nl, term, translation: 'test', source: 'ai', kind: 'expression', lang: 'nl', lesson_date: day}))).select('id');
  expect(ins.error).toBeNull();
  const t = await open(browser, 'teacher', nl), s = await open(browser, 'studentNl', nl, {width: 390, height: 780});
  const shot = async (n: string) => { await t.page.screenshot({path: info.outputPath(n + '-docent.png')}); await s.page.screenshot({path: info.outputPath(n + '-leerling.png')}); };
  try {
    await t.f.locator('.dock [data-open="games"]').click();
    const g = t.f.locator('#gamesHost'), h = s.f.locator('#gamesHost');
    if (await g.getByRole('button', {name: 'Spel afsluiten'}).count()) await g.getByRole('button', {name: 'Spel afsluiten'}).click();
    await g.locator('.gx-k-thirty').click();
    await g.getByRole('combobox').first().click(); await g.getByRole('option', {name: /Woorden uit de les/}).click();
    await expect(g.locator('.gx-count')).toContainText('5 '); // the sentence does not take part
    await g.locator('.gx-start').click();
    const cards = g.locator('.gx-card'); await expect(cards).toHaveCount(5, {timeout: 20_000});
    await expect(g.getByText(SENTENCE)).toHaveCount(0);
    await g.getByRole('button', {name: 'Start de tijd'}).click();
    await expect(h.getByText('0 van 5 geraden')).toBeVisible({timeout: 15_000});
    await whole(cards); await cards.nth(0).getByRole('button').last().click(); await expect(h.getByText('1 van 5 geraden')).toBeVisible();
    const width = (w: string) => g.evaluate((el, x) => { (el as HTMLElement).style.width = x; }, w);
    await shot('spel'); await width('300px'); await whole(cards); await shot('smal-paneel'); await width(''); // a narrow panel next to other material
    // the time runs out → still ticking and unticking, nothing counted yet
    const confirm = g.getByRole('button', {name: 'Klaar, punten tellen'}); await expect(confirm).toBeVisible({timeout: 45_000});
    await expect(g.locator('.gx-score .t b')).toHaveText('0');
    await cards.nth(1).locator('.gx-good').click(); await cards.nth(2).locator('.gx-good').click(); await cards.nth(0).locator('.gx-ticked').click();
    await expect(h.locator('.gx-result')).toContainText('2 van 5'); await expect(h.locator('.gx-reveal-list li.ok')).toHaveCount(2, {timeout: 10_000});
    await shot('nakijken'); await whole(cards); await confirm.click();
    await expect(g.locator('.gx-score .t b')).toHaveText('2'); await expect(h.locator('.gx-score .t b')).toHaveText('2');
    await expect(g.locator('.gx-reveal-list li.ok')).toHaveCount(2); await expect(h.locator('.gx-reveal-list li.ok')).toHaveCount(2);
    await shot('klaar');
    // roles switched: the student explains on a phone, ticks after the time is up and confirms; the teacher sees the same
    await g.getByRole('button', {name: 'Wissel van rol'}).click(); await g.getByRole('button', {name: 'Volgende ronde'}).click();
    await expect(h.locator('.gx-card')).toHaveCount(5, {timeout: 20_000}); await h.getByRole('button', {name: 'Start de tijd'}).click();
    await expect(h.locator('.gx-good').first()).toBeVisible(); await whole(h.locator('.gx-card')); await shot('leerling-legt-uit');
    await expect(h.getByRole('button', {name: 'Klaar, punten tellen'})).toBeVisible({timeout: 45_000}); await h.locator('.gx-good').nth(3).click();
    await expect(g.locator('.gx-result')).toContainText('1 van 5'); await h.getByRole('button', {name: 'Klaar, punten tellen'}).click();
    for (const x of [g, h]) { await expect(x.locator('.gx-score .s b')).toHaveText('1'); await expect(x.locator('.gx-score .t b')).toHaveText('2'); }
    await g.getByRole('button', {name: 'Spel afsluiten'}).click();
  } finally { await t.ctx.close(); await s.ctx.close(); await db.from('vocab_items').delete().eq('student_id', nl).eq('lesson_date', day); }
});
