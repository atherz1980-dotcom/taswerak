"use client";

import { useEffect } from "react";

export const AFFILIATE_STORAGE_KEY = "taswerak_affiliate_ref";
export const AFFILIATE_COOKIE_NAME = "taswerak_ref";

export function AffiliateTracker() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref")?.trim().toUpperCase();
    if (!ref || ref.length < 3 || ref.length > 32) return;

    try {
      window.localStorage.setItem(AFFILIATE_STORAGE_KEY, ref);
    } catch {
      // تجاهل قيود التخزين
    }
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${AFFILIATE_COOKIE_NAME}=${encodeURIComponent(
      ref
    )}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
  }, []);

  return null;
}
