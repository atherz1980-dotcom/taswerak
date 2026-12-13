import type {
  Category,
  CourseStatus,
  EnrollmentStatus,
  PaymentStatus,
  ProductType,
  SubscriptionInterval,
  SubscriptionStatus,
} from "@/types";

export const CATEGORY_LABELS: Record<Category, string> = {
  photography: "التصوير الفوتوغرافي",
  videography: "تصوير الفيديو",
  editing_color: "المونتاج والتلوين",
  content_creation: "صناعة المحتوى",
  lighting_studio: "الإضاءة والاستوديو",
};

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  recorded_course: "دورة مسجلة",
  live_workshop: "ورشة لايف",
  in_person_workshop: "ورشة حضورية",
  one_on_one: "استشارة فردية",
  digital_product: "منتج رقمي",
};

export const PRODUCT_TYPE_SHORT_LABELS: Record<ProductType, string> = {
  recorded_course: "مسجلة",
  live_workshop: "لايف",
  in_person_workshop: "حضورية",
  one_on_one: "جلسة فردية",
  digital_product: "منتج رقمي",
};

export type BadgeTone = "emerald" | "amber" | "zinc" | "rose" | "blue";

export interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

const COURSE_STATUS_META: Record<CourseStatus, StatusMeta> = {
  published: { label: "منشور", tone: "emerald" },
  draft: { label: "مسودة", tone: "amber" },
  archived: { label: "مؤرشف", tone: "zinc" },
};

const ENROLLMENT_STATUS_META: Record<EnrollmentStatus, StatusMeta> = {
  active: { label: "نشط", tone: "emerald" },
  paused: { label: "موقوف", tone: "rose" },
  archived: { label: "مؤرشف", tone: "zinc" },
};

const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  paid: { label: "مدفوع", tone: "emerald" },
  pending: { label: "بانتظار الدفع", tone: "amber" },
  failed: { label: "فشل الدفع", tone: "rose" },
  refunded: { label: "مسترد", tone: "zinc" },
};

const SUBSCRIPTION_STATUS_META: Record<SubscriptionStatus, StatusMeta> = {
  active: { label: "نشط", tone: "emerald" },
  past_due: { label: "متأخر السداد", tone: "rose" },
  canceled: { label: "ملغى بنهاية الفترة", tone: "amber" },
};

export function getSubscriptionStatusMeta(status: SubscriptionStatus): StatusMeta {
  return SUBSCRIPTION_STATUS_META[status];
}

export function getSubscriptionIntervalLabel(
  interval: SubscriptionInterval
): string {
  return interval === "annual" ? "سنوي" : "شهري";
}

export function calculateAnnualSavingsPercent(
  monthlyPrice: number,
  annualPrice: number
): number {
  const yearlyIfMonthly = monthlyPrice * 12;
  if (yearlyIfMonthly <= 0 || annualPrice >= yearlyIfMonthly) return 0;
  return Math.round(((yearlyIfMonthly - annualPrice) / yearlyIfMonthly) * 100);
}

export function getCategoryLabel(category: Category): string {
  return CATEGORY_LABELS[category];
}

export function getProductTypeLabel(type: ProductType): string {
  return PRODUCT_TYPE_LABELS[type];
}

export function getCourseStatusMeta(status: CourseStatus): StatusMeta {
  return COURSE_STATUS_META[status];
}

export function getEnrollmentStatusMeta(status: EnrollmentStatus): StatusMeta {
  return ENROLLMENT_STATUS_META[status];
}

export function getPaymentStatusMeta(status: PaymentStatus): StatusMeta {
  return PAYMENT_STATUS_META[status];
}

/**
 * تنسيق المبلغ بالريال السعودي مع أرقام واضحة متساوية العرض
 */
export function formatPrice(amount: number): string {
  if (amount === 0) return "مجاني";
  return formatCurrency(amount);
}

/**
 * تنسيق المبالغ المالية والضريبية بحيث يظهر الصفر كـ "0 ر.س" وليس "مجاني"
 */
export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} ر.س`;
}

/**
 * حساب الخصم (نسبة مئوية أو مبلغ ثابت) وضريبة القيمة المضافة والإجمالي النهائي
 */
export function calculatePricingBreakdown(params: {
  basePrice: number;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  discountPercent?: number;
  vatEnabled: boolean;
  vatRate: number;
}) {
  const {
    basePrice,
    discountType = "percentage",
    discountValue,
    discountPercent = 0,
    vatEnabled,
    vatRate,
  } = params;

  const effectiveValue = discountValue ?? discountPercent;
  const rawDiscount =
    effectiveValue > 0
      ? discountType === "fixed"
        ? effectiveValue
        : (basePrice * effectiveValue) / 100
      : 0;
  const discountAmount = Number(Math.min(basePrice, rawDiscount).toFixed(2));
  const subtotalAfterDiscount = Math.max(
    0,
    Number((basePrice - discountAmount).toFixed(2))
  );
  const vatAmount = vatEnabled
    ? Number((subtotalAfterDiscount * vatRate).toFixed(2))
    : 0;
  const total = Number((subtotalAfterDiscount + vatAmount).toFixed(2));

  return {
    basePrice,
    discountAmount,
    subtotalAfterDiscount,
    vatAmount,
    total,
  };
}

/**
 * تنسيق التاريخ بصيغة عربية مقروءة
 */
export function formatArabicDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export const formatPriceSAR = formatPrice;
