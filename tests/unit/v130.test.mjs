// v130: trial lessons from the website — reading week times, input rules, e-mail texts, no secrets towards the browser.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {BookingInput, mailFor, ownerMailOnly, PAY_LATER} from '../../lib/booking/core.ts';
import {firstSettings, parseBlocks, parseWeek, showBlocks, weekText} from '../../lib/booking/form.ts';

test('times as text: readable, sorted, no overlap; empty = closed', () => {
  assert.deepEqual(parseBlocks('10:00 – 11:30, 8.30-9:30'), [{s: '08:30', e: '09:30'}, {s: '10:00', e: '11:30'}]);
  assert.deepEqual(parseBlocks(''), []);
  for (const bad of ['10:00', '11:00-10:00', '25:00-26:00', '10:00-11:00, 10:30-12:00', 'ochtend']) assert.equal(parseBlocks(bad), null, bad);
  assert.equal(parseWeek(['x', '', '', '', '', '', '']), null);
  assert.equal(showBlocks(parseBlocks('08:30-09:30,10:00-11:30')), '08:30-09:30, 10:00-11:30');
});
test('the first proposal: 84 starts a week (25 + 5 minutes, every half hour), closed on Saturday and the holidays, not switched on', () => {
  const s = firstSettings(), m = x => +x.slice(0, 2) * 60 + +x.slice(3);
  assert.equal(s.week.reduce((n, b) => n + Math.floor((m(b.e) - m(b.s)) / 30), 0), 84);
  assert.equal(weekText(s.week)[5], ''); assert.equal(s.enabled, false); assert.equal(s.require_calendar, true); assert.equal(s.exceptions.length, 2);
  assert.deepEqual(parseWeek(weekText(s.week)), s.week);
});
test('input: control characters never reach an e-mail subject; unknown actions and short secrets are refused', () => {
  const ok = BookingInput.parse({action: 'book', token: 'a'.repeat(43), start: '2027-01-11T12:00:00Z', first_name: 'Ana\r\nBcc: x@x.x', last_name: ' B ', email: 'a@x.test', timezone: 'Europe/Amsterdam'});
  assert.equal(ok.first_name, 'Ana Bcc: x@x.x'); assert.equal(ok.last_name, 'B'); assert.equal(ok.language, 'en');
  assert.equal(BookingInput.safeParse({action: 'book', token: 'kort'}).success, false); assert.equal(BookingInput.safeParse({action: 'list', token: 'a'.repeat(43)}).success, false);
});
test('e-mails: payment details only while waiting, time in the zone of the reader, link only for an active lesson', () => {
  const m = {id: 1, kind: 'request', slug: 's', first_name: 'Ana', last_name: 'B', email: 'a@x.test', language: 'en', level: '', goal: '', starts_at: '2027-01-11T18:00:00Z', visitor_timezone: 'Europe/Amsterdam', teacher_timezone: 'America/Sao_Paulo',
    minutes: 25, payment_due: '2027-01-10T18:00:00Z', price_cents: 1000, currency: 'EUR', payment_info: 'REKENING', change_hours: 24, teacher: 'Docent', owner_email: 'd@x.test'};
  const r = mailFor(m, 'https://x/#b=1', 'https://l/agenda');
  assert.ok(r.to === 'a@x.test' && r.text.includes('REKENING') && r.text.includes('19:00') && r.text.includes('€10.00') && r.text.includes('#b=1'));
  const c = mailFor({...m, kind: 'confirmed', language: 'nl'}, 'https://x/#b=1', ''); assert.ok(!c.text.includes('REKENING') && /staat vast/.test(c.subject));
  const e = mailFor({...m, kind: 'expired'}, 'https://x/#b=1', ''); assert.ok(!e.text.includes('#b=1') && !e.text.includes('REKENING'));
  const o = mailFor({...m, kind: 'owner_new'}, 'https://x/#b=1', 'https://l/agenda'); assert.ok(o.to === 'd@x.test' && o.text.includes('15:00') && !o.text.includes('#b=1') && !/Niveau|false|null/.test(o.text));
  assert.equal(mailFor({...m, kind: 'iets'}, '', ''), null);
});
test('v134: the teacher reads name, level and time first; without fixed payment details everybody knows what happens next', () => {
  const m = {id: 1, kind: 'owner_new', slug: 's', first_name: 'Ana', last_name: 'B', email: 'a@x.test', language: 'es', level: 'A2', goal: 'Werk', starts_at: '2027-01-11T18:00:00Z', visitor_timezone: 'Europe/Amsterdam', teacher_timezone: 'America/Sao_Paulo',
    minutes: 25, payment_due: '2027-01-10T18:00:00Z', price_cents: 1000, currency: 'EUR', payment_info: PAY_LATER, change_hours: 24, teacher: 'Docent', owner_email: 'd@x.test'};
  const o = mailFor(m, '', 'https://l/agenda');
  assert.equal(o.subject, 'Nieuwe proefles: Ana B (A2)'); assert.equal(o.replyTo, 'a@x.test'); assert.match(o.text, /in je agenda in Lingavio/); assert.match(o.text, /Niveau: A2\nLes: maandag 11 januari 2027/); assert.match(o.text, /Beantwoord deze mail/);
  assert.doesNotMatch(mailFor({...m, payment_info: 'REKENING'}, '', '').text, /Beantwoord deze mail/); assert.doesNotMatch(mailFor({...m, kind: 'owner_moved'}, '', '').text, /Beantwoord/);
  const s = mailFor({...m, kind: 'request'}, '', ''); assert.ok(s.text.includes('Te enviaré un mensaje') && !s.text.includes(PAY_LATER));
  assert.ok(ownerMailOnly('Lingavio <onboarding@resend.dev>') && !ownerMailOnly('Scipio <les@learnwithscip.com>'));
});
test('the secret key stays on the server; nothing about a visitor is logged; no extra cron that a free plan refuses', () => {
  const srv = readFileSync('lib/server/booking.ts', 'utf8'), route = readFileSync('app/api/booking/[slug]/route.ts', 'utf8'), ui = readFileSync('components/WebsiteBookings.tsx', 'utf8');
  assert.match(srv, /^import 'server-only'/); assert.doesNotMatch(ui, /lib\/server/);
  for (const s of [srv, route]) for (const l of s.matchAll(/console\.\w+\(([^)]*)\)/g)) assert.match(l[1], /^'[^']*'$/);
  for (const c of JSON.parse(readFileSync('vercel.json', 'utf8')).crons) assert.match(c.schedule, /^\d+ \d+ /, 'once a day');
});
