-- ميزات النمو والتفاعل: ملاحظات الفيديو بالتوقيت، النقاط والأوسمة، الإعلانات، المساعدين، الإشعارات، الهدايا، المسارات، العروض المؤقتة، ومعرض الأعمال

-- 1) ملاحظات الطالب المرتبطة بتوقيت الفيديو
create table if not exists public.lesson_timestamp_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id text not null,
  timestamp_seconds integer not null default 0,
  note_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lesson_ts_notes_student_lesson
  on public.lesson_timestamp_notes(student_id, lesson_id);

alter table public.lesson_timestamp_notes enable row level security;

drop policy if exists "Students manage own timestamp notes" on public.lesson_timestamp_notes;
create policy "Students manage own timestamp notes"
  on public.lesson_timestamp_notes for all
  using ((select auth.uid()) = student_id)
  with check ((select auth.uid()) = student_id);

-- 2) نظام النقاط والأوسمة (Gamification)
create table if not exists public.student_gamification (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  points integer not null default 0,
  streak_days integer not null default 1,
  last_activity_date date not null default current_date,
  badges text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.student_gamification enable row level security;

drop policy if exists "Students manage own gamification" on public.student_gamification;
create policy "Students manage own gamification"
  on public.student_gamification for all
  using ((select auth.uid()) = student_id)
  with check ((select auth.uid()) = student_id);

-- 3) إعلانات الدورات لطلاب المدرب
create table if not exists public.course_announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  creator_name text not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_course_announcements_course
  on public.course_announcements(course_id);

alter table public.course_announcements enable row level security;

drop policy if exists "Authenticated users can read announcements" on public.course_announcements;
create policy "Authenticated users can read announcements"
  on public.course_announcements for select
  using ((select auth.role()) = 'authenticated');

drop policy if exists "Creators manage own announcements" on public.course_announcements;
create policy "Creators manage own announcements"
  on public.course_announcements for all
  using ((select auth.uid()) = creator_id)
  with check ((select auth.uid()) = creator_id);

-- 4) فريق المدرب ومساعدي الدورة
create table if not exists public.course_collaborators (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  collaborator_email text not null,
  role text not null default 'assistant' check (role in ('assistant', 'co_instructor')),
  status text not null default 'active' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  unique (course_id, collaborator_email)
);

alter table public.course_collaborators enable row level security;

drop policy if exists "Creators manage own collaborators" on public.course_collaborators;
create policy "Creators manage own collaborators"
  on public.course_collaborators for all
  using ((select auth.uid()) = creator_id)
  with check ((select auth.uid()) = creator_id);

-- 5) الإشعارات داخل المنصة
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  type text not null default 'info',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread
  on public.notifications(user_id, is_read);

alter table public.notifications enable row level security;

drop policy if exists "Users manage own notifications" on public.notifications;
create policy "Users manage own notifications"
  on public.notifications for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 6) إهداء الدورات
create table if not exists public.course_gifts (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  buyer_id uuid references public.profiles(id) on delete set null,
  buyer_name text not null,
  recipient_email text not null,
  recipient_name text not null,
  gift_message text not null default '',
  gift_code text not null unique,
  status text not null default 'pending' check (status in ('pending', 'redeemed')),
  redeemed_by uuid references public.profiles(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.course_gifts enable row level security;

drop policy if exists "Gift buyers and redeemers view own gifts" on public.course_gifts;
create policy "Gift buyers and redeemers view own gifts"
  on public.course_gifts for select
  using ((select auth.uid()) = buyer_id or (select auth.uid()) = redeemed_by);

-- 7) مسارات التعلم (Learning Paths)
create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text not null default '',
  course_ids uuid[] not null default '{}',
  discount_percent integer not null default 20,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.learning_paths enable row level security;

drop policy if exists "Active learning paths readable by all" on public.learning_paths;
create policy "Active learning paths readable by all"
  on public.learning_paths for select
  using (is_active = true);

-- 8) أعمدة إضافية للعروض المؤقتة، Order Bump، ومعرض أعمال الطلاب
alter table public.courses
  add column if not exists sale_price numeric(10, 2),
  add column if not exists sale_ends_at timestamptz,
  add column if not exists order_bump_course_id uuid references public.courses(id) on delete set null;

alter table public.lesson_submissions
  add column if not exists is_showcased boolean not null default false;
