-- إضافة دور مدير المنصة (admin) وسياسات التحكم الكامل (RLS)
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'admin';

-- منع التسجيل العام من تعيين دور admin
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  requested_role text;
  safe_role public.user_role;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role = 'creator' then
    safe_role := 'creator';
  else
    safe_role := 'student';
  end if;

  insert into public.profiles (id, email, full_name, role, username)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'user'), '@', 1)),
    safe_role,
    case when safe_role = 'creator' then new.raw_user_meta_data->>'username' else null end
  );
  return new;
end;
$$;

-- دالة مساعدة للتحقق من صلاحية الأدمن
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role::text = 'admin'
  );
$$;

-- سياسات التحكم الكامل للأدمن على جميع الجداول
drop policy if exists "Admins full access on profiles" on public.profiles;
create policy "Admins full access on profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on courses" on public.courses;
create policy "Admins full access on courses"
  on public.courses for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on modules" on public.modules;
create policy "Admins full access on modules"
  on public.modules for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on lessons" on public.lessons;
create policy "Admins full access on lessons"
  on public.lessons for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on enrollments" on public.enrollments;
create policy "Admins full access on enrollments"
  on public.enrollments for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on coupons" on public.coupons;
create policy "Admins full access on coupons"
  on public.coupons for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on invoices" on public.invoices;
create policy "Admins full access on invoices"
  on public.invoices for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on membership_plans" on public.membership_plans;
create policy "Admins full access on membership_plans"
  on public.membership_plans for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins full access on student_subscriptions" on public.student_subscriptions;
create policy "Admins full access on student_subscriptions"
  on public.student_subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());
