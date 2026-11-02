"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { coinAmountError, coinPriceMinor } from "@/lib/coins";
import { getCurrentUser } from "@/lib/session";
import { coinPurchaseRepository } from "@/server/repositories/coin-purchase.repository";
import { businessService } from "@/services/business/business.service";
import { settlePendingPurchases } from "@/services/payment/payment-settle.service";
import { getPaymentProvider } from "@/services/payment/payment.provider";

import type { ActionResult } from "./action.type";

/** Starts buying coins. Without a payment provider connected it says so, and nothing is charged or added. */
export async function buyCoinsAction({ coins }: { coins: number }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "BUSINESS_OWNER") return { ok: false, error: "Please log in with a business account." };

  const problem = Number.isInteger(coins) ? coinAmountError(String(coins)) : "Enter a whole number of coins.";
  if (problem) return { ok: false, error: problem };

  const provider = getPaymentProvider();
  if (!provider) return { ok: false, error: "Online payment isn't available yet. Please contact our support team to buy coins." };

  const business = await businessService.ensure(user);
  const { url, id } = await provider.createCheckout({
    businessId: business.id,
    coins,
    amountMinor: coinPriceMinor(coins),
    returnUrl: `${process.env.BETTER_AUTH_URL ?? ""}/business/wallet`,
  });
  // Shown as pending until the provider confirms, by its webhook or by the wallet page's own status check.
  await coinPurchaseRepository.create(business.id, coins, coinPriceMinor(coins), id);
  // Coins are added later, when the provider confirms the payment (never from the browser).
  redirect(url);
}

/** Asks the provider about every purchase still pending and adds the coins for those that are paid. */
export async function checkPendingPurchasesAction(): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "BUSINESS_OWNER") return { ok: false, error: "Please log in with a business account." };

  try {
    const paid = await settlePendingPurchases(user);
    if (paid > 0) {
      revalidatePath("/business/wallet");
      revalidatePath("/business/transactions");
    }
    return { ok: true, message: paid > 0 ? "Payment confirmed." : "Still waiting for the payment." };
  } catch (error) {
    console.error("[wons] Couldn't check pending purchases:", (error as Error).message);
    return { ok: false, error: "Couldn't check the payment right now. Try again in a moment." };
  }
}
