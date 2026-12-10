-- جدول تقييمات الدورات الموثّقة، شهادات الإتمام، ومعرف Meta Pixel للمدرب
create table if not exists public.course_reviews (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_verified boolean not null default true,
  created_at timestamptz not null default now(),
  unique (course_id, student_id)
);

alter table public.course_reviews enable row level security;

drop policy if exists "Course reviews readable by all" on public.course_reviews;
create policy "Course reviews readable by all"
  on public.course_reviews for select
  using (true);

drop policy if exists "Enrolled students can insert own review" on public.course_reviews;
create policy "Enrolled students can insert own review"
  on public.course_reviews for insert
  with check (
    auth.uid() = student_id
    and exists (
      select 1 from public.enrollments e
      where e.student_id = auth.uid()
        and e.course_id = course_reviews.course_id
        and e.status = 'active'
    )
  );

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  course_title text not null,
  creator_name text not null,
  issued_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.certificates enable row level security;

drop policy if exists "Certificates readable for verification" on public.certificates;
create policy "Certificates readable for verification"
  on public.certificates for select
  using (true);

alter table public.profiles
  add column if not exists meta_pixel_id text;
