import { NextRequest, NextResponse } from "next/server";
import { getDistrictById } from "@/lib/geo";
import { getAuthContext } from "@/lib/server/auth";
import { getServerMockDb } from "@/lib/server/mockDb";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
} from "@/lib/server/security";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import type { CoachTier, CourseCategory } from "@/types/yunji";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (isSupabaseConfigured() && accessToken) {
    const supabase = createSupabaseServerClient(accessToken);
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser(accessToken);
      if (userData.user) {
        const { data: rows, error } = await supabase
          .from("coach_applications")
          .select("*")
          .eq("auth_user_id", userData.user.id)
          .order("created_at", { ascending: false })
          .limit(5);

        if (!error) {
          return NextResponse.json({
            ok: true,
            storage: "supabase",
            latest: rows?.[0] || null,
            applications: rows || [],
          });
        }
      }
    }
  }

  const db = getServerMockDb();
  return NextResponse.json({
    ok: true,
    storage: "runtime-memory",
    data: db.coachApplication,
  });
}

interface CoachApplicationPayload {
  applicantName?: string;
  applicantEmail?: string;
  districtId?: string;
  targetTier?: CoachTier;
  selectedCategories: CourseCategory[];
  specialtyMuscleGroups: string[];
  transformationPhotoUrl?: string;
  transformationStory: string;
  bodyFatChangeSummary?: string;
  certificationSummary?: string;
  hourlyTokens?: number;
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(`coach_app:${getClientIp(req)}`, {
    maxRequests: 5,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMIT_EXCEEDED",
        message: `申請過於頻繁，請於 ${limit.retryAfterSec} 秒後再試。`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: CoachApplicationPayload;
  try {
    body = (await req.json()) as CoachApplicationPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  // 1) Real Supabase Cloud Application Insert (visible immediately in /admin!)
  if (isSupabaseConfigured() && accessToken) {
    const supabase = createSupabaseServerClient(accessToken);
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser(accessToken);
      if (userData.user) {
        const dist = getDistrictById(body.districtId || "ntpc_tamsui");
        const { data: inserted, error } = await supabase
          .from("coach_applications")
          .insert({
            auth_user_id: userData.user.id,
            applicant_name:
              body.applicantName?.trim() ||
              userData.user.email?.split("@")[0] ||
              "申請會員",
            applicant_email:
              userData.user.email || body.applicantEmail || "member@yunji.app",
            target_tier: body.targetTier || "PRO_BODY_MENTOR",
            district_id: dist.id,
            district_label: dist.label,
            selected_categories:
              body.selectedCategories?.length > 0
                ? body.selectedCategories
                : ["健身 Fitness"],
            specialty_muscle_groups:
              body.specialtyMuscleGroups?.length > 0
                ? body.specialtyMuscleGroups
                : ["核心訓練"],
            certification_summary:
              body.certificationSummary?.trim() || "社群挑戰達人申請",
            transformation_story:
              body.transformationStory?.trim() ||
              "申請成為雲集平台認證教練，提供專業 1對1 指導。",
            body_fat_change_summary:
              body.bodyFatChangeSummary?.trim() || null,
            hourly_tokens: Math.max(80, Math.round(body.hourlyTokens || 280)),
            status: "PENDING",
          })
          .select("*")
          .single();

        if (error) {
          console.error(
            "[YUNJI /api/coach-applications POST] Supabase error:",
            error.message
          );
          return NextResponse.json(
            { ok: false, storage: "supabase", error: error.message },
            { status: 400 }
          );
        }

        return NextResponse.json(
          {
            ok: true,
            storage: "supabase",
            application: inserted,
          },
          { status: 201 }
        );
      }
    }
  }

  // 2) Fallback mock memory
  const auth = await getAuthContext(req);
  const db = getServerMockDb();
  const today = new Date().toISOString().slice(0, 10);

  db.coachApplication = {
    ...db.coachApplication,
    userId: auth.userId,
    targetTier: body.targetTier || "PRO_BODY_MENTOR",
    selectedCategories:
      body.selectedCategories?.length > 0
        ? body.selectedCategories
        : ["健身 Fitness"],
    specialtyMuscleGroups: body.specialtyMuscleGroups || ["核心訓練"],
    transformationPhotoUrl:
      body.transformationPhotoUrl || db.coachApplication.transformationPhotoUrl,
    transformationStory:
      body.transformationStory?.trim() ||
      db.coachApplication.transformationStory,
    bodyFatChangeSummary:
      body.bodyFatChangeSummary?.trim() ||
      db.coachApplication.bodyFatChangeSummary,
    certificationSummary:
      body.certificationSummary?.trim() ||
      db.coachApplication.certificationSummary,
    status: "UNDER_REVIEW",
    milestones: db.coachApplication.milestones.map((m) => ({
      ...m,
      completed: true,
    })),
    reviewerNote:
      "已送出申請至營運後台！管理員審核通過後將自動開通教練工作台。",
    submittedAt: today,
    updatedAt: today,
  };

  return NextResponse.json(
    {
      ok: true,
      storage: "runtime-memory",
      data: db.coachApplication,
    },
    { status: 201 }
  );
}
