// Student (Lisa, Dutch A2): six menu items, dashboard cards, Voortgang tabs, Oefenen layout, daily route start + resume.
// The AI preparation of the daily challenge is stubbed (no OpenAI call); only the built-in questions are used.
import {test, expect} from '@playwright/test';
import {relations} from './db';

test('student navigation: exactly the six main items, no separate Taken', async ({page}) => {
  await page.goto('/');
  const nav = page.locator('aside .navlinks a');
  for (const l of ['Overzicht', 'Mijn lessen', 'Oefenen', 'Voortgang', 'Agenda', 'Klaslokaal']) await expect(nav.filter({hasText: l}).first()).toBeVisible();
  for (const l of ['Taken', 'Huiswerk']) await expect(nav.filter({hasText: l})).toHaveCount(0);
  // v173: Mijn lessen opens the lessons; teachers and payments have their own page
  for (const l of ['Mijn docenten', 'Betalingen', 'Instellingen']) await expect(nav.filter({hasText: l}).first()).toBeVisible();
  await nav.filter({hasText: 'Mijn lessen'}).first().click();
  await expect(page.getByRole('tab', {name: 'Mijn lessen'})).toHaveAttribute('aria-selected', 'true', {timeout: 25_000});
  await page.goto('/docenten'); await expect(page.getByRole('heading', {name: 'Mijn docenten'})).toBeVisible();
  await page.goto('/betalingen'); await expect(page.getByRole('heading', {name: 'Betalingen', exact: true})).toBeVisible();
});

test('v174: overview with all languages; the page of one language has one next step and the numbers folded', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.ov-today')).toBeVisible();
  await page.locator('.lang-card', {hasText: /Nederlands|Dutch/}).click();
  await expect(page.locator('.ld-big:not(.wait)')).toBeVisible({timeout: 25_000});
  await page.locator('.fold-stats summary').click();
  await expect(page.locator('.sd-journey')).toContainText('XP');
  await page.reload();
  await expect(page.locator('.lang-hero')).toContainText(/Nederlands|Dutch/);
});

test('Voortgang has Statistieken, Mijn leerlijn and Werkpunten', async ({page}) => {
  await page.goto('/voortgang');
  for (const t of ['Statistieken', 'Mijn leerlijn', 'Werkpunten']) await expect(page.getByRole('tab', {name: t})).toBeVisible();
  await page.getByRole('tab', {name: 'Mijn leerlijn'}).click();
  await expect(page.locator('main')).toContainText(/A2|A1/);
});

test('Oefenen: route card, Voor jou klaar, games grid with all seven games', async ({page}) => {
  await page.goto('/oefenen');
  await expect(page.locator('.oef-top .sd-daily')).toBeVisible();
  await expect(page.locator('.foryou')).toContainText('Start gemengde oefening');
  await expect(page.locator('.games-card .game-tile:not(.whole)')).toHaveCount(7); // v106: + "Hele woordenbank" when the student has own words
});

test('daily route: starts with the stubbed preparation and resumes at the same question after reload', async ({page}) => {
  const {nl} = await relations();
  await page.route('**/api/daily/prepare', r => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({questions: []})}));
  await page.goto(`/oefenen/dagelijks?student=${nl}&start=1`);
  await expect(page.locator('.route-head')).toContainText('Dagelijkse oefeningen');
  await expect(page.locator('.dp-player, .dp-intro')).toBeVisible();
  const first = (await page.locator('.dp-q .dp-prompt').first().textContent().catch(() => '')) || ''; // textContent: not CSS-uppercased
  await page.reload();
  await expect(page.locator('.route-head')).toContainText('Ronde 1');
  if (first) await expect(page.locator('.dp-q').first()).toContainText(first.slice(0, 20));
});
