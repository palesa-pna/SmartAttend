-- Run in Supabase SQL Editor after the earlier SmartAttend secure attendance script.
-- Adds a lecturer-only report function without exposing other students' profiles.
CREATE OR REPLACE FUNCTION public.lecturer_attendance_report()
RETURNS TABLE(student_name text, student_number text, module_code text, scanned_at timestamptz)
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
 SELECT p.full_name, p.student_number, m.module_code, a.scanned_at
 FROM public.attendance a
 JOIN public.profiles p ON p.id=a.student_id
 JOIN public.lecture_sessions s ON s.id=a.session_id
 JOIN public.modules m ON m.id=s.module_id
 WHERE m.lecturer_id=(SELECT auth.uid())
 AND EXISTS (SELECT 1 FROM public.profiles lp WHERE lp.id=(SELECT auth.uid()) AND lp.role='lecturer')
 ORDER BY a.scanned_at DESC;
$$;
REVOKE ALL ON FUNCTION public.lecturer_attendance_report() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lecturer_attendance_report() TO authenticated;
-- Ensure sessions and attendance cannot be written directly via table API.
REVOKE INSERT, UPDATE, DELETE ON public.lecture_sessions, public.attendance, public.enrollments FROM anon, authenticated;
