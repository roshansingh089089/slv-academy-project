-- Guest enquiry intake is callable only with a server-held service credential.
alter table public.enquiries drop constraint enquiries_check;
alter table public.enquiries add constraint enquiries_guest_or_registered_check check (
  (student_id is not null and guest_student_name is null and guest_contact_name is null and guest_contact_phone is null)
  or (student_id is null and guest_student_name is not null and guest_contact_phone is not null)
);
alter table public.enquiries
  add column requested_programme text,
  add column lead_source text,
  add column utm_source text,
  add column utm_medium text,
  add column utm_campaign text,
  add column consent_version text,
  add column consent_acknowledged_at timestamptz,
  add column idempotency_hash text,
  add column payload_hash text;
alter table public.enquiries add constraint enquiries_guest_consent_check check (
  idempotency_hash is null or (student_id is null and consent_version is not null and consent_acknowledged_at is not null and requested_programme is not null and payload_hash is not null)
);
create unique index enquiries_idempotency_hash_idx on public.enquiries(idempotency_hash) where idempotency_hash is not null;

create table public.enquiry_submission_limits (
  client_hash text not null,
  window_start timestamptz not null,
  attempt_count integer not null check (attempt_count between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (client_hash, window_start)
);
create index enquiry_submission_limits_window_idx on public.enquiry_submission_limits(window_start);
create trigger enquiry_submission_limits_updated before update on public.enquiry_submission_limits
for each row execute function private.set_updated_at();
alter table public.enquiry_submission_limits enable row level security;
revoke all on public.enquiry_submission_limits from public, anon, authenticated;
-- No Data API read/write grant or RLS policy for anonymous/authenticated users.

create function public.submit_guest_enquiry(
  p_student_name text, p_phone text, p_programme text, p_mode public.learning_mode,
  p_consent_version text, p_lead_source text, p_utm_source text, p_utm_medium text,
  p_utm_campaign text, p_idempotency_hash text, p_payload_hash text, p_client_hash text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  existing public.enquiries%rowtype;
  selected_course uuid;
  current_count integer;
  new_id uuid;
  current_window timestamptz := date_trunc('hour', now());
begin
  -- The route validates input; these checks protect the database operation independently.
  if length(trim(p_student_name)) not between 2 and 120
     or p_phone !~ '^\+91[6-9][0-9]{9}$'
     or p_programme not in ('Class 7–10','Class 7','Class 8','Class 9','Class 10','Class 11–12','Class 11','Class 12','JEE preparation','NEET preparation')
     or p_mode is null or p_consent_version is null or length(p_consent_version) > 80
     or p_idempotency_hash !~ '^[a-f0-9]{64}$' or p_payload_hash !~ '^[a-f0-9]{64}$'
     or p_client_hash !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('result','invalid');
  end if;

  -- Serialize retries sharing a key, including concurrent requests.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_hash, 0));
  select * into existing from public.enquiries where idempotency_hash = p_idempotency_hash;
  if found then
    if existing.payload_hash <> p_payload_hash then
      return jsonb_build_object('result','conflict');
    end if;
    return jsonb_build_object('result','accepted','id',existing.id,'replayed',true);
  end if;

  insert into public.enquiry_submission_limits(client_hash, window_start, attempt_count)
  values (p_client_hash, current_window, 1)
  on conflict (client_hash, window_start) do update set attempt_count = public.enquiry_submission_limits.attempt_count + 1
  returning attempt_count into current_count;
  if current_count > 5 then
    return jsonb_build_object('result','limited');
  end if;

  select id into selected_course from public.courses
  where active and title = case
    when p_programme in ('Class 7','Class 8','Class 9','Class 10') then 'Class 7–10'
    when p_programme in ('Class 11','Class 12') then 'Class 11–12'
    else p_programme end;
  if selected_course is null then return jsonb_build_object('result','invalid'); end if;

  insert into public.enquiries(
    guest_student_name, guest_contact_phone, course_id, requested_programme,
    preferred_mode, status, lead_source, utm_source, utm_medium, utm_campaign,
    consent_version, consent_acknowledged_at, idempotency_hash, payload_hash
  ) values (
    trim(p_student_name), p_phone, selected_course, p_programme,
    p_mode, 'new', p_lead_source, p_utm_source, p_utm_medium, p_utm_campaign,
    p_consent_version, now(), p_idempotency_hash, p_payload_hash
  ) returning id into new_id;
  return jsonb_build_object('result','accepted','id',new_id,'replayed',false);
end;
$$;
revoke all on function public.submit_guest_enquiry(text,text,text,public.learning_mode,text,text,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_guest_enquiry(text,text,text,public.learning_mode,text,text,text,text,text,text,text,text) to service_role;
