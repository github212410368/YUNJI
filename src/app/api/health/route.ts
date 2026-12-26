import { NextResponse } from "next/server";

export async function GET() {
  const integrations = {
    supabase: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ),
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
  };

  return NextResponse.json({
    ok: true,
    service: "yunji-app-api",
    version: "0.2.0",
    mode: integrations.prisma || integrations.supabase ? "live" : "mock",
    timestamp: new Date().toISOString(),
    integrations,
  });
}
