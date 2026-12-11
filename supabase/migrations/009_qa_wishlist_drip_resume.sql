-- الأسئلة والنقاشات تحت الدروس، المفضلة، الفتح التدريجي (Drip)، واستئناف المشاهدة
create table if not exists public.lesson_comments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_role text not null default 'student',
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lesson_comments_lesson on public.lesson_comments(lesson_id);

alter table public.lesson_comments enable row level security;

drop policy if exists "Authenticated users can read lesson comments" on public.lesson_comments;
create policy "Authenticated users can read lesson comments"
  on public.lesson_comments for select
  using ((select auth.role()) = 'authenticated');

drop policy if exists "Authenticated users can post own lesson comments" on public.lesson_comments;
create policy "Authenticated users can post own lesson comments"
  on public.lesson_comments for insert
  with check ((select auth.uid()) = user_id);

create table if not exists public.student_wishlist (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.student_wishlist enable row level security;

drop policy if exists "Students manage own wishlist" on public.student_wishlist;
create policy "Students manage own wishlist"
  on public.student_wishlist for all
  using ((select auth.uid()) = student_id)
  with check ((select auth.uid()) = student_id);

alter table public.modules
  add column if not exists drip_days integer not null default 0;

alter table public.enrollments
  add column if not exists last_lesson_id text,
  add column if not exists last_position_seconds integer not null default 0;
