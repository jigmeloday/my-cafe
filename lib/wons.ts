import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** How far a webhook's own timestamp may be from our clock. A copied request is older than this. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Checks the `X-Wons-Signature-V2` header: `t=<unix seconds>,v1=<hex>`, where v1 is HMAC-SHA256 over
 * `<t>.<raw body>` keyed on the endpoint's signing secret. The header must hold exactly t and v1, once each.
 * The body must be the raw text exactly as received, never JSON that was parsed and written again.
 */
export function verifyWebhook(rawBody: string, header: string | null, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  if (!header || !secret) return false;
  const fields = new Map<string, string>();
  for (const part of header.split(",")) {
    const at = part.indexOf("=");
    const name = part.slice(0, at);
    if (at < 0 || fields.has(name) || (name !== "t" && name !== "v1")) return false;
    fields.set(name, part.slice(at + 1));
  }
  const t = fields.get("t") ?? "";
  const v1 = fields.get("v1") ?? "";
  if (!/^\d{1,12}$/.test(t) || !/^[0-9a-f]{64}$/.test(v1)) return false;
  if (Math.abs(nowSeconds - Number(t)) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  return timingSafeEqual(expected, Buffer.from(v1, "hex"));
}

const REFERENCE = /^coins\.([a-z0-9]{10,40})\.(\d{1,6})\.[0-9a-f]{12}$/;

/** The reference sent to Wons with a coin purchase. It says who is buying and how many coins, so nothing needs saving first. */
export const purchaseReference = (businessId: string, coins: number) => `coins.${businessId}.${coins}.${randomBytes(6).toString("hex")}`;

/** Reads a reference made by `purchaseReference`. Null for anything else. */
export function parsePurchaseReference(reference: string): { businessId: string; coins: number } | null {
  const match = REFERENCE.exec(reference);
  return match ? { businessId: match[1], coins: Number(match[2]) } : null;
}
