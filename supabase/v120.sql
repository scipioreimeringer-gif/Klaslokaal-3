-- =====================================================================
-- Lingavio v120 — Google Calendar "alleen als Bezet" is one way: a Bezet block that is changed or deleted in Google
-- (by you, or by another app with access to that calendar, e.g. Preply) never cancels or moves the lesson in
-- Lingavio; Lingavio writes its own block back. Without "alleen als Bezet" nothing changes (two-way as before).
--
-- Run ONCE in the Supabase SQL Editor AFTER v119.sql. NON-DESTRUCTIVE: one function replaced (same name, same
-- arguments, same result). No lesson, appointment or connection is changed. Idempotent: safe to run twice.
-- =====================================================================

create or replace function public.gcal_apply_internal(p_teacher uuid, p_events jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e jsonb; lk public.calendar_links; ls public.lessons; upd timestamptz; applied int := 0; skipped int := 0; conflicts int := 0; msg text; busy boolean;
begin
  -- v120: "alleen als Bezet" = one way. Lingavio is the source; a block changed or deleted in Google (by anyone or any
  -- app with access to the calendar) is never applied to the lesson but written back by the next sync.
  select coalesce(c.busy_only, false) into busy from public.calendar_connections c where c.teacher_id = p_teacher;
  busy := coalesce(busy, false);
  for e in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) loop
    select * into lk from public.calendar_links k where k.teacher_id = p_teacher and k.event_id = e->>'id';
    if not found then
      if busy and e->>'status' = 'cancelled' then                                              -- v120: deleted block of a lesson I follow / personal appointment
        update public.calendar_extra_links set fingerprint = null where user_id = p_teacher and event_id = e->>'id';
        if found then conflicts := conflicts + 1; msg := 'Een Bezet-blok is in Google Calendar verwijderd; Lingavio zet het terug bij de volgende synchronisatie.'; continue; end if;
      end if;
      skipped := skipped + 1; continue;                                                         -- not a Lingavio event
    end if;
    upd := nullif(e->>'updated', '')::timestamptz;
    if lk.google_updated is not null and upd is not null and upd <= lk.google_updated then skipped := skipped + 1; continue; end if;  -- own write / seen before
    if exists (select 1 from public.calendar_outbox o where o.lesson_id = lk.lesson_id) then conflicts := conflicts + 1; continue; end if;  -- local change pending wins
    select * into ls from public.lessons x where x.id = lk.lesson_id;
    if not found then delete from public.calendar_links k where k.lesson_id = lk.lesson_id; continue; end if;
    if busy then                                                                                -- v120: never changes the lesson
      if not (e->>'status' = 'cancelled' and ls.status = 'cancelled') then                      -- (a lesson cancelled in Lingavio: its block is gone, fine)
        perform public.gcal_enqueue(p_teacher, ls.id);
        conflicts := conflicts + 1;
        msg := 'Een Bezet-blok is in Google Calendar gewijzigd of verwijderd; Lingavio zet het terug. Lessen wijzig je in Lingavio.';
      end if;
      update public.calendar_links k set google_updated = greatest(coalesce(k.google_updated, upd), coalesce(upd, k.google_updated)) where k.lesson_id = lk.lesson_id;
      continue;
    end if;
    begin
      perform set_config('teachy.gcal_apply', '1', true);
      if e->>'status' = 'cancelled' then
        if ls.status <> 'cancelled' then update public.lessons set status = 'cancelled' where id = ls.id; end if;
      elsif coalesce((e->>'all_day')::boolean, false) or nullif(e->>'start', '') is null then
        raise exception 'ALL_DAY';
      else
        update public.lessons set
          starts_at = (e->>'start')::timestamptz, ends_at = (e->>'end')::timestamptz,
          timezone = case when public.is_valid_timezone(e->>'tz') then e->>'tz' else timezone end,
          title = case when e ? 'summary' then nullif(left(e->>'summary', 200), '') else title end,
          description = case when e ? 'description' then nullif(left(e->>'description', 4000), '') else description end,
          status = case when status = 'cancelled' then 'scheduled' else status end
        where id = ls.id;
      end if;
      perform set_config('teachy.gcal_apply', '', true);
      applied := applied + 1;
    exception when others then
      perform set_config('teachy.gcal_apply', '', true);
      conflicts := conflicts + 1;
      msg := case when sqlerrm like 'DOUBLE_BOOKING%' then 'Een wijziging in Google Calendar overlapt met een andere les; de les in TeachyRooms is ongewijzigd en Google is teruggezet.'
                  when sqlerrm = 'ALL_DAY' then 'Een les is in Google Calendar een hele-dag-afspraak geworden; TeachyRooms heeft de oorspronkelijke tijd teruggezet.'
                  else 'Een wijziging in Google Calendar kon niet worden overgenomen; TeachyRooms heeft de les teruggezet.' end;
      perform public.gcal_enqueue(p_teacher, ls.id);                                          -- write the TeachyRooms version back
    end;
    update public.calendar_links k set google_updated = greatest(coalesce(k.google_updated, upd), coalesce(upd, k.google_updated)) where k.lesson_id = lk.lesson_id;
  end loop;
  update public.calendar_connections c set last_synced_at = now(), updated_at = now(), last_error = coalesce(msg, case when c.status = 'ok' then null else c.last_error end)
   where c.teacher_id = p_teacher;
  return jsonb_build_object('applied', applied, 'skipped', skipped, 'conflicts', conflicts);
end; $$;
revoke all on function public.gcal_apply_internal(uuid, jsonb) from public, anon, authenticated;

-- Bezet blocks that v119 already wrote (event id based on the lesson) get their opaque id at the next sync: queue
-- them once. Only for connections in "alleen als Bezet"; nothing is deleted here (the sync replaces the event).
select public.gcal_enqueue(k.teacher_id, k.lesson_id)
  from public.calendar_links k join public.calendar_connections c on c.teacher_id = k.teacher_id
  join public.lessons l on l.id = k.lesson_id
 where c.busy_only and k.event_id like 'tr%' and l.status <> 'cancelled' and l.ends_at > now() - interval '30 days';
