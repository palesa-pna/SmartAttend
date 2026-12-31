-- SmartAttend fresh-project schema. Run in Supabase SQL Editor as project owner.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 student_number text unique,
 role text not null check (role in ('lecturer','student')),
 created_at timestamptz not null default now()
);
create table if not exists public.modules (
 id uuid primary key default gen_random_uuid(),
 module_code text not null unique,
 module_name text not null,
 lecturer_id uuid not null references public.profiles(id),
 created_at timestamptz not null default now()
);
create table if not exists public.enrollments (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id) on delete cascade,
 module_id uuid not null references public.modules(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(student_id,module_id)
);
create table if not exists public.lecture_sessions (
 id uuid primary key default gen_random_uuid(),
 module_id uuid not null references public.modules(id),
 qr_token text not null unique,
 start_time timestamptz not null default now(),
 expires_at timestamptz not null,
 is_active boolean not null default true,
 check (expires_at > start_time)
);
create table if not exists public.attendance (
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.lecture_sessions(id),
 student_id uuid not null references public.profiles(id),
 scanned_at timestamptz not null default now(),
 status text not null default 'present' check (status in ('present')),
 unique(session_id,student_id)
);
create index if not exists idx_modules_lecturer on public.modules(lecturer_id);
create index if not exists idx_enrollments_student on public.enrollments(student_id);
create index if not exists idx_sessions_module on public.lecture_sessions(module_id);
create index if not exists idx_attendance_student on public.attendance(student_id);
create index if not exists idx_attendance_session on public.attendance(session_id);
