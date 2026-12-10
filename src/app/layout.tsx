import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import { AffiliateTracker } from "@/components/AffiliateTracker";
import "./globals.css";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-code",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "تصويرك | منصة المدربين وصناع المحتوى في التصوير والفيديو",
    template: "%s | تصويرك",
  },
  description:
    "منصة عربية متخصصة لبيع وشراء الدورات المسجلة، الورش المباشرة والحضورية، الجلسات الفردية، والمنتجات الرقمية في التصوير الفوتوغرافي والفيديو والمونتاج والتلوين.",
};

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
        {children}
      </body>
    </html>
  );
}
