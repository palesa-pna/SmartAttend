-- FIRST create and confirm the four accounts in Supabase Authentication > Users.
-- Never insert passwords into SQL or commit real student data.
-- Abort if any required account is missing (prevents partial setup).
do $$
begin
 if (select count(*) from auth.users where email in ('lecturer@demo.test','student1@demo.test','student2@demo.test','student3@demo.test'))<>4
 then raise exception 'Create all four demo Auth users first';end if;
end $$;
insert into public.profiles(id,full_name,student_number,role)
select id,
 case email when 'lecturer@demo.test' then 'Dr N. Mokoena' when 'student1@demo.test' then 'Thabo Mulaudzi' when 'student2@demo.test' then 'Lerato Ndlovu' when 'student3@demo.test' then 'Rendani Tshivhase' end,
 case email when 'student1@demo.test' then 'S001' when 'student2@demo.test' then 'S002' when 'student3@demo.test' then 'S003' else null end,
 case when email='lecturer@demo.test' then 'lecturer' else 'student' end
from auth.users where email in ('lecturer@demo.test','student1@demo.test','student2@demo.test','student3@demo.test')
on conflict(id) do update set full_name=excluded.full_name,student_number=excluded.student_number,role=excluded.role;
insert into public.modules(module_code,module_name,lecturer_id)
select v.code,v.name,p.id from (values ('CSC101','Introduction to Computing'),('INF201','Information Systems'),('MAT101','Mathematics I')) v(code,name)
join public.profiles p on p.full_name='Dr N. Mokoena' and p.role='lecturer'
on conflict(module_code) do update set module_name=excluded.module_name,lecturer_id=excluded.lecturer_id;
insert into public.enrollments(student_id,module_id)
select p.id,m.id from public.profiles p cross join public.modules m
where p.role='student' and p.student_number in ('S001','S002','S003') and m.module_code in ('CSC101','INF201','MAT101')
on conflict(student_id,module_id) do nothing;
-- Expected: 4 profiles, 3 modules, 9 enrollments.
select (select count(*) from public.profiles) as profiles,
       (select count(*) from public.modules) as modules,
       (select count(*) from public.enrollments) as enrollments;
