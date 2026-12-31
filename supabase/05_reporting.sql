-- Reports are scoped to the authenticated lecturer's own modules.
create or replace function public.lecturer_attendance_report()
returns table(student_name text,student_number text,module_code text,scanned_at timestamptz)
language sql stable security definer set search_path = '' as $$
 select p.full_name,p.student_number,m.module_code,a.scanned_at
 from public.attendance a
 join public.profiles p on p.id=a.student_id
 join public.lecture_sessions s on s.id=a.session_id
 join public.modules m on m.id=s.module_id
 where m.lecturer_id=(select auth.uid())
 and exists(select 1 from public.profiles lp where lp.id=(select auth.uid()) and lp.role='lecturer')
 order by a.scanned_at desc;
$$;
create or replace function public.lecturer_attendance_analytics()
returns table(student_name text,student_number text,module_code text,lectures_held bigint,lectures_attended bigint,attendance_percentage numeric,attendance_status text)
language sql stable security definer set search_path = '' as $$
 select p.full_name,p.student_number,m.module_code,
 count(distinct s.id)::bigint,
 count(distinct a.session_id)::bigint,
 case when count(distinct s.id)=0 then null else round(100.0*count(distinct a.session_id)/count(distinct s.id),1) end,
 case when count(distinct s.id)=0 then 'No completed lectures'
      when 100.0*count(distinct a.session_id)/count(distinct s.id)<75 then 'Below 75%'
      else 'Good' end
 from public.enrollments e
 join public.profiles p on p.id=e.student_id
 join public.modules m on m.id=e.module_id
 left join public.lecture_sessions s on s.module_id=m.id and s.expires_at<=now()
 left join public.attendance a on a.session_id=s.id and a.student_id=p.id
 where m.lecturer_id=(select auth.uid())
 and exists(select 1 from public.profiles lp where lp.id=(select auth.uid()) and lp.role='lecturer')
 group by p.id,p.full_name,p.student_number,m.id,m.module_code
 order by m.module_code,p.full_name;
$$;
revoke all on function public.lecturer_attendance_report() from public,anon;
revoke all on function public.lecturer_attendance_analytics() from public,anon;
grant execute on function public.lecturer_attendance_report() to authenticated;
grant execute on function public.lecturer_attendance_analytics() to authenticated;
