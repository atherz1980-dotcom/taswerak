-- جدول آمن لإعدادات الربط وبوابات الدفع (متاح للأدمن فقط عبر RLS)
create table if not exists public.admin_integrations (
  id integer primary key default 1 check (id = 1),
  stripe_secret_key text,
  stripe_webhook_secret text,
  moyasar_enabled boolean not null default false,
  moyasar_publishable_key text,
  moyasar_secret_key text,
  tabby_enabled boolean not null default false,
  tabby_merchant_code text default 'taswerak',
  tabby_secret_key text,
  meta_pixel_id text,
  google_analytics_id text,
  updated_at timestamptz not null default now()
);

alter table public.admin_integrations enable row level security;

drop policy if exists "Only admins access admin_integrations" on public.admin_integrations;
create policy "Only admins access admin_integrations"
  on public.admin_integrations for all
  using (public.is_admin())
  with check (public.is_admin());
