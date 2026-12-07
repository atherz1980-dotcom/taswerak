-- ============================================================================
-- منصة تصويرك (Taswerak) — مخطط قاعدة البيانات الأساسي وسياسات الأمان (RLS)
-- متوافق مع PostgreSQL / Supabase
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. الأنواع القياسية (Enums)
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('creator', 'student');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_type as enum (
    'recorded_course',
    'live_workshop',
    'in_person_workshop',
    'one_on_one',
    'digital_product'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.category_type as enum (
    'photography',
    'videography',
    'editing_color',
    'content_creation',
    'lighting_studio'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.course_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enrollment_status as enum ('active', 'paused', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.discount_type as enum ('percentage', 'fixed');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. دالة تحديث حقل updated_at تلقائياً
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. جدول الملفات الشخصية (profiles) — يغطي المدربين والطلاب
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role public.user_role not null default 'student',
  username text unique,
  title text,
  specialty public.category_type default 'photography',
  city text,
  phone text,
  avatar_url text,
  cover_url text,
  bio text,
  verified boolean not null default false,
  -- بيانات الطالب واهتماماته والفوترة
  interests public.category_type[] not null default '{}',
  billing_name text,
  billing_address text,
  billing_tax_number text,
  -- بيانات المدرب الاجتماعية والضريبية وبوابة الدفع
  social_links jsonb not null default '{}'::jsonb,
  portfolio jsonb not null default '[]'::jsonb,
  vat_enabled boolean not null default false,
  vat_rate numeric(5, 4) not null default 0.1500,
  tax_number text,
  business_name text,
  stripe_connected boolean not null default false,
  stripe_account_id text,
  stripe_mode text not null default 'test' check (stripe_mode in ('test', 'live')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_username on public.profiles(username);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- إنشاء سجل profile تلقائياً عند تسجيل مستخدم جديد في Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, username)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'user'), '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'student'),
    nullif(new.raw_user_meta_data->>'username', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. جدول الدورات والورش والمنتجات الرقمية (courses)
-- ----------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  product_type public.product_type not null default 'recorded_course',
  category public.category_type not null default 'photography',
  level text not null default 'جميع المستويات',
  status public.course_status not null default 'draft',
  price numeric(10, 2) not null default 0 check (price >= 0),
  compare_at_price numeric(10, 2),
  currency text not null default 'SAR',
  vat_included boolean not null default false,
  cover_image text not null default '/images/course-portrait.svg',
  promo_video_url text,
  promo_video_duration text,
  duration_label text not null default '',
  outcomes text[] not null default '{}',
  requirements text[] not null default '{}',
  includes text[] not null default '{}',
  -- حقول الورش المباشرة والحضورية والاستشارات الفردية
  workshop_date text,
  workshop_time text,
  workshop_location text,
  meeting_platform text,
  seats_total integer,
  seats_remaining integer,
  -- حقول المنتجات الرقمية (Presets / LUTs / Templates)
  digital_files jsonb not null default '[]'::jsonb,
  compatible_software text[] not null default '{}',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_creator_id on public.courses(creator_id);
create index if not exists idx_courses_status on public.courses(status);
create index if not exists idx_courses_category on public.courses(category);
create index if not exists idx_courses_product_type on public.courses(product_type);

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. جدول الوحدات والدروس (modules & lessons)
-- ----------------------------------------------------------------------------
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_modules_course_id on public.modules(course_id);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  duration_minutes integer not null default 10,
  is_free_preview boolean not null default false,
  video_url text,
  attachments jsonb not null default '[]'::jsonb,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_lessons_module_id on public.lessons(module_id);
create index if not exists idx_lessons_course_id on public.lessons(course_id);

-- ----------------------------------------------------------------------------
-- 6. جدول اشتراكات الطلاب والوصول (enrollments)
-- ----------------------------------------------------------------------------
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  status public.enrollment_status not null default 'active',
  payment_status public.payment_status not null default 'paid',
  paid_amount numeric(10, 2) not null default 0,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  completed_lesson_ids uuid[] not null default '{}',
  lesson_notes jsonb not null default '{}'::jsonb,
  enrolled_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create index if not exists idx_enrollments_student_id on public.enrollments(student_id);
create index if not exists idx_enrollments_creator_id on public.enrollments(creator_id);
create index if not exists idx_enrollments_course_id on public.enrollments(course_id);

drop trigger if exists trg_enrollments_updated_at on public.enrollments;
create trigger trg_enrollments_updated_at
  before update on public.enrollments
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. جدول أكواد الخصم (coupons)
-- ----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  discount_type public.discount_type not null default 'percentage',
  discount_value numeric(10, 2) not null check (discount_value > 0),
  used_count integer not null default 0,
  max_uses integer,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (creator_id, code)
);

create index if not exists idx_coupons_creator_id on public.coupons(creator_id);

-- ----------------------------------------------------------------------------
-- 8. جدول الفواتير الضريبية (invoices)
-- ----------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  order_id text not null,
  course_id uuid not null references public.courses(id) on delete restrict,
  course_title text not null,
  creator_id uuid not null references public.profiles(id) on delete restrict,
  student_id uuid not null references public.profiles(id) on delete restrict,
  buyer_name text not null,
  buyer_tax_number text,
  buyer_address text,
  seller_business_name text not null,
  seller_tax_number text,
  coupon_code text,
  subtotal numeric(10, 2) not null default 0,
  discount_amount numeric(10, 2) not null default 0,
  vat_rate numeric(5, 4) not null default 0,
  vat_amount numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null default 0,
  currency text not null default 'SAR',
  payment_provider text not null default 'stripe',
  stripe_session_id text,
  stripe_payment_intent_id text,
  payment_status public.payment_status not null default 'pending',
  issued_at timestamptz not null default now()
);

create index if not exists idx_invoices_creator_id on public.invoices(creator_id);
create index if not exists idx_invoices_student_id on public.invoices(student_id);
create index if not exists idx_invoices_stripe_session on public.invoices(stripe_session_id);

-- ============================================================================
-- 9. سياسات الأمان على مستوى الصفوف (Row Level Security — RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.coupons enable row level security;
alter table public.invoices enable row level security;

-- ---- سياسات profiles ----
-- الزوار والجميع يمكنهم قراءة الملفات العامة للمدربين
create policy "Public creator profiles are viewable by everyone"
  on public.profiles for select
  using (role = 'creator' or auth.uid() = id);

-- كل مستخدم يعدل ملفه الشخصي فقط
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---- سياسات courses ----
-- الزوار يرون الدورات المنشورة فقط، والمدرب يرى جميع دوراته (بما فيها المسودات والمؤرشفة)
create policy "Published courses are public and creators see own"
  on public.courses for select
  using (status = 'published' or auth.uid() = creator_id);

create policy "Creators can insert own courses"
  on public.courses for insert
  with check (auth.uid() = creator_id);

create policy "Creators can update own courses"
  on public.courses for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

create policy "Creators can delete own courses"
  on public.courses for delete
  using (auth.uid() = creator_id);

-- ---- سياسات modules ----
create policy "Modules readable for published courses or owner"
  on public.modules for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id
        and (c.status = 'published' or c.creator_id = auth.uid())
    )
  );

create policy "Creators manage own course modules"
  on public.modules for all
  using (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id and c.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id and c.creator_id = auth.uid()
    )
  );

-- ---- سياسات lessons ----
-- الدروس المجانية للمعاينة أو للطلاب ذوي الاشتراك النشط أو للمدرب المالك
create policy "Lessons readable for preview, active students, or owner"
  on public.lessons for select
  using (
    is_free_preview = true
    or exists (
      select 1 from public.courses c
      where c.id = lessons.course_id and c.creator_id = auth.uid()
    )
    or exists (
      select 1 from public.enrollments e
      where e.course_id = lessons.course_id
        and e.student_id = auth.uid()
        and e.status = 'active'
    )
  );

create policy "Creators manage own course lessons"
  on public.lessons for all
  using (
    exists (
      select 1 from public.courses c
      where c.id = lessons.course_id and c.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.courses c
      where c.id = lessons.course_id and c.creator_id = auth.uid()
    )
  );

-- ---- سياسات enrollments ----
-- الطالب يرى اشتراكاته فقط، والمدرب يرى ويدير اشتراكات طلابه
create policy "Students and creators can view relevant enrollments"
  on public.enrollments for select
  using (auth.uid() = student_id or auth.uid() = creator_id);

create policy "Creators can manage student access"
  on public.enrollments for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- الطالب يحدث تقدمه وملاحظاته فقط عندما يكون اشتراكه نشطاً
create policy "Active students can update own progress and notes"
  on public.enrollments for update
  using (auth.uid() = student_id and status = 'active')
  with check (auth.uid() = student_id and status = 'active');

-- ---- سياسات coupons ----
create policy "Active coupons readable for validation, creators manage own"
  on public.coupons for select
  using (is_active = true or auth.uid() = creator_id);

create policy "Creators manage own coupons"
  on public.coupons for all
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- ---- سياسات invoices ----
create policy "Students and creators view own invoices"
  on public.invoices for select
  using (auth.uid() = student_id or auth.uid() = creator_id);

-- ============================================================================
-- 10. حاويات التخزين (Supabase Storage Buckets)
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('course-covers', 'course-covers', true),
  ('lesson-videos', 'lesson-videos', false),
  ('digital-products', 'digital-products', false)
on conflict (id) do nothing;

create policy "Public read access for course covers"
  on storage.objects for select
  using (bucket_id = 'course-covers');

create policy "Creators can upload course covers"
  on storage.objects for insert
  with check (bucket_id = 'course-covers' and auth.role() = 'authenticated');
