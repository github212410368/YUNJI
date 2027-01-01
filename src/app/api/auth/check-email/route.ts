import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const cleanEmail = String(body?.email || "")
      .trim()
      .toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      return NextResponse.json(
        { ok: false, exists: false, error: "Email 格式不正確" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SECRET_KEY?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      // Gracefully skip server pre-check if service key isn't available locally
      return NextResponse.json({ ok: true, exists: false, checked: false });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // 1) Fast indexed check against public.profiles (case-insensitive)
    const { data: profileMatch } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", cleanEmail)
      .limit(1)
      .maybeSingle();

    if (profileMatch?.id) {
      return NextResponse.json({ ok: true, exists: true, checked: true });
    }

    // 2) Fallback check against auth.users (catches unconfirmed signups not yet in profiles)
    let page = 1;
    const perPage = 200;
    while (page <= 10) {
      const { data: listData, error: listErr } =
        await admin.auth.admin.listUsers({ page, perPage });
      if (listErr || !listData?.users?.length) break;

      const found = listData.users.some(
        (u) => (u.email || "").trim().toLowerCase() === cleanEmail
      );
      if (found) {
        return NextResponse.json({ ok: true, exists: true, checked: true });
      }
      if (listData.users.length < perPage) break;
      page += 1;
    }

    return NextResponse.json({ ok: true, exists: false, checked: true });
  } catch (err) {
    console.error("[check-email] error:", err);
    return NextResponse.json({ ok: true, exists: false, checked: false });
  }
}
