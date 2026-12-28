-- TeachyRooms TEST PROJECT seed: roles, two lesson relations and a little FICTIONAL learning material for the three test
-- accounts. Run in the SQL Editor of teachyrooms-test AFTER creating these users under Authentication → Users:
--   docent@teachyrooms.test · leerling.nl@teachyrooms.test · leerling.pt@teachyrooms.test
-- Safe: it stops when the test accounts are missing (so it can never touch production), and it can run twice.
do $$
declare t uuid; snl uuid; spt uuid; rnl uuid; rpt uuid;
begin
  select id into t from auth.users where email = 'docent@teachyrooms.test';
  select id into snl from auth.users where email = 'leerling.nl@teachyrooms.test';
  select id into spt from auth.users where email = 'leerling.pt@teachyrooms.test';
  if t is null or snl is null or spt is null then
    raise exception 'Create the three test users first (Authentication → Users). Nothing was changed.';
  end if;

  update public.profiles set role = 'teacher', full_name = 'Test Docent' where id = t;
  update public.profiles set role = 'student', full_name = 'Lisa Test (NL)' where id = snl;
  update public.profiles set role = 'student', full_name = 'João Teste (PT)' where id = spt;

  -- one relation per learning language (the app's model)
  select id into rnl from public.students where teacher_id = t and user_id = snl and curriculum_subject = 'nl';
  if rnl is null then
    insert into public.students(teacher_id, user_id, email, name, curriculum_subject, lesson_language, level)
    values (t, snl, 'leerling.nl@teachyrooms.test', 'Lisa Test', 'nl', 'nl', 'A2') returning id into rnl;
  end if;
  select id into rpt from public.students where teacher_id = t and user_id = spt and curriculum_subject = 'pt';
  if rpt is null then
    insert into public.students(teacher_id, user_id, email, name, curriculum_subject, lesson_language, level)
    values (t, spt, 'leerling.pt@teachyrooms.test', 'João Teste', 'pt', 'pt', 'A1') returning id into rpt;
  end if;

  -- a few fictional words (only when the list is still empty)
  if not exists (select 1 from public.vocab_items where student_id = rnl) then
    insert into public.vocab_items(student_id, term, translation) values
      (rnl, 'de fiets', 'bicycle'), (rnl, 'het huis', 'house'), (rnl, 'werken', 'to work'), (rnl, 'gisteren', 'yesterday'), (rnl, 'de vergadering', 'meeting');
  end if;
  if not exists (select 1 from public.vocab_items where student_id = rpt) then
    insert into public.vocab_items(student_id, term, translation) values
      (rpt, 'a casa', 'house'), (rpt, 'o carro', 'car'), (rpt, 'trabalhar', 'to work'), (rpt, 'ontem', 'yesterday'), (rpt, 'a praia', 'beach');
  end if;

  -- learning-line statuses set "by the teacher": one topic in development, one for extra practice
  insert into public.student_goal_progress(student_id, goal_id, status)
    select rnl, id, 'in_progress' from public.curriculum_goals where code = 'nt2-a2-01'
    on conflict (student_id, goal_id) do nothing;
  insert into public.student_goal_progress(student_id, goal_id, status)
    select rpt, id, 'review' from public.curriculum_goals where code = 'ptbr-a1-01'
    on conflict (student_id, goal_id) do nothing;

  -- v200: the test learners have answered the two questions, so the tests start on their own pages
  if to_regclass('public.account_choices') is not null then
    insert into public.account_choices(user_id, under16, ai) values (snl, false, true), (spt, false, true) on conflict (user_id) do nothing;
  end if;
end $$;

select p.email, p.role, s.name as relation, s.curriculum_subject, s.level
from public.profiles p left join public.students s on s.user_id = p.id
where p.email like '%@teachyrooms.test' order by p.email;
