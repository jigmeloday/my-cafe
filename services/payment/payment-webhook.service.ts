import { verifyWebhook } from "@/lib/wons";

import { settleWonsSession } from "./payment-settle.service";

export type WebhookOutcome = { status: 200 | 400 | 401 | 500; message: string };

/**
 * Handles one delivery from Wons. A webhook only says "go and look": the coins are added from what Wons itself
 * reports when we ask (paid, amount, currency, reference), and only when that matches what we sell.
 * A repeat of the same event is harmless: the wallet ignores a payment it already credited.
 */
export async function handleWonsWebhook(rawBody: string, signature: string | null): Promise<WebhookOutcome> {
  if (!verifyWebhook(rawBody, signature, process.env.WON_PAYMENT_WEBHOOK ?? "")) return { status: 401, message: "Bad signature" };

  let event: { type?: string; data?: { session?: { id?: string } } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { status: 400, message: "Not JSON" };
  }
  // Other events (expired checkouts, invoices, refunds) need nothing from us yet. Answer 2xx so they aren't retried.
  if (event.type !== "checkout.completed") {
    console.warn("[wons] Ignored event type:", event.type);
    return { status: 200, message: "Ignored" };
  }
  const sessionId = event.data?.session?.id;
  if (!sessionId) return { status: 400, message: "No checkout id" };

  try {
    const result = await settleWonsSession(sessionId);
    return { status: 200, message: result === "PAID" ? "OK" : result === "PENDING" ? "Not paid" : "Ignored" };
  } catch (error) {
    // Wons is retried later, so a failure here is answered with an error rather than lost.
    console.error("[wons] Couldn't settle a payment:", (error as Error).message);
    return { status: 500, message: "Try again" };
  }
}
