"use client";

import Image from "next/image";
import { useState } from "react";

export function BeforeAfterSlider({
  imageUrl,
  title,
}: {
  imageUrl: string;
  title: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-ink-primary sm:text-lg">
            معاينة تفاعلية: قبل وبعد التطبيق
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            اسحب المؤشر لمقارنة النتيجة قبل وبعد تطبيق الإضاءة والمعالجة اللونية.
          </p>
        </div>
        <span className="rounded-full bg-bg-subtle px-3 py-1 text-[11px] font-semibold text-ink-secondary tabular-nums">
          {position}%
        </span>
      </div>

      <div
        dir="ltr"
        className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-border-subtle bg-zinc-950 select-none"
      >
        {/* الصورة قبل التعديل (نسخة خام منخفضة التباين والتشبع) */}
        <Image
          src={imageUrl}
          alt={`${title} - قبل التعديل`}
          fill
          className="object-cover grayscale-[55%] contrast-75 brightness-90"
        />
        <span className="absolute top-3 left-3 z-10 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
          قبل (RAW)
        </span>

        {/* الصورة بعد التعديل */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <Image
            src={imageUrl}
            alt={`${title} - بعد التعديل`}
            fill
            className="object-cover contrast-110 saturate-125"
          />
          <span className="absolute top-3 right-3 z-10 rounded-full bg-indigo-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
            بعد (Graded)
          </span>
        </div>

        {/* خط الفاصل */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-white shadow"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -left-3.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white text-[10px] font-bold text-zinc-900 shadow-md">
            ↔
          </div>
        </div>

        <input
          type="range"
          min={5}
          max={95}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="مقارنة قبل وبعد التعديل"
          className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </section>
  );
}
