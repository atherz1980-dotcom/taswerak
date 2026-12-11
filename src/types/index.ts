/**
 * أدوار المستخدمين في منصة تصويرك (Taswerak)
 */
export type UserRole = "guest" | "creator" | "student" | "admin";

/**
 * أنواع العروض والمنتجات التعليمية والرقمية
 */
export type ProductType =
  | "recorded_course"
  | "live_workshop"
  | "in_person_workshop"
  | "one_on_one"
  | "digital_product";

/**
 * التخصصات المتاحة في قطاع التصوير وصناعة المحتوى
 */
export type Category =
  | "photography"
  | "videography"
  | "editing_color"
  | "content_creation"
  | "lighting_studio";

/**
 * حالات العرض / المنتج
 */
export type CourseStatus = "draft" | "published" | "archived";

/**
 * حالات اشتراك ووصول الطالب
 */
export type EnrollmentStatus = "active" | "paused" | "archived";

/**
 * دورة الفوترة للاشتراكات
 */
export type SubscriptionInterval = "monthly" | "annual";

/**
 * حالة اشتراك الطالب في باقة المدرب
 */
export type SubscriptionStatus = "active" | "past_due" | "canceled";

/**
 * حالات الدفع والفاتورة (متوافقة مع Stripe)
 */
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

/**
 * مرفق قابل للتحميل ضمن درس أو منتج رقمي
 */
export interface LessonAttachment {
  id: string;
  title: string;
  file_type: "pdf" | "preset" | "lut" | "template" | "raw" | "zip";
  file_size: string;
  url: string;
}

/**
 * درس داخل وحدة تعليمية
 */
export interface Lesson {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  is_free_preview: boolean;
  video_url?: string;
  attachments?: LessonAttachment[];
  sort_order: number;
}

/**
 * وحدة تعليمية ضمن الدورة المسجلة
 */
export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  drip_days?: number;
  lessons: Lesson[];
}

/**
 * روابط التواصل الاجتماعي للمدرب
 */
export interface SocialLinks {
  instagram?: string;
  youtube?: string;
  x?: string;
  behance?: string;
  website?: string;
}

/**
 * عنصر في معرض أعمال المدرب المصغر
 */
export interface PortfolioItem {
  id: string;
  title: string;
  category_label: string;
  image_url: string;
  aspect: "landscape" | "portrait" | "square";
}

/**
 * حساب المدرب / صانع المحتوى (متوافق مع profiles + creator_settings في Supabase)
 */
export interface Instructor {
  id: string;
  username: string;
  full_name: string;
  title: string;
  specialty: Category;
  specialty_label: string;
  bio: string;
  city: string;
  phone?: string;
  avatar_url: string;
  cover_url: string;
  verified: boolean;
  students_count: number;
  rating: number;
  reviews_count: number;
  social_links: SocialLinks;
  portfolio: PortfolioItem[];
  vat_enabled: boolean;
  vat_rate: number; // مثال: 0.15 لضريبة 15%
  tax_number?: string;
  business_name?: string;
  stripe_connected: boolean;
  stripe_account_id?: string;
  stripe_mode?: "test" | "live";
  meta_pixel_id?: string;
  created_at: string;
}

/**
 * حساب الطالب (متوافق مع profiles في Supabase)
 */
export interface Student {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  city?: string;
  phone?: string;
  bio?: string;
  interests: Category[];
  billing_name?: string;
  billing_address?: string;
  billing_tax_number?: string;
  created_at: string;
}

/**
 * العرض التعليمي أو المنتج الرقمي (دورة / ورشة / جلسة / منتج)
 */
export interface Course {
  id: string;
  slug: string;
  creator_id: string;
  title: string;
  subtitle: string;
  description: string;
  product_type: ProductType;
  category: Category;
  level: "مبتدئ" | "متوسط" | "متقدم" | "جميع المستويات";
  status: CourseStatus;
  price: number;
  compare_at_price?: number;
  currency: "SAR";
  vat_included: boolean;
  cover_image: string;
  promo_video_url?: string;
  promo_video_duration?: string;
  duration_label: string;
  lessons_count: number;
  students_count: number;
  rating: number;
  reviews_count: number;
  outcomes: string[];
  requirements: string[];
  includes: string[];
  modules: CourseModule[];
  // حقول الورش المباشرة والحضورية والجلسات الفردية
  workshop_date?: string;
  workshop_time?: string;
  workshop_location?: string;
  meeting_platform?: string;
  seats_total?: number;
  seats_remaining?: number;
  // حقول المنتجات الرقمية (Presets / LUTs / Templates)
  digital_files?: LessonAttachment[];
  compatible_software?: string[];
  featured?: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * سجل اشتراك ووصول الطالب
 */
export interface Enrollment {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  course_id: string;
  creator_id: string;
  status: EnrollmentStatus;
  payment_status: PaymentStatus;
  paid_amount: number;
  progress_percent: number;
  completed_lesson_ids: string[];
  last_lesson_id?: string;
  last_position_seconds?: number;
  enrolled_at: string;
}

/**
 * كود خصم خاص بالمدرب
 */
export interface Coupon {
  id: string;
  creator_id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  used_count: number;
  max_uses?: number;
  is_active: boolean;
  expires_at?: string;
}

/**
 * الفاتورة الضريبية (جاهزة للتكامل مع Stripe Webhooks)
 */
export interface Invoice {
  id: string;
  invoice_number: string;
  order_id: string;
  course_id: string;
  course_title: string;
  creator_id: string;
  student_id: string;
  buyer_name: string;
  buyer_tax_number?: string;
  buyer_address?: string;
  seller_business_name: string;
  seller_tax_number?: string;
  coupon_code?: string;
  invoice_type?: "one_time" | "subscription";
  subscription_id?: string;
  subtotal: number;
  discount_amount: number;
  vat_rate: number;
  vat_amount: number;
  total_amount: number;
  currency: "SAR";
  payment_provider: "stripe";
  stripe_session_id?: string;
  payment_status: PaymentStatus;
  issued_at: string;
}

/**
 * باقة العضوية الشهرية والسنوية الخاصة بالمدرب
 */
export interface CreatorMembershipPlan {
  id: string;
  creator_id: string;
  is_enabled: boolean;
  name: string;
  description: string;
  features: string[];
  monthly_price: number;
  annual_price: number;
  currency: "SAR";
  include_all_courses: boolean;
  included_course_ids: string[];
  updated_at: string;
}

/**
 * اشتراك الطالب في باقة عضوية مدرب
 */
export interface StudentSubscription {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  plan_id: string;
  creator_id: string;
  interval: SubscriptionInterval;
  status: SubscriptionStatus;
  price_paid: number;
  auto_renew: boolean;
  currentPeriodEnd: string;
  started_at: string;
  stripe_subscription_id?: string;
}

/**
 * سؤال شائع في الصفحة الرئيسية
 */
export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  audience: "all" | "creator" | "student";
}

/**
 * إعدادات المنصة العامة (تُدار من لوحة الأدمن وتنعكس على الموقع الحي)
 */
export interface PlatformSettings {
  id: number;
  site_name: string;
  site_tagline: string;
  support_email: string;
  support_phone: string;
  platform_commission_rate: number;
  stripe_enabled: boolean;
  stripe_mode: "test" | "live";
  stripe_publishable_key?: string | null;
  allow_creator_signup: boolean;
  maintenance_mode: boolean;
  updated_at?: string;
}

/**
 * سجل تحويل مستحقات المدرب من الأدمن
 */
export interface CreatorPayout {
  id: string;
  creator_id: string;
  amount: number;
  status: "pending" | "paid";
  reference_note?: string | null;
  paid_at: string;
}

export interface CourseReview {
  id: string;
  course_id: string;
  student_id: string;
  student_name: string;
  rating: number;
  comment: string;
  is_verified: boolean;
  created_at: string;
}

export interface CertificateRecord {
  id: string;
  certificate_code: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  creator_name: string;
  issued_at: string;
}
