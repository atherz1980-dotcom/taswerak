import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { isCouponCurrentlyValid } from "./coupons.ts";
import { sessionCookieOptions } from "./session-cookie.ts";
import { verifyStripeWebhookSignature } from "./stripe-signature.ts";

test("session cookies are httpOnly", () => {
  const options = sessionCookieOptions(true, 60);
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, "lax");
});

test("expired coupons are rejected", () => {
  assert.equal(
    isCouponCurrentlyValid({
      is_active: true,
      expires_at: "2000-01-01T00:00:00.000Z",
    }),
    false
  );
  assert.equal(
    isCouponCurrentlyValid({
      is_active: true,
      expires_at: "2999-01-01T00:00:00.000Z",
      used_count: 1,
      max_uses: 2,
    }),
    true
  );
});

test("stripe signatures expire outside five minutes", () => {
  const secret = "whsec_test";
  const payload = '{"id":"evt_1"}';
  const now = 1_700_000_000;
  const stamp = (seconds: number) => {
    const signed = crypto
      .createHmac("sha256", secret)
      .update(`${seconds}.${payload}`, "utf8")
      .digest("hex");
    return `t=${seconds},v1=${signed}`;
  };

  assert.equal(
    verifyStripeWebhookSignature({
      payload,
      signatureHeader: stamp(now),
      webhookSecret: secret,
      nowSeconds: now,
    }),
    true
  );
  assert.equal(
    verifyStripeWebhookSignature({
      payload,
      signatureHeader: stamp(now - 301),
      webhookSecret: secret,
      nowSeconds: now,
    }),
    false
  );
});
