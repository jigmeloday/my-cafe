import { wonsProvider } from "./wons.provider";

/**
 * The seam for taking payment: a provider implements `PaymentProvider`, `getPaymentProvider()` returns it, and its
 * webhook route calls `walletService.creditPurchase(businessId, coins, paymentId)`. Wons is the provider; it is on
 * once `WON_PAYMENT_KEY` is set.
 */
export interface CheckoutRequest {
  businessId: string;
  coins: number;
  /** What the coins cost, in the display currency's minor units (see `coinPriceMinor`). */
  amountMinor: number;
  /** Where the provider sends the person back after paying. */
  returnUrl: string;
}

export interface PaymentProvider {
  name: string;
  /** Starts a payment and returns the provider's page to send the person to, and its id for the checkout. */
  createCheckout(request: CheckoutRequest): Promise<{ url: string; id: string }>;
}

/** The configured provider, or null while payments aren't connected. */
export function getPaymentProvider(): PaymentProvider | null {
  return process.env.WON_PAYMENT_KEY && process.env.WON_PAYMENT_WEBHOOK ? wonsProvider : null;
}
