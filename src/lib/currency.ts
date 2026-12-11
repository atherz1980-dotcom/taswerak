export type SupportedCurrency = "SAR" | "AED" | "EGP" | "KWD" | "USD";

export const CURRENCY_RATES: Record<
  SupportedCurrency,
  { rate: number; label: string; symbol: string }
> = {
  SAR: { rate: 1, label: "السعودية (ر.س)", symbol: "ر.س" },
  AED: { rate: 0.98, label: "الإمارات (د.إ)", symbol: "د.إ" },
  EGP: { rate: 13.2, label: "مصر (ج.م)", symbol: "ج.م" },
  KWD: { rate: 0.082, label: "الكويت (د.ك)", symbol: "د.ك" },
  USD: { rate: 0.2666, label: "دولي ($)", symbol: "$" },
};

export function formatConvertedPrice(
  amountSar: number,
  currency: SupportedCurrency
): string {
  const meta = CURRENCY_RATES[currency];
  const converted = Math.round(amountSar * meta.rate);
  if (currency === "USD") return `$${converted.toLocaleString("en-US")}`;
  return `${converted.toLocaleString("en-US")} ${meta.symbol}`;
}
