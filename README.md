# منصة تصويرك (Taswerak)

منصة SaaS عربية متخصصة لقطاع **التصوير الفوتوغرافي، تصوير الفيديو، المونتاج والتلوين، وصناعة المحتوى**، تتيح للمدربين وصنّاع المحتوى إطلاق متجرهم المستقل وبيع الدورات المسجلة، الورش المباشرة والحضورية، الاستشارات الفردية، المنتجات الرقمية (`Presets` و `LUTs`)، بالإضافة إلى باقات العضوية الشهرية والسنوية.

---

## المزايا والوحدات المنفذة

- **الواجهات العامة والاكتشاف:**
  - الصفحة الرئيسية (`/`) مع بحث وفلترة فورية حسب التخصص ونوع العرض، قسم آلية عمل المنصة، أبرز المدربين، والأسئلة الشائعة.
  - صفحة المتجر العام للمدرب (`/creator/[username]`) مع معرض الأعمال وبطاقة باقة العضوية الشاملة (شهري / سنوي) وعروض المدرب.
  - صفحة تفاصيل العرض (`/courses/[slug]`) مع المنهج، معاينة الدروس المجانية، تطبيق أكواد الخصم، حساب الضريبة، واختيار الشراء المنفرد أو العضوية.
  - صفحات المصادقة الموحدة (`/login`، `/register` باختيار دور مدرب أو طالب، `/forgot-password`).
- **لوحة تحكم المدرب (`/dashboard/creator`):**
  - نظرة عامة بمؤشرات الإيرادات والطلاب النشطين والعروض.
  - إدارة الدورات والورش والمنتجات الرقمية (CRUD كامل + أرشفة + استعادة) وإدارة الوحدات والدروس وإعادة ترتيبها.
  - إدارة باقة العضوية الشهرية والسنوية (`/dashboard/creator/subscriptions`) مع حساب التوفير السنوي تلقائياً وقائمة المشتركين.
  - إدارة وصول الطلاب (`/dashboard/creator/students`) بين `نشط` و`موقوف` و`مؤرشف`.
  - الإدارة المالية (`/dashboard/creator/billing`): أكواد الخصم، محاكاة/ربط Stripe، إعدادات ضريبة القيمة المضافة (`VAT`)، ومعاينة وطباعة الفواتير الضريبية.
- **بوابة الطالب ومشغل الدروس (`/dashboard/student`):**
  - مكتبة الدورات والمنتجات الرقمية مع فتح الدورات المشمولة في العضويات النشطة تلقائياً وحماية المحتوى عند إيقاف أو أرشفة الوصول.
  - مشغل دروس تفاعلي (`/dashboard/student/courses/[courseId]/learn`) مع تتبع الإنجاز، تحميل المرفقات، وملاحظات الدرس المحفوظة.
  - إدارة الاشتراكات الشهرية والسنوية (`/dashboard/student/subscriptions`)، جدول الورش (`/dashboard/student/workshops`)، سجل الفواتير الضريبية (`/dashboard/student/invoices`)، وبروفايل الطالب (`/dashboard/student/profile`).
- **دليل الروابط التجريبية (`/demo`):** صفحة مركزية لاختبار جميع المسارات والسيناريوهات بنقرة واحدة.

---

## التشغيل المحلي

المتطلبات: Node.js 20+

```bash
npm install
npm run dev
```

ثم افتح المتصفح على [http://localhost:3000](http://localhost:3000) (أو [http://localhost:3000/demo](http://localhost:3000/demo) لاستعراض فهرس المسارات).

أوامر التحقق من الجودة والبناء:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

> **ملاحظة:** تعمل المنصة تلقائياً بوضع البيانات التجريبية (`localStorage` + `mockData`) دون الحاجة لإعداد مفاتيح خارجية، وتنتقل تلقائياً للعمل مع Supabase وStripe عند توفر متغيرات البيئة.

---

## ربط Supabase و Stripe للإنتاج

1. انسخ ملف الأمثلة إلى `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. أنشئ مشروعاً في **Supabase** ونفّذ ملفي الهجرة بالترتيب داخل **SQL Editor**:
   - [`supabase/migrations/001_init_taswerak.sql`](supabase/migrations/001_init_taswerak.sql) (الجداول الأساسية، سياسات الأمان RLS، وحاويات Storage).
   - [`supabase/migrations/002_subscriptions.sql`](supabase/migrations/002_subscriptions.sql) (جداول `membership_plans` و`student_subscriptions` وسياسات الوصول للمشتركين).
3. أضف مفاتيح Supabase في `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. أضف مفاتيح **Stripe** في `.env.local`:
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
5. وجّه **Stripe Webhook** إلى نقطة النهاية `/api/webhooks/stripe` للأحداث:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `customer.subscription.created` / `updated` / `deleted`
   - `invoice.paid`
   - `charge.refunded`

---

## المراجع المعمارية
- [وثيقة متطلبات المنتج (prd.md)](prd.md)
- [وثيقة الهوية البصرية ونظام التصميم (design.md)](design.md)
