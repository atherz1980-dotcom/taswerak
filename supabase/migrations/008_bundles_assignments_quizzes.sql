-- جداول الواجبات ومراجعة التطبيقات، الاختبارات القصيرة، وحزم الدورات
create table if not exists public.lesson_submissions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null,
  submission_url text not null,
  notes text,
  creator_feedback text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'needs_revision')),
  created_at timestamptz not null default now()
);

create index if not exists idx_lesson_submissions_course on public.lesson_submissions(course_id);
create index if not exists idx_lesson_submissions_student on public.lesson_submissions(student_id);

alter table public.lesson_submissions enable row level security;

drop policy if exists "Students and creators view relevant submissions" on public.lesson_submissions;
create policy "Students and creators view relevant submissions"
  on public.lesson_submissions for select
  using ((select auth.uid()) = student_id);

create table if not exists public.course_quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null unique references public.courses(id) on delete cascade,
  title text not null,
  pass_score integer not null default 70,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.course_quizzes enable row level security;

drop policy if exists "Course quizzes readable by authenticated users" on public.course_quizzes;
create policy "Course quizzes readable by authenticated users"
  on public.course_quizzes for select
  using ((select auth.role()) = 'authenticated');

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.course_quizzes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score integer not null,
  passed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_student on public.quiz_attempts(student_id);

alter table public.quiz_attempts enable row level security;

drop policy if exists "Students view own quiz attempts" on public.quiz_attempts;
create policy "Students view own quiz attempts"
  on public.quiz_attempts for select
  using ((select auth.uid()) = student_id);

create table if not exists public.course_bundles (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(10, 2) not null default 0,
  course_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_course_bundles_creator on public.course_bundles(creator_id);

alter table public.course_bundles enable row level security;

drop policy if exists "Active bundles readable by all" on public.course_bundles;
create policy "Active bundles readable by all"
  on public.course_bundles for select
  using (is_active = true);
