-- Enable RLS and grant only the reads needed by the browser.
-- Run after 01_schema.sql. Do not disable RLS.
alter table public.profiles enable row level security;
alter table public.modules enable row level security;
alter table public.enrollments enable row level security;
alter table public.lecture_sessions enable row level security;
alter table public.attendance enable row level security;
revoke all on public.profiles,public.modules,public.enrollments,public.lecture_sessions,public.attendance from anon;
revoke all on public.profiles,public.modules,public.enrollments,public.lecture_sessions,public.attendance from authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles,public.modules,public.enrollments,public.lecture_sessions,public.attendance to authenticated;

-- Re-runnable policy definitions for the fresh-project setup.
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles for select to authenticated using (id=(select auth.uid()));
drop policy if exists "Users can view modules" on public.modules;
create policy "Users can view modules" on public.modules for select to authenticated using (
 lecturer_id=(select auth.uid()) or exists(
  select 1 from public.enrollments e where e.module_id=modules.id and e.student_id=(select auth.uid())
 )
);
drop policy if exists "Students view own enrollments" on public.enrollments;
create policy "Students view own enrollments" on public.enrollments for select to authenticated using (student_id=(select auth.uid()));
drop policy if exists "Lecturers view own sessions" on public.lecture_sessions;
create policy "Lecturers view own sessions" on public.lecture_sessions for select to authenticated using (
 exists(select 1 from public.modules m where m.id=module_id and m.lecturer_id=(select auth.uid()))
);
drop policy if exists "Students can view own attendance" on public.attendance;
create policy "Students can view own attendance" on public.attendance for select to authenticated using (student_id=(select auth.uid()));
drop policy if exists "Lecturers view module attendance" on public.attendance;
create policy "Lecturers view module attendance" on public.attendance for select to authenticated using (
 exists(select 1 from public.lecture_sessions s join public.modules m on m.id=s.module_id where s.id=session_id and m.lecturer_id=(select auth.uid()))
);
-- Writes are intentionally available only via SECURITY DEFINER functions or the SQL Editor.
