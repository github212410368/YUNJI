import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/server/auth";
import {
  generateEcpayCheckMacValue,
  getTokenPackById,
  type PaymentProvider,
} from "@/lib/server/payments";

interface CheckoutBody {
  packId: string;
  provider?: PaymentProvider;
}

/**
 * POST /api/payments/checkout
 * 建立階梯儲值包結帳憑證（支援綠界 ECPay CheckMacValue 表單參數或 Stripe Checkout 骨架）。
 */
export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);

  let body: CheckoutBody;
  try {
    body = (await req.json()) as CheckoutBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  const pack = getTokenPackById(body.packId);
  if (!pack) {
    return NextResponse.json(
      { ok: false, error: "TOKEN_PACK_NOT_FOUND" },
      { status: 404 }
    );
  }

  const provider: PaymentProvider = body.provider || "ECPAY";
  const merchantTradeNo = `YJ${Date.now()}`.slice(0, 20);
  const idempotencyKey = `topup_${auth.userId}_${merchantTradeNo}`;

  if (provider === "ECPAY") {
    const ecpayParams = {
      MerchantID: process.env.ECPAY_MERCHANT_ID || "3002607",
      MerchantTradeNo: merchantTradeNo,
      MerchantTradeDate: "2026/12/12 12:00:00",
      PaymentType: "aio",
      TotalAmount: pack.priceTwd,
      TradeDesc: `雲集 YUNJI 階梯儲值 ${pack.name}`,
      ItemName: `${pack.name} (${pack.baseTokens}+贈${pack.bonusTokens}雲集幣)`,
      ReturnURL: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/payments/webhook`,
      ChoosePayment: "Credit",
      EncryptType: 1,
    };

    return NextResponse.json({
      ok: true,
      provider: "ECPAY",
      checkoutEndpoint:
        process.env.ECPAY_API_URL ||
        "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5",
      idempotencyKey,
      pack,
      formFields: {
        ...ecpayParams,
        CheckMacValue: generateEcpayCheckMacValue(ecpayParams),
      },
    });
  }

  // Stripe Checkout Session Skeleton
  return NextResponse.json({
    ok: true,
    provider,
    idempotencyKey,
    merchantTradeNo,
    pack,
    checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/store?checkout=${merchantTradeNo}`,
    note: "正式環境請以 stripe.checkout.sessions.create() 產生真實結帳連結。",
  });
}
