import { purchaseReference } from "@/lib/wons";

import type { CheckoutRequest, PaymentProvider } from "./payment.provider";

const BASE_URL = () => process.env.WONS_BASE_URL ?? "https://merchant.wons.bt/api/v1";

/** A checkout as Wons reports it. Only what we check is listed. */
export interface WonsSession {
  id: string;
  status: string;
  paid?: boolean;
  amountMinor: number;
  currency: string;
  reference: string;
}

async function call<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  const { idempotencyKey, ...rest } = init;
  const response = await fetch(`${BASE_URL()}${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.WON_PAYMENT_KEY ?? ""}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(`Wons ${response.status}: ${body?.error ?? "error"} ${body?.message ?? ""}`.trim());
  return body as T;
}

/** Reads a checkout back from Wons. This, not the webhook's own words, is what decides whether coins are added. */
export async function getWonsSession(id: string): Promise<WonsSession> {
  const body = await call<{ session: WonsSession & { paid?: boolean }; paid?: boolean }>(`/checkout/sessions/${encodeURIComponent(id)}`);
  return { ...body.session, paid: body.session.paid ?? body.paid };
}

export const wonsProvider: PaymentProvider = {
  name: "Wons",
  async createCheckout({ businessId, coins, amountMinor, returnUrl }: CheckoutRequest) {
    const reference = purchaseReference(businessId, coins);
    // Wons only returns people to an https address, so on a local http site they stay on Wons' page after paying.
    const back = returnUrl.startsWith("https://") ? { successUrl: `${returnUrl}?paid=1`, cancelUrl: returnUrl } : {};
    const { session } = await call<{ session: { id: string; url: string } }>("/checkout/sessions", {
      method: "POST",
      idempotencyKey: reference,
      body: JSON.stringify({ amountMinor, reference, ...back }),
    });
    return { url: session.url, id: session.id };
  },
};
