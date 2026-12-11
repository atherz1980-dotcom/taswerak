import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/supabase/config";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  const allowPaths = ["/", "/courses/", "/creator/", "/verify/", "/llms.txt", "/sitemap.xml"];
  const disallowPaths = ["/dashboard/", "/api/"];

  return {
    rules: [
      {
        userAgent: [
          "*",
          "Googlebot",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Google-Extended",
        ],
        allow: allowPaths,
        disallow: disallowPaths,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
