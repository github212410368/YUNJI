import { NextRequest, NextResponse } from "next/server";
import { isAdminEmail, SUPER_ADMIN_EMAIL } from "@/lib/admin";
import { getDistrictById } from "@/lib/geo";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
} from "@/lib/server/security";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
  mapCoachRowToProfile,
  type CoachDirectoryRow,
} from "@/lib/supabase";
import type { CoachTier, CourseCategory } from "@/types/yunji";

export const dynamic = "force-dynamic";

function tierMeta(tier: CoachTier) {
  if (tier === "REHAB_SPECIALIST") {
    return {
      tierLabel: "復健治療師" as const,
      tierBadgeEn: "Rehab Specialist" as const,
      commissionRate: 0.15,
    };
  }
  if (tier === "PRO_BODY_MENTOR") {
    return {
      tierLabel: "達人體格教練" as const,
      tierBadgeEn: "Pro Body Mentor" as const,
      commissionRate: 0.25,
    };
  }
  return {
    tierLabel: "專業教練" as const,
    tierBadgeEn: "Elite Coach" as const,
    commissionRate: 0.2,
  };
}

function buildInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "YJ";
  if (/[\u4e00-\u9fa5]/.test(cleaned)) return cleaned.slice(-2);
  const parts = cleaned.split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0] || parts[0][1] || "")).toUpperCase();
}

async function requireAdminClient(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return {
      error: NextResponse.json(
        { ok: false, error: "FORBIDDEN_ORIGIN" },
        { status: 403 }
      ),
    };
  }

  const limit = checkRateLimit(`admin:${getClientIp(req)}`, {
    maxRequests: 60,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return {
      error: NextResponse.json(
        { ok: false, error: "RATE_LIMIT_EXCEEDED" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      ),
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      error: NextResponse.json(
        { ok: false, error: "SUPABASE_NOT_CONFIGURED" },
        { status: 503 }
      ),
    };
  }
  const authHeader = req.headers.get("authorization") || "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!accessToken) {
    return {
      error: NextResponse.json(
        { ok: false, error: "ADMIN_AUTH_REQUIRED" },
        { status: 401 }
      ),
    };
  }

  const supabase = createSupabaseServerClient(accessToken);
  if (!supabase) {
    return {
      error: NextResponse.json(
        { ok: false, error: "SUPABASE_CLIENT_FAILED" },
        { status: 500 }
      ),
    };
  }

  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user || !isAdminEmail(data.user.email)) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          error: "ADMIN_FORBIDDEN",
          message: `僅限最高管理員 (${SUPER_ADMIN_EMAIL}) 存取`,
        },
        { status: 403 }
      ),
    };
  }

  return { supabase, adminUser: data.user };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdminClient(req);
  if ("error" in auth && auth.error) return auth.error;
  const { supabase } = auth;

  const [appsRes, coachesRes, profilesRes, bookingsRes] = await Promise.all([
    supabase
      .from("coach_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("coach_directory")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("profiles")
      .select(
        "id, email, name, handle, default_role, primary_goal, district_id, district_label, token_balance, is_verified_coach, is_admin, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("session_bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (appsRes.error || coachesRes.error || profilesRes.error) {
    console.error("[YUNJI /api/admin/overview GET] Error:", {
      appsError: appsRes.error?.message,
      coachesError: coachesRes.error?.message,
      profilesError: profilesRes.error?.message,
    });
    return NextResponse.json(
      {
        ok: false,
        error:
          appsRes.error?.message ||
          coachesRes.error?.message ||
          profilesRes.error?.message ||
          "QUERY_FAILED",
      },
      { status: 500 }
    );
  }

  const coaches = ((coachesRes.data || []) as CoachDirectoryRow[]).map(
    mapCoachRowToProfile
  );

  return NextResponse.json({
    ok: true,
    storage: "supabase",
    applications: appsRes.data || [],
    coaches,
    members: profilesRes.data || [],
    bookings: bookingsRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminClient(req);
  if ("error" in auth && auth.error) return auth.error;
  const { supabase } = auth;

  let body: {
    action?: "CREATE_COACH";
    coach?: {
      name: string;
      englishName?: string;
      tier: CoachTier;
      title: string;
      districtId: string;
      categories: CourseCategory[];
      credentialsText?: string;
      hourlyTokens: number;
      bio?: string;
      isHotCoach?: boolean;
      isStarCoach?: boolean;
      isOnlineNow?: boolean;
    };
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  if (body.action !== "CREATE_COACH" || !body.coach?.name?.trim()) {
    return NextResponse.json(
      { ok: false, error: "COACH_NAME_REQUIRED" },
      { status: 400 }
    );
  }

  const c = body.coach;
  const dist = getDistrictById(c.districtId);
  const meta = tierMeta(c.tier || "ELITE_COACH");
  const credentials = c.credentialsText
    ? c.credentialsText
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : ["官方嚴選認證教練"];
  const categories: CourseCategory[] =
    c.categories && c.categories.length > 0 ? c.categories : ["健身 Fitness"];
  const id = `coach_admin_${Date.now()}`;

  const row: CoachDirectoryRow = {
    id,
    auth_user_id: null,
    name: c.name.trim(),
    english_name: (c.englishName || "Coach").trim(),
    tier: c.tier || "ELITE_COACH",
    tier_label: meta.tierLabel,
    tier_badge_en: meta.tierBadgeEn,
    title: c.title?.trim() || `${meta.tierLabel}・${categories[0]}`,
    avatar_initials: buildInitials(c.name),
    avatar_gradient: c.isStarCoach
      ? "from-[#111111] to-[#3F3F46]"
      : "from-[#FF5500] to-[#FF7A33]",
    categories,
    credentials,
    specialties: [...categories.slice(0, 2), "1對1 指導"],
    highlight_achievement: c.isStarCoach
      ? `雲集官方認證明星教練・駐點 ${dist.label}`
      : `雲集合作認證教練・服務於 ${dist.label}`,
    rating: 5.0,
    review_count: 1,
    completed_sessions: 0,
    hourly_tokens: Math.max(80, Math.round(Number(c.hourlyTokens) || 300)),
    platform_commission_rate: meta.commissionRate,
    mode: "HYBRID",
    location: `${dist.label} / 線上視訊`,
    district_id: dist.id,
    district_label: dist.label,
    is_hot_coach: Boolean(c.isHotCoach),
    is_star_coach: Boolean(c.isStarCoach),
    is_real_registered: true,
    is_online_now: c.isOnlineNow !== false,
    is_certified: true,
    is_published: true,
    next_available_slot: c.isOnlineNow !== false ? "立即即時連線" : "今天 20:00",
    bio:
      c.bio?.trim() ||
      `你好，我是 ${c.name.trim()} 教練，服務於 ${dist.label} 與線上即時視訊課程，歡迎預約體驗！`,
  };

  const { error } = await supabase.from("coach_directory").insert(row);
  if (error) {
    console.error("[YUNJI /api/admin/overview POST CREATE_COACH]", error.message);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { ok: true, coach: mapCoachRowToProfile(row) },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminClient(req);
  if ("error" in auth && auth.error) return auth.error;
  const { supabase, adminUser } = auth;

  let body: {
    action?: "REVIEW_APPLICATION" | "UPDATE_COACH";
    applicationId?: string;
    decision?: "APPROVED" | "REJECTED";
    reviewerNote?: string;
    coachId?: string;
    patch?: {
      isHotCoach?: boolean;
      isStarCoach?: boolean;
      isOnlineNow?: boolean;
      isPublished?: boolean;
      hourlyTokens?: number;
      tier?: CoachTier;
      districtId?: string;
    };
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  if (body.action === "REVIEW_APPLICATION" && body.applicationId && body.decision) {
    const { data: appRow, error: fetchErr } = await supabase
      .from("coach_applications")
      .select("*")
      .eq("id", body.applicationId)
      .single();

    if (fetchErr || !appRow) {
      return NextResponse.json(
        { ok: false, error: "APPLICATION_NOT_FOUND" },
        { status: 404 }
      );
    }

    const nowIso = new Date().toISOString();
    const note =
      body.reviewerNote?.trim() ||
      (body.decision === "APPROVED"
        ? "恭喜通過雲集教練資格審核！已為你開通「教練後台」並同步上架公開教練名單。"
        : "請補充證照證明或體態訓練經歷後重新提交申請。");

    const { error: updateAppErr } = await supabase
      .from("coach_applications")
      .update({
        status: body.decision,
        reviewer_note: note,
        reviewed_at: nowIso,
        reviewed_by_email: adminUser.email || SUPER_ADMIN_EMAIL,
        updated_at: nowIso,
      })
      .eq("id", body.applicationId);

    if (updateAppErr) {
      return NextResponse.json(
        { ok: false, error: updateAppErr.message },
        { status: 400 }
      );
    }

    if (body.decision === "APPROVED") {
      // 1) Unlock verified coach workbench on the applicant's profile
      if (appRow.auth_user_id) {
        await supabase
          .from("profiles")
          .update({
            is_verified_coach: true,
            default_role: "COACH",
            updated_at: nowIso,
          })
          .eq("id", appRow.auth_user_id);
      }

      // 2) Publish official coach profile into public.coach_directory
      const dist = getDistrictById(appRow.district_id || "ntpc_tamsui");
      const tier = (appRow.target_tier as CoachTier) || "PRO_BODY_MENTOR";
      const meta = tierMeta(tier);
      const cats = Array.isArray(appRow.selected_categories)
        ? (appRow.selected_categories as CourseCategory[])
        : (["健身 Fitness"] as CourseCategory[]);
      const muscles = Array.isArray(appRow.specialty_muscle_groups)
        ? (appRow.specialty_muscle_groups as string[])
        : [];
      const coachId = appRow.auth_user_id
        ? `coach_real_${appRow.auth_user_id}`
        : `coach_app_${appRow.id}`;

      const coachRow: CoachDirectoryRow = {
        id: coachId,
        auth_user_id: appRow.auth_user_id || null,
        name: appRow.applicant_name,
        english_name: String(appRow.applicant_email || "coach").split("@")[0],
        tier,
        tier_label: meta.tierLabel,
        tier_badge_en: meta.tierBadgeEn,
        title: `雲集審核認證${meta.tierLabel}・${cats[0] || "健身"}`,
        avatar_initials: buildInitials(appRow.applicant_name),
        avatar_gradient: "from-[#FF5500] to-[#FF7A33]",
        categories: cats,
        credentials: appRow.certification_summary
          ? [appRow.certification_summary, "雲集審核通過"]
          : ["雲集審核通過認證教練"],
        specialties: muscles.length > 0 ? muscles : ["1對1 客製指導", "線上即時視訊"],
        highlight_achievement:
          appRow.body_fat_change_summary ||
          `審核通過進駐 ${dist.label}・開放區域與視訊預約`,
        rating: 5.0,
        review_count: 1,
        completed_sessions: 0,
        hourly_tokens: Number(appRow.hourly_tokens) || 280,
        platform_commission_rate: meta.commissionRate,
        mode: "HYBRID",
        location: `${dist.label} / 線上視訊`,
        district_id: dist.id,
        district_label: dist.label,
        is_hot_coach: true,
        is_star_coach: false,
        is_real_registered: true,
        is_online_now: true,
        is_certified: true,
        is_published: true,
        next_available_slot: "今天 20:00",
        bio:
          appRow.transformation_story ||
          `你好，我是 ${appRow.applicant_name} 教練，服務於 ${dist.label}，歡迎預約 1對1 指導！`,
      };

      const { error: upsertErr } = await supabase
        .from("coach_directory")
        .upsert(coachRow, { onConflict: "id" });

      if (upsertErr) {
        return NextResponse.json(
          { ok: false, error: upsertErr.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      applicationId: body.applicationId,
      decision: body.decision,
    });
  }

  if (body.action === "UPDATE_COACH" && body.coachId && body.patch) {
    const dbPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof body.patch.isHotCoach === "boolean") {
      dbPatch.is_hot_coach = body.patch.isHotCoach;
    }
    if (typeof body.patch.isStarCoach === "boolean") {
      dbPatch.is_star_coach = body.patch.isStarCoach;
    }
    if (typeof body.patch.isOnlineNow === "boolean") {
      dbPatch.is_online_now = body.patch.isOnlineNow;
    }
    if (typeof body.patch.isPublished === "boolean") {
      dbPatch.is_published = body.patch.isPublished;
    }
    if (typeof body.patch.hourlyTokens === "number") {
      dbPatch.hourly_tokens = Math.max(80, Math.round(body.patch.hourlyTokens));
    }
    if (body.patch.tier) {
      const m = tierMeta(body.patch.tier);
      dbPatch.tier = body.patch.tier;
      dbPatch.tier_label = m.tierLabel;
      dbPatch.tier_badge_en = m.tierBadgeEn;
      dbPatch.platform_commission_rate = m.commissionRate;
    }
    if (body.patch.districtId) {
      const d = getDistrictById(body.patch.districtId);
      dbPatch.district_id = d.id;
      dbPatch.district_label = d.label;
      dbPatch.location = `${d.label} / 線上視訊`;
    }

    const { error } = await supabase
      .from("coach_directory")
      .update(dbPatch)
      .eq("id", body.coachId);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, coachId: body.coachId });
  }

  return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400 });
}
