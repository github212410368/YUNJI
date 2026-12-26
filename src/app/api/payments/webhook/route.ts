import { NextRequest, NextResponse } from "next/server";
import { getServerMockDb } from "@/lib/server/mockDb";
import {
  getTokenPackById,
  verifyWebhookSignature,
} from "@/lib/server/payments";
import type { Order, WalletTransaction } from "@/types/yunji";

interface PaymentWebhookPayload {
  provider: "ECPAY" | "STRIPE" | "MOCK";
  userId?: string;
  packId: string;
  providerTxId: string;
  idempotencyKey: string;
  status: "SUCCEEDED" | "FAILED";
}

/**
 * POST /api/payments/webhook
 * 接收綠界 ECPay / Stripe 金流回呼，驗簽後執行冪等性（Idempotent）雲集幣入帳。
 * 正式環境請改呼叫 Supabase RPC `credit_wallet_topup_idempotent(...)`。
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature =
    req.headers.get("stripe-signature") ||
    req.headers.get("x-yunji-webhook-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { ok: false, error: "INVALID_WEBHOOK_SIGNATURE" },
      { status: 401 }
    );
  }

  let payload: PaymentWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as PaymentWebhookPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_PAYLOAD" },
      { status: 400 }
    );
  }

  if (payload.status !== "SUCCEEDED") {
    return NextResponse.json({ ok: true, ignored: true, reason: "NOT_SUCCEEDED" });
  }

  const db = getServerMockDb();
  const existing = db.processedIdempotencyKeys.get(payload.idempotencyKey);
  if (existing) {
    return NextResponse.json({
      ok: true,
      duplicate: true,
      orderId: existing.orderId,
      balanceAfter: existing.balanceAfter,
    });
  }

  const pack = getTokenPackById(payload.packId);
  if (!pack) {
    return NextResponse.json(
      { ok: false, error: "TOKEN_PACK_NOT_FOUND" },
      { status: 404 }
    );
  }

  const nextBalance = db.user.tokenBalance + pack.totalTokens;
  const orderId = `ord_wh_${Date.now()}`;

  db.user.tokenBalance = nextBalance;
  db.processedIdempotencyKeys.set(payload.idempotencyKey, {
    orderId,
    balanceAfter: nextBalance,
  });

  const order: Order = {
    id: orderId,
    userId: payload.userId || db.user.id,
    itemType: "TOKEN_TOPUP",
    itemId: pack.id,
    itemTitle: `${pack.name}（${pack.baseTokens} + 贈 ${pack.bonusTokens} 雲集幣）`,
    tokensPaid: 0,
    twdPaid: pack.priceTwd,
    status: "PAID",
    createdAt: new Date().toISOString(),
  };

  const tx: WalletTransaction = {
    id: `tx_wh_${Date.now()}`,
    userId: payload.userId || db.user.id,
    orderId,
    title: `金流儲值入帳（${payload.provider}）：${pack.name}`,
    amount: pack.totalTokens,
    balanceAfter: nextBalance,
    timestamp: "剛剛",
    category: "TOPUP",
  };

  db.orders.unshift(order);
  db.transactions.unshift(tx);

  return NextResponse.json({
    ok: true,
    duplicate: false,
    orderId,
    creditedTokens: pack.totalTokens,
    balanceAfter: nextBalance,
  });
}
