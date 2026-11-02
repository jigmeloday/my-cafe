import { coinPriceMinor } from "@/lib/coins";
import { parsePurchaseReference } from "@/lib/wons";
import { businessRepository } from "@/server/repositories/business.repository";
import { coinPurchaseRepository } from "@/server/repositories/coin-purchase.repository";
import { walletService } from "@/services/wallet/wallet.service";

import { getWonsSession } from "./wons.provider";

export type SettleResult = "PAID" | "PENDING" | "FAILED" | "IGNORED";

/** Wons checkout states that can never turn into a payment. */
const DEAD_STATUSES = new Set(["expired", "canceled", "cancelled", "failed"]);

/**
 * Asks Wons about one checkout and, when it really is paid for the coins we sell, adds the coins.
 * The webhook and the wallet page's status check both come here, so they can never disagree.
 * Safe to run any number of times for the same checkout: the wallet credits a payment once.
 */
export async function settleWonsSession(sessionId: string): Promise<SettleResult> {
  const session = await getWonsSession(sessionId);
  const purchase = parsePurchaseReference(session.reference);
  if (!purchase) {
    console.warn("[wons] Not a coin purchase, reference:", session.reference);
    return "IGNORED";
  }
  if (session.paid !== true) {
    if (DEAD_STATUSES.has(String(session.status).toLowerCase())) {
      await coinPurchaseRepository.settle(session.id, "FAILED");
      return "FAILED";
    }
    console.warn("[wons] Not paid yet:", session.id, "status:", session.status, "paid:", session.paid);
    return "PENDING";
  }
  if (session.currency !== "BTN" || session.amountMinor !== coinPriceMinor(purchase.coins)) {
    console.error("[wons] Paid amount doesn't match the coins:", session.id, session.amountMinor, session.currency, purchase.coins);
    return "IGNORED";
  }
  await walletService.creditPurchase(purchase.businessId, purchase.coins, `wons:${session.id}`);
  await coinPurchaseRepository.settle(session.id, "PAID");
  return "PAID";
}

/** Checks each of the owner's pending purchases with Wons. Returns how many turned out paid (their coins are now added). */
export async function settlePendingPurchases(owner: { id: string }) {
  const business = await businessRepository.findByOwner(owner.id);
  if (!business) return 0;
  const pending = await coinPurchaseRepository.pending(business.id);
  const results = await Promise.all(pending.map((p) => settleWonsSession(p.providerRef)));
  return results.filter((r) => r === "PAID").length;
}
