"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "taswerak_wishlist_v1";

export function WishlistButton({ courseId }: { courseId: string }) {
  const [saved, setSaved] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const list = JSON.parse(raw) as string[];
        if (Array.isArray(list) && list.includes(courseId)) {
          setSaved(true);
        }
      } catch {
        // تجاهل
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [courseId]);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = !saved;
    setSaved(next);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      const updated = next
        ? Array.from(new Set([...list, courseId]))
        : list.filter((id) => id !== courseId);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // تجاهل
    }
    try {
      await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
    } catch {
      // تجاهل
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={saved ? "إزالة من المفضلة" : "حفظ في المفضلة"}
      title={saved ? "محفوظ في المفضلة" : "حفظ للاحقاً"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-sm backdrop-blur-md transition-colors ${
        saved
          ? "border-rose-300 bg-rose-500 text-white"
          : "border-white/25 bg-black/55 text-white hover:bg-black/75"
      }`}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}
