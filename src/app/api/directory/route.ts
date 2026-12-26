import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
} from "@/lib/server/security";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
  mapCoachProfileToRow,
  mapCoachRowToProfile,
  mapLearnerProfileToRow,
  mapLearnerRowToProfile,
  type CoachDirectoryRow,
  type LearnerDirectoryRow,
} from "@/lib/supabase";
import type { CoachProfile, NearbyLearnerProfile } from "@/types/yunji";

export const dynamic = "force-dynamic";

/**
 * 雲集 YUNJI 真實註冊教練與學員區域目錄 API
 *
 * - 已設定 NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 時：
 *   直接讀寫 Supabase PostgreSQL（public.coach_directory & public.learner_directory），
 *   實現真正多手機／跨裝置即時共享名單，並由 PostgreSQL RLS 保障資料權限。
 * - 未設定 Supabase 時，優雅降級至記憶體暫存。
 */
const globalDirectory = globalThis as unknown as {
  __yunjiRealCoaches?: CoachProfile[];
  __yunjiRealLearners?: NearbyLearnerProfile[];
};

function getDirectoryMemory() {
  if (!globalDirectory.__yunjiRealCoaches) {
    globalDirectory.__yunjiRealCoaches = [];
  }
  if (!globalDirectory.__yunjiRealLearners) {
    globalDirectory.__yunjiRealLearners = [];
  }
  return {
    coaches: globalDirectory.__yunjiRealCoaches,
    learners: globalDirectory.__yunjiRealLearners,
  };
}

export async function GET() {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServerClient();
    if (supabase) {
      const [coachRes, learnerRes] = await Promise.all([
        supabase
          .from("coach_directory")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("learner_directory")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

      if (!coachRes.error && !learnerRes.error) {
        const coaches = ((coachRes.data || []) as CoachDirectoryRow[]).map(
          mapCoachRowToProfile
        );
        const learners = ((learnerRes.data || []) as LearnerDirectoryRow[]).map(
          mapLearnerRowToProfile
        );
        return NextResponse.json({
          ok: true,
          storage: "supabase",
          coaches,
          learners,
        });
      }

      console.error("[YUNJI /api/directory GET] Supabase query error:", {
        coachError: coachRes.error?.message,
        learnerError: learnerRes.error?.message,
      });
    }
  }

  const mem = getDirectoryMemory();
  return NextResponse.json({
    ok: true,
    storage: "runtime-memory",
    coaches: mem.coaches,
    learners: mem.learners,
  });
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(`directory:${getClientIp(req)}`, {
    maxRequests: 20,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "RATE_LIMIT_EXCEEDED" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: {
    type?: "COACH" | "LEARNER";
    coach?: CoachProfile;
    learner?: NearbyLearnerProfile;
  };
  try {
    body = (await req.json()) as typeof body;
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

  if (isSupabaseConfigured() && accessToken) {
    const supabase = createSupabaseServerClient(accessToken);
    if (supabase) {
      const { data: userData, error: userErr } = await supabase.auth.getUser(
        accessToken
      );

      if (!userErr && userData.user) {
        const authUserId = userData.user.id;

        if (body.type === "COACH" && body.coach) {
          const row = mapCoachProfileToRow(body.coach, authUserId);
          const { error } = await supabase
            .from("coach_directory")
            .upsert(row, { onConflict: "id" });

          if (error) {
            console.error(
              "[YUNJI /api/directory POST COACH] Supabase error:",
              error.message
            );
            return NextResponse.json(
              { ok: false, storage: "supabase", error: error.message },
              { status: 400 }
            );
          }

          return NextResponse.json(
            { ok: true, storage: "supabase", id: row.id },
            { status: 201 }
          );
        }

        if (body.type === "LEARNER" && body.learner) {
          const row = mapLearnerProfileToRow(body.learner, authUserId);
          const { error } = await supabase
            .from("learner_directory")
            .upsert(row, { onConflict: "id" });

          if (error) {
            console.error(
              "[YUNJI /api/directory POST LEARNER] Supabase error:",
              error.message
            );
            return NextResponse.json(
              { ok: false, storage: "supabase", error: error.message },
              { status: 400 }
            );
          }

          return NextResponse.json(
            { ok: true, storage: "supabase", id: row.id },
            { status: 201 }
          );
        }
      }
    }
  }

  // Fallback for demo / unconfirmed local accounts
  const mem = getDirectoryMemory();

  if (body.type === "COACH" && body.coach) {
    const idx = mem.coaches.findIndex((c) => c.id === body.coach!.id);
    if (idx >= 0) {
      mem.coaches[idx] = { ...body.coach, isRealRegistered: true };
    } else {
      mem.coaches.unshift({ ...body.coach, isRealRegistered: true });
    }
    return NextResponse.json(
      { ok: true, storage: "runtime-memory", totalCoaches: mem.coaches.length },
      { status: 201 }
    );
  }

  if (body.type === "LEARNER" && body.learner) {
    const idx = mem.learners.findIndex((l) => l.id === body.learner!.id);
    if (idx >= 0) {
      mem.learners[idx] = { ...body.learner, isRealRegistered: true };
    } else {
      mem.learners.unshift({ ...body.learner, isRealRegistered: true });
    }
    return NextResponse.json(
      { ok: true, storage: "runtime-memory", totalLearners: mem.learners.length },
      { status: 201 }
    );
  }

  return NextResponse.json(
    { ok: false, error: "MISSING_PAYLOAD" },
    { status: 400 }
  );
}
