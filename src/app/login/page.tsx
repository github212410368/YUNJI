"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  UserRound,
  Zap,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { TAIWAN_DISTRICTS } from "@/lib/geo";
import { isSupabaseConfigured } from "@/lib/supabase";
import { Button, Card } from "@/components/ui";
import type { AppRoleMode, FitnessGoal } from "@/types/yunji";

export default function LoginPage() {
  const router = useRouter();
  const loginWithAccount = useYunjiStore((s) => s.loginWithAccount);
  const registerAccount = useYunjiStore((s) => s.registerAccount);
  const supabaseLive = isSupabaseConfigured();

  const [view, setView] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register Form State
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regRole, setRegRole] = useState<AppRoleMode>("USER");
  const [regGoal, setRegGoal] = useState<FitnessGoal>("減脂");
  const [regDistrictId, setRegDistrictId] = useState<string>("ntpc_tamsui");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await loginWithAccount(loginEmail, loginPassword);
      if (!res.ok) {
        setErrorMsg(res.error || "登入失敗，請再試一次。");
        return;
      }
      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    if (regPassword !== regConfirmPassword) {
      setErrorMsg("兩次輸入的密碼不一致，請重新確認。");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await registerAccount({
        name: regName,
        email: regEmail,
        password: regPassword,
        defaultRole: regRole,
        primaryGoal: regGoal,
        districtId: regDistrictId,
      });
      if (!res.ok) {
        setErrorMsg(res.error || "註冊失敗，請檢查欄位。");
        return;
      }
      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (email: string) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await loginWithAccount(email, "123456");
      if (res.ok) {
        router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col justify-center py-6 px-5 bg-white">
      {/* Brand Header (Facebook-inspired clean centered identity) */}
      <div className="text-center mb-6 space-y-2">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500] shadow-md">
          <Zap className="h-7 w-7 fill-current stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111111]">
            雲集 <span className="font-display text-[#FF5500]">YUNJI</span>
          </h1>
          <p className="text-xs text-text-muted mt-1">
            {view === "LOGIN"
              ? "你的口袋健身房＋隨身智能教練"
              : "建立專屬帳號，開始你的智慧健身或教練事業"}
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs text-[#991B1B]">
          <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {view === "LOGIN" ? (
        /* ======================== LOGIN VIEW ======================== */
        <div className="space-y-4">
          <Card variant="default" padding="lg" className="space-y-4">
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="login-email"
                  className="text-xs font-bold text-[#111111]"
                >
                  電子郵件帳號
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-11 rounded-xl bg-[#F5F6F8] border border-border-subtle pl-10 pr-3 text-sm text-[#111111] placeholder:text-text-muted focus:outline-none focus:bg-white focus:border-[#111111]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="login-password"
                  className="text-xs font-bold text-[#111111]"
                >
                  密碼
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="請輸入密碼"
                    className="w-full h-11 rounded-xl bg-[#F5F6F8] border border-border-subtle pl-10 pr-10 text-sm text-[#111111] placeholder:text-text-muted focus:outline-none focus:bg-white focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "隱藏密碼" : "顯示密碼"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-[#111111]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                fullWidth
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    連線驗證中…
                  </>
                ) : (
                  "登入雲集 YUNJI"
                )}
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border-subtle" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] text-text-muted">
                  還沒有帳號嗎？
                </span>
              </div>
            </div>

            <Button
              type="button"
              size="lg"
              variant="accent"
              fullWidth
              onClick={() => {
                setErrorMsg(null);
                setView("REGISTER");
              }}
            >
              <UserPlus className="h-4 w-4" />
              建立新帳號（註冊）
            </Button>
          </Card>

          {/* 1-Click Demo Account Quick Sign-in */}
          <div className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 space-y-2.5">
            <p className="text-[11px] font-bold text-[#111111] text-center">
              一鍵體驗示範帳號（免輸入密碼）
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin("demo@yunji.app")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-border-subtle py-2.5 px-2 text-xs font-bold text-[#111111] hover:border-[#111111] active:scale-95 transition-all"
              >
                <UserRound className="h-3.5 w-3.5 text-[#FF5500]" />
                示範學員登入
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin("coach@yunji.app")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-border-subtle py-2.5 px-2 text-xs font-bold text-[#111111] hover:border-[#111111] active:scale-95 transition-all"
              >
                <Briefcase className="h-3.5 w-3.5 text-[#111111]" />
                示範教練登入
              </button>
            </div>
            <p className="text-[10px] text-text-muted text-center">
              學員：`demo@yunji.app`｜教練：`coach@yunji.app`（密碼皆 `123456`）
            </p>
          </div>
        </div>
      ) : (
        /* ======================== REGISTER VIEW ======================== */
        <Card variant="default" padding="lg" className="space-y-4">
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            {/* Choose Identity: Learner vs Coach */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111]">
                選擇你的主要身分（登入後仍可隨時切換）
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole("USER")}
                  className={`flex flex-col items-start gap-1 rounded-xl p-2.5 border text-left transition-all ${
                    regRole === "USER"
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-[#F5F6F8] text-[#111111] border-border-subtle"
                  }`}
                >
                  <UserRound
                    className={`h-4 w-4 ${
                      regRole === "USER" ? "text-[#FF5500]" : "text-text-secondary"
                    }`}
                  />
                  <span className="text-xs font-bold">我是用戶（學員）</span>
                  <span
                    className={`text-[10px] ${
                      regRole === "USER" ? "text-white/75" : "text-text-muted"
                    }`}
                  >
                    找教練・記熱量・上課
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRegRole("COACH")}
                  className={`flex flex-col items-start gap-1 rounded-xl p-2.5 border text-left transition-all ${
                    regRole === "COACH"
                      ? "bg-[#FF5500] text-white border-[#FF5500]"
                      : "bg-[#F5F6F8] text-[#111111] border-border-subtle"
                  }`}
                >
                  <Briefcase
                    className={`h-4 w-4 ${
                      regRole === "COACH" ? "text-white" : "text-text-secondary"
                    }`}
                  />
                  <span className="text-xs font-bold">我是教練</span>
                  <span
                    className={`text-[10px] ${
                      regRole === "COACH" ? "text-white/85" : "text-text-muted"
                    }`}
                  >
                    看客戶排程・管課程
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="reg-name"
                className="text-xs font-bold text-[#111111]"
              >
                姓名或暱稱
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="例如：林小美 / Alex"
                className="w-full h-10 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-sm text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="reg-email"
                className="text-xs font-bold text-[#111111]"
              >
                電子郵件帳號
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-10 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-sm text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="reg-password"
                  className="text-xs font-bold text-[#111111]"
                >
                  設定密碼
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="至少 6 碼"
                  className="w-full h-10 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-sm text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="reg-confirm"
                  className="text-xs font-bold text-[#111111]"
                >
                  確認密碼
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="再輸入一次"
                  className="w-full h-10 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-sm text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
            </div>

            {/* Privacy-Safe District Selector */}
            <div className="space-y-1">
              <label
                htmlFor="reg-district"
                className="text-xs font-bold text-[#111111]"
              >
                所在行政區（僅用於附近配對，絕不公開精準定位）
              </label>
              <select
                id="reg-district"
                value={regDistrictId}
                onChange={(e) => setRegDistrictId(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-xs font-semibold text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111]"
              >
                {TAIWAN_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Fitness Goal / Specialty */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111]">
                {regRole === "COACH" ? "主要教學方向" : "目前健身目標"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FITNESS_GOALS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setRegGoal(goal)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                      regGoal === goal
                        ? "bg-[#111111] text-white border-[#111111]"
                        : "bg-white text-text-secondary border-border-subtle"
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              variant="accent"
              fullWidth
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  建立雲端帳號中…
                </>
              ) : (
                "完成註冊並開始使用"
              )}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setView("LOGIN");
            }}
            className="w-full text-center text-xs font-semibold text-text-secondary hover:text-[#111111] pt-1"
          >
            已經有帳號了？<span className="text-[#FF5500] underline ml-1">直接登入</span>
          </button>
        </Card>
      )}
      {supabaseLive && (
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-text-muted">
          <Cloud className="h-3.5 w-3.5 text-[#10B981]" />
          <span>已連線 Supabase 雲端資料庫・跨裝置即時同步</span>
        </div>
      )}
    </div>
  );
}
