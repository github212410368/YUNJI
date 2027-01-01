"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { TaiwanRegionSelector } from "@/components/ui/TaiwanRegionSelector";
import {
  AlphanumericCaptcha,
  generateCaptchaCode,
} from "@/components/auth/AlphanumericCaptcha";
import type { AppRoleMode, FitnessGoal } from "@/types/yunji";

type AuthView = "LOGIN_PASSWORD" | "LOGIN_OTP" | "REGISTER" | "VERIFY_EMAIL_OTP";

export default function LoginPage() {
  const router = useRouter();
  const loginWithAccount = useYunjiStore((s) => s.loginWithAccount);
  const registerAccount = useYunjiStore((s) => s.registerAccount);
  const sendLoginEmailOtp = useYunjiStore((s) => s.sendLoginEmailOtp);
  const resendSignupOtp = useYunjiStore((s) => s.resendSignupOtp);
  const verifyEmailOtp = useYunjiStore((s) => s.verifyEmailOtp);

  const [view, setView] = useState<AuthView>("LOGIN_PASSWORD");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Graphic Alphanumeric Captcha (英數混合真人驗證)
  const [captchaCode, setCaptchaCode] = useState<string>("K7P9M");
  const [captchaInput, setCaptchaInput] = useState<string>("");

  // Email 6-Digit OTP Verification State
  const [otpTargetEmail, setOtpTargetEmail] = useState<string>("");
  const [otpType, setOtpType] = useState<"signup" | "email">("signup");
  const [otpCodeInput, setOtpCodeInput] = useState<string>("");
  const [resendCooldown, setResendCooldown] = useState<number>(0);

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

  // Generate fresh client-side captcha on mount
  useEffect(() => {
    setCaptchaCode(generateCaptchaCode(5));
  }, []);

  // Countdown timer for resending email OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const refreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode(5));
    setCaptchaInput("");
  };

  const validateCaptchaOrFail = (): boolean => {
    if (captchaInput.trim().toUpperCase() !== captchaCode.toUpperCase()) {
      setErrorMsg("圖形英數驗證碼不正確，請重新輸入。");
      refreshCaptcha();
      return false;
    }
    return true;
  };

  // 1) Password Login (requires Graphic Alphanumeric Captcha)
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (!validateCaptchaOrFail()) return;

    setIsSubmitting(true);
    try {
      const res = await loginWithAccount(loginEmail, loginPassword);
      if (!res.ok) {
        setErrorMsg(res.error || "登入失敗，請確認帳號與密碼。");
        refreshCaptcha();
        return;
      }
      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2) Email OTP Login — Step 1 (requires Graphic Alphanumeric Captcha, then sends 6-digit email OTP)
  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (!validateCaptchaOrFail()) return;

    setIsSubmitting(true);
    try {
      const res = await sendLoginEmailOtp(loginEmail);
      if (!res.ok) {
        setErrorMsg(res.error || "寄送驗證碼失敗，請稍後再試。");
        refreshCaptcha();
        return;
      }
      setOtpTargetEmail(loginEmail.trim().toLowerCase());
      setOtpType("email");
      setOtpCodeInput("");
      setResendCooldown(60);
      setView("VERIFY_EMAIL_OTP");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3) Registration — Step 1 (requires Graphic Alphanumeric Captcha, then sends 6-digit Email OTP if Confirm Email is ON)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (regPassword !== regConfirmPassword) {
      setErrorMsg("兩次輸入的密碼不一致，請重新確認。");
      return;
    }
    if (!validateCaptchaOrFail()) return;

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
        refreshCaptcha();
        return;
      }

      if (res.needsEmailVerification && res.email) {
        setOtpTargetEmail(res.email);
        setOtpType("signup");
        setOtpCodeInput("");
        setResendCooldown(60);
        setView("VERIFY_EMAIL_OTP");
        return;
      }

      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4) Verify 6-Digit Email OTP (for both Signup & OTP Login)
  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    setIsSubmitting(true);
    try {
      const res = await verifyEmailOtp({
        email: otpTargetEmail,
        token: otpCodeInput,
        type: otpType,
      });
      if (!res.ok) {
        setErrorMsg(res.error || "信箱驗證碼錯誤或已過期。");
        return;
      }
      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5) Resend Email OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);
    try {
      const res =
        otpType === "signup"
          ? await resendSignupOtp(otpTargetEmail)
          : await sendLoginEmailOtp(otpTargetEmail);
      if (!res.ok) {
        setErrorMsg(res.error || "重寄失敗，請稍候再試。");
        return;
      }
      setInfoMsg("已重新寄出驗證碼，請至信箱（或垃圾郵件匣）查收。");
      setResendCooldown(60);
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchView = (next: AuthView) => {
    setErrorMsg(null);
    setInfoMsg(null);
    refreshCaptcha();
    setView(next);
  };

  return (
    <div className="min-h-full flex flex-col justify-center px-6 py-8 bg-white">
      {/* Clean Minimalist Title */}
      <div className="mb-8 space-y-1.5">
        <p className="text-xs font-bold tracking-widest text-[#FF5500]">
          YUNJI CLUB
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
          {view === "REGISTER"
            ? "建立雲集帳號"
            : view === "VERIFY_EMAIL_OTP"
              ? "輸入信箱驗證碼"
              : "歡迎回來"}
        </h1>
        <p className="text-xs text-[#6E6E73]">
          {view === "REGISTER"
            ? "完成真人圖形驗證與信箱驗證即可開始使用"
            : view === "VERIFY_EMAIL_OTP"
              ? `已發送 6 位數驗證碼至 ${otpTargetEmail}`
              : "你的口袋健身房＋隨身智能教練"}
        </p>
      </div>

      {/* Error / Info Alerts */}
      {errorMsg && (
        <div className="mb-5 flex items-start gap-2 rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]">
          <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {infoMsg && (
        <div className="mb-5 flex items-start gap-2 rounded-2xl bg-[#F6F6F7] px-4 py-3 text-xs font-semibold text-[#111111]">
          <ShieldCheck className="h-4 w-4 text-[#FF5500] shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* ==================== VIEW 1: VERIFY 6-DIGIT EMAIL OTP ==================== */}
      {view === "VERIFY_EMAIL_OTP" && (
        <form onSubmit={handleVerifyEmailOtp} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#111111]">
              信箱 6 位數驗證碼
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                required
                value={otpCodeInput}
                onChange={(e) =>
                  setOtpCodeInput(e.target.value.replace(/[^0-9]/g, ""))
                }
                placeholder="請輸入 6 位數字"
                className="w-full h-12 rounded-2xl bg-[#F6F6F7] pl-10 pr-4 text-lg font-bold tracking-[0.35em] text-[#111111] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>
            <p className="text-[11px] text-[#6E6E73] leading-relaxed">
              請檢查收件匣或垃圾郵件匣；若信件中附的是驗證按鈕，點擊確認後回此頁登入亦可完成開通。
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                驗證中...
              </>
            ) : (
              "確認驗證碼並進入"
            )}
          </button>

          <div className="flex items-center justify-between text-xs font-bold pt-1">
            <button
              type="button"
              onClick={() =>
                switchView(
                  otpType === "signup" ? "REGISTER" : "LOGIN_OTP"
                )
              }
              className="inline-flex items-center gap-1 text-[#6E6E73] hover:text-[#111111]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回修改信箱
            </button>

            <button
              type="button"
              disabled={resendCooldown > 0 || isSubmitting}
              onClick={handleResendOtp}
              className="text-[#FF5500] disabled:text-[#6E6E73]"
            >
              {resendCooldown > 0
                ? `重新寄送 (${resendCooldown}s)`
                : "重新寄送驗證碼"}
            </button>
          </div>
        </form>
      )}

      {/* ==================== VIEW 2: LOGIN (PASSWORD / EMAIL OTP) ==================== */}
      {(view === "LOGIN_PASSWORD" || view === "LOGIN_OTP") && (
        <div className="space-y-6">
          {/* Login Method Tabs */}
          <div className="flex gap-5 border-b border-border-subtle">
            <button
              type="button"
              onClick={() => switchView("LOGIN_PASSWORD")}
              className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                view === "LOGIN_PASSWORD"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73]"
              }`}
            >
              密碼登入
            </button>
            <button
              type="button"
              onClick={() => switchView("LOGIN_OTP")}
              className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                view === "LOGIN_OTP"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73]"
              }`}
            >
              信箱驗證碼登入
            </button>
          </div>

          <form
            onSubmit={
              view === "LOGIN_PASSWORD"
                ? handlePasswordLogin
                : handleSendLoginOtp
            }
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111]">
                電子郵件帳號
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 rounded-2xl bg-[#F6F6F7] pl-10 pr-4 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                />
              </div>
            </div>

            {view === "LOGIN_PASSWORD" && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#111111]">密碼</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="請輸入密碼"
                    className="w-full h-11 rounded-2xl bg-[#F6F6F7] pl-10 pr-10 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6E6E73]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Graphic Alphanumeric Captcha */}
            <AlphanumericCaptcha
              code={captchaCode}
              value={captchaInput}
              onChange={setCaptchaInput}
              onRefresh={refreshCaptcha}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  處理中...
                </>
              ) : view === "LOGIN_PASSWORD" ? (
                "登入"
              ) : (
                "發送信箱 6 位數驗證碼"
              )}
            </button>
          </form>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => switchView("REGISTER")}
              className="text-xs font-bold text-[#6E6E73] hover:text-[#111111]"
            >
              還沒有帳號？{" "}
              <span className="text-[#FF5500]">立即註冊 →</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: REGISTER ==================== */}
      {view === "REGISTER" && (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          {/* Role Switch */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRegRole("USER")}
              className={`rounded-2xl p-3 text-left transition-colors ${
                regRole === "USER"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F6F7] text-[#111111]"
              }`}
            >
              <UserRound className="h-4 w-4 text-[#FF5500] mb-1" />
              <p className="text-xs font-bold">一般學員</p>
            </button>
            <button
              type="button"
              onClick={() => setRegRole("COACH")}
              className={`rounded-2xl p-3 text-left transition-colors ${
                regRole === "COACH"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F6F7] text-[#111111]"
              }`}
            >
              <Briefcase className="h-4 w-4 text-[#FF5500] mb-1" />
              <p className="text-xs font-bold">申請成為教練</p>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111]">姓名或暱稱</label>
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="例如：陳宇軒"
              className="w-full h-11 rounded-2xl bg-[#F6F6F7] px-4 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111]">
              電子郵件（接收驗證碼用）
            </label>
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-11 rounded-2xl bg-[#F6F6F7] px-4 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111]">密碼</label>
              <input
                type="password"
                required
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="至少 6 碼"
                className="w-full h-11 rounded-2xl bg-[#F6F6F7] px-3.5 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111]">確認密碼</label>
              <input
                type="password"
                required
                minLength={6}
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder="再次輸入"
                className="w-full h-11 rounded-2xl bg-[#F6F6F7] px-3.5 text-sm text-[#111111] placeholder:text-[#6E6E73] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111]">主要目標</label>
            <div className="flex flex-wrap gap-1.5">
              {FITNESS_GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setRegGoal(g)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                    regGoal === g
                      ? "bg-[#111111] text-white"
                      : "bg-[#F6F6F7] text-[#111111]"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111]">
              所在地區（僅供附近 10km 配對）
            </label>
            <TaiwanRegionSelector
              value={regDistrictId}
              onChange={setRegDistrictId}
            />
          </div>

          {/* Graphic Alphanumeric Captcha */}
          <AlphanumericCaptcha
            code={captchaCode}
            value={captchaInput}
            onChange={setCaptchaInput}
            onRefresh={refreshCaptcha}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                送出驗證中...
              </>
            ) : (
              "發送信箱驗證碼並註冊"
            )}
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => switchView("LOGIN_PASSWORD")}
              className="text-xs font-bold text-[#6E6E73] hover:text-[#111111]"
            >
              已經有帳號？ <span className="text-[#FF5500]">返回登入 →</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
