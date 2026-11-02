import { coinPriceMinor } from "@/lib/coins";
import { parsePurchaseReference, verifyWebhook } from "@/lib/wons";
import { walletService } from "@/services/wallet/wallet.service";

import { getWonsSession } from "./wons.provider";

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
  if (event.type !== "checkout.completed") return { status: 200, message: "Ignored" };
  const sessionId = event.data?.session?.id;
  if (!sessionId) return { status: 400, message: "No checkout id" };

  try {
    const session = await getWonsSession(sessionId);
    const purchase = parsePurchaseReference(session.reference);
    if (!purchase) return { status: 200, message: "Not a coin purchase" };
    if (session.paid !== true) return { status: 200, message: "Not paid" };
    if (session.currency !== "BTN" || session.amountMinor !== coinPriceMinor(purchase.coins)) {
      console.error("[wons] Paid amount doesn't match the coins:", session.id, session.amountMinor, session.currency, purchase.coins);
      return { status: 200, message: "Amount mismatch" };
    }
    await walletService.creditPurchase(purchase.businessId, purchase.coins, `wons:${session.id}`);
    return { status: 200, message: "OK" };
  } catch (error) {
    // Wons is retried later, so a failure here is answered with an error rather than lost.
    console.error("[wons] Couldn't settle a payment:", (error as Error).message);
    return { status: 500, message: "Try again" };
  }
}
