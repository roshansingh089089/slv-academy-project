-- Avoid reporting a successful transition without creating a history entry.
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
  where id = p_enquiry_id and version = p_expected_version and status is distinct from p_to
  returning * into result_row;
  if not found then return jsonb_build_object('result','conflict'); end if;
  return jsonb_build_object('result','updated','id',result_row.id,'version',result_row.version,'status',result_row.status);
end;
$$;
