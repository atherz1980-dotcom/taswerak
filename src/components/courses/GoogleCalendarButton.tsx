"use client";

import { useState } from "react";
import { CalendarIcon } from "@/components/ui/Icons";

export function GoogleCalendarButton({
  title,
  description,
  startDateIso,
  location,
}: {
  title: string;
  description: string;
  startDateIso?: string | null;
  location?: string | null;
}) {
  const [fallbackStart] = useState<Date>(() => new Date(Date.now() + 86_400_000));
  const start = startDateIso ? new Date(startDateIso) : fallbackStart;
  const end = new Date(start.getTime() + 90 * 60_000); // 90 دقيقة افتراضياً

  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    details: description.slice(0, 400),
    dates: `${fmt(start)}/${fmt(end)}`,
  });
  if (location) {
    params.set("location", location);
  }

  const href = `https://calendar.google.com/calendar/render?${params.toString()}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
    >
      <CalendarIcon className="h-4 w-4 text-accent-primary" />
      <span>أضف إلى Google Calendar</span>
    </a>
  );
}
