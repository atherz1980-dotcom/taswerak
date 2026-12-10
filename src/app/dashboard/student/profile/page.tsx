"use client";

import Image from "next/image";
import { useState } from "react";
import type { Category, Student } from "@/types";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { CATEGORY_LABELS } from "@/lib/format";
import { updateUserAuthEmail } from "@/lib/supabase/client";

const AVATAR_OPTIONS = [
  { url: "/images/avatar-1.svg", label: "رمزية 1" },
  { url: "/images/avatar-2.svg", label: "رمزية 2" },
  { url: "/images/avatar-3.svg", label: "رمزية 3" },
  { url: "/images/avatar-4.svg", label: "رمزية 4" },
];

export default function StudentProfilePage() {
  const { activeStudent, updateStudentProfile } = useStudentDashboard();

  return (
    <StudentProfileForm
      key={activeStudent.id}
      initial={activeStudent}
      onSave={(patch) => updateStudentProfile(patch)}
    />
  );
}

function StudentProfileForm({
  initial,
  onSave,
}: {
  initial: Student;
  onSave: (patch: Partial<Student>) => void;
}) {
  const [fullName, setFullName] = useState(initial.full_name);
  const [email, setEmail] = useState(initial.email);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState(
    initial.avatar_url || "/images/avatar-1.svg"
  );
  const [city, setCity] = useState(initial.city ?? "");
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [bio, setBio] = useState(initial.bio ?? "");
  const [interests, setInterests] = useState<Category[]>(initial.interests);
  const [billingName, setBillingName] = useState(
    initial.billing_name ?? initial.full_name
  );
  const [billingAddress, setBillingAddress] = useState(
    initial.billing_address ?? ""
  );
  const [billingTaxNumber, setBillingTaxNumber] = useState(
    initial.billing_tax_number ?? ""
  );

  function toggleInterest(cat: Category) {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      email.trim() &&
      email.trim().toLowerCase() !== initial.email.toLowerCase()
    ) {
      const res = await updateUserAuthEmail(email.trim());
      setEmailNotice(
        res.ok
          ? "تم إرسال رابط تأكيد البريد الجديد إلى بريدك."
          : res.error ?? "تعذر تحديث البريد الإلكتروني."
      );
    }

    onSave({
      full_name: fullName.trim() || initial.full_name,
      avatar_url: avatarUrl,
      city: city.trim() || undefined,
      phone: phone.trim() || undefined,
      bio: bio.trim() || undefined,
      interests,
      billing_name: billingName.trim() || undefined,
      billing_address: billingAddress.trim() || undefined,
      billing_tax_number: billingTaxNumber.trim() || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">
          بروفايل الطالب وبيانات الفوترة
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          عدّل معلوماتك الشخصية، اهتماماتك في التصوير والمحتوى، وبيانات
          الفاتورة الضريبية.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        {/* الصورة الرمزية */}
        <div className="border-b border-border-subtle pb-5">
          <p className="text-sm font-bold text-ink-primary">الصورة الرمزية</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Image
              src={avatarUrl}
              alt={fullName}
              width={64}
              height={64}
              className="h-16 w-16 rounded-2xl border border-border-subtle object-cover"
            />
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((opt) => {
                const selected = avatarUrl === opt.url;
                return (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setAvatarUrl(opt.url)}
                    className={`overflow-hidden rounded-xl border p-1 transition-all ${
                      selected
                        ? "border-ink-primary ring-2 ring-ink-primary/25"
                        : "border-border-subtle opacity-75 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={opt.url}
                      alt={opt.label}
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* البيانات الأساسية */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="stu-name"
              className="block text-sm font-medium text-ink-primary"
            >
              الاسم الكامل
            </label>
            <input
              id="stu-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="stu-email"
              className="block text-sm font-medium text-ink-primary"
            >
              البريد الإلكتروني
            </label>
            <input
              id="stu-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs text-ink-primary"
            />
            {emailNotice && (
              <p className="mt-1 text-[11px] text-indigo-700">{emailNotice}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="stu-city"
              className="block text-sm font-medium text-ink-primary"
            >
              المدينة
            </label>
            <input
              id="stu-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="الرياض"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="stu-phone"
              className="block text-sm font-medium text-ink-primary"
            >
              رقم الجوال
            </label>
            <input
              id="stu-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+966 50 000 0000"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="stu-bio"
              className="block text-sm font-medium text-ink-primary"
            >
              نبذة عني واهتماماتي الإبداعية
            </label>
            <textarea
              id="stu-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
            />
          </div>
        </div>

        {/* الاهتمامات */}
        <fieldset className="border-t border-border-subtle pt-5">
          <legend className="text-sm font-bold text-ink-primary">
            مجالات الاهتمام
          </legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {(Object.entries(CATEGORY_LABELS) as [Category, string][]).map(
              ([cat, label]) => {
                const checked = interests.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                      checked
                        ? "border-ink-primary bg-ink-primary text-white"
                        : "border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleInterest(cat)}
                      className="sr-only"
                    />
                    <span>{label}</span>
                  </label>
                );
              }
            )}
          </div>
        </fieldset>

        {/* بيانات الفوترة */}
        <div className="border-t border-border-subtle pt-5">
          <h2 className="text-sm font-bold text-ink-primary">
            بيانات الفوترة (تظهر في الفواتير الصادرة)
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="bill-name"
                className="block text-xs font-medium text-ink-secondary"
              >
                الاسم في الفاتورة / اسم الجهة
              </label>
              <input
                id="bill-name"
                type="text"
                value={billingName}
                onChange={(e) => setBillingName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="bill-tax"
                className="block text-xs font-medium text-ink-secondary"
              >
                الرقم الضريبي للمشتري (اختياري)
              </label>
              <input
                id="bill-tax"
                type="text"
                dir="ltr"
                value={billingTaxNumber}
                onChange={(e) => setBillingTaxNumber(e.target.value)}
                placeholder="310000000000003"
                className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="bill-addr"
                className="block text-xs font-medium text-ink-secondary"
              >
                عنوان الفوترة
              </label>
              <textarea
                id="bill-addr"
                rows={2}
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                placeholder="المدينة، الحي، الدولة"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <button
            type="submit"
            className="h-11 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            حفظ تغييرات البروفايل
          </button>
        </div>
      </form>
    </div>
  );
}
