import { db } from "@/lib/db";

/** A purchase that has waited longer than this is no longer checked or shown: its checkout has surely expired. */
export const PENDING_WINDOW_HOURS = 24;

export const coinPurchaseRepository = {
  create: (businessId: string, coins: number, amountMinor: number, providerRef: string) =>
    db.coinPurchase.create({ data: { businessId, coins, amountMinor, providerRef } }),

  /** Purchases still waiting for the provider, newest first. */
  pending: (businessId: string) =>
    db.coinPurchase.findMany({
      where: { businessId, status: "PENDING", createdAt: { gte: new Date(Date.now() - PENDING_WINDOW_HOURS * 3_600_000) } },
      orderBy: { createdAt: "desc" },
    }),

  /** Only moves a purchase that is still pending, so a repeated webhook or check changes nothing. */
  settle: (providerRef: string, status: "PAID" | "FAILED") =>
    db.coinPurchase.updateMany({
      where: { providerRef, status: "PENDING" },
      data: { status, paidAt: status === "PAID" ? new Date() : null },
    }),
};
