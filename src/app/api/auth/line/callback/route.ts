import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function resolveOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

function buildInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "YJ";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function decodeJwtPayload(token?: string): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const origin = resolveOrigin(req);
  const { searchParams } = req.nextUrl;

  const lineError = searchParams.get("error");
  if (lineError) {
    return NextResponse.redirect(
      `${origin}/login?auth_error=${encodeURIComponent("line_cancelled")}`
    );
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const storedState = req.cookies.get("yunji_line_oauth_state")?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      `${origin}/login?auth_error=${encodeURIComponent("line_state_invalid")}`
    );
  }

  const channelId = process.env.LINE_CHANNEL_ID?.trim();
  const channelSecret = process.env.LINE_CHANNEL_SECRET?.trim();
  if (!channelId || !channelSecret) {
    return NextResponse.redirect(
      `${origin}/login?auth_error=${encodeURIComponent("line_not_configured")}`
    );
  }

  const redirectUri = `${origin}/api/auth/line/callback`;

  try {
    // 1. Exchange authorization code for LINE tokens
    const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: channelId,
        client_secret: channelSecret,
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error("[LINE OAuth] token exchange failed:", errText);
      return NextResponse.redirect(
        `${origin}/login?auth_error=${encodeURIComponent("line_token_failed")}`
      );
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
    };

    if (!tokenJson.access_token) {
      return NextResponse.redirect(
        `${origin}/login?auth_error=${encodeURIComponent("line_token_failed")}`
      );
    }

    // 2. Fetch LINE profile
    const profileRes = await fetch("https://api.line.me/v2/profile", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      const errText = await profileRes.text();
      console.error("[LINE OAuth] profile fetch failed:", errText);
      return NextResponse.redirect(
        `${origin}/login?auth_error=${encodeURIComponent("line_profile_failed")}`
      );
    }

    const lineProfile = (await profileRes.json()) as {
      userId: string;
      displayName: string;
      pictureUrl?: string;
    };

    const idTokenPayload = decodeJwtPayload(tokenJson.id_token);
    const lineEmailFromToken =
      typeof idTokenPayload?.email === "string" && idTokenPayload.email.includes("@")
        ? idTokenPayload.email.trim().toLowerCase()
        : null;

    const lineUserId = lineProfile.userId;
    const displayName = lineProfile.displayName?.trim() || "LINE 會員";
    const fallbackEmail = `line.${lineUserId.toLowerCase()}@users.yunji.app`;

    // 3. Provision or locate Supabase Auth user via Admin API
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SECRET_KEY?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      const res = NextResponse.redirect(
        `${origin}/login?auth_error=${encodeURIComponent("line_missing_service_key")}&line_name=${encodeURIComponent(displayName)}`
      );
      res.cookies.delete("yunji_line_oauth_state");
      return res;
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let targetEmail = lineEmailFromToken || fallbackEmail;
    let targetUserId: string | null = null;

    // 3a. Check existing profile linked by line_user_id
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id, email")
      .eq("line_user_id", lineUserId)
      .maybeSingle();

    if (existingProfile?.id) {
      targetUserId = existingProfile.id;
      const { data: existingAuth } = await admin.auth.admin.getUserById(
        existingProfile.id
      );
      if (existingAuth?.user?.email) {
        targetEmail = existingAuth.user.email;
      } else if (existingProfile.email) {
        targetEmail = existingProfile.email;
      }
    } else {
      // 3b. Create a confirmed Supabase Auth user (or link if email already exists)
      const initials = buildInitials(displayName);
      const { data: created, error: createErr } =
        await admin.auth.admin.createUser({
          email: targetEmail,
          email_confirm: true,
          user_metadata: {
            name: displayName,
            avatar_initials: initials,
            avatar_url: lineProfile.pictureUrl || null,
            default_role: "USER",
            primary_goal: "減脂",
            district_id: "ntpc_tamsui",
            district_label: "新北市 淡水區",
            line_user_id: lineUserId,
            auth_provider: "line",
          },
        });

      if (created?.user) {
        targetUserId = created.user.id;
      } else if (createErr) {
        // User with same email already exists -> look up by profiles.email
        const { data: byEmail } = await admin
          .from("profiles")
          .select("id, email")
          .eq("email", targetEmail)
          .maybeSingle();
        if (byEmail?.id) {
          targetUserId = byEmail.id;
        } else {
          console.error("[LINE OAuth] Supabase createUser failed:", createErr);
          return NextResponse.redirect(
            `${origin}/login?auth_error=${encodeURIComponent("line_supabase_failed")}`
          );
        }
      }
    }

    // 3c. Ensure profiles.line_user_id is bound
    if (targetUserId) {
      await admin
        .from("profiles")
        .update({
          line_user_id: lineUserId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetUserId);
    }

    // 4. Generate a one-time Supabase magiclink token_hash for instant browser sign-in
    const { data: linkData, error: linkErr } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: targetEmail,
      });

    const hashedToken = linkData?.properties?.hashed_token;
    if (linkErr || !hashedToken) {
      console.error("[LINE OAuth] generateLink failed:", linkErr);
      return NextResponse.redirect(
        `${origin}/login?auth_error=${encodeURIComponent("line_session_failed")}`
      );
    }

    const callbackUrl = new URL(`${origin}/auth/callback`);
    callbackUrl.searchParams.set("token_hash", hashedToken);
    callbackUrl.searchParams.set("type", "magiclink");
    callbackUrl.searchParams.set("provider", "line");

    const res = NextResponse.redirect(callbackUrl.toString());
    res.cookies.delete("yunji_line_oauth_state");
    return res;
  } catch (err) {
    console.error("[LINE OAuth] unexpected callback error:", err);
    return NextResponse.redirect(
      `${origin}/login?auth_error=${encodeURIComponent("line_unexpected")}`
    );
  }
}
