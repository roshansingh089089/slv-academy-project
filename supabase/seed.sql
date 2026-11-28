-- Synthetic local-only records. No passwords, real students, or contact details.
insert into auth.users (id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'guardian@example.invalid', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sample Guardian"}', now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'student@example.invalid', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sample Student One"}', now(), now()),
  ('10000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'teacher@example.invalid', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sample Teacher"}', now(), now()),
  ('10000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'admin@example.invalid', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sample Admin"}', now(), now()),
  ('10000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'outsider@example.invalid', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sample Outsider"}', now(), now());

update public.profiles set role = 'student' where id = '10000000-0000-0000-0000-000000000002';
update public.profiles set role = 'teacher' where id = '10000000-0000-0000-0000-000000000003';
update public.profiles set role = 'admin' where id = '10000000-0000-0000-0000-000000000004';

insert into public.students (id, user_id, full_name, grade, board) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Sample Student One', 10, 'CBSE'),
  ('20000000-0000-0000-0000-000000000002', null, 'Sample Student Two', 11, 'ICSE');
insert into public.student_guardians (student_id, guardian_id, relationship, is_primary) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'parent', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'parent', true);
insert into public.guardian_consents (student_id, guardian_id, consent, policy_version, source) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'data_processing', 'local-test-v1', 'staff_recorded'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'data_processing', 'local-test-v1', 'staff_recorded');

insert into public.teachers (id, profile_id, display_name) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Sample Teacher');
insert into public.courses (id, slug, title, description) values
  ('40000000-0000-0000-0000-000000000001', 'class-7-10', 'Class 7–10', 'Foundation coaching'),
  ('40000000-0000-0000-0000-000000000002', 'class-11-12', 'Class 11–12', 'Senior secondary coaching'),
  ('40000000-0000-0000-0000-000000000003', 'jee-preparation', 'JEE preparation', 'Entrance preparation'),
  ('40000000-0000-0000-0000-000000000004', 'neet-preparation', 'NEET preparation', 'Entrance preparation');
insert into public.batches (id, course_id, teacher_id, name, mode, status, capacity, starts_on) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'Local sample batch', 'offline', 'open', 1, '2027-04-01');
insert into public.class_slots (id, batch_id, starts_at, ends_at, capacity) values
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '2027-05-01 10:00:00+05:30', '2027-05-01 11:00:00+05:30', 1);
insert into public.enquiries (id, guest_student_name, guest_contact_name, guest_contact_phone, course_id, preferred_mode) values
  ('70000000-0000-0000-0000-000000000001', 'Sample Guest Student', 'Sample Guest Guardian', '+15555550100', '40000000-0000-0000-0000-000000000001', 'offline');
insert into public.enquiries (id, student_id, guardian_profile_id, course_id, preferred_mode) values
  ('70000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', 'online');
insert into public.enquiry_followups (enquiry_id, actor_profile_id, note, due_at) values
  ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'Synthetic follow-up note', '2027-04-28 12:00:00+05:30');
insert into public.bookings (id, enquiry_id, class_slot_id, status) values
  ('80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', 'confirmed'),
  ('80000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000001', 'requested');
insert into public.enrollments (id, student_id, batch_id, status, enrolled_at) values
  ('90000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'active', now()),
  ('90000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'applied', null);
