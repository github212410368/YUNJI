import { NextRequest, NextResponse } from "next/server";
import { getServerMockDb } from "@/lib/server/mockDb";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const category = searchParams.get("category");
  const format = searchParams.get("format"); // PACK | SINGLE | ALL

  const db = getServerMockDb();
  const data = db.courses.filter((course) => {
    const matchCat =
      !category || category === "ALL" || course.category === category;
    const matchFormat =
      !format ||
      format === "ALL" ||
      (format === "PACK" ? Boolean(course.isBundlePack) : !course.isBundlePack);
    return matchCat && matchFormat;
  });

  return NextResponse.json({
    ok: true,
    total: data.length,
    data,
  });
}
