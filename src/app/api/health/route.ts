import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  const integrations = {
    supabase: isSupabaseConfigured(),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    prisma: Boolean(process.env.DATABASE_URL),
    ecpay: Boolean(
      process.env.ECPAY_MERCHANT_ID &&
        process.env.ECPAY_HASH_KEY &&
        process.env.ECPAY_HASH_IV
    ),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    livekit: Boolean(
      process.env.LIVEKIT_API_KEY &&
        process.env.LIVEKIT_API_SECRET &&
        process.env.NEXT_PUBLIC_LIVEKIT_URL
    ),
    line: Boolean(
      process.env.LINE_CHANNEL_ACCESS_TOKEN && process.env.LINE_CHANNEL_SECRET
    ),
  };

  return NextResponse.json({
    ok: true,
    service: "yunji-app-api",
    version: "0.15.0",
    mode: integrations.prisma || integrations.supabase ? "live" : "mock",
    timestamp: new Date().toISOString(),
    integrations,
  });
}
