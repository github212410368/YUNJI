import { NextResponse } from "next/server";
import { getServerMockDb } from "@/lib/server/mockDb";

export async function GET() {
  const db = getServerMockDb();
  return NextResponse.json({
    ok: true,
    total: db.sessions.length,
    bookedSessionIds: Array.from(db.bookedSessionIds),
    data: db.sessions,
  });
}
