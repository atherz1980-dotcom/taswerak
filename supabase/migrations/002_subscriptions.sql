-- ============================================================================
-- منصة تصويرك (Taswerak) — نظام الاشتراكات الشهرية والسنوية (Subscriptions)
-- ============================================================================

do $$ begin
  create type public.subscription_interval as enum ('monthly', 'annual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('active', 'past_due', 'canceled');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 1. جدول باقات العضوية الخاصة بالمدربين (membership_plans)
-- ----------------------------------------------------------------------------
create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null unique references public.profiles(id) on delete cascade,
  is_enabled boolean not null default false,
  name text not null,
  description text not null default '',
  features text[] not null default '{}',
  monthly_price numeric(10, 2) not null check (monthly_price > 0),
  annual_price numeric(10, 2) not null check (annual_price > 0),
  currency text not null default 'SAR',
  include_all_courses boolean not null default true,
  included_course_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_membership_plans_creator on public.membership_plans(creator_id);

drop trigger if exists trg_membership_plans_updated_at on public.membership_plans;
create trigger trg_membership_plans_updated_at
  before update on public.membership_plans
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. جدول اشتراكات الطلاب (student_subscriptions)
-- ----------------------------------------------------------------------------
create table if not exists public.student_subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  interval public.subscription_interval not null default 'monthly',
  status public.subscription_status not null default 'active',
  price_paid numeric(10, 2) not null default 0,
  auto_renew boolean not null default true,
  current_period_end timestamptz not null,
  started_at timestamptz not null default now(),
  stripe_subscription_id text unique,
  updated_at timestamptz not null default now(),
  unique (student_id, plan_id)
);

create index if not exists idx_student_subscriptions_student on public.student_subscriptions(student_id);
create index if not exists idx_student_subscriptions_creator on public.student_subscriptions(creator_id);
create index if not exists idx_student_subscriptions_stripe on public.student_subscriptions(stripe_subscription_id);

drop trigger if exists trg_student_subscriptions_updated_at on public.student_subscriptions;
create trigger trg_student_subscriptions_updated_at
  before update on public.student_subscriptions
  for each row execute function public.handle_updated_at();

-- ربط الفواتير بالاشتراكات
alter table public.invoices
  add column if not exists invoice_type text not null default 'one_time'
    check (invoice_type in ('one_time', 'subscription')),
  add column if not exists subscription_id uuid references public.student_subscriptions(id) on delete set null;

-- ----------------------------------------------------------------------------
-- 3. سياسات الأمان (Row Level Security — RLS)
-- ----------------------------------------------------------------------------
alter table public.membership_plans enable row level security;
alter table public.student_subscriptions enable row level security;

create policy "Enabled membership plans are public and creators manage own"
  on public.membership_plans for select
  using (is_enabled = true or auth.uid() = creator_id);

create policy "Creators can insert own membership plan"
  on public.membership_plans for insert
  with check (auth.uid() = creator_id);

create policy "Creators can update own membership plan"
  on public.membership_plans for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

create policy "Creators can delete own membership plan"
  on public.membership_plans for delete
  using (auth.uid() = creator_id);

create policy "Students and creators view relevant subscriptions"
  on public.student_subscriptions for select
  using (auth.uid() = student_id or auth.uid() = creator_id);

create policy "Students can update auto_renew on own subscriptions"
  on public.student_subscriptions for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create policy "Creators can manage their subscribers"
  on public.student_subscriptions for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- السماح للمشتركين النشطين بالوصول للدروس المشمولة في باقة المدرب
create policy "Active membership subscribers can view covered lessons"
  on public.lessons for select
  using (
    exists (
      select 1
      from public.student_subscriptions s
      join public.membership_plans p on p.id = s.plan_id
      join public.courses c on c.id = lessons.course_id
      where s.student_id = auth.uid()
        and s.status in ('active', 'canceled')
        and s.current_period_end > now()
        and p.is_enabled = true
        and c.creator_id = p.creator_id
        and c.status = 'published'
        and (p.include_all_courses = true or c.id = any(p.included_course_ids))
    )
  );
