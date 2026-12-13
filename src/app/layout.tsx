import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import { AffiliateTracker } from "@/components/AffiliateTracker";
import { MetaPixelScript } from "@/components/analytics/MetaPixelScript";
import { getPublicIntegrationsStatus } from "@/lib/integrations";
import { getAppUrl } from "@/lib/supabase/config";
import "./globals.css";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-code",
  display: "swap",
  preload: false,
});

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "تصويرك | منصة المدربين وصناع المحتوى في التصوير والفيديو",
    template: "%s | تصويرك",
  },
  description:
    "منصة عربية متخصصة لبيع وشراء الدورات المسجلة، الورش المباشرة والحضورية، الجلسات الفردية، والمنتجات الرقمية في التصوير الفوتوغرافي والفيديو والمونتاج والتلوين.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "ar_SA",
    url: appUrl,
    siteName: "تصويرك | Taswerak",
    title: "تصويرك | منصة المدربين وصناع المحتوى في التصوير والفيديو",
    description:
      "أطلق متجرك التعليمي المستقل وبِع دوراتك المسجلة، ورشك الحضورية والمباشرة، وحزم Presets وLUTs على منصة تصويرك.",
    images: [
      {
        url: "/images/hero-studio.svg",
        width: 1200,
        height: 630,
        alt: "منصة تصويرك للدورات والورش ومتاجر المصوّرين",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "تصويرك | منصة المدربين وصناع المحتوى",
    description:
      "دورات تصوير، صناعة أفلام، إضاءة سينمائية، وتلوين فيديو على منصة تصويرك.",
    images: ["/images/hero-studio.svg"],
  },
};

async function DynamicAnalyticsLoader() {
  const status = await getPublicIntegrationsStatus();
  return <MetaPixelScript pixelId={status.metaPixelId} />;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexArabic.variable} ${ibmPlexMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-bg-canvas text-ink-primary font-sans antialiased selection:bg-ink-primary selection:text-white">
        <AffiliateTracker />
        <Suspense fallback={null}>
          <DynamicAnalyticsLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
