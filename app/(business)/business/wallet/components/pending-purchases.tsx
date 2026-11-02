"use client";

import { useEffect } from "react";

import { FormMessage } from "@/components/shared/form-message";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { formatMoney } from "@/lib/formatters/currency";
import { formatCoins } from "@/lib/formatters/number";
import { checkPendingPurchasesAction } from "@/server/actions/wallet.actions";

import { CHECK_EVERY_MS, MAX_AUTO_CHECKS, WALLET_COPY } from "../constant/wallet.constant";
import type { PendingPurchase } from "../model/wallet.type";
import { formatTransactionDate } from "../utils/wallet.utils";

/**
 * Purchases waiting for the payment provider. Asks the server to check them on its own for a few minutes (so coins
 * show up even if the webhook never arrives), and lets the person check right now.
 */
export function PendingPurchases({ purchases }: { purchases: PendingPurchase[] }) {
  const { run, result, pending } = useAction<void>(checkPendingPurchasesAction);
  const waiting = purchases.length > 0;

  useEffect(() => {
    if (!waiting) return;
    let checks = 0;
    const timer = setInterval(() => {
      if (++checks > MAX_AUTO_CHECKS) return clearInterval(timer);
      run();
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
    // `run` changes on every render; the timer must only restart when the list goes from empty to not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting]);

  if (!waiting) return null;

  return (
    <section aria-labelledby="pending-purchases" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="pending-purchases">{WALLET_COPY.pendingTitle}</h2>
        <Button variant="outline" size="sm" onClick={() => run()} disabled={pending}>
          {pending ? WALLET_COPY.checking : WALLET_COPY.checkNow}
        </Button>
      </div>
      <ul className="divide-y rounded-xl border bg-surface">
        {purchases.map(({ id, coins, amountMinor, date }) => (
          <li key={id} className="flex items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {WALLET_COPY.pendingItem(formatCoins(coins))}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatTransactionDate(date)} · {formatMoney(amountMinor)}
              </p>
            </div>
            <StatusBadge tone="warning">{WALLET_COPY.pendingBadge}</StatusBadge>
          </li>
        ))}
      </ul>
      {result && (
        <FormMessage tone={result.ok ? "success" : "error"}>
          {result.ok ? result.message : result.error}
        </FormMessage>
      )}
      <p className="text-xs text-muted-foreground">{WALLET_COPY.pendingHint}</p>
    </section>
  );
}
