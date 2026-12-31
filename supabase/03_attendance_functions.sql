-- Authenticated RPCs. Functions are owned by the SQL Editor project owner.
-- A fresh QR token is returned only to the authorized lecturer.
create or replace function public.create_attendance_session(p_module_id uuid,p_duration_minutes integer default 5)
returns table(session_id uuid,qr_token text,expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;v_token text;v_exp timestamptz;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required';end if;
 if not exists(select 1 from public.profiles where id=(select auth.uid()) and role='lecturer') then raise exception 'Lecturer access required';end if;
 if not exists(select 1 from public.modules where id=p_module_id and lecturer_id=(select auth.uid())) then raise exception 'Module not assigned to lecturer';end if;
 if p_duration_minutes is null or p_duration_minutes not between 1 and 15 then raise exception 'Duration must be 1 to 15 minutes';end if;
 v_token=encode(extensions.gen_random_bytes(32),'hex');
 v_exp=now()+make_interval(mins=>p_duration_minutes);
 insert into public.lecture_sessions(module_id,qr_token,expires_at,is_active) values(p_module_id,v_token,v_exp,true) returning id into v_id;
 return query select v_id,v_token,v_exp;
end;$$;

create or replace function public.register_attendance(p_session_id uuid,p_qr_token text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_module uuid;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required';end if;
 if not exists(select 1 from public.profiles where id=(select auth.uid()) and role='student') then raise exception 'Student access required';end if;
 select module_id into v_module from public.lecture_sessions
 where id=p_session_id and qr_token=p_qr_token and is_active=true and start_time<=now() and expires_at>now();
 if v_module is null then raise exception 'Invalid or expired QR code';end if;
 if not exists(select 1 from public.enrollments where student_id=(select auth.uid()) and module_id=v_module) then raise exception 'You are not enrolled in this module';end if;
 insert into public.attendance(session_id,student_id,scanned_at,status)
 values(p_session_id,(select auth.uid()),now(),'present') on conflict(session_id,student_id) do nothing;
 if not found then return 'Attendance already recorded';end if;
 return 'Attendance recorded successfully';
end;$$;
revoke all on function public.create_attendance_session(uuid,integer) from public,anon;
revoke all on function public.register_attendance(uuid,text) from public,anon;
grant execute on function public.create_attendance_session(uuid,integer) to authenticated;
grant execute on function public.register_attendance(uuid,text) to authenticated;
