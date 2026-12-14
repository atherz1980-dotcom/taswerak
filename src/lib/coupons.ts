export function isCouponCurrentlyValid(coupon: {
  is_active?: boolean | null;
  expires_at?: string | null;
  used_count?: number | null;
  max_uses?: number | null;
}): boolean {
  if (coupon.is_active === false) return false;
  if (coupon.expires_at) {
    const expires = new Date(coupon.expires_at).getTime();
    if (Number.isFinite(expires) && expires < Date.now()) return false;
  }
  if (
    coupon.max_uses != null &&
    Number(coupon.used_count ?? 0) >= Number(coupon.max_uses)
  ) {
    return false;
  }
  return true;
}
