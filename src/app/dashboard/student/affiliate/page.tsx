"use client";

import { useCallback, useEffect, useState } from "react";
import { formatArabicDate, formatPriceSAR } from "@/lib/format";
import { CheckIcon, SparklesIcon } from "@/components/ui/Icons";

interface AffiliateLinkRow {
  id: string;
  code: string;
  commission_rate: number;
  conversions_count: number;
  total_earned: number;
  is_active: boolean;
}

interface AffiliateReferralRow {
  id: string;
  buyer_name: string;
  order_amount: number;
  commission_amount: number;
  status: "pending" | "approved" | "paid";
  created_at: string;
}

export default function StudentAffiliatePage() {
  const [link, setLink] = useState<AffiliateLinkRow | null>(null);
  const [referrals, setReferrals] = useState<AffiliateReferralRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [customCode, setCustomCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/affiliate/me", { cache: "no-store" });
      const data = (await res.json()) as {
        ok: boolean;
        link?: AffiliateLinkRow | null;
        referrals?: AffiliateReferralRow[];
        error?: string;
      };
      if (res.ok && data.ok) {
        setLink(data.link ?? null);
        setReferrals(data.referrals ?? []);
      } else {
        setError(data.error ?? "تعذر تحميل بيانات التسويق بالعمولة.");
      }
    } catch {
      setError("تعذر الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  async function handleCreateLink(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/affiliate/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customCode }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        link?: AffiliateLinkRow;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "تعذر إنشاء رابط الإحالة.");
        return;
      }
      if (data.link) setLink(data.link);
    } catch {
      setError("تعذر الاتصال بالخادم.");
    } finally {
      setCreating(false);
    }
  }

  const referralUrl =
    link && typeof window !== "undefined"
      ? `${window.location.origin}/?ref=${link.code}`
      : link
        ? `/?ref=${link.code}`
        : "";

  function copyReferralUrl() {
    if (!referralUrl || typeof navigator === "undefined" || !navigator.clipboard)
      return;
    void navigator.clipboard.writeText(referralUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">
          برنامج التسويق بالعمولة (Affiliate)
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          شارك رابطك الخاص مع المصوّرين وصنّاع المحتوى واحصل على عمولة على كل
          عملية شراء تتم من خلاله.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-sm text-ink-muted">
          جاري تحميل بيانات الإحالة...
        </div>
      ) : !link ? (
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 text-indigo-600">
            <SparklesIcon className="h-5 w-5" />
            <h2 className="text-base font-bold text-ink-primary">
              أنشئ رابط الإحالة الخاص بك الآن
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            تحصل تلقائياً على عمولة <strong>10%</strong> من كل عملية شراء
            مدفوعة تتم عبر رابطك خلال 30 يوماً من زيارة العميل.
          </p>
          <form
            onSubmit={handleCreateLink}
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              dir="ltr"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              placeholder="كود مخصص اختياري (مثال: AHMED10)"
              className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
            <button
              type="submit"
              disabled={creating}
              className="h-10 rounded-xl bg-ink-primary px-5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {creating ? "جاري التفعيل..." : "تفعيل حساب المسوّق"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <p className="text-xs text-ink-muted">نسبة العمولة</p>
              <p className="mt-2 text-2xl font-extrabold text-indigo-600 tabular-nums">
                {link.commission_rate}%
              </p>
            </div>
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <p className="text-xs text-ink-muted">عدد المبيعات المحالة</p>
              <p className="mt-2 text-2xl font-extrabold text-ink-primary tabular-nums">
                {link.conversions_count}
              </p>
            </div>
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <p className="text-xs text-ink-muted">إجمالي العمولات</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {formatPriceSAR(Number(link.total_earned ?? 0))}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-bold text-ink-primary">
              رابط الإحالة الخاص بك
            </h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={referralUrl}
                className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs text-ink-primary"
              />
              <button
                type="button"
                onClick={copyReferralUrl}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-5 text-xs font-bold text-white hover:bg-zinc-800"
              >
                {copied ? (
                  <>
                    <CheckIcon className="h-4 w-4 text-emerald-400" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <span>نسخ رابط الإحالة</span>
                )}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-bold text-ink-primary">
              سجل العمولات ({referrals.length})
            </h2>
            {referrals.length === 0 ? (
              <p className="mt-3 rounded-xl bg-bg-canvas p-4 text-center text-xs text-ink-muted">
                لم يتم تسجيل أي مبيعات عبر رابطك بعد.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-border-subtle text-ink-muted">
                    <tr>
                      <th className="py-2 font-medium">المشتري</th>
                      <th className="py-2 font-medium">قيمة الطلب</th>
                      <th className="py-2 font-medium">عمولتك</th>
                      <th className="py-2 font-medium">الحالة</th>
                      <th className="py-2 font-medium">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {referrals.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 font-medium">{r.buyer_name}</td>
                        <td className="py-2.5 tabular-nums">
                          {formatPriceSAR(r.order_amount)}
                        </td>
                        <td className="py-2.5 font-bold text-emerald-700 tabular-nums">
                          {formatPriceSAR(r.commission_amount)}
                        </td>
                        <td className="py-2.5">
                          {r.status === "paid"
                            ? "مدفوعة"
                            : r.status === "approved"
                              ? "معتمدة"
                              : "معلّقة"}
                        </td>
                        <td className="py-2.5 text-ink-muted">
                          {formatArabicDate(r.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
