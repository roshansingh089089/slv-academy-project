-- Match the existing courses.is_active column.
create or replace function public.submit_guest_enquiry(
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
  where is_active and title = case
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
