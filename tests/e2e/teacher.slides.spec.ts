// v188: a lesson from the library in the classroom: it opens, the slides are on the screen, and the camera makes room. The library is played: nothing is stored.
import {test, expect} from '@playwright/test';
import {relations} from './db';
import {statePath} from './env';

/** A small pdf with `pages` empty coloured pages. */
function pdf(pages: number) {
  const obj: string[] = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Kids[${Array.from({length: pages}, (_, i) => `${3 + i * 2} 0 R`).join(' ')}]/Count ${pages}>>`];
  for (let i = 0; i < pages; i++) { const s = `0.${2 + i * 3} 0.5 0.6 rg 0 0 960 540 re f`; obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 960 540]/Contents ${4 + i * 2} 0 R/Resources<<>>>>`, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); }
  let out = '%PDF-1.4\n'; const at: number[] = []; obj.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; return Buffer.from(out + `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obj.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
}

test('v188: a library lesson opens in the classroom; one thing open: cameras under each other at the right; two: a small floating camera', async ({browser}) => {
  const {nl} = await relations(); const ctx = await browser.newContext({storageState: statePath('teacher'), extraHTTPHeaders: {}, permissions: ['camera', 'microphone'], viewport: {width: 1600, height: 850}});
  await ctx.addInitScript(() => { localStorage.setItem('klas-camset-t', '{"view":"side","fit":"contain","mirror":true}'); localStorage.setItem('klas-cam-t', '{"w":0.45,"last":"right"}'); localStorage.removeItem('klas-v186-t'); localStorage.removeItem('klas-v121-t'); });
  const page = await ctx.newPage(), item = (id: string, no: number, title: string) => ({id, owner_teacher: 'x', subject: 'nl', level: 'A2', lesson_no: no, title, pdf_path: `x/${id}.pdf`, pptx_path: null, shared: true});
  await page.route('**/rest/v1/library_items*', r => r.fulfill({json: [item('een', 1, 'Vragen stellen'), item('twee', 2, 'De bijzin')]}));
  await page.route('**/storage/v1/object/**library/**', r => r.fulfill({contentType: 'application/pdf', body: pdf(r.request().url().includes('een') ? 2 : 1)}));
  try {
    await page.goto('/klaslokaal/live?student=' + nl); const f = page.frameLocator('iframe.live-frame'), body = f.locator('body'), video = f.locator('#vwin'), slides = f.locator('#pSl'), width = async () => Math.round((await video.boundingBox())!.width);
    if (!await f.locator('#preJoin').waitFor({timeout: 10_000}).then(() => true, () => false)) await f.locator('#joinBtn').click(); await expect(f.locator('#preCam option').first()).toBeAttached(); await f.locator('#preJoin').click(); await expect(f.locator('.v101card')).toContainText('Wachten tot', {timeout: 20_000});
    const shot = async (n: string) => { if (process.env.ZZ_SHOT) await page.screenshot({path: `${process.env.ZZ_SHOT}-${n}.png`}); };
    await f.locator('#v179File').click(); const dlg = f.locator('dialog.v174'); await dlg.getByRole('button', {name: 'A2', exact: true}).click(); await dlg.getByRole('button', {name: /Vragen stellen/}).click();
    await expect(f.locator('#slInfo'), 'the first slide').toHaveText('1 / 2', {timeout: 20_000}); await expect(slides).toBeVisible();
    await expect.poll(width, {timeout: 10_000}).toBeLessThan(370); await expect(body).toHaveClass(/cv-stack/); await expect(body).not.toHaveClass(/cam-float/); await shot('slides');
    // another lesson while one is open
    await f.locator('#v179File').click(); await dlg.getByRole('button', {name: 'A2', exact: true}).click(); await dlg.getByRole('button', {name: /De bijzin/}).click(); await expect(f.locator('#slInfo')).toHaveText('1 / 1', {timeout: 20_000});
    await f.getByRole('button', {name: 'Bord', exact: true}).first().click(); await expect(slides).toBeVisible(); await expect(f.locator('#pWb')).toBeVisible();
    await expect(body).toHaveClass(/cam-float/); await expect.poll(width, {timeout: 10_000}).toBeLessThan(260); await shot('slides-bord');
    await f.getByRole('button', {name: 'Bord', exact: true}).first().click(); await expect(body).not.toHaveClass(/cam-float/); await expect.poll(width, {timeout: 10_000}).toBeLessThan(370); await expect(body).toHaveClass(/cv-stack/);
    // v189: Canvas and slides: the slides are clearly larger, also with an own (stored) layout
    await f.getByRole('button', {name: 'Canvas', exact: true}).first().click(); const w = async (x: string) => (await f.locator(x).boundingBox())!.width; const larger = async () => { await expect.poll(async () => await w('#pSl') / await w('#pCv'), {timeout: 10_000}).toBeGreaterThan(1.4); expect(await w('#pCv')).toBeGreaterThan(300); }; await larger(); await expect(body).toHaveClass(/cam-float/); await shot('canvas-slides');
    const bar = (await f.locator('.v72bar.col:visible').first().boundingBox())!; await page.mouse.move(bar.x + 5, bar.y + 300); await page.mouse.down(); await page.mouse.move(bar.x + 250, bar.y + 300, {steps: 5}); await page.mouse.up(); await expect(f.locator('.v72reset')).toBeVisible(); await expect.poll(async () => await w('#pSl') / await w('#pCv')).toBeLessThan(1.2);
    await f.getByRole('button', {name: 'Canvas', exact: true}).first().click(); await expect(f.locator('#pCv')).toBeHidden(); await f.getByRole('button', {name: 'Canvas', exact: true}).first().click(); await larger();
  } finally { await ctx.close(); }
});
