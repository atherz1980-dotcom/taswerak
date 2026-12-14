-- تصليحات أمنية مؤكدة من التدقيق: أعمدة حساسة، اشتراكات، اختبارات، كوبونات، شهادات.
-- لا تُشغَّل هذه الهجرة تلقائياً. طبّقها يدوياً على Supabase بعد المراجعة.

-- ----------------------------------------------------------------------------
-- SEC-01: منع تغيير role و verified من جلسة المستخدم
-- ----------------------------------------------------------------------------
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  if new.role is distinct from old.role or new.verified is distinct from old.verified then
    if public.is_admin() and auth.uid() is distinct from old.id then
      return new;
    end if;
    raise exception 'profile role and verification cannot be self-assigned';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileged_columns on public.profiles;
create trigger trg_protect_profile_privileged_columns
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

revoke execute on function public.protect_profile_privileged_columns() from public, anon, authenticated;

drop policy if exists "Public creator profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create or replace view public.creator_public_profiles
with (security_invoker = false) as
select
  id,
  username,
  full_name,
  title,
  specialty,
  city,
  avatar_url,
  cover_url,
  bio,
  verified,
  social_links,
  portfolio,
  vat_enabled,
  vat_rate,
  business_name,
  created_at
from public.profiles
where role = 'creator';

grant select on public.creator_public_profiles to anon, authenticated;

-- ----------------------------------------------------------------------------
-- SEC-02: الطالب لا ينقل الاشتراك ولا يغيّر حالة الدفع
-- ----------------------------------------------------------------------------
create or replace function public.protect_enrollment_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.course_id is distinct from old.course_id
     or new.student_id is distinct from old.student_id
     or new.creator_id is distinct from old.creator_id
     or new.payment_status is distinct from old.payment_status
     or new.paid_amount is distinct from old.paid_amount
  then
    raise exception 'enrollment ownership and payment columns are locked';
  end if;

  if auth.uid() = old.student_id and new.status is distinct from old.status then
    raise exception 'students cannot change enrollment status';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_enrollment_privileged_columns on public.enrollments;
create trigger trg_protect_enrollment_privileged_columns
  before update on public.enrollments
  for each row execute function public.protect_enrollment_privileged_columns();

revoke execute on function public.protect_enrollment_privileged_columns() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- SEC-03: الطالب يحدّث auto_renew فقط
-- ----------------------------------------------------------------------------
create or replace function public.protect_subscription_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role'
     or public.is_admin()
     or auth.uid() = old.creator_id
  then
    return new;
  end if;

  if auth.uid() = old.student_id
     and new.auto_renew is distinct from old.auto_renew
     and new.student_id is not distinct from old.student_id
     and new.plan_id is not distinct from old.plan_id
     and new.creator_id is not distinct from old.creator_id
     and new.interval is not distinct from old.interval
     and new.status is not distinct from old.status
     and new.price_paid is not distinct from old.price_paid
     and new.current_period_end is not distinct from old.current_period_end
     and new.stripe_subscription_id is not distinct from old.stripe_subscription_id
  then
    return new;
  end if;

  if auth.uid() = old.student_id then
    raise exception 'students may only update auto_renew';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_subscription_privileged_columns on public.student_subscriptions;
create trigger trg_protect_subscription_privileged_columns
  before update on public.student_subscriptions
  for each row execute function public.protect_subscription_privileged_columns();

revoke execute on function public.protect_subscription_privileged_columns() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- SEC-06: إجابات الاختبار للمدرب والأدمن فقط
-- ----------------------------------------------------------------------------
drop policy if exists "Course quizzes readable by authenticated users" on public.course_quizzes;
drop policy if exists "Quiz owners and admins read quizzes" on public.course_quizzes;
create policy "Quiz owners and admins read quizzes"
  on public.course_quizzes for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.courses c
      where c.id = course_quizzes.course_id
        and c.creator_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- SEC-10: الكوبونات ليست عامة
-- ----------------------------------------------------------------------------
drop policy if exists "Active coupons readable for validation, creators manage own" on public.coupons;
drop policy if exists "Creators and admins read coupons" on public.coupons;
create policy "Creators and admins read coupons"
  on public.coupons for select
  using (auth.uid() = creator_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- SEC-08 / الدفع: منع إعادة تنفيذ أحداث الدفع
-- ----------------------------------------------------------------------------
create table if not exists public.payment_events (
  provider text not null,
  external_id text not null,
  created_at timestamptz not null default now(),
  primary key (provider, external_id)
);

alter table public.payment_events enable row level security;

-- ----------------------------------------------------------------------------
-- SEC-21: النقاط تُكتب من الخادم فقط
-- ----------------------------------------------------------------------------
drop policy if exists "Students manage own gamification" on public.student_gamification;
drop policy if exists "Students read own gamification" on public.student_gamification;
create policy "Students read own gamification"
  on public.student_gamification for select
  using (auth.uid() = student_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- SEC-23: التحقق العام من الشهادة بلا بقية الأعمدة
-- ----------------------------------------------------------------------------
drop policy if exists "Certificates readable for verification" on public.certificates;
drop policy if exists "Certificate parties can read certificates" on public.certificates;
create policy "Certificate parties can read certificates"
  on public.certificates for select
  using (
    auth.uid() = student_id
    or public.is_admin()
    or exists (
      select 1 from public.courses c
      where c.id = certificates.course_id
        and c.creator_id = auth.uid()
    )
  );

create or replace view public.certificate_verifications
with (security_invoker = false) as
select
  certificate_code,
  student_name,
  course_title,
  creator_name,
  issued_at
from public.certificates;

grant select on public.certificate_verifications to anon, authenticated;

-- ----------------------------------------------------------------------------
-- SEC-22: ربط ملاحظة التوقيت بالدرس عندما تكون القيم UUID صالحة
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from public.lesson_timestamp_notes
    where lesson_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) then
    alter table public.lesson_timestamp_notes
      alter column lesson_id type uuid using lesson_id::uuid;
    if not exists (
      select 1 from pg_constraint
      where conname = 'lesson_timestamp_notes_lesson_id_fkey'
    ) then
      alter table public.lesson_timestamp_notes
        add constraint lesson_timestamp_notes_lesson_id_fkey
        foreign key (lesson_id) references public.lessons(id) on delete cascade;
    end if;
  end if;
end $$;
