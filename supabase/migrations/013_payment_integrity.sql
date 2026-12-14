-- ============================================================================
-- تصويرك — ترحيل 013: تحصينات سلامة المدفوعات (Payment Integrity)
-- يعتمد عليه بعد تحديث Webhooks (moyasar/tabby/stripe) ومسار checkout:
--  - فهرس على invoices.order_id: يُستخدم في مطابقة فواتير ميسّر/تابي
--    (order_id = "moyasar:<id>" أو "tabby:<id>") والهدايا بكود الهدية.
--  - فهرس على invoices(stripe_session_id) موجود مسبقاً في 001.
--  - قيد used_count >= 0 على الكوبونات لحماية الزيادات الذرّية من الانخفاض السالب.
-- ============================================================================

create index if not exists idx_invoices_order_id on public.invoices(order_id);
create index if not exists idx_coupons_creator_code_active
  on public.coupons(creator_id, code, is_active);

do $$ begin
  alter table public.coupons
    add constraint coupons_used_count_non_negative check (used_count >= 0);
exception
  when duplicate_object then null;
  when undefined_table then null;
end $$;
