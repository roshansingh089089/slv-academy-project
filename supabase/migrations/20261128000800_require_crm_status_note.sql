-- A status change must carry an audit note set by the transition RPC.
create or replace function private.enforce_enquiry_update() returns trigger language plpgsql set search_path = '' as $$
declare allowed boolean := false;
begin
  if new.version <> old.version + 1 then
    raise exception 'stale enquiry version' using errcode = '40001';
  end if;
  if new.status is distinct from old.status then
    if length(trim(coalesce(current_setting('slv.status_note',true),''))) < 3 then
      raise exception 'status note required' using errcode = '23514';
    end if;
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
create or replace function public.admin_transition_enquiry(
  p_enquiry_id uuid, p_expected_version integer, p_to public.enquiry_status,
  p_demo_at timestamptz default null, p_closed_reason text default null, p_note text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare result_row public.enquiries%rowtype;
begin
  if not (select private.is_admin()) then raise exception 'admin required' using errcode = '42501'; end if;
  if p_expected_version < 0 or length(trim(coalesce(p_note,''))) not between 3 and 4000 then
    return jsonb_build_object('result','invalid');
  end if;
  perform set_config('slv.status_note', trim(p_note), true);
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
