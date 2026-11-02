import { Mail, PanelTop, TrendingUp } from "lucide-react";

import type { StatusTone } from "@/components/shared/status-badge";
import { COIN_COSTS } from "@/lib/coins";

import type { CoinTransactionType } from "../model/wallet.type";

export const TRANSACTION_TYPE: Record<
  CoinTransactionType,
  { label: string; tone: StatusTone }
> = {
  PURCHASE: { label: "Purchase", tone: "success" },
  EMAIL_CAMPAIGN: { label: "Email", tone: "info" },
  BANNER: { label: "Banner", tone: "info" },
  PUBLISH: { label: "Promotion published", tone: "info" },
  FEATURED: { label: "Featured", tone: "info" },
  TOP_RANK: { label: "Top ranking", tone: "info" },
  REFUND: { label: "Refund", tone: "neutral" },
};

export const COIN_USES = [
  {
    id: "email",
    icon: Mail,
    title: "Email your followers",
    description: "Tell the people who follow you about a new promotion.",
    price: `${COIN_COSTS.emailPerRecipient} coin per follower`,
  },
  {
    id: "banner",
    icon: PanelTop,
    title: "Homepage banner",
    description: "Show a promotion in the big banner on the homepage.",
    price: `${COIN_COSTS.bannerPerDay} coins per day`,
  },
  {
    id: "featured",
    icon: TrendingUp,
    title: "Feature a promotion",
    description: "Show a promotion in the Featured row on the home page. Limited places each day.",
    price: `${COIN_COSTS.featuredPerDay} coins per day`,
  },
];

export const LOW_BALANCE = 100;
export const RECENT_COUNT = 5;
/** How often a page with a pending purchase asks the server to check it, and how many times before it stops. */
export const CHECK_EVERY_MS = 8000;
export const MAX_AUTO_CHECKS = 40;

export const WALLET_COPY = {
  title: "Wallet",
  subtitle: "Coins are prepaid credits you spend to reach more people.",
  balance: "Your balance",
  lowBalance:
    "Your balance is low. Top up so your emails and placements aren't interrupted.",
  buyTitle: "Buy coins",
  buyHint: "Bigger amounts cost less per coin.",
  customTitle: "Or choose your own amount",
  customHint: "You pay the same per coin as the packs.",
  buy: "Buy",
  supportTitle: "Buying coins online is coming soon",
  supportText: "We're still connecting online payment. Until then, contact our support team to buy coins: tell us how many you need and we'll add them to your wallet.",
  supportAction: "Contact support",
  supportEmail: "Or email",
  paidNotice: "Thank you! Your payment is being confirmed. Your coins appear below within a minute. If they don't, contact our support team.",
  priceListHint: "Prices for reference. Coins are added to your wallet by our team once payment is arranged.",
  best: "Best value",
  usesTitle: "What coins are for",
  recentTitle: "Recent activity",
  viewAll: "View all",
  noActivity: "No activity yet.",
  pendingTitle: "Waiting for payment",
  pendingItem: (coins: string) => `Buying ${coins} coins`,
  pendingBadge: "Pending",
  pendingHint: "Your coins are added as soon as the payment is confirmed. This usually takes under a minute.",
  checkNow: "Check now",
  checking: "Checking…",
};
