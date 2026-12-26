import type { NextRequest } from "next/server";
import { SEED_USER } from "@/data/mockSeed";

export interface AuthContext {
  userId: string;
  email: string;
  role: "LEARNER" | "COACH" | "ADMIN";
  authProvider: "mock" | "supabase";
}

/**
 * 解析目前請求之認證身分。
 *
 * 正式環境串接 Supabase Auth 時：
 * 1. 安裝 `@supabase/ssr` 與 `@supabase/supabase-js`
 * 2. 透過 `createServerClient(cookies)` 呼叫 `supabase.auth.getUser()`
 * 3. 查表 `public.users` 取得對應 `userId` 與角色
 */
export async function getAuthContext(req?: NextRequest): Promise<AuthContext> {
  const bearer = req?.headers.get("authorization");
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured && bearer?.startsWith("Bearer ")) {
    // TODO: 以 supabase.auth.getUser(token) 驗證真實 JWT 並映射至 public.users
    return {
      userId: SEED_USER.id,
      email: SEED_USER.email,
      role: "LEARNER",
      authProvider: "supabase",
    };
  }

  return {
    userId: SEED_USER.id,
    email: SEED_USER.email,
    role: "LEARNER",
    authProvider: "mock",
  };
}
