-- جدول إعدادات المنصة العامة وتحويلات مستحقات المدربين
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  site_name text not null default 'تصويرك',
  site_tagline text not null default 'منصة المدربين وصناع المحتوى في التصوير والفيديو',
  support_email text not null default 'support@taswerak.com',
  support_phone text not null default '+966500000000',
  platform_commission_rate numeric(5, 2) not null default 15.00,
  stripe_enabled boolean not null default false,
  stripe_mode text not null default 'test' check (stripe_mode in ('test', 'live')),
  stripe_publishable_key text,
  allow_creator_signup boolean not null default true,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.platform_settings enable row level security;

drop policy if exists "Platform settings readable by all" on public.platform_settings;
create policy "Platform settings readable by all"
  on public.platform_settings for select
  using (true);

create table if not exists public.creator_payouts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  status text not null default 'paid' check (status in ('pending', 'paid')),
  reference_note text,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.creator_payouts enable row level security;

drop policy if exists "Creators can view own payouts" on public.creator_payouts;
create policy "Creators can view own payouts"
  on public.creator_payouts for select
  using (auth.uid() = creator_id);
