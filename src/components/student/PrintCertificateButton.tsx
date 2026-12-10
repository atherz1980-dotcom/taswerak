"use client";

export function PrintCertificateButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
    >
      طباعة / حفظ الشهادة PDF
    </button>
  );
}
