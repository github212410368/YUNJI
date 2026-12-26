import type { NextRequest } from "next/server";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const globalRateStore = globalThis as unknown as {
  __yunjiRateLimitMap?: Map<string, RateLimitBucket>;
};

function getRateMap(): Map<string, RateLimitBucket> {
  if (!globalRateStore.__yunjiRateLimitMap) {
    globalRateStore.__yunjiRateLimitMap = new Map<string, RateLimitBucket>();
  }
  return globalRateStore.__yunjiRateLimitMap;
}

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * 輕量級記憶體滑動視窗頻率限制（搭配 Vercel WAF 邊緣限流作為雙重防禦）
 */
export function checkRateLimit(
  bucketKey: string,
  options: { maxRequests: number; windowMs: number }
): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  const store = getRateMap();

  // 防止長期執行累積過多過期 key
  if (store.size > 2000) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) {
        store.delete(k);
      }
    }
  }

  const existing = store.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    store.set(bucketKey, {
      count: 1,
      resetAt: now + options.windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, options.maxRequests - 1),
      retryAfterSec: 0,
    };
  }

  if (existing.count >= options.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, options.maxRequests - existing.count),
    retryAfterSec: 0,
  };
}

/**
 * 同源來源檢查（防止其他惡意網站跨站盜連 Gemini AI 或後台 API）
 */
export function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  // 無 Origin Header 通常為同源導覽或伺服器端工具呼叫，放行由 JWT/RateLimit 把關
  if (!origin) return true;

  try {
    const parsed = new URL(origin);
    const reqHost = (req.headers.get("host") || "").toLowerCase();
    const originHost = parsed.host.toLowerCase();

    if (originHost === reqHost) return true;
    if (
      originHost === "yunji-kappa.vercel.app" ||
      originHost.endsWith(".vercel.app") ||
      originHost.startsWith("localhost:") ||
      originHost.startsWith("127.0.0.1:")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export function validateImageUpload(
  cleanBase64: string,
  mimeType: string,
  maxBytes = 4 * 1024 * 1024
): { ok: true } | { ok: false; status: number; message: string } {
  const normalizedMime = mimeType.toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
    return {
      ok: false,
      status: 415,
      message: `不支援的圖片格式（${mimeType}），請上傳 JPG、PNG 或 WebP 圖片。`,
    };
  }

  // Base64 約為原始位元組的 4/3 倍
  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      message: "圖片檔案過大（上限 4MB），請重新選擇或讓系統自動壓縮後再上傳。",
    };
  }

  return { ok: true };
}
