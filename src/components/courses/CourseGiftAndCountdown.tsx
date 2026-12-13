"use client";

import { useEffect, useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { CheckCircleIcon, ClockIcon, SparklesIcon } from "@/components/ui/Icons";

export function FlashSaleCountdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState<string>("");

  useEffect(() => {
    const target = new Date(endsAt).getTime();
    if (!Number.isFinite(target)) return;

    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemaining("");
        return;
      }
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setRemaining(`${d}ي ${h}س ${m}د ${s}ث`);
    };

    const initTimer = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [endsAt]);

  if (!remaining) return null;

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <ClockIcon className="h-4 w-4 text-amber-600" />
        <span>ينتهي العرض الخاص خلال:</span>
      </span>
      <span className="font-mono font-bold tabular-nums">{remaining}</span>
    </div>
  );
}

export function CourseGiftModalButton({
  courseId,
  courseTitle,
}: {
  courseId: string;
  courseTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"send" | "redeem">("send");
  const [buyerName, setBuyerName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [redeemCode, setRedeemCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  async function handleSendGift(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResultMsg(null);
    try {
      const res = await fetch("/api/gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          buyerName,
          recipientName,
          recipientEmail,
          giftMessage,
        }),
      });
      const data = await res.json();
      if (data.ok && data.gift?.gift_code) {
        setCreatedCode(data.gift.gift_code);
        setResultMsg(
          data.requiresPaymentApproval
            ? "تم إنشاء كود الهدية وإصدار فاتورة معلّقة. يمكن للمستلم تفعيل الكود فور اعتماد السداد."
            : "تم إنشاء كود الهدية بنجاح! شاركه مع صديقك."
        );
      } else {
        setResultMsg(data.error ?? "تعذر إنشاء الهدية.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeemGift(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResultMsg(null);
    try {
      const res = await fetch("/api/gifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ giftCode: redeemCode }),
      });
      const data = await res.json();
      setResultMsg(data.message ?? data.error ?? "تمت العملية.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setResultMsg(null);
          setCreatedCode(null);
        }}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
      >
        <SparklesIcon className="h-4 w-4 text-amber-500" />
        <span>أهدِ هذه الدورة لصديق أو فعّل كود هدية</span>
      </button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`إهداء وتفعيل: ${courseTitle}`}
      >
        <div className="flex gap-2 rounded-xl bg-bg-subtle p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("send");
              setResultMsg(null);
            }}
            className={`flex-1 rounded-lg py-2 ${
              mode === "send"
                ? "bg-bg-surface text-ink-primary shadow-sm"
                : "text-ink-muted"
            }`}
          >
            إهداء لصديق
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("redeem");
              setResultMsg(null);
            }}
            className={`flex-1 rounded-lg py-2 ${
              mode === "redeem"
                ? "bg-bg-surface text-ink-primary shadow-sm"
                : "text-ink-muted"
            }`}
          >
            لدي كود هدية
          </button>
        </div>

        {mode === "send" ? (
          <form onSubmit={handleSendGift} className="mt-4 space-y-3">
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="اسمك (المرسل)"
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
            />
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="اسم المستلم *"
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
            />
            <input
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="البريد الإلكتروني للمستلم *"
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
            />
            <textarea
              rows={2}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="رسالة إهداء قصيرة (اختياري)"
              className="w-full rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-ink-primary text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {loading ? "جاري تجهيز الهدية..." : "إنشاء كود الإهداء"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRedeemGift} className="mt-4 space-y-3">
            <input
              type="text"
              required
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
              placeholder="أدخل كود الهدية (مثال: GIFT-ABCD1234)"
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "جاري التفعيل..." : "تفعيل الهدية وفتح الدورة"}
            </button>
          </form>
        )}

        {createdCode && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
            <p className="text-[11px] text-emerald-800">كود الهدية الجاهز:</p>
            <p className="mt-1 font-mono text-base font-bold text-emerald-950">
              {createdCode}
            </p>
          </div>
        )}

        {resultMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-bg-subtle px-3 py-2 text-xs text-ink-primary">
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
            <span>{resultMsg}</span>
          </div>
        )}
      </ModalDialog>
    </>
  );
}
