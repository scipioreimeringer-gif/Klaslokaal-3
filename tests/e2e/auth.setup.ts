// Signs in the three FICTIONAL test accounts on the TEST project (password sign-in via supabase-js, no e-mail needed)
// and stores each browser session in tests/e2e/.auth/<role>.json (git-ignored) for the specs.
import {test as setup, expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
import {mkdirSync} from 'node:fs';
import {env, ACCOUNTS, TEST_REF, baseURL, statePath, type Role} from './env';

mkdirSync('tests/e2e/.auth', {recursive: true});
for (const role of Object.keys(ACCOUNTS) as Role[]) {
  setup(`sign in ${role}`, async ({page}) => {
    const acc = ACCOUNTS[role];
    setup.skip(!env.TEST_SUPABASE_PUBLISHABLE_KEY || !acc.password, `Fill in TEST_SUPABASE_PUBLISHABLE_KEY and the ${role} password in .env.test.local`);
    const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
    const {data, error} = await db.auth.signInWithPassword({email: acc.email, password: acc.password!});
    expect(error, error?.message).toBeNull();
    await page.goto(baseURL + '/');
    // the same storage key supabase-js uses in the app
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [`sb-${TEST_REF}-auth-token`, JSON.stringify(data.session)]);
    await page.context().storageState({path: statePath(role)});
  });
}
