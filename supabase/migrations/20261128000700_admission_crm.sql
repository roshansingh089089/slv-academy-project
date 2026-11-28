create extension if not exists pg_trgm with schema extensions;

alter table public.enquiries
  add column version integer not null default 0 check (version >= 0),
  add column demo_at timestamptz,
  add column closed_reason text,
  add column created_by uuid references public.profiles(id) on delete set null,
  add column status_changed_by uuid references public.profiles(id) on delete set null,
  add column status_changed_at timestamptz;
alter table public.enquiries add constraint enquiries_closed_reason_check check (
  status not in ('closed', 'cancelled') or length(trim(coalesce(closed_reason, ''))) between 3 and 1000
);
create index enquiries_created_at_idx on public.enquiries(created_at desc, id);
create index enquiries_source_created_idx on public.enquiries(lead_source, created_at desc);
create index enquiries_programme_created_idx on public.enquiries(requested_programme, created_at desc);
create index enquiries_mode_created_idx on public.enquiries(preferred_mode, created_at desc);
create index enquiries_guest_name_trgm_idx on public.enquiries using gin (guest_student_name extensions.gin_trgm_ops);
create index enquiries_guest_phone_trgm_idx on public.enquiries using gin (guest_contact_phone extensions.gin_trgm_ops);
create index students_name_trgm_idx on public.students using gin (full_name extensions.gin_trgm_ops);
create index profiles_phone_trgm_idx on public.profiles using gin (phone extensions.gin_trgm_ops);

create table public.enquiry_events (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  previous_status public.enquiry_status not null,
  new_status public.enquiry_status not null,
  note text check (note is null or length(note) <= 4000),
  created_at timestamptz not null default now()
);
create index enquiry_events_enquiry_created_idx on public.enquiry_events(enquiry_id, created_at desc);
alter table public.enquiry_events enable row level security;
revoke all on public.enquiry_events from public, anon, authenticated;
grant select on public.enquiry_events to authenticated;
create policy enquiry_events_admin_read on public.enquiry_events for select to authenticated using ((select private.is_admin()));

create function private.enforce_enquiry_update() returns trigger language plpgsql set search_path = '' as $$
declare allowed boolean := false;
begin
  if new.version <> old.version + 1 then
    raise exception 'stale enquiry version' using errcode = '40001';
  end if;
  if new.status is distinct from old.status then
    allowed := case old.status
      when 'new' then new.status in ('contacted','closed','cancelled')
      when 'contacted' then new.status in ('demo_scheduled','closed','cancelled')
      when 'demo_scheduled' then new.status in ('demo_attended','contacted','closed','cancelled')
      when 'demo_attended' then new.status in ('admitted','closed','cancelled')
      when 'closed' then new.status = 'contacted'
      when 'cancelled' then new.status = 'contacted'
      when 'qualified' then new.status in ('demo_scheduled','closed','cancelled')
      when 'withdrawn' then new.status = 'contacted'
      else false end;
    if not allowed then raise exception 'invalid enquiry transition' using errcode = '23514'; end if;
    if new.status in ('demo_scheduled','demo_attended','admitted') and new.demo_at is null then
      raise exception 'demo date required' using errcode = '23514';
    end if;
    if new.status not in ('closed','cancelled') then new.closed_reason := null; end if;
    new.status_changed_at := now();
    new.status_changed_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger enquiries_crm_validate before update on public.enquiries
for each row execute function private.enforce_enquiry_update();

create function private.record_enquiry_transition() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.enquiry_events(enquiry_id,actor_profile_id,previous_status,new_status,note)
    values (new.id, auth.uid(), old.status, new.status, nullif(current_setting('slv.status_note',true),''));
  end if;
  return new;
end;
$$;
create trigger enquiries_crm_history after update on public.enquiries
for each row execute function private.record_enquiry_transition();
revoke execute on function private.enforce_enquiry_update(), private.record_enquiry_transition() from public, anon, authenticated;

alter table public.enquiry_followups
  add column version integer not null default 0 check (version >= 0),
  add column outcome text check (outcome is null or length(trim(outcome)) between 2 and 1000),
  add column updated_by uuid references public.profiles(id) on delete set null;
create function private.enforce_followup_update() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.actor_profile_id := auth.uid(); end if;
  else
    if new.version <> old.version + 1 then raise exception 'stale follow-up version' using errcode = '40001'; end if;
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger enquiry_followups_crm_validate before insert or update on public.enquiry_followups
for each row execute function private.enforce_followup_update();
revoke execute on function private.enforce_followup_update() from public, anon, authenticated;

create view public.admin_enquiry_list with (security_invoker = true) as
select e.*, coalesce(e.guest_student_name, s.full_name) as student_name,
  coalesce(e.guest_contact_phone, p.phone) as guardian_phone,
  coalesce(e.requested_programme, c.title) as programme
from public.enquiries e
left join public.students s on s.id = e.student_id
left join public.profiles p on p.id = e.guardian_profile_id
left join public.courses c on c.id = e.course_id
where (select private.is_admin());
revoke all on public.admin_enquiry_list from public, anon, authenticated;
grant select on public.admin_enquiry_list to authenticated;

create function public.admin_transition_enquiry(
  p_enquiry_id uuid, p_expected_version integer, p_to public.enquiry_status,
  p_demo_at timestamptz default null, p_closed_reason text default null, p_note text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare result_row public.enquiries%rowtype;
begin
  if not (select private.is_admin()) then raise exception 'admin required' using errcode = '42501'; end if;
  if p_expected_version < 0 or p_note is not null and length(p_note) > 4000 then
    return jsonb_build_object('result','invalid');
  end if;
  perform set_config('slv.status_note', coalesce(p_note,''), true);
  update public.enquiries set
    status = p_to,
    version = version + 1,
    demo_at = case when p_demo_at is not null then p_demo_at else demo_at end,
    closed_reason = p_closed_reason
  where id = p_enquiry_id and version = p_expected_version
  returning * into result_row;
  if not found then return jsonb_build_object('result','conflict'); end if;
  return jsonb_build_object('result','updated','id',result_row.id,'version',result_row.version,'status',result_row.status);
end;
$$;
revoke all on function public.admin_transition_enquiry(uuid,integer,public.enquiry_status,timestamptz,text,text) from public, anon;
grant execute on function public.admin_transition_enquiry(uuid,integer,public.enquiry_status,timestamptz,text,text) to authenticated;

create function public.admin_crm_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare result jsonb;
begin
  if not (select private.is_admin()) then raise exception 'admin required' using errcode = '42501'; end if;
  with cohort as (
    select * from public.admin_enquiry_list where created_at >= p_from and created_at < p_to
  ), counts as (
    select count(*) as total,
      count(*) filter (where status='new') as new_count,
      count(*) filter (where status='contacted') as contacted,
      count(*) filter (where status='demo_scheduled') as demos_scheduled,
      count(*) filter (where status='demo_attended') as demos_attended,
      count(*) filter (where status='admitted') as admitted
    from cohort
  ), followups as (
    select count(*) filter (where f.completed_at is null and f.due_at < now()) as due_overdue,
      count(*) filter (where f.completed_at is null and f.due_at < date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as overdue
    from public.enquiry_followups f join cohort e on e.id=f.enquiry_id
  )
  select jsonb_build_object(
    'total',counts.total,'new',counts.new_count,'contacted',counts.contacted,
    'demosScheduled',counts.demos_scheduled,'demosAttended',counts.demos_attended,
    'admitted',counts.admitted,'followupsDue',followups.due_overdue,'followupsOverdue',followups.overdue,
    'conversionRate',case when counts.total=0 then 0 else round(counts.admitted::numeric*100/counts.total,1) end,
    'bySource',(select coalesce(jsonb_agg(jsonb_build_object('label',label,'count',n) order by n desc), '[]'::jsonb) from (select coalesce(nullif(lead_source,''),'Unspecified') label,count(*) n from cohort group by 1) grouped),
    'byProgramme',(select coalesce(jsonb_agg(jsonb_build_object('label',label,'count',n) order by n desc), '[]'::jsonb) from (select coalesce(programme,'Unspecified') label,count(*) n from cohort group by 1) grouped)
  ) into result from counts cross join followups;
  return result;
end;
$$;
revoke all on function public.admin_crm_summary(timestamptz,timestamptz) from public, anon;
grant execute on function public.admin_crm_summary(timestamptz,timestamptz) to authenticated;
