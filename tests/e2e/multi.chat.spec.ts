// v149: real messages and notifications between the fictional accounts (test project); what the test makes is removed again.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';
import {statePath} from './env';

test('v149: a message, a file and a cancelled lesson reach the student, and nobody else', async ({browser}) => {
  const T = await as('teacher'), S = await as('studentNl'), O = await as('studentPt'), {nl} = await relations();
  const probe = await T.rpc('chat_overview'); test.skip(probe.error?.code === 'PGRST202', 'v149.sql has not been run in the test project'); expect(probe.error).toBeNull();
  const mark = 'e2e ' + Date.now(), ctx = await browser.newContext({storageState: statePath('teacher')}), page = await ctx.newPage(), sctx = await browser.newContext({storageState: statePath('studentNl')}), sp = await sctx.newPage();
  let lesson = '';
  try {
    await page.goto('/'); await page.getByRole('button', {name: /^Berichten/}).click(); const box = page.getByRole('dialog', {name: 'Berichten'});
    await box.locator('.chat-list button', {hasText: 'Lisa Test'}).click(); await box.getByRole('textbox').fill(mark); await box.getByRole('button', {name: 'Versturen', exact: true}).click(); await expect(box.locator('.bubble.mine', {hasText: mark})).toBeVisible();
    await box.locator('input[type=file]').setInputFiles({name: mark + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test')}); await expect(box.locator('a.chat-file', {hasText: mark})).toHaveAttribute('href', /token=/);
    const {data: file} = await T.from('chat_messages').select('file_path').eq('file_name', mark + '.pdf').single();
    expect((await S.storage.from('chat-files').download(file!.file_path)).error).toBeNull();
    expect((await O.storage.from('chat-files').download(file!.file_path)).error).not.toBeNull(); expect((await O.from('chat_messages').select('id').eq('student_id', nl)).data).toEqual([]);

    const at = new Date(Date.now() + 45 * 86400e3); at.setUTCHours(3, 10, 0, 0);
    const add = await T.from('lessons').insert({student_id: nl, teacher_id: (await T.auth.getUser()).data.user!.id, starts_at: at.toISOString(), ends_at: new Date(+at + 30 * 60e3).toISOString(), timezone: 'UTC'}); expect(add.error).toBeNull();
    lesson = (await T.from('lessons').select('id').eq('student_id', nl).eq('starts_at', at.toISOString()).neq('status', 'cancelled').single()).data!.id;
    expect((await T.from('lessons').update({status: 'cancelled'}).eq('id', lesson)).error).toBeNull();
    const kinds = async (d: typeof S) => ((await d.from('notifications').select('kind').eq('ref_id', lesson)).data || []).map(x => x.kind).sort();
    expect(await kinds(S)).toEqual(['lesson_cancelled', 'lesson_planned']); expect(await kinds(T)).toEqual([]); expect(await kinds(O)).toEqual([]);

    await sp.goto('/'); await sp.getByRole('button', {name: /^Meldingen en taken/}).click(); await expect(sp.locator('.bell-panel').getByText('Les geannuleerd').first()).toBeVisible(); await sp.keyboard.press('Escape');
    await sp.getByRole('button', {name: /^Berichten/}).click(); await expect(sp.locator('.bubble', {hasText: mark}).first()).toBeVisible();
    await expect(box.locator('.bubble.mine', {hasText: mark}).first()).toContainText('gelezen', {timeout: 15_000});
    page.on('dialog', d => void d.accept());
    for (let n = 2; n > 0; n--) { await expect(box.locator('.bubble.mine', {hasText: mark})).toHaveCount(n); await box.locator('.bubble.mine', {hasText: mark}).first().getByRole('button', {name: 'Bericht verwijderen'}).click(); }
    await expect(box.locator('.bubble.mine', {hasText: mark})).toHaveCount(0); expect((await T.storage.from('chat-files').download(file!.file_path)).error).not.toBeNull();
  } finally {
    const {data: left} = await T.from('chat_messages').select('id,file_path').or(`body.eq."${mark}",file_name.eq."${mark}.pdf"`);
    for (const m of left || []) { if (m.file_path) await T.storage.from('chat-files').remove([m.file_path]); await T.from('chat_messages').delete().eq('id', m.id); }
    if (lesson) await T.from('lessons').delete().eq('id', lesson);
    await ctx.close(); await sctx.close();
  }
});
