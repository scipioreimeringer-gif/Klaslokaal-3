// v136: trial lesson link. The Preview has no secret server key: the server's answers and the new student are played here, nothing is stored.
import {test, expect, type Page} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';

const shot = async (p: Page, n: string) => { if (process.env.ZZ_SHOT) await p.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
const MAIL = 'proefles-' + 'a'.repeat(32) + '@proefles.invalid';
const server = (p: Page, ready: boolean) => p.route('**/api/invitation', r => r.fulfill({json: {state: r.request().postDataJSON().action === 'check' ? (ready ? 'ready' : 'refused') : 'ask'}}));

test('v136: name + one click = a link for one student; nothing is made without the server key; afterwards: becomes a student or not', async ({page}) => {
  const {nl} = await relations(); const made: {email: string; name: string}[] = []; const saved: unknown[] = [];
  await page.route('**/rest/v1/students*', async r => { const m = r.request().method();
    if (m === 'POST') { made.push(r.request().postDataJSON()); return r.fulfill({status: 201, json: {id: nl}}); }
    if (m === 'PATCH') { saved.push(r.request().postDataJSON()); return r.fulfill({status: 204, body: ''}); }
    const x = await r.fetch(), rows = await x.json(); return r.fulfill({response: x, json: Array.isArray(rows) ? rows.map(s => s.id === nl && made.length && !saved.length ? {...s, name: 'Anna', email: MAIL, user_id: null} : s) : rows}); });
  await page.route('**/rest/v1/rpc/create_student_invitation', r => r.fulfill({json: 'b'.repeat(64)}));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']); await page.goto('/leerlingen');
  await page.getByRole('button', {name: 'Proefles', exact: true}).click(); const box = page.locator('.trial-box');
  await box.getByPlaceholder('Naam').fill('Anna'); await box.getByRole('button', {name: 'Maak link'}).click();
  await expect(box.getByRole('status')).toContainText('nog geen sleutel', {timeout: 20_000}); expect(made).toHaveLength(0);   // the real answer of the Preview
  await server(page, false); await box.getByRole('button', {name: 'Maak link'}).click(); await expect(box.getByRole('status')).toContainText('herkent de sleutel niet'); expect(made).toHaveLength(0);
  await page.unroute('**/api/invitation'); await server(page, true); await box.getByRole('button', {name: 'Maak link'}).click();
  await expect(box.getByLabel('Proefleslink')).toHaveValue(new RegExp('/uitnodiging\\?proef=1&token=b{64}$')); await expect(box).toContainText('24 uur'); await expect(box).toContainText('Link gekopieerd');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/proef=1&token=b{64}$/);   // v180: made and copied in one click
  await shot(page, 'made');
  expect(made).toHaveLength(1); expect(made[0].name).toBe('Anna'); expect(made[0].email).toMatch(/^proefles-[0-9a-f]{32}@proefles\.invalid$/);
  await expect(page.locator('.trial-tag')).toHaveCount(1);
  await page.goto('/leerlingen?student=' + nl); await expect(page.getByRole('heading', {name: 'Na de proefles'})).toBeVisible({timeout: 20_000}); await expect(page.locator('main, body').first()).not.toContainText('proefles.invalid');
  await page.getByRole('button', {name: 'Proefleslink'}).click(); await expect(page.getByLabel('Proefleslink')).toHaveValue(/proef=1/); await shot(page, 'profile');
  await page.getByPlaceholder('E-mailadres').fill('Anna@teachyrooms.test'); await page.getByRole('button', {name: 'Wordt leerling'}).click();
  await expect(page.getByText('is nu je leerling')).toBeVisible(); expect(saved[0]).toMatchObject({email: 'anna@teachyrooms.test'}); await expect(page.getByRole('button', {name: 'Uitnodigingslink'})).toBeVisible();
  await page.unrouteAll({behavior: 'ignoreErrors'});   // a request still under way must not fail the next test
});

test('v136: the trial student: the classroom is open, outside it only a way back, and after the day it ends', async ({browser}) => {
  const {nl} = await relations(), c = await browser.newContext({storageState: statePath('studentNl'), locale: 'nl-NL'}), p = await c.newPage(); let hours = 1;
  await p.route('**/auth/v1/user*', async r => { const x = await r.fetch(), u = await x.json(); await r.fulfill({response: x, json: {...u, email: MAIL, last_sign_in_at: new Date(Date.now() - hours * 3600e3).toISOString(), app_metadata: {...u.app_metadata, teachy_invite: 'x'}}}); });
  await p.goto('/klaslokaal/live?student=' + nl); await expect(p.frameLocator('iframe.live-frame').locator('.dock')).toBeVisible({timeout: 40_000});
  await p.goto('/oefenen'); await expect(p.getByRole('heading', {name: 'Je proefles', exact: true})).toBeVisible({timeout: 20_000}); await expect(p.getByRole('link', {name: 'Terug naar de les'})).toBeVisible(); await expect(p.getByText('Koppelen met Google')).toHaveCount(0); await shot(p, 'outside');
  hours = 40; await p.goto('/klaslokaal/live?student=' + nl); await expect(p.getByRole('heading', {name: 'Je proefles is afgelopen'})).toBeVisible({timeout: 20_000});
  await p.route('**/api/invitation', r => r.fulfill({json: {state: 'login'}})); await p.goto('/uitnodiging?proef=1&token=' + 'c'.repeat(64)); await expect(p).toHaveURL(/klaslokaal\/live/, {timeout: 20_000}); await expect(p.getByRole('heading', {name: 'Je proefles is afgelopen'})).toBeVisible({timeout: 20_000});   // the old link: never a login page, the same clear end await c.close();
});
