"use client";

import { useRef, useState } from "react";

export function StorageUploadButton({
  bucket,
  accept,
  label = "رفع ملف من جهازك",
  onUploaded,
}: {
  bucket: "course-covers" | "lesson-videos" | "digital-products";
  accept?: string;
  label?: string;
  onUploaded: (url: string, fileName: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", bucket);

      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok: boolean;
        url?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setError(data.error ?? "فشل رفع الملف.");
        return;
      }
      onUploaded(data.url, data.fileName ?? file.name);
    } catch {
      setError("تعذر الاتصال بخدمة الرفع.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex h-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs font-semibold text-ink-primary hover:bg-bg-subtle disabled:opacity-50"
      >
        {uploading ? "جاري الرفع..." : label}
      </button>
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </div>
  );
}
