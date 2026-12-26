import { NextRequest, NextResponse } from "next/server";
import { getServerMockDb } from "@/lib/server/mockDb";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const tier = searchParams.get("tier");
  const category = searchParams.get("category");
  const onlineOnly = searchParams.get("onlineOnly") === "true";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const db = getServerMockDb();
  const data = db.coaches.filter((coach) => {
    const matchTier = !tier || tier === "ALL" || coach.tier === tier;
    const matchCategory =
      !category ||
      category === "ALL" ||
      coach.categories.some((c) => c === category);
    const matchOnline = !onlineOnly || coach.isOnlineNow;
    const matchQuery =
      !q ||
      coach.name.toLowerCase().includes(q) ||
      coach.englishName.toLowerCase().includes(q) ||
      coach.credentials.some((c) => c.toLowerCase().includes(q)) ||
      coach.specialties.some((s) => s.toLowerCase().includes(q));

    return matchTier && matchCategory && matchOnline && matchQuery;
  });

  return NextResponse.json({
    ok: true,
    total: data.length,
    data,
  });
}
