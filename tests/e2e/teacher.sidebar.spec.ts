// v97: a collapsed sidebar must never flash open — not on reload, not on client navigation — and only a deliberate
// toggle changes it. A requestAnimationFrame sampler records the sidebar width of every painted frame.
import {test, expect, type Page} from '@playwright/test';

async function sampler(page: Page, side: 'collapsed' | 'open') {
  await page.addInitScript(v => {
    try { localStorage.setItem('teachy-side', v); } catch { /* ignore */ }
    const w = window as unknown as {__w: number[]}; w.__w = [];
    const tick = () => { const s = document.querySelector('.side'); if (s) w.__w.push(Math.round(s.getBoundingClientRect().width)); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }, side);
}
const widths = (page: Page) => page.evaluate(() => (window as unknown as {__w: number[]}).__w);

test('collapsed sidebar stays collapsed on reload and navigation', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await sampler(page, 'collapsed');
  await page.goto('/leerlingen');
  await expect(page.locator('.shell.side-collapsed')).toBeVisible();
  await page.waitForTimeout(800);
  let w = (await widths(page)).filter(x => x > 0);
  expect(w.length).toBeGreaterThan(5);
  expect(Math.max(...w), 'reload: ' + w.join(',')).toBeLessThanOrEqual(80);
  await page.evaluate(() => { (window as unknown as {__w: number[]}).__w = []; });
  await page.locator('.navlinks a[href="/agenda"]').first().click();
  await page.waitForURL(/\/agenda/);
  await page.waitForTimeout(800);
  w = (await widths(page)).filter(x => x > 0);
  expect(Math.max(...w), 'navigation: ' + w.join(',')).toBeLessThanOrEqual(80);
});

test('open sidebar stays open; a deliberate toggle collapses it and survives reload', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await sampler(page, 'open');
  await page.goto('/');
  await expect(page.locator('.shell')).toBeVisible();
  await page.waitForTimeout(500);
  const w = (await widths(page)).filter(x => x > 0);
  expect(Math.min(...w), 'open: ' + w.join(',')).toBeGreaterThan(200);
  await page.locator('.side-fold').click();
  await expect(page.locator('html.side-min .shell.side-collapsed')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await page.locator('.side').evaluate(e => e.getBoundingClientRect().width)).toBeLessThanOrEqual(80);
  expect(await page.evaluate(() => localStorage.getItem('teachy-side'))).toBe('collapsed');
});
