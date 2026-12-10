import Link from "next/link";
import type { PlatformSettings } from "@/types";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer({ settings }: { settings?: PlatformSettings }) {
  const siteName = settings?.site_name || "تصويرك";
  const siteTagline =
    settings?.site_tagline ||
    "منصة عربية متخصصة لتمكين المصورين وصنّاع الفيديو والمدربين من بيع الدورات المسجلة، الورش المباشرة والحضورية، الجلسات الفردية، والمنتجات الرقمية عبر متجر مستقل وهوية احترافية.";
  const supportEmail = settings?.support_email;
  const supportPhone = settings?.support_phone;

  return (
    <footer className="mt-auto border-t border-zinc-800 bg-ink-primary text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo size="md" inverted showSubtext />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              {siteTagline}
            </p>
            {(supportEmail || supportPhone) && (
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-400" dir="ltr">
                {supportEmail && <span>{supportEmail}</span>}
                {supportPhone && <span>• {supportPhone}</span>}
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-white">المنصة</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/#explore"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  استكشف الدورات والورش
                </Link>
              </li>
              <li>
                <Link
                  href="/#creators"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  أبرز المدربين
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  كيف تعمل المنصة للمدربين
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  الأسئلة الشائعة
                </Link>
              </li>
              <li>
                <Link
                  href="/demo"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  دليل المسارات والتجربة (/demo)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-white">
              متاجر المدربين والحسابات
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/creator/tariq"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  متجر طارق المنصور (تصوير بورتريه)
                </Link>
              </li>
              <li>
                <Link
                  href="/creator/sara"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  متجر سارة العتيبي (المونتاج والتلوين)
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/student"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  بوابة الطالب ومكتبة الدورات
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/creator"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  لوحة تحكم المدرب
                </Link>
              </li>
              <li>
                <Link
                  href="/register?role=creator"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  أطلق متجرك كمدرب الآن
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-zinc-400 transition-colors hover:text-white"
                >
                  تسجيل الدخول إلى حسابك
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© 2026 منصة {siteName} (Taswerak). جميع الحقوق محفوظة.</p>
          <p className="font-mono text-zinc-500">
            Photography • Videography • Color Grading • Creators
          </p>
        </div>
      </div>
    </footer>
  );
}
