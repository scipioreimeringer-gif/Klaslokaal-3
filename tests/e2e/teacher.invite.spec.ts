// v135: invitation link. The Preview has no secret server key, so the server's answers are played here; its own rules are
// tested on the real SQL (tests/db/v135.test.mjs). Uses the seeded fictional student; makes no account.
import {test, expect, type Browser, type Page} from '@playwright/test';
import {as, relations} from './db';
import {statePath} from './env';

const shot = async (p: Page, n: string) => { if (process.env.ZZ_SHOT) await p.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
type State = NonNullable<Parameters<Browser['newContext']>[0]>['storageState'];
const visitor = async (browser: Browser, state: State) => { const c = await browser.newContext({storageState: state, locale: 'nl-NL'}); return {c, p: await c.newPage()}; };
const play = (p: Page, f: (action: string) => object) => p.route('**/api/invitation', r => r.fulfill({json: f((r.request().postDataJSON() as {action?: string}).action || 'look')}));

test('v135: "Ben jij dit?", an own account still logs in, a dead link says so, no dead end without the server key', async ({browser, page}) => {
  const {nl} = await relations(), r = await (await as('teacher')).rpc('create_student_invitation', {target_student: nl}); expect(r.error).toBeNull();
  const url = '/uitnodiging?token=' + r.data, ask = {state: 'ask', student: nl, name: 'Lisa Test', teacher: 'Docent Test', mail: 'l…@teachyrooms.test'};
  const {c, p} = await visitor(browser, {cookies: await page.context().cookies(), origins: []}); // only the Preview's own access cookie; Lingavio keeps its session in localStorage
  await p.setViewportSize({width: 390, height: 800}); await play(p, a => a === 'look' ? ask : {state: 'login', student: nl}); await p.goto(url);
  await expect(p.getByRole('heading', {name: 'Ben jij Lisa Test?'})).toBeVisible({timeout: 20_000}); await expect(p.getByText('Docent Test wacht op je')).toBeVisible(); await shot(p, 'ask');
  await p.getByRole('button', {name: 'Nee, dat ben ik niet'}).click(); await expect(p.getByRole('status')).toContainText('juiste link'); await p.getByRole('button', {name: 'Terug'}).click();
  await p.getByRole('button', {name: 'Ja, naar de les'}).click(); await expect(p.getByRole('button', {name: 'Inloggen met Google'})).toBeVisible({timeout: 20_000});
  await p.unroute('**/api/invitation'); await play(p, () => ({state: 'gone'})); await p.goto(url); await expect(p.getByRole('status')).toContainText('werkt niet meer');
  await p.unroute('**/api/invitation'); await play(p, () => ({state: 'login'})); await p.goto(url); await expect(p.getByRole('button', {name: 'Inloggen met Google'})).toBeVisible({timeout: 20_000}); await c.close();
  await play(page, () => ask); await page.goto(url); await expect(page.getByRole('status')).toContainText('Je bent hier ingelogd als', {timeout: 20_000}); // the teacher opens the link
  await page.goto('/leerlingen?student=' + nl); await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', {name: 'Uitnodigingslink'}).click(); await expect(page.locator('.card.invite')).toContainText('zonder account te maken');
  await expect(page.locator('.card.invite')).toContainText('Link gekopieerd');   // v185: one click, the link is on the clipboard
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.getByLabel('Persoonlijke uitnodigingslink').inputValue()); await shot(page, 'card');
});

test('v135: signed in by a link: the classroom is open, everything else asks to connect an account', async ({browser}) => {
  const {nl} = await relations(), {c, p} = await visitor(browser, statePath('studentNl'));
  await p.route('**/auth/v1/user*', async r => { const x = await r.fetch(), u = await x.json(); await r.fulfill({response: x, json: {...u, app_metadata: {...u.app_metadata, teachy_invite: 'x'}}}); });
  await play(p, a => a === 'look' ? {state: 'ask', student: nl, name: 'Lisa Test', teacher: 'Docent Test', mail: 'l…'} : a === 'mail' ? {state: 'ok'} : {state: 'gone'});
  await p.goto('/uitnodiging?token=' + 'a'.repeat(64)); await expect(p).toHaveURL(new RegExp('/klaslokaal/live\\?student=' + nl), {timeout: 30_000});   // already in: straight to the lesson
  await expect(p.frameLocator('iframe.live-frame').locator('.dock')).toBeVisible({timeout: 40_000});
  for (const path of ['/', '/oefenen']) { await p.goto(path); await expect(p.getByRole('heading', {name: 'Koppel je account'})).toBeVisible({timeout: 20_000}); }
  await shot(p, 'connect'); await p.getByRole('button', {name: 'Koppelen via e-mail'}).click(); await expect(p.getByRole('status')).toContainText('Controleer je e-mail');
  await p.goto('/koppelen?k=x'); await expect(p.getByText('Deze link is verlopen')).toBeVisible({timeout: 20_000});
  await p.getByRole('link', {name: 'Terug naar de les'}).click(); await expect(p).toHaveURL(new RegExp('/klaslokaal/live\\?student=' + nl)); await c.close();
});
