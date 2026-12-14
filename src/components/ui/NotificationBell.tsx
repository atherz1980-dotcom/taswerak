"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/ui/Icons";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link?: string | null;
  type: string;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok) {
          setItems(res.notifications ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = items.filter((i) => !i.is_read).length;

  async function markAllRead() {
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => {});
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="الإشعارات"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-ink-primary transition-colors hover:bg-bg-subtle"
      >
        <svg
          className="h-4.5 w-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unreadCount > 0 && (
          <span
            aria-live="polite"
            className="absolute -top-1 -left-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-12 z-50 w-80 rounded-2xl border border-border-subtle bg-bg-surface p-3 shadow-xl">
          <div className="flex items-center justify-between border-b border-border-subtle pb-2">
            <span className="text-xs font-bold text-ink-primary">
              الإشعارات
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-primary hover:underline"
              >
                <CheckIcon className="h-3 w-3" />
                <span>تحديد الكل كمقروء</span>
              </button>
            )}
          </div>

          <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                لا توجد إشعارات حالياً.
              </p>
            ) : (
              items.map((item) => (
                <Link
                  key={item.id}
                  href={item.link || "/dashboard/student"}
                  onClick={() => setOpen(false)}
                  className={`block rounded-xl p-2.5 transition-colors hover:bg-bg-subtle ${
                    item.is_read ? "opacity-75" : "bg-accent-primary/5"
                  }`}
                >
                  <p className="text-xs font-semibold text-ink-primary">
                    {item.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-secondary">
                    {item.body}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
