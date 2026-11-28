-- SLV Academy local database foundation. Apply with the local Supabase CLI.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create type public.account_role as enum ('guardian', 'student', 'teacher', 'admin');
create type public.learning_mode as enum ('online', 'offline');
create type public.batch_status as enum ('planned', 'open', 'in_progress', 'completed', 'cancelled');
create type public.enquiry_status as enum ('new', 'contacted', 'qualified', 'closed', 'withdrawn');
create type public.booking_status as enum ('requested', 'confirmed', 'completed', 'cancelled', 'no_show');
create type public.enrollment_status as enum ('applied', 'active', 'paused', 'completed', 'cancelled');
create type public.consent_type as enum ('data_processing', 'admission', 'communications');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.account_role not null default 'guardian',
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  date_of_birth date,
  grade smallint check (grade between 7 and 12),
  board text check (board in ('CBSE', 'ICSE', 'ISC', 'Karnataka')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A guardian can have many students; a student can have more than one guardian.
create table public.student_guardians (
  student_id uuid not null references public.students(id) on delete cascade,
  guardian_id uuid not null references public.profiles(id) on delete cascade,
  relationship text not null check (relationship in ('parent', 'legal_guardian', 'other')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (student_id, guardian_id)
);
create unique index student_guardians_one_primary on public.student_guardians(student_id) where is_primary;
create index student_guardians_guardian_idx on public.student_guardians(guardian_id, student_id);

create table public.guardian_consents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  guardian_id uuid not null,
  consent public.consent_type not null,
  policy_version text not null check (length(trim(policy_version)) between 1 and 40),
  recorded_at timestamptz not null default now(),
  revoked_at timestamptz check (revoked_at is null or revoked_at >= recorded_at),
  source text not null check (source in ('paper', 'online', 'staff_recorded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, guardian_id, consent, policy_version),
  foreign key (student_id, guardian_id) references public.student_guardians(student_id, guardian_id) on delete cascade
);
create index guardian_consents_guardian_idx on public.guardian_consents(guardian_id, student_id);

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 1 and 160),
  bio text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) between 1 and 160),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  teacher_id uuid references public.teachers(id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 160),
  mode public.learning_mode not null,
  status public.batch_status not null default 'planned',
  capacity integer not null check (capacity between 1 and 100),
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, name),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index batches_teacher_idx on public.batches(teacher_id) where teacher_id is not null;
create index batches_course_status_idx on public.batches(course_id, status);

create table public.class_slots (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer not null check (capacity between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch_id, starts_at),
  check (ends_at > starts_at)
);
create index class_slots_start_idx on public.class_slots(starts_at);

-- Registered student enquiries use student_id; guests use guest fields instead.
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete restrict,
  guardian_profile_id uuid references public.profiles(id) on delete set null,
  guest_student_name text,
  guest_contact_name text,
  guest_contact_phone text,
  course_id uuid references public.courses(id) on delete set null,
  preferred_mode public.learning_mode,
  status public.enquiry_status not null default 'new',
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (student_id is not null and guest_student_name is null and guest_contact_name is null and guest_contact_phone is null)
    or (student_id is null and guest_student_name is not null and guest_contact_name is not null and guest_contact_phone is not null)
  )
);
create index enquiries_status_created_idx on public.enquiries(status, created_at desc);
create index enquiries_guardian_idx on public.enquiries(guardian_profile_id) where guardian_profile_id is not null;
create index enquiries_student_idx on public.enquiries(student_id) where student_id is not null;

create table public.enquiry_followups (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  note text not null check (length(trim(note)) between 1 and 4000),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiry_followups_due_idx on public.enquiry_followups(due_at) where completed_at is null;
create index enquiry_followups_enquiry_idx on public.enquiry_followups(enquiry_id, created_at desc);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete restrict,
  class_slot_id uuid not null references public.class_slots(id) on delete restrict,
  status public.booking_status not null default 'requested',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enquiry_id, class_slot_id)
);
create index bookings_slot_status_idx on public.bookings(class_slot_id, status);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete restrict,
  status public.enrollment_status not null default 'applied',
  enrolled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, batch_id),
  check (status <> 'active' or enrolled_at is not null)
);
create index enrollments_batch_status_idx on public.enrollments(batch_id, status);

create function private.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end;
$$;
create trigger profiles_updated before update on public.profiles for each row execute function private.set_updated_at();
create trigger students_updated before update on public.students for each row execute function private.set_updated_at();
create trigger guardian_consents_updated before update on public.guardian_consents for each row execute function private.set_updated_at();
create trigger teachers_updated before update on public.teachers for each row execute function private.set_updated_at();
create trigger courses_updated before update on public.courses for each row execute function private.set_updated_at();
create trigger batches_updated before update on public.batches for each row execute function private.set_updated_at();
create trigger class_slots_updated before update on public.class_slots for each row execute function private.set_updated_at();
create trigger enquiries_updated before update on public.enquiries for each row execute function private.set_updated_at();
create trigger enquiry_followups_updated before update on public.enquiry_followups for each row execute function private.set_updated_at();
create trigger bookings_updated before update on public.bookings for each row execute function private.set_updated_at();
create trigger enrollments_updated before update on public.enrollments for each row execute function private.set_updated_at();

create function private.create_profile_for_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New account'));
  return new;
end;
$$;
create trigger auth_user_profile_created after insert on auth.users
for each row execute function private.create_profile_for_auth_user();

-- Serialize capacity decisions on the parent row to avoid concurrent overbooking.
create function private.check_booking_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare allowed integer; occupied integer;
begin
  if new.status = 'confirmed' then
    select capacity into allowed from public.class_slots where id = new.class_slot_id for update;
    select count(*) into occupied from public.bookings
      where class_slot_id = new.class_slot_id and status = 'confirmed' and id <> new.id;
    if occupied >= allowed then raise exception 'class slot is at capacity' using errcode = '23514'; end if;
  end if;
  return new;
end;
$$;
create trigger bookings_capacity before insert or update of class_slot_id, status on public.bookings
for each row execute function private.check_booking_capacity();

create function private.check_enrollment_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare allowed integer; occupied integer;
begin
  if new.status = 'active' then
    select capacity into allowed from public.batches where id = new.batch_id for update;
    select count(*) into occupied from public.enrollments
      where batch_id = new.batch_id and status = 'active' and id <> new.id;
    if occupied >= allowed then raise exception 'batch is at capacity' using errcode = '23514'; end if;
  end if;
  return new;
end;
$$;
create trigger enrollments_capacity before insert or update of batch_id, status on public.enrollments
for each row execute function private.check_enrollment_capacity();

create function private.check_slot_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare batch_limit integer; occupied integer;
begin
  select capacity into batch_limit from public.batches where id = new.batch_id for update;
  if new.capacity > batch_limit then raise exception 'slot capacity exceeds batch capacity' using errcode = '23514'; end if;
  if tg_op = 'UPDATE' then
    select count(*) into occupied from public.bookings where class_slot_id = new.id and status = 'confirmed';
    if occupied > new.capacity then raise exception 'slot capacity below confirmed bookings' using errcode = '23514'; end if;
  end if;
  return new;
end;
$$;
create trigger class_slots_capacity before insert or update of batch_id, capacity on public.class_slots
for each row execute function private.check_slot_capacity();

create function private.check_batch_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare occupied integer; maximum_slot integer;
begin
  select count(*) into occupied from public.enrollments where batch_id = new.id and status = 'active';
  select coalesce(max(capacity), 0) into maximum_slot from public.class_slots where batch_id = new.id;
  if new.capacity < occupied or new.capacity < maximum_slot then
    raise exception 'batch capacity below existing allocation' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger batches_capacity before update of capacity on public.batches
for each row execute function private.check_batch_capacity();

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
create function private.is_guardian_of(target_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.student_guardians where student_id = target_student and guardian_id = (select auth.uid()));
$$;
create function private.is_student_account(target_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.students where id = target_student and user_id = (select auth.uid()));
$$;
create function private.is_teacher_of(target_batch uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.batches b join public.teachers t on t.id = b.teacher_id
    where b.id = target_batch and t.profile_id = (select auth.uid()) and t.is_active);
$$;
revoke all on schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.is_guardian_of(uuid), private.is_student_account(uuid), private.is_teacher_of(uuid) to authenticated;
revoke execute on function private.create_profile_for_auth_user(), private.check_booking_capacity(), private.check_enrollment_capacity(), private.check_slot_capacity(), private.check_batch_capacity(), private.set_updated_at() from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.student_guardians enable row level security;
alter table public.guardian_consents enable row level security;
alter table public.teachers enable row level security;
alter table public.courses enable row level security;
alter table public.batches enable row level security;
alter table public.class_slots enable row level security;
alter table public.enquiries enable row level security;
alter table public.enquiry_followups enable row level security;
alter table public.bookings enable row level security;
alter table public.enrollments enable row level security;

revoke all on public.profiles, public.students, public.student_guardians, public.guardian_consents,
  public.teachers, public.courses, public.batches, public.class_slots, public.enquiries,
  public.enquiry_followups, public.bookings, public.enrollments from anon, authenticated;
grant select on public.courses to anon;
grant select on public.profiles, public.students, public.student_guardians, public.guardian_consents,
  public.teachers, public.courses, public.batches, public.class_slots, public.enquiries,
  public.enquiry_followups, public.bookings, public.enrollments to authenticated;
-- Authenticated clients may edit their own contact fields; role and ID stay server-controlled.
grant update (full_name, phone) on public.profiles to authenticated;
grant insert, update, delete on public.students, public.student_guardians, public.guardian_consents,
  public.teachers, public.courses, public.batches, public.class_slots, public.enquiries,
  public.enquiry_followups, public.bookings, public.enrollments to authenticated;

create policy profiles_self_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_admin_read on public.profiles for select to authenticated using ((select private.is_admin()));
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_admin_update on public.profiles for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy students_related_read on public.students for select to authenticated
  using (private.is_guardian_of(id) or private.is_student_account(id) or (select private.is_admin()));
create policy students_admin_write on public.students for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy student_guardians_related_read on public.student_guardians for select to authenticated
  using (guardian_id = (select auth.uid()) or private.is_student_account(student_id) or (select private.is_admin()));
create policy student_guardians_admin_write on public.student_guardians for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy guardian_consents_related_read on public.guardian_consents for select to authenticated
  using (guardian_id = (select auth.uid()) or (select private.is_admin()));
create policy guardian_consents_admin_write on public.guardian_consents for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy teachers_self_read on public.teachers for select to authenticated
  using (profile_id = (select auth.uid()) or (select private.is_admin()));
create policy teachers_admin_write on public.teachers for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy courses_public_read on public.courses for select to anon, authenticated using (is_active);
create policy courses_admin_all on public.courses for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy batches_related_read on public.batches for select to authenticated
  using (private.is_teacher_of(id) or (select private.is_admin()) or exists (
    select 1 from public.enrollments e where e.batch_id = id and (private.is_guardian_of(e.student_id) or private.is_student_account(e.student_id))));
create policy batches_admin_write on public.batches for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy class_slots_related_read on public.class_slots for select to authenticated
  using (exists(select 1 from public.batches b where b.id = batch_id));
create policy class_slots_admin_write on public.class_slots for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy enquiries_owner_read on public.enquiries for select to authenticated
  using (guardian_profile_id = (select auth.uid()) or (student_id is not null and
    (private.is_guardian_of(student_id) or private.is_student_account(student_id))) or (select private.is_admin()));
create policy enquiries_admin_write on public.enquiries for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy enquiry_followups_admin_all on public.enquiry_followups for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy bookings_owner_read on public.bookings for select to authenticated
  using ((select private.is_admin()) or exists(select 1 from public.enquiries e where e.id = enquiry_id));
create policy bookings_admin_write on public.bookings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy enrollments_related_read on public.enrollments for select to authenticated
  using (private.is_guardian_of(student_id) or private.is_student_account(student_id) or (select private.is_admin()));
create policy enrollments_admin_write on public.enrollments for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
