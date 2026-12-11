import { NextResponse } from "next/server";
import { fetchInstructors, fetchPublishedCourses } from "@/lib/data-service";
import { getAppUrl } from "@/lib/supabase/config";

export async function GET() {
  const baseUrl = getAppUrl();
  const [courses, instructors] = await Promise.all([
    fetchPublishedCourses(),
    fetchInstructors(),
  ]);

  const lines: string[] = [
    "# تصويرك (Taswerak)",
    "",
    "> منصة عربية متخصصة للمصوّرين وصنّاع المحتوى والمونتيرين: دورات مسجلة، ورش مباشرة وحضورية، جلسات استشارة 1-on-1، حزم Presets وLUTs، وعضويات مدربين.",
    "",
    `- Website: ${baseUrl}`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    `- Language: Arabic (RTL)`,
    "",
    "## Core Sections",
    `- [الصفحة الرئيسية والكتالوج](${baseUrl}/)`,
    `- [تسجيل مدرب جديد](${baseUrl}/register?role=creator)`,
    `- [تسجيل طالب جديد](${baseUrl}/register?role=student)`,
    "",
  ];

  if (courses.length > 0) {
    lines.push("## Published Courses & Products");
    for (const c of courses.slice(0, 30)) {
      lines.push(
        `- [${c.title}](${baseUrl}/courses/${encodeURIComponent(c.slug)}): ${c.subtitle || c.description.slice(0, 120)} (${c.price} SAR)`
      );
    }
    lines.push("");
  }

  if (instructors.length > 0) {
    lines.push("## Featured Creators");
    for (const inst of instructors.slice(0, 30)) {
      if (!inst.username) continue;
      lines.push(
        `- [${inst.full_name}](${baseUrl}/creator/${encodeURIComponent(inst.username)}): ${inst.title || inst.specialty_label}`
      );
    }
    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
