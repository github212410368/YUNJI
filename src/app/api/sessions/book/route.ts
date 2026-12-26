import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/server/auth";
import { serverBookSessionWithSplit } from "@/lib/server/mockDb";

interface BookSessionBody {
  sessionId?: string;
  coachId?: string;
  slotLabel?: string;
}

/**
 * POST /api/sessions/book
 * 預約一對一或多人小班視訊課程，自動執行餘額檢核與 15%–30% 平台／教練拆帳。
 * 正式環境請改呼叫 Supabase RPC `book_session_with_split(p_user_id, p_session_id)`。
 */
export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);

  let body: BookSessionBody;
  try {
    body = (await req.json()) as BookSessionBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  if (!body.sessionId && !body.coachId) {
    return NextResponse.json(
      { ok: false, error: "MISSING_SESSION_OR_COACH_ID" },
      { status: 400 }
    );
  }

  const result = serverBookSessionWithSplit({
    userId: auth.userId,
    sessionId: body.sessionId,
    coachId: body.coachId,
    slotLabel: body.slotLabel,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.status });
  }

  return NextResponse.json(
    {
      ok: true,
      session: result.session,
      order: result.order,
      transaction: result.transaction,
      revenueSplit: result.revenueSplit,
      balanceAfter: result.balanceAfter,
    },
    { status: 201 }
  );
}
