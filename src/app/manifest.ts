import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "تصويرك | منصة المدربين وصناع المحتوى",
    short_name: "تصويرك",
    description:
      "منصة عربية متخصصة لبيع وشراء دورات التصوير الفوتوغرافي والفيديو والورش والمنتجات الرقمية.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#111113",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/images/hero-studio.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
