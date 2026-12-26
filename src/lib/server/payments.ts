import crypto from "crypto";
import { SEED_TOKEN_PACKS } from "@/data/mockSeed";
import type { TokenTopUpPack } from "@/types/yunji";

export type PaymentProvider = "ECPAY" | "STRIPE" | "MOCK";

export function getTokenPackById(packId: string): TokenTopUpPack | undefined {
  return SEED_TOKEN_PACKS.find((p) => p.id === packId);
}

/**
 * 綠界 ECPay CheckMacValue (SHA-256) 簽章產生骨架
 * 正式上線請填入 .env 之 ECPAY_HASH_KEY / ECPAY_HASH_IV
 */
export function generateEcpayCheckMacValue(
  params: Record<string, string | number>
): string {
  const hashKey = process.env.ECPAY_HASH_KEY || "mock_ecpay_hash_key";
  const hashIv = process.env.ECPAY_HASH_IV || "mock_ecpay_hash_iv";

  const sorted = Object.keys(params)
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const raw = encodeURIComponent(`HashKey=${hashKey}&${sorted}&HashIV=${hashIv}`)
    .toLowerCase()
    .replace(/%20/g, "+");

  return crypto.createHash("sha256").update(raw).digest("hex").toUpperCase();
}

/**
 * Webhook HMAC-SHA256 驗簽工具（適用於 Stripe / 自訂金流回呼）
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretEnvVar = "STRIPE_WEBHOOK_SECRET"
): boolean {
  const secret = process.env[secretEnvVar];

  // 本地 Mock 開發模式未設定金流密鑰時放行模擬測試
  if (!secret) {
    return true;
  }
  if (!signatureHeader) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
