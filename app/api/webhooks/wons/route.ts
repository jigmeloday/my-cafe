import { NextResponse } from "next/server";

import { handleWonsWebhook } from "@/services/payment/payment-webhook.service";

/** Wons calls this when a checkout is paid. The body is read as raw text because the signature covers its exact bytes. */
export async function POST(request: Request) {
  const raw = await request.text();
  const { status, message } = await handleWonsWebhook(raw, request.headers.get("x-wons-signature-v2"));
  return NextResponse.json({ message }, { status });
}
