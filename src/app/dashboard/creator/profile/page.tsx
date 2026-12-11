"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Category } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { CATEGORY_LABELS } from "@/lib/format";
import { updateUserAuthEmail } from "@/lib/supabase/client";
import { ExternalLinkIcon } from "@/components/ui/Icons";

export default function CreatorProfileSettingsPage() {
  const { activeCreator, updateCreatorProfile } = useCreatorDashboard();

  return (
    <CreatorProfileForm
      key={activeCreator.id}
      initial={activeCreator}
      onSave={(patch) => updateCreatorProfile(patch)}
    />
  );
}

function CreatorProfileForm({
  initial,
  onSave,
}: {
  initial: ReturnType<typeof useCreatorDashboard>["activeCreator"];
  onSave: ReturnType<typeof useCreatorDashboard>["updateCreatorProfile"];
}) {
  const [fullName, setFullName] = useState(initial.full_name);
  const [username, setUsername] = useState(initial.username);
  const [title, setTitle] = useState(initial.title);
  const [specialty, setSpecialty] = useState<Category>(initial.specialty);
  const [city, setCity] = useState(initial.city);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [email, setEmail] = useState("");
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const [metaPixelId, setMetaPixelId] = useState(initial.meta_pixel_id ?? "");
  const [bio, setBio] = useState(initial.bio);
  const [instagram, setInstagram] = useState(
    initial.social_links.instagram ?? ""
  );
  const [youtube, setYoutube] = useState(initial.social_links.youtube ?? "");
  const [behance, setBehance] = useState(initial.social_links.behance ?? "");
  const [xLink, setXLink] = useState(initial.social_links.x ?? "");
  const [website, setWebsite] = useState(initial.social_links.website ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanUsername = username
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
      .trim();

    if (email.trim()) {
      const res = await updateUserAuthEmail(email.trim());
      setEmailNotice(
        res.ok
          ? "تم إرسال رابط تأكيد البريد الجديد إلى بريدك."
          : res.error ?? "تعذر تحديث البريد الإلكتروني."
      );
    }

    onSave({
      full_name: fullName.trim() || initial.full_name,
      username: cleanUsername || initial.username,
      title: title.trim(),
      specialty,
      specialty_label: CATEGORY_LABELS[specialty],
      city: city.trim(),
      phone: phone.trim() || undefined,
      meta_pixel_id: metaPixelId.trim() || undefined,
      bio: bio.trim(),
      social_links: {
        instagram: instagram.trim() || undefined,
        youtube: youtube.trim() || undefined,
        behance: behance.trim() || undefined,
        x: xLink.trim() || undefined,
        website: website.trim() || undefined,
      },
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            ملف المدرب وإعدادات المتجر العام
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            حدّث بيانات هويتك التي تظهر للزوار والطلاب في صفحتك العامة.
          </p>
        </div>

        <Link
          href={`/creator/${initial.username}`}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
        >
          <span>معاينة المتجر العام</span>
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        {/* معاينة الهوية */}
        <div className="flex items-center gap-4 border-b border-border-subtle pb-5">
          <Image
            src={initial.avatar_url}
            alt={initial.full_name}
            width={64}
            height={64}
            className="h-16 w-16 rounded-2xl border border-border-subtle object-cover"
          />
          <div>
            <p className="text-base font-bold text-ink-primary">{fullName}</p>
            <p className="font-mono text-xs text-ink-muted" dir="ltr">
              taswerak.com/creator/{username || initial.username}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prof-name"
              className="block text-sm font-medium text-ink-primary"
            >
              الاسم الظاهر في المتجر
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="prof-username"
              className="block text-sm font-medium text-ink-primary"
            >
              اسم المستخدم (رابط المتجر)
            </label>
            <input
              id="prof-username"
              type="text"
              dir="ltr"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="prof-title"
              className="block text-sm font-medium text-ink-primary"
            >
              المسمى المهني
            </label>
            <input
              id="prof-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="prof-specialty"
              className="block text-sm font-medium text-ink-primary"
            >
              التخصص الرئيسي
            </label>
            <select
              id="prof-specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value as Category)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-city"
              className="block text-sm font-medium text-ink-primary"
            >
              المدينة
            </label>
            <input
              id="prof-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="prof-phone"
              className="block text-sm font-medium text-ink-primary"
            >
              رقم الجوال
            </label>
            <input
              id="prof-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+966 50 000 0000"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="prof-email"
              className="block text-sm font-medium text-ink-primary"
            >
              تغيير البريد الإلكتروني (اختياري)
            </label>
            <input
              id="prof-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="new-email@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
            {emailNotice && (
              <p className="mt-1 text-[11px] text-indigo-700">{emailNotice}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="prof-pixel"
              className="block text-sm font-medium text-ink-primary"
            >
              معرّف Meta Pixel (اختياري)
            </label>
            <input
              id="prof-pixel"
              type="text"
              dir="ltr"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
              placeholder="123456789012345"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="prof-bio"
              className="block text-sm font-medium text-ink-primary"
            >
              النبذة التعريفية
            </label>
            <textarea
              id="prof-bio"
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
            />
          </div>
        </div>

        <div className="border-t border-border-subtle pt-5">
          <h2 className="text-sm font-bold text-ink-primary">
            روابط حسابات التواصل والأعمال
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="soc-ig"
                className="block text-xs font-medium text-ink-secondary"
              >
                Instagram
              </label>
              <input
                id="soc-ig"
                type="url"
                dir="ltr"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="soc-yt"
                className="block text-xs font-medium text-ink-secondary"
              >
                YouTube
              </label>
              <input
                id="soc-yt"
                type="url"
                dir="ltr"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://youtube.com/..."
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="soc-be"
                className="block text-xs font-medium text-ink-secondary"
              >
                Behance
              </label>
              <input
                id="soc-be"
                type="url"
                dir="ltr"
                value={behance}
                onChange={(e) => setBehance(e.target.value)}
                placeholder="https://behance.net/..."
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="soc-x"
                className="block text-xs font-medium text-ink-secondary"
              >
                X (Twitter)
              </label>
              <input
                id="soc-x"
                type="url"
                dir="ltr"
                value={xLink}
                onChange={(e) => setXLink(e.target.value)}
                placeholder="https://x.com/..."
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="soc-web"
                className="block text-xs font-medium text-ink-secondary"
              >
                الموقع الشخصي
              </label>
              <input
                id="soc-web"
                type="url"
                dir="ltr"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <button
            type="submit"
            className="h-11 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            حفظ ملف المدرب
          </button>
        </div>
      </form>
    </div>
  );
}
