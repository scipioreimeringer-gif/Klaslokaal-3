// v213: AI only for a learner with an active link to an approved teacher.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readdirSync} from 'node:fs';
import {sql, root, SUPABASE_EMULATION, MIGRATIONS, as} from './emulation.mjs';
let passes = 0, failures = 0;
const ok = (c, m) => { if (c) passes++; else failures++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const pg = new PGlite({extensions: {pgcrypto}});
await pg.exec(SUPABASE_EMULATION); await pg.exec('create role service_role');
const versions = readdirSync(root + '/supabase').filter(f => /^v\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of [...MIGRATIONS, ...versions]) await pg.exec(sql(f));
ok((await pg.exec(sql('v213.sql'))).at(-1).rows[0].klaar === true, 'twice = safe, ends with klaar = true');
const [T, P, U, N] = ['a1', 'a2', 'b1', 'b2'].map(x => '00000000-0000-0000-0000-0000000213' + x);
for (const [id, n, role] of [[T, 't', 'teacher'], [P, 'p', 'pending_teacher'], [U, 's', 'student'], [N, 'n', 'student']]) {
  await pg.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [id, n + '@x.test']);
  await pg.query(`insert into public.profiles(id,email,role) values ($1,$2,$3) on conflict (id) do update set role=excluded.role`, [id, n + '@x.test', role]);
}
const q = (u, t, p = []) => as(pg, u, () => pg.query(t, p)).then(r => r.rows), one = async (t, p) => (await pg.query(t, p)).rows[0];
const state = async (u, st = null) => { const r = (await q(u, `select public.ai_state($1) s, public.ai_blocked($1) b`, [st]))[0]; if (r.b !== (r.s !== 'ok')) throw new Error('ai_blocked differs from ai_state'); return r.s; };
const add = async (t, u, mail) => (await one(`insert into public.students(teacher_id,name,email,user_id,curriculum_subject) values ($1,'S',$2,$3,'nl') returning id`, [t, mail, u])).id;
for (const u of [U, N, P]) await q(u, `select public.save_account_choices(false,true,null,false)`);

const s = await add(T, U, 's@x.test');
ok(await state(U, s) === 'ok' && await state(U) === 'ok', 'linked and said yes → AI');
ok(await state(N) === 'no_teacher' && await state(N, s) === 'no_teacher', 'a new account without a teacher: no AI, also not through somebody else’s relation');
ok(await state(P) === 'no_teacher', 'asking to become a teacher is not enough');
ok(await state(T, s) === 'ok' && await state(T) === 'ok', 'the teacher works on');
await q(U, `select public.save_account_choices(false,false,null,false)`);
ok(await state(U, s) === 'no_choice' && await state(T, s) === 'no_choice', 'the learner’s no still counts for both');
await q(U, `select public.save_account_choices(false,true,null,false)`);
await pg.query(`update public.students set archived_at=now() where id=$1`, [s]);
ok(await state(U, s) === 'no_teacher' && await state(U) === 'no_teacher' && await state(T, s) === 'ok', 'archived → no AI for the learner');
await pg.query(`update public.students set archived_at=null where id=$1`, [s]);
await pg.query(`update public.profiles set role='rejected_teacher' where id=$1`, [T]);
ok(await state(U, s) === 'no_teacher' && await state(T, s) === 'no_teacher', 'the teacher is no longer approved → no AI for either');
await pg.query(`update public.profiles set role='teacher' where id=$1`, [T]);

// somebody books a trial lesson on the website and links to it without the teacher doing anything
const b = await add(T, null, 'n@x.test');
const lesson = async (via, day) => (await one(`insert into public.lessons(student_id,teacher_id,starts_at,ends_at,timezone,language,created_via,created_by) values ($1,$2,now()+make_interval(days=>$4),now()+make_interval(days=>$4,mins=>50),'Europe/Amsterdam','nl',$3,$2) returning id`, [b, T, via, day])).id;
const l = await lesson('website', 3);
await pg.query(`insert into public.website_bookings(teacher_id,student_id,lesson_id,token_hash,token_enc,first_name,last_name,email,language,visitor_timezone,starts_at,ends_at,payment_due,price_cents,currency,new_student,status)
  select $1,$2,$3,repeat('a',64),'x','N','N','n@x.test','nl','Europe/Amsterdam',starts_at,ends_at,starts_at,1000,'EUR',true,'pending' from public.lessons where id=$3`, [T, b, l]);
await q(N, `select public.accept_student_link($1)`, [b]);
ok(await state(N, b) === 'no_teacher' && await state(N) === 'no_teacher', 'an unpaid website booking gives no AI, even when linked');
const book = st => pg.query(`update public.website_bookings set status=$2 where student_id=$1`, [b, st]);
await book('reported'); ok(await state(N, b) === 'no_teacher', 'nor when the visitor says it is paid');
await book('confirmed'); ok(await state(N, b) === 'ok', 'confirmed by the teacher → AI');
await book('expired'); ok(await state(N, b) === 'no_teacher', 'booking expired → no AI');
await lesson('booking_link', 9); ok(await state(N, b) === 'no_teacher', 'a lesson the learner booked alone does not count');
await lesson('teacher', 12);
ok(await state(N, b) === 'ok', 'a lesson planned by the teacher → AI');
console.log(`v213: ${passes} passed, ${failures} failed`); process.exit(failures ? 1 : 0);
