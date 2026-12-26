/**
 * 雲集 YUNJI 前端 API 雙模式抽象層
 *
 * - NEXT_PUBLIC_API_MODE="mock"（預設）：直接讀取本地種子資料，零延遲離線預覽
 * - NEXT_PUBLIC_API_MODE="http"：呼叫 Next.js App Router /api/* Route Handlers
 *   （對接 Prisma / Supabase / ECPay / Stripe / LiveKit）
 */
import {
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
  FitnessGoal,
  HabitLog,
  MealPeriod,
  MealVisionResult,
  Order,
  Session,
  SubscriptionPlan,
  TokenTopUpPack,
  User,
  WalletTransaction,
} from "@/types/yunji";

export interface AnalyzeFoodPhotoPayload {
  imageBase64: string;
  mimeType: string;
  fitnessGoal: FitnessGoal;
  mealTypeHint?: MealPeriod;
}

export interface AnalyzeFoodPhotoResponse {
  ok: boolean;
  mode: "gemini" | "demo";
  model?: string;
  demoNotice?: string;
  result: MealVisionResult;
}

export interface BookSessionApiResult {
  ok: boolean;
  session?: Session;
  order?: Order;
  transaction?: WalletTransaction;
  balanceAfter?: number;
  error?: string;
}

export interface RoomTokenResult {
  ok: boolean;
  provider: string;
  serverUrl: string;
  roomName: string;
  token: string;
  expiresAt: number;
}

export interface YunjiApiClient {
  getCurrentUser(): Promise<User>;
  getCoaches(params?: {
    tier?: string;
    category?: string;
    onlineOnly?: boolean;
    q?: string;
  }): Promise<CoachProfile[]>;
  getCourses(params?: {
    category?: string;
    format?: string;
  }): Promise<Course[]>;
  getSessions(): Promise<Session[]>;
  bookSession(payload: {
    sessionId?: string;
    coachId?: string;
    slotLabel?: string;
  }): Promise<BookSessionApiResult>;
  issueSessionRoomToken(sessionId: string): Promise<RoomTokenResult>;
  getTokenPacks(): Promise<TokenTopUpPack[]>;
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getOrders(): Promise<Order[]>;
  getWalletTransactions(): Promise<WalletTransaction[]>;
  getTodayHabitLog(): Promise<HabitLog>;
  getCommunityFeed(category?: string): Promise<CommunityPost[]>;
  getChallenges(): Promise<Challenge[]>;
  getCoachApplication(): Promise<CoachApplication>;
  analyzeFoodPhoto(
    payload: AnalyzeFoodPhotoPayload
  ): Promise<AnalyzeFoodPhotoResponse>;
}

async function callAnalyzeFoodApi(
  payload: AnalyzeFoodPhotoPayload
): Promise<AnalyzeFoodPhotoResponse> {
  const res = await fetch("/api/ai/analyze-food", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => null)) as
    | (AnalyzeFoodPhotoResponse & { message?: string; error?: string })
    | null;

  if (!res.ok || !data?.ok) {
    const errMsg =
      data?.message ||
      data?.error ||
      `AI 食物辨識請求失敗（HTTP ${res.status}）`;
    throw new Error(errMsg);
  }

  return data;
}

class MockYunjiApiClient implements YunjiApiClient {
  async getCurrentUser() {
    return SEED_USER;
  }
  async getCoaches() {
    return SEED_COACHES;
  }
  async getCourses() {
    return SEED_COURSES;
  }
  async getSessions() {
    return SEED_SESSIONS;
  }
  async bookSession() {
    return { ok: true, balanceAfter: SEED_USER.tokenBalance };
  }
  async issueSessionRoomToken(sessionId: string): Promise<RoomTokenResult> {
    return {
      ok: true,
      provider: "mock-webrtc",
      serverUrl: "wss://mock.livekit.yunji.app",
      roomName: sessionId,
      token: "mock_room_token",
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    };
  }
  async getTokenPacks() {
    return SEED_TOKEN_PACKS;
  }
  async getSubscriptionPlans() {
    return SEED_SUBSCRIPTION_PLANS;
  }
  async getOrders() {
    return SEED_ORDERS;
  }
  async getWalletTransactions() {
    return SEED_WALLET_TRANSACTIONS;
  }
  async getTodayHabitLog() {
    return SEED_TODAY_HABIT_LOG;
  }
  async getCommunityFeed() {
    return SEED_COMMUNITY_POSTS;
  }
  async getChallenges() {
    return SEED_CHALLENGES;
  }
  async getCoachApplication() {
    return SEED_COACH_APPLICATION;
  }
  async analyzeFoodPhoto(payload: AnalyzeFoodPhotoPayload) {
    return callAnalyzeFoodApi(payload);
  }
}

class HttpYunjiApiClient implements YunjiApiClient {
  async getCurrentUser() {
    return SEED_USER;
  }

  async getCoaches(params?: {
    tier?: string;
    category?: string;
    onlineOnly?: boolean;
    q?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.tier) query.set("tier", params.tier);
    if (params?.category) query.set("category", params.category);
    if (params?.onlineOnly) query.set("onlineOnly", "true");
    if (params?.q) query.set("q", params.q);
    const res = await fetch(`/api/coaches?${query.toString()}`);
    const json = (await res.json()) as { data: CoachProfile[] };
    return json.data;
  }

  async getCourses(params?: { category?: string; format?: string }) {
    const query = new URLSearchParams();
    if (params?.category) query.set("category", params.category);
    if (params?.format) query.set("format", params.format);
    const res = await fetch(`/api/courses?${query.toString()}`);
    const json = (await res.json()) as { data: Course[] };
    return json.data;
  }

  async getSessions() {
    const res = await fetch("/api/sessions");
    const json = (await res.json()) as { data: Session[] };
    return json.data;
  }

  async bookSession(payload: {
    sessionId?: string;
    coachId?: string;
    slotLabel?: string;
  }) {
    const res = await fetch("/api/sessions/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as BookSessionApiResult;
  }

  async issueSessionRoomToken(sessionId: string) {
    const res = await fetch(`/api/sessions/${sessionId}/token`, {
      method: "POST",
    });
    return (await res.json()) as RoomTokenResult;
  }

  async getTokenPacks() {
    return SEED_TOKEN_PACKS;
  }
  async getSubscriptionPlans() {
    return SEED_SUBSCRIPTION_PLANS;
  }
  async getOrders() {
    return SEED_ORDERS;
  }
  async getWalletTransactions() {
    return SEED_WALLET_TRANSACTIONS;
  }
  async getTodayHabitLog() {
    return SEED_TODAY_HABIT_LOG;
  }

  async getCommunityFeed(category?: string) {
    const query = category ? `?category=${encodeURIComponent(category)}` : "";
    const res = await fetch(`/api/community/posts${query}`);
    const json = (await res.json()) as { data: CommunityPost[] };
    return json.data;
  }

  async getChallenges() {
    return SEED_CHALLENGES;
  }

  async getCoachApplication() {
    const res = await fetch("/api/coach-applications");
    const json = (await res.json()) as { data: CoachApplication };
    return json.data;
  }

  async analyzeFoodPhoto(payload: AnalyzeFoodPhotoPayload) {
    return callAnalyzeFoodApi(payload);
  }
}

export const yunjiApi: YunjiApiClient =
  process.env.NEXT_PUBLIC_API_MODE === "http"
    ? new HttpYunjiApiClient()
    : new MockYunjiApiClient();

export async function analyzeFoodPhoto(
  payload: AnalyzeFoodPhotoPayload
): Promise<AnalyzeFoodPhotoResponse> {
  return yunjiApi.analyzeFoodPhoto(payload);
}
