// v192: the fixed proof of the two separate checks: sentences the owner or Claude refused, and good ones that must stay
// (testrondes/proef.json). Run it before a test round when a check or a model has changed. TEST project and Preview only.
// Usage, in the folder with .env.test.local:  TEST_BASE_URL=<preview> node <path>/scripts/proef-controle.mjs
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createClient} from '@supabase/supabase-js';
import {readerSays} from '../lib/wordex/second.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), set = JSON.parse(readFileSync(path.join(root, 'testrondes/proef.json'), 'utf8'));
const env = Object.fromEntries(readFileSync('.env.test.local', 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const base = String(process.env.TEST_BASE_URL || env.TEST_PREVIEW_URL || '').replace(/\/$/, '');
if (!env.TEST_SUPABASE_URL?.includes('svexuonumxwejyduuodb')) throw new Error('Refusing: not the test project.');
if (!base || /teachyrooms4u\.vercel\.app|lingavio\.com/.test(base)) throw new Error('Refusing: this is not the Preview.');
const db = createClient(env.TEST_SUPABASE_URL, env.TEST_SUPABASE_PUBLISHABLE_KEY, {auth: {persistSession: false}});
const login = await db.auth.signInWithPassword({email: 'docent@teachyrooms.test', password: env.TEST_TEACHER_PASSWORD}); if (login.error) throw login.error;
const headers = {Authorization: 'Bearer ' + login.data.session.access_token, 'Content-Type': 'application/json', 'x-vercel-protection-bypass': env.VERCEL_AUTOMATION_BYPASS_SECRET};
const post = async body => { const r = await fetch(base + '/api/word-exercises', {method: 'POST', headers, body: JSON.stringify({...body, stream: true})}), j = JSON.parse(await r.text()); if (!r.ok || j.error) throw new Error(`${j.status || r.status}: ${j.error}`); return j; };
const ids = []; let wrong = 0;
try {
  const done = await Promise.allSettled([...new Set(set.map(x => x.level))].map(async level => {
    const s = await db.from('students').insert({teacher_id: login.data.user.id, name: 'Zzproef', email: `proef-${level.toLowerCase()}@teachyrooms.test`, curriculum_subject: 'nl', lesson_language: 'nl', level}).select('id').single(); if (s.error) throw s.error; ids.push(s.data.id);
    const list = set.filter(x => x.level === level), r = await post({studentId: s.data.id, proof: list.map(x => x.item)}); if (!r.reads) throw new Error('This Preview does not have the proof yet.');
    list.forEach((x, i) => {
      const read = r.reads[i], o = r.others[i], words = [...(o?.same || []), ...(o?.open || [])].map(w => w.words.join(' ').toLowerCase()), yes = !!read && readerSays(read), bad = [];
      if (x.expect === 'slecht' && yes) bad.push('slechte zin goedgekeurd'); if (x.expect === 'goed' && !yes) bad.push('goede zin geweigerd'); if (x.find && !x.find.some(w => words.includes(w))) bad.push('niet gevonden: ' + x.find.join(', ')); if (x.many && !words.length) bad.push('geen andere woorden gevonden');
      wrong += bad.length; console.log(`${bad.length ? 'FOUT' : 'ok  '} ${x.nr} [${x.expect}] ${yes ? 'ja' : 'nee'} ${read?.said}/${read?.sense} | ${x.item.full} | ${[read?.asks && 'mist: ' + read.asks, read?.stray && 'hoort niet: ' + read.stray, read?.own !== x.item.full && 'zelf: ' + read?.own].filter(Boolean).join(' · ')} | zelfde: ${(o?.same || []).map(w => w.words.join(' ') + (w.certain ? '' : '?')).join(', ')} | open: ${(o?.open || []).map(w => w.words.join(' ') + (w.certain ? '' : '?')).join(', ')}${bad.length ? ' <<< ' + bad.join('; ') : ''}`);
    });
  }));
  for (const x of done) if (x.status === 'rejected') { wrong++; console.log('NIET GELUKT', x.reason.message, x.reason.cause?.code || ''); }
  const left = await post({studentId: ids[0], check: true}); console.log(`\n${wrong} fout van ${set.length} · AI-aanroepen: ${left.used} van ${left.limit}`);
} finally { for (const id of ids) { const r = await db.from('students').delete().eq('id', id).eq('name', 'Zzproef'); if (r.error) console.log('opruimen mislukt', r.error.message); } }
