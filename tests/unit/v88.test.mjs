// v88: lesson price for the teacher, earnings per day/week/month, money in the agenda, new typography system.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {earnings, dayValue} from '../../lib/billing.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const at = (d, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).toISOString();

test('earnings: only lessons given, at their own price, per currency; cancelled and teacher no-show never count', () => {
  const now = new Date(2026, 11, 3, 18).getTime(), today = new Date(now), yday = new Date(2026, 11, 2), lastMonth = new Date(2026, 10, 28);
  const L = (start, o = {}) => ({id: Math.random().toString(36), student_id: 's', starts_at: at(start, 10), ends_at: at(start, 11), status: 'scheduled', price_cents: 4500, currency: 'EUR', ...o});
  const e = earnings([
    L(today), L(yday), L(yday, {status: 'cancelled'}), L(yday, {status: 'no_show_teacher'}), L(yday, {status: 'no_show_student'}),
    L(lastMonth), L(new Date(2026, 11, 10)), L(today, {price_cents: null}), L(today, {currency: 'BRL', price_cents: 20000}),
  ], now);
  assert.deepEqual(e.today, {EUR: 4500, BRL: 20000});
  assert.deepEqual(e.month, {EUR: 13500, BRL: 20000}, 'today + yesterday + student no-show');
  assert.deepEqual(e.week, {EUR: 13500, BRL: 20000}, 'week starts on Monday (30 Nov)');
  assert.deepEqual(e.planned, {EUR: 4500});
  assert.equal(e.unpriced, 1);
  assert.equal(e.perDay.length, 7); assert.equal(e.perDay[6].lessons, 2);
  const v = dayValue([L(today), L(today, {status: 'cancelled'}), L(new Date(2026, 11, 10))], now);
  assert.deepEqual(v.earned, {EUR: 4500}); assert.deepEqual(v.planned, {EUR: 4500});
});

test('price: teacher sets it in the lesson; the student does not see it in the lesson details', () => {
  const p = read('components/Payments.tsx');
  assert.match(p, /\{mode==='teacher'&&<LessonPrice lesson=\{l\}/);
  const pay = p.slice(p.indexOf('export function LessonPayment'), p.indexOf('export function LessonPayment') + 2000);
  assert.doesNotMatch(pay, /fmtPrice\(l\.price_cents/, 'no price for the student in the lesson details');
  assert.match(read('lib/pricing.ts'), /from\('student_billing'\)\.upsert\(\{student_id: c\.student, \.\.\.price/); // v142: one place
  assert.match(read('app/home-client.tsx'), /<Earnings\/>/);
  const a = read('components/Agenda.tsx');
  assert.match(a, /canTeach&&\(\(\)=>\{const v=dayValue/);
  assert.match(a, /view!=='month'&&!short&&<span className="ai-sub">[\s\S]{0,380}i\.kind==='teach'&&i\.lesson\.price_cents!=null/);
});

test('typography: Lexend for reading + Bricolage Grotesque for character, self-hosted; calm labels; readable small buttons', () => {
  const l = read('app/layout.tsx');
  assert.match(l, /import \{Lexend,Bricolage_Grotesque\} from 'next\/font\/google'/);
  assert.match(l, /variable:'--font-display'/);
  const c = read('app/style.css'), v = c.slice(c.indexOf('v88: typography system'));
  assert.match(v, /font-family:var\(--font-display\)/);
  assert.match(v, /text-transform:lowercase/);
  assert.match(v, /\.muted:not\(\.button\):not\(button\)/, 'the "Betaald" button keeps its own colour');
  assert.doesNotMatch(v, /fonts\.googleapis/);
});
