import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/server/auth";
import { getServerMockDb } from "@/lib/server/mockDb";
import type { CoachTier, CourseCategory } from "@/types/yunji";

export async function GET() {
  const db = getServerMockDb();
  return NextResponse.json({
    ok: true,
    data: db.coachApplication,
  });
}

interface CoachApplicationPayload {
  targetTier?: CoachTier;
  selectedCategories: CourseCategory[];
  specialtyMuscleGroups: string[];
  transformationPhotoUrl?: string;
  transformationStory: string;
  bodyFatChangeSummary?: string;
  certificationSummary?: string;
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);

  let body: CoachApplicationPayload;
  try {
    body = (await req.json()) as CoachApplicationPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  if (!body.specialtyMuscleGroups || body.specialtyMuscleGroups.length === 0) {
    return NextResponse.json(
      { ok: false, error: "MUSCLE_GROUPS_REQUIRED" },
      { status: 400 }
    );
  }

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
    specialtyMuscleGroups: body.specialtyMuscleGroups,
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
      "已透過 API 受理申請！教研團隊將於 3 個工作日內通知線上試教。",
    submittedAt: today,
    updatedAt: today,
  };

  return NextResponse.json(
    {
      ok: true,
      data: db.coachApplication,
    },
    { status: 201 }
  );
}
