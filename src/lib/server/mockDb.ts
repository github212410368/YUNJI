/**
 * 伺服器端記憶體模擬資料庫（In-Memory Dev Repository）
 *
 * 讓所有 /api/* Route Handlers 在尚未連線正式 PostgreSQL / Supabase 前即可直接運作測試；
 * 正式環境可將各方法實作替換為 PrismaClient 或 Supabase RPC (`book_session_with_split` 等)。
 */
import {
  calculateRevenueSplit,
  SEED_CHALLENGES,
  SEED_COACH_APPLICATION,
  SEED_COACHES,
  SEED_COMMUNITY_POSTS,
  SEED_COURSES,
  SEED_ORDERS,
  SEED_SESSIONS,
  SEED_SUBSCRIPTION_PLANS,
  SEED_TODAY_HABIT_LOG,
  SEED_TOKEN_PACKS,
  SEED_USER,
  SEED_WALLET_TRANSACTIONS,
} from "@/data/mockSeed";
import type {
  Challenge,
  CoachApplication,
  CoachProfile,
  CommunityPost,
  Course,
  HabitLog,
  Order,
  Session,
  SubscriptionPlan,
  TokenTopUpPack,
  User,
  WalletTransaction,
} from "@/types/yunji";

interface ServerMockStore {
  user: User;
  coaches: CoachProfile[];
  courses: Course[];
  sessions: Session[];
  bookedSessionIds: Set<string>;
  tokenPacks: TokenTopUpPack[];
  subscriptionPlans: SubscriptionPlan[];
  orders: Order[];
  transactions: WalletTransaction[];
  todayHabit: HabitLog;
  posts: CommunityPost[];
  challenges: Challenge[];
  coachApplication: CoachApplication;
  processedIdempotencyKeys: Map<string, { orderId: string; balanceAfter: number }>;
}

const globalForYunji = globalThis as unknown as {
  __yunjiMockDb?: ServerMockStore;
};

export function getServerMockDb(): ServerMockStore {
  if (!globalForYunji.__yunjiMockDb) {
    globalForYunji.__yunjiMockDb = {
      user: structuredClone(SEED_USER),
      coaches: structuredClone(SEED_COACHES),
      courses: structuredClone(SEED_COURSES),
      sessions: structuredClone(SEED_SESSIONS),
      bookedSessionIds: new Set(["ses_01"]),
      tokenPacks: structuredClone(SEED_TOKEN_PACKS),
      subscriptionPlans: structuredClone(SEED_SUBSCRIPTION_PLANS),
      orders: structuredClone(SEED_ORDERS),
      transactions: structuredClone(SEED_WALLET_TRANSACTIONS),
      todayHabit: structuredClone(SEED_TODAY_HABIT_LOG),
      posts: structuredClone(SEED_COMMUNITY_POSTS),
      challenges: structuredClone(SEED_CHALLENGES),
      coachApplication: structuredClone(SEED_COACH_APPLICATION),
      processedIdempotencyKeys: new Map(),
    };
  }
  return globalForYunji.__yunjiMockDb;
}

export function serverBookSessionWithSplit(params: {
  userId: string;
  sessionId?: string;
  coachId?: string;
  slotLabel?: string;
}) {
  const db = getServerMockDb();

  let targetSession = params.sessionId
    ? db.sessions.find((s) => s.id === params.sessionId)
    : undefined;

  if (!targetSession && params.coachId) {
    const coach = db.coaches.find((c) => c.id === params.coachId);
    if (!coach) {
      return { ok: false as const, status: 404, error: "COACH_NOT_FOUND" };
    }
    if (db.user.tokenBalance < coach.hourlyTokens) {
      return {
        ok: false as const,
        status: 402,
        error: "INSUFFICIENT_BALANCE",
        requiredTokens: coach.hourlyTokens,
        currentBalance: db.user.tokenBalance,
      };
    }

    const newSession: Session = {
      id: `ses_api_${Date.now()}`,
      courseId: `direct_${coach.id}`,
      courseTitle: `${coach.name} 1對1 專屬視訊指導`,
      coachId: coach.id,
      coachName: `${coach.name} ${coach.englishName}`,
      category: coach.categories[0],
      format: "ONE_ON_ONE",
      mode: coach.mode,
      tokenPrice: coach.hourlyTokens,
      platformCommissionRate: coach.platformCommissionRate,
      scheduledDate: new Date().toISOString().slice(0, 10),
      startTime: params.slotLabel?.replace(/[^\d:]/g, "") || "19:30",
      endTime: "20:20",
      maxParticipants: 1,
      enrolledCount: 0,
      videoStatus: "LIVE",
      meetingRoomCode: `YJ-API-${String(Date.now()).slice(-4)}`,
      locationLabel: coach.location,
    };
    db.sessions.unshift(newSession);
    targetSession = newSession;
  }

  if (!targetSession) {
    return { ok: false as const, status: 404, error: "SESSION_NOT_FOUND" };
  }

  if (db.bookedSessionIds.has(targetSession.id)) {
    return {
      ok: false as const,
      status: 409,
      error: "ALREADY_BOOKED",
      session: targetSession,
    };
  }

  if (targetSession.enrolledCount >= targetSession.maxParticipants) {
    return { ok: false as const, status: 409, error: "SESSION_FULL" };
  }

  if (db.user.tokenBalance < targetSession.tokenPrice) {
    return {
      ok: false as const,
      status: 402,
      error: "INSUFFICIENT_BALANCE",
      requiredTokens: targetSession.tokenPrice,
      currentBalance: db.user.tokenBalance,
    };
  }

  const revenueSplit = calculateRevenueSplit(
    targetSession.tokenPrice,
    targetSession.platformCommissionRate
  );
  const nextBalance = db.user.tokenBalance - targetSession.tokenPrice;
  const orderId = `ord_api_${Date.now()}`;
  const nowStr = new Date().toISOString();

  db.user.tokenBalance = nextBalance;
  targetSession.enrolledCount += 1;
  db.bookedSessionIds.add(targetSession.id);

  const order: Order = {
    id: orderId,
    userId: params.userId,
    itemType: "SINGLE_SESSION",
    itemId: targetSession.id,
    itemTitle: targetSession.courseTitle,
    coachId: targetSession.coachId,
    coachName: targetSession.coachName,
    tokensPaid: targetSession.tokenPrice,
    twdPaid: 0,
    revenueSplit,
    status: "PAID",
    createdAt: nowStr,
  };

  const transaction: WalletTransaction = {
    id: `tx_api_${Date.now()}`,
    userId: params.userId,
    orderId,
    title: `預約排程：${targetSession.courseTitle}`,
    amount: -targetSession.tokenPrice,
    balanceAfter: nextBalance,
    timestamp: "剛剛",
    category: "SESSION_BOOKING",
    coachName: targetSession.coachName,
    revenueSplit,
  };

  db.orders.unshift(order);
  db.transactions.unshift(transaction);

  return {
    ok: true as const,
    status: 201,
    session: targetSession,
    order,
    transaction,
    revenueSplit,
    balanceAfter: nextBalance,
  };
}
