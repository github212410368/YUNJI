import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthContext } from "@/lib/server/auth";
import { getServerMockDb } from "@/lib/server/mockDb";

/**
 * POST /api/sessions/[id]/token
 * 核發即時視訊教室 Room Token（支援 LiveKit / Agora SDK 替換）。
 *
 * 正式環境整合 LiveKit 時：
 *   npm install livekit-server-sdk
 *   const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity: auth.userId })
 *   at.addGrant({ roomJoin: true, room: session.meetingRoomCode, canPublish: true, canSubscribe: true })
 *   return await at.toJwt()
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await getAuthContext(req);
  const db = getServerMockDb();

  const session = db.sessions.find((s) => s.id === id);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "SESSION_NOT_FOUND" },
      { status: 404 }
    );
  }

  const isBooked = db.bookedSessionIds.has(session.id);
  const isCoach = auth.role === "COACH" || auth.role === "ADMIN";

  if (!isBooked && !isCoach) {
    return NextResponse.json(
      {
        ok: false,
        error: "FORBIDDEN_NOT_BOOKED",
        message: "請先預約此視訊課程後方可取得入場憑證。",
      },
      { status: 403 }
    );
  }

  const isLiveKitConfigured = Boolean(
    process.env.LIVEKIT_API_KEY &&
      process.env.LIVEKIT_API_SECRET &&
      process.env.NEXT_PUBLIC_LIVEKIT_URL
  );

  // 模擬短期簽章 Token（正式上線請以 livekit-server-sdk AccessToken 產生標準 JWT）
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 90;
  const mockSignature = crypto
    .createHmac("sha256", process.env.LIVEKIT_API_SECRET || "yunji_dev_secret")
    .update(`${session.meetingRoomCode}:${auth.userId}:${expiresAt}`)
    .digest("base64url");

  return NextResponse.json({
    ok: true,
    provider: isLiveKitConfigured ? "livekit" : "mock-webrtc",
    serverUrl:
      process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://mock.livekit.yunji.app",
    roomName: session.meetingRoomCode,
    participantIdentity: auth.userId,
    token: `yunji_room_${mockSignature}`,
    expiresAt,
    grants: {
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true, // 用於傳輸 AI 動作矯正即時字幕資料軌
    },
  });
}
