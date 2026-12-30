// v144: a paid package on the student's page; lessons per month without recordings. The database part is in tests/db/v144;
// here its answers are played, nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';
test('v144: add a package, see what is left, and lessons per month from the agenda', async ({page}) => {
  const {nl} = await relations(); let packs: object[] = []; const sent: Record<string, unknown>[] = [];
  const day = (d: number) => new Date(Date.now() - d * 86400e3), L = (d: number, status = 'scheduled') => ({student_id: nl, starts_at: day(d).toISOString(), ends_at: new Date(+day(d) + 3000e3).toISOString(), status});
  await page.route('**/rest/v1/lessons*', r => r.request().method() === 'GET' && /student_id=eq/.test(r.request().url()) ? r.fulfill({json: [L(1), L(1, 'cancelled'), L(-3)]}) : r.continue());
  for (const x of ['lesson_entries', 'lesson_sessions']) await page.route(`**/rest/v1/${x}*`, r => r.request().method() === 'GET' ? r.fulfill({json: []}) : r.continue());
  await page.route('**/rest/v1/rpc/package_overview', r => r.fulfill({json: packs}));
  await page.route('**/rest/v1/rpc/buy_package*', r => { sent.push(r.request().postDataJSON()); packs = [{id: 'p', record_id: 'r', lessons_total: 10, unit_minutes: 50, minutes_left: 325, price_cents: 40000, currency: 'EUR', covers_from: day(0).toISOString(), last_lesson: day(-20).toISOString()}]; return r.fulfill({json: 4}); });
  await page.route('**/rest/v1/rpc/void_payment', r => { sent.push(r.request().postDataJSON()); packs = []; return r.fulfill({status: 204, body: ''}); });
  const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-pakket-${n}.png`, fullPage: true}); };
  await page.goto('/leerlingen?student=' + nl); const p = page.locator('.student-packs'); await page.locator('.ph-gear').click({timeout: 20_000});   // v230: behind Instellingen
  await p.getByRole('button', {name: 'Betaald pakket toevoegen'}).click({timeout: 20_000}); await p.getByLabel('Totaalprijs').fill('400');
  await expect(p).toContainText(/50 min = €\s?40,00 · 25 min = €\s?20,00/); await shot('formulier'); await p.getByRole('button', {name: 'Opslaan'}).click();
  await expect(p.getByRole('status')).toContainText('4 geplande lessen staan nu op betaald'); await expect(p).toContainText('nog 6,5 van 10 lessen vrij');
  expect(sent[0]).toMatchObject({p_student: nl, p_lessons: 10, p_minutes: 50, p_total_cents: 40000, p_currency: 'EUR'});
  await page.getByText('Grafieken', {exact: true}).click(); await expect(page.locator('.facts .fact').first()).toContainText(/1\s*lessen/); await expect(page.getByText('Nog geen lessen gegeven.')).toHaveCount(0); await shot('profiel');
  page.once('dialog', d => void d.accept()); await p.getByRole('button', {name: 'Verwijderen'}).click(); await expect(p.getByRole('status')).toContainText('Pakket verwijderd'); expect(sent[1]).toEqual({p_record: 'r'});
});
