-- نظام التسويق بالعمولة (Affiliate & Referral System)
create table if not exists public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  code text not null unique,
  commission_rate numeric(5, 2) not null default 10.00,
  conversions_count integer not null default 0,
  total_earned numeric(10, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.affiliate_links enable row level security;

drop policy if exists "Users can view own affiliate link" on public.affiliate_links;
create policy "Users can view own affiliate link"
  on public.affiliate_links for select
  using (auth.uid() = user_id);

create table if not exists public.affiliate_referrals (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliate_links(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  buyer_name text not null,
  order_amount numeric(10, 2) not null default 0,
  commission_amount numeric(10, 2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid')),
  created_at timestamptz not null default now()
);

alter table public.affiliate_referrals enable row level security;

drop policy if exists "Users can view own referrals" on public.affiliate_referrals;
create policy "Users can view own referrals"
  on public.affiliate_referrals for select
  using (
    exists (
      select 1 from public.affiliate_links l
      where l.id = affiliate_referrals.affiliate_id
        and l.user_id = auth.uid()
    )
  );
