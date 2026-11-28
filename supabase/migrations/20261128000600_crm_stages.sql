-- CRM stages are distinct from class-slot bookings and student enrollments.
alter type public.enquiry_status add value if not exists 'demo_scheduled';
alter type public.enquiry_status add value if not exists 'demo_attended';
alter type public.enquiry_status add value if not exists 'admitted';
alter type public.enquiry_status add value if not exists 'cancelled';
