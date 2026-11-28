create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
begin;
select plan(20);

set local role anon;
select is((select count(*) from public.courses), 4::bigint, 'anonymous may read active public courses');
select throws_ok('select count(*) from public.students', '42501', null, 'anonymous cannot read students');
select throws_ok($$insert into public.enquiries(guest_student_name,guest_contact_name,guest_contact_phone) values ('Sample','Sample','+15555550111')$$, '42501', null, 'anonymous cannot insert private enquiries');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-0000-0000-000000000001';
select is((select count(*) from public.students), 2::bigint, 'guardian reads both linked students');
select is((select count(*) from public.guardian_consents), 2::bigint, 'guardian reads only own consent records');
select is((select count(*) from public.enquiries), 1::bigint, 'guardian cannot read guest enquiry');
select is((select count(*) from public.bookings), 1::bigint, 'guardian sees own booking only');
select throws_ok($$update public.profiles set role = 'admin' where id = '10000000-0000-0000-0000-000000000001'$$, '42501', null, 'guardian cannot promote own role');
select throws_ok($$insert into public.students(full_name) values ('Unauthorized')$$, '42501', null, 'guardian cannot directly create a student record');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-0000-0000-000000000003';
select is((select count(*) from public.teachers), 1::bigint, 'teacher reads own teacher record');
select is((select count(*) from public.batches), 1::bigint, 'teacher reads assigned batch');
select is((select count(*) from public.students), 0::bigint, 'teacher cannot read student personal records');
select is((select count(*) from public.enquiries), 0::bigint, 'teacher cannot read enquiries');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-0000-0000-000000000005';
select is((select count(*) from public.students), 0::bigint, 'unrelated user sees no students');
select is((select count(*) from public.profiles), 1::bigint, 'unrelated user sees only own profile');
select is((select count(*) from public.bookings), 0::bigint, 'unrelated user sees no bookings');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-0000-0000-000000000004';
select is((select count(*) from public.students), 2::bigint, 'admin can read students');
select is((select count(*) from public.enquiry_followups), 1::bigint, 'admin can read follow-ups');
select is((select count(*) from public.profiles), 5::bigint, 'admin can read profiles');
reset role;
insert into auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values ('10000000-0000-0000-0000-000000000006', 'authenticated', 'authenticated', 'metadata-attack@example.invalid', '{"full_name":"Metadata Attack","role":"admin"}', now(), now());
select is((select role::text from public.profiles where id = '10000000-0000-0000-0000-000000000006'), 'guardian', 'Auth user metadata cannot assign admin role');
select * from finish();
rollback;
