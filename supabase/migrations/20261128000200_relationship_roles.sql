-- Keep relationship tables aligned with the server-controlled profile role.
create function private.require_student_account_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and not exists (
    select 1 from public.profiles where id = new.user_id and role = 'student'
  ) then raise exception 'student account requires student profile role' using errcode = '23514'; end if;
  return new;
end;
$$;
create trigger students_account_role before insert or update of user_id on public.students
for each row execute function private.require_student_account_role();

create function private.require_guardian_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = new.guardian_id and role = 'guardian') then
    raise exception 'guardian relationship requires guardian profile role' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger student_guardians_role before insert or update of guardian_id on public.student_guardians
for each row execute function private.require_guardian_role();

create function private.require_teacher_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = new.profile_id and role = 'teacher') then
    raise exception 'teacher record requires teacher profile role' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger teachers_profile_role before insert or update of profile_id on public.teachers
for each row execute function private.require_teacher_role();

create function private.protect_related_profile_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if exists(select 1 from public.students where user_id = new.id) and new.role <> 'student' then
      raise exception 'profile is linked to a student account' using errcode = '23514';
    end if;
    if exists(select 1 from public.student_guardians where guardian_id = new.id) and new.role <> 'guardian' then
      raise exception 'profile is linked as a guardian' using errcode = '23514';
    end if;
    if exists(select 1 from public.teachers where profile_id = new.id) and new.role <> 'teacher' then
      raise exception 'profile is linked as a teacher' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger profiles_relationship_role before update of role on public.profiles
for each row execute function private.protect_related_profile_role();

revoke execute on function private.require_student_account_role(), private.require_guardian_role(),
  private.require_teacher_role(), private.protect_related_profile_role() from public, anon, authenticated;
