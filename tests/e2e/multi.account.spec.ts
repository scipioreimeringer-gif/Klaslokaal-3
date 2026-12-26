// v166: deleting an account. The screens run with imitated answers; the real deletion only ever touches a throw-away
// account that this test makes itself in the TEST project (that alone needs the local test server key).
import {test, expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
import {as, relations} from './db';
import {ACCOUNTS, TEST_REF, baseURL, env, statePath} from './env';

const preview = {email: ACCOUNTS.studentNl.email, students: 0, taught: 0, teachers: 1, planned: 2};
test.describe('screens', () => {
  test.use({storageState: statePath('studentNl')});
  for (const size of ['desktop', 'phone']) test('own account: what disappears, only after typing the address, ' + size, async ({page}) => {
    if (size === 'phone') await page.setViewportSize({width: 393, height: 852});
    const sent: unknown[] = [];
    await page.route('**/rest/v1/rpc/account_delete_preview', r => r.fulfill({json: preview}));
    await page.route('**/api/account', r => { sent.push(r.request().postDataJSON()); return r.fulfill({status: 400, json: {error: 'ACCOUNT_FAILED'}}); });
    await page.goto('/account');
    await page.getByRole('button', {name: 'Account verwijderen'}).click();
    const box = page.locator('.del-box'), go = box.getByRole('button', {name: 'Definitief verwijderen'});
    await expect(box.getByText('Geplande lessen die vervallen: 2.')).toBeVisible(); await expect(go).toBeDisabled();
    await box.getByRole('textbox').fill('iemand@anders.test'); await expect(go).toBeDisabled();
    await box.getByRole('textbox').fill(preview.email.toUpperCase()); await expect(go).toBeEnabled();
    if (process.env.ZZ_SHOT) await box.screenshot({path: process.env.ZZ_SHOT + '-delete-' + size + '.png'});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await go.click(); await expect(box.getByRole('alert')).toContainText('Er is niets verwijderd'); expect(sent).toHaveLength(1);
    await box.getByRole('button', {name: 'Annuleren'}).click(); await expect(box).toHaveCount(0);
  });
  test('the list of accounts is not for others', async ({page}) => {
    await page.goto('/beheer'); await expect(page.getByText('Alleen de beheerder heeft toegang')).toBeVisible(); await expect(page.locator('.adm-accounts')).toHaveCount(0);
  });
});

test('nobody deletes somebody else; a real throw-away account disappears completely', async ({request}) => {
  const teacher = await as('teacher'), lisa = await as('studentNl'), {nl} = await relations();
  const probe = await lisa.rpc('admin_accounts', {p_search: ''});
  test.skip(/schema cache|Could not find/.test(probe.error?.message || ''), 'supabase/v166.sql has not been run in the test project yet');
  expect(probe.error?.message).toContain('Not authorized');
  const target = (await teacher.from('students').select('user_id').eq('id', nl).single()).data!.user_id as string;
  expect((await teacher.rpc('delete_account', {p_target: target, p_confirm: 'not-the-address'})).error?.message).toContain('Not authorized');
  expect((await lisa.rpc('delete_account', {p_target: target, p_confirm: 'not-the-address'})).error?.message).toContain('ACCOUNT_CONFIRM');

  test.skip(!env.TEST_SUPABASE_SECRET_KEY || !env.TEST_SUPABASE_URL.includes(TEST_REF), 'no local test server key');
  const srv = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_SECRET_KEY, {auth: {persistSession: false}});
  const email = `weg-${Date.now()}@teachyrooms.test`, password = crypto.randomUUID();
  const made = await srv.auth.admin.createUser({email, password, email_confirm: true}); expect(made.error).toBeNull();
  const id = made.data.user!.id, me = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
  const token = (await me.auth.signInWithPassword({email, password})).data.session!.access_token;
  expect((await me.storage.from('avatars').upload(`${id}/a.png`, Buffer.from('iVBORw0KGgo=', 'base64'), {contentType: 'image/png'})).error).toBeNull();
  const call = (confirm: string) => request.post(baseURL + '/api/account', {headers: {Authorization: 'Bearer ' + token}, data: {id, confirm}});
  expect((await call('fout@teachyrooms.test')).status()).toBe(400);
  expect((await srv.auth.admin.getUserById(id)).data.user?.id).toBe(id);
  const r = await call(email); expect(r.status(), await r.text()).toBe(200);
  expect((await srv.auth.admin.getUserById(id)).data.user).toBeNull();
  expect((await srv.from('profiles').select('id').eq('id', id)).data).toEqual([]);
  expect((await srv.storage.from('avatars').list(id)).data).toEqual([]);
  expect((await srv.from('account_files').select('id').like('path', id + '%')).data).toEqual([]);
});
