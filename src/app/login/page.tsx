"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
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

type AuthView = "LOGIN_PASSWORD" | "LOGIN_LINK" | "REGISTER" | "CHECK_EMAIL_LINK";

function LineIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current shrink-0" aria-hidden="true">
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function mapAuthErrorCode(code: string, lineName?: string | null): string {
  switch (code) {
    case "line_cancelled":
      return "您已取消 LINE 登入授權。";
    case "line_state_invalid":
      return "LINE 登入安全驗證已逾期，請重新點擊「使用 LINE 帳號登入」。";
    case "line_not_configured":
      return "尚未設定 LINE 登入頻道參數，請先使用信箱登入。";
    case "line_missing_service_key":
      return `LINE 身分驗證已成功${lineName ? `（嗨 ${lineName}）` : ""}！請管理員於 Vercel 補上 SUPABASE_SERVICE_ROLE_KEY 後即可自動同步雲端帳號登入。`;
    case "line_token_failed":
    case "line_profile_failed":
      return "LINE 授權回傳失敗，請確認 LINE Developers 的 Callback URL 設定後再試。";
    case "line_supabase_failed":
    case "line_session_failed":
      return "LINE 帳號同步至雲端資料庫失敗，請稍後再試。";
    default:
      return "第三方登入未完成，請重試或改用信箱登入。";
  }
}

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginWithAccount = useYunjiStore((s) => s.loginWithAccount);
  const registerAccount = useYunjiStore((s) => s.registerAccount);
  const sendLoginEmailOtp = useYunjiStore((s) => s.sendLoginEmailOtp);
  const resendSignupOtp = useYunjiStore((s) => s.resendSignupOtp);
  const loginWithOAuthProvider = useYunjiStore((s) => s.loginWithOAuthProvider);

  const [view, setView] = useState<AuthView>("LOGIN_PASSWORD");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateEmailHint, setDuplicateEmailHint] = useState<string | null>(
    null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [socialLoading, setSocialLoading] = useState<
    "line" | "google" | "facebook" | null
  >(null);

  // Graphic Alphanumeric Captcha (英數混合真人驗證)
  const [captchaCode, setCaptchaCode] = useState<string>("K7P9M");
  const [captchaInput, setCaptchaInput] = useState<string>("");

  // Email Confirmation Link State
  const [targetEmail, setTargetEmail] = useState<string>("");
  const [linkPurpose, setLinkPurpose] = useState<"signup" | "login">("signup");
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

  // Generate fresh client-side captcha on mount & read any OAuth redirect error
  useEffect(() => {
    setCaptchaCode(generateCaptchaCode(5));
    const authErr = searchParams.get("auth_error");
    if (authErr) {
      setErrorMsg(mapAuthErrorCode(authErr, searchParams.get("line_name")));
    }
  }, [searchParams]);

  // Countdown timer for resending confirmation email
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

  // Social Login Handlers
  const handleLineLogin = () => {
    if (socialLoading || isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setSocialLoading("line");
    window.location.href = "/api/auth/line";
  };

  const handleOAuthLogin = async (provider: "google" | "facebook") => {
    if (socialLoading || isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setSocialLoading(provider);
    try {
      const res = await loginWithOAuthProvider(provider);
      if (!res.ok) {
        setErrorMsg(res.error || "第三方登入啟動失敗。");
        setSocialLoading(null);
      }
    } catch {
      setErrorMsg("第三方登入連線失敗，請稍後再試。");
      setSocialLoading(null);
    }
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

  // 2) Passwordless Email Link Login (requires Graphic Alphanumeric Captcha)
  const handleSendLoginLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (!validateCaptchaOrFail()) return;

    setIsSubmitting(true);
    try {
      const res = await sendLoginEmailOtp(loginEmail);
      if (!res.ok) {
        setErrorMsg(res.error || "寄送認證連結失敗，請稍後再試。");
        refreshCaptcha();
        return;
      }
      setTargetEmail(loginEmail.trim().toLowerCase());
      setLinkPurpose("login");
      setResendCooldown(60);
      setView("CHECK_EMAIL_LINK");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3) Registration (requires Graphic Alphanumeric Captcha -> sends Email Confirmation Link)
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
        setDuplicateEmailHint(res.alreadyRegistered ? res.email || regEmail : null);
        refreshCaptcha();
        return;
      }

      if (res.needsEmailVerification && res.email) {
        setTargetEmail(res.email);
        setLinkPurpose("signup");
        setResendCooldown(60);
        setView("CHECK_EMAIL_LINK");
        return;
      }

      router.replace(res.roleMode === "COACH" ? "/coach" : "/home");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4) Resend Email Confirmation / Login Link
  const handleResendLink = async () => {
    if (resendCooldown > 0 || isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);
    try {
      const res =
        linkPurpose === "signup"
          ? await resendSignupOtp(targetEmail)
          : await sendLoginEmailOtp(targetEmail);
      if (!res.ok) {
        setErrorMsg(res.error || "重寄認證信失敗，請稍候再試。");
        return;
      }
      setInfoMsg("已重新寄出認證連結信，請至信箱（或垃圾郵件匣）點擊確認。");
      setResendCooldown(60);
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchView = (next: AuthView) => {
    setErrorMsg(null);
    setDuplicateEmailHint(null);
    setInfoMsg(null);
    refreshCaptcha();
    setView(next);
  };

  return (
    <div className="min-h-full flex flex-col justify-center px-6 py-8 bg-white">
      {/* Clean Minimalist Title */}
      <div className="mb-7 space-y-1.5">
        <p className="text-xs font-bold tracking-widest text-[#FF5500]">
          YUNJI CLUB
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
          {view === "REGISTER"
            ? "建立雲集帳號"
            : view === "CHECK_EMAIL_LINK"
              ? "請至信箱點擊認證連結"
              : "歡迎回來"}
        </h1>
        <p className="text-xs text-[#6E6E73] leading-relaxed">
          {view === "REGISTER"
            ? "通過圖形驗證後，系統將寄送「信箱認證連結」至您的信箱"
            : view === "CHECK_EMAIL_LINK"
              ? `已寄送認證連結信至 ${targetEmail}`
              : "你的口袋健身房＋隨身智能教練"}
        </p>
      </div>

      {/* Error / Info Alerts */}
      {errorMsg && (
        <div className="mb-5 flex flex-col gap-2 rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B] leading-relaxed">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          {duplicateEmailHint && (
            <button
              type="button"
              onClick={() => {
                setLoginEmail(duplicateEmailHint);
                switchView("LOGIN_PASSWORD");
              }}
              className="self-start ml-6 text-xs font-bold text-[#FF5500] underline"
            >
              直接以 {duplicateEmailHint} 前往登入 →
            </button>
          )}
        </div>
      )}
      {infoMsg && (
        <div className="mb-5 flex items-start gap-2 rounded-2xl bg-[#F6F6F7] px-4 py-3 text-xs font-semibold text-[#111111] leading-relaxed">
          <ShieldCheck className="h-4 w-4 text-[#FF5500] shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* ==================== QUICK SOCIAL ONE-TAP LOGIN ==================== */}
      {view !== "CHECK_EMAIL_LINK" && (
        <div className="mb-6 space-y-2.5">
          <button
            type="button"
            disabled={socialLoading !== null || isSubmitting}
            onClick={handleLineLogin}
            className="w-full h-11 rounded-full bg-[#06C755] text-white text-xs font-bold flex items-center justify-center gap-2 hover:brightness-95 active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {socialLoading === "line" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LineIcon />
            )}
            使用 LINE 帳號快速登入
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={socialLoading !== null || isSubmitting}
              onClick={() => handleOAuthLogin("facebook")}
              className="h-11 rounded-full bg-[#F6F6F7] text-[#111111] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#ECECEE] active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {socialLoading === "facebook" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FacebookIcon />
              )}
              Facebook
            </button>

            <button
              type="button"
              disabled={socialLoading !== null || isSubmitting}
              onClick={() => handleOAuthLogin("google")}
              className="h-11 rounded-full bg-[#F6F6F7] text-[#111111] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#ECECEE] active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {socialLoading === "google" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              Google
            </button>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <div className="h-px flex-1 bg-black/10" />
            <span className="text-[11px] font-semibold text-[#6E6E73]">
              或使用電子郵件
            </span>
            <div className="h-px flex-1 bg-black/10" />
          </div>
        </div>
      )}

      {/* ==================== VIEW 1: CHECK EMAIL CONFIRMATION LINK ==================== */}
      {view === "CHECK_EMAIL_LINK" && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-[#F6F6F7] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-white flex items-center justify-center shrink-0">
                <MailCheck className="h-5 w-5 text-[#FF5500]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#111111]">
                  {linkPurpose === "signup"
                    ? "還差最後一步即可開通帳號"
                    : "請從信箱點擊連結登入"}
                </p>
                <p className="text-[11px] text-[#6E6E73]">
                  不需輸入驗證碼，直接點擊信件中的連結即可
                </p>
              </div>
            </div>

            <ol className="space-y-2.5 text-xs text-[#111111] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="h-5 w-5 rounded-full bg-[#111111] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  開啟您的信箱（收件匣或垃圾郵件匣），找到{" "}
                  <strong className="font-bold">Supabase Auth</strong> 寄出的認證信。
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="h-5 w-5 rounded-full bg-[#111111] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  點擊信件內的{" "}
                  <strong className="font-bold text-[#FF5500]">
                    {linkPurpose === "signup"
                      ? "Confirm email address"
                      : "Log In / 認證連結"}
                  </strong>{" "}
                  完成真人信箱認證。
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="h-5 w-5 rounded-full bg-[#111111] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  認證完成後會自動導回雲集 APP 登入；若未自動跳轉，點擊下方按鈕登入即可。
                </span>
              </li>
            </ol>
          </div>

          <button
            type="button"
            onClick={() => {
              setLoginEmail(targetEmail);
              setLoginPassword(linkPurpose === "signup" ? regPassword : "");
              switchView("LOGIN_PASSWORD");
              setInfoMsg("若您已完成點擊信箱認證連結，請直接輸入密碼登入。");
            }}
            className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            我已點擊認證連結，返回登入
          </button>

          <div className="flex items-center justify-between text-xs font-bold pt-1">
            <button
              type="button"
              onClick={() =>
                switchView(
                  linkPurpose === "signup" ? "REGISTER" : "LOGIN_LINK"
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
              onClick={handleResendLink}
              className="text-[#FF5500] disabled:text-[#6E6E73]"
            >
              {resendCooldown > 0
                ? `重新寄送 (${resendCooldown}s)`
                : "重新寄送認證連結"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: LOGIN (PASSWORD / EMAIL LINK) ==================== */}
      {(view === "LOGIN_PASSWORD" || view === "LOGIN_LINK") && (
        <div className="space-y-5">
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
              onClick={() => switchView("LOGIN_LINK")}
              className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                view === "LOGIN_LINK"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73]"
              }`}
            >
              信箱認證連結登入
            </button>
          </div>

          <form
            onSubmit={
              view === "LOGIN_PASSWORD"
                ? handlePasswordLogin
                : handleSendLoginLink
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
              {view === "LOGIN_LINK" && (
                <p className="text-[11px] text-[#6E6E73]">
                  將寄送一封登入認證連結至您的信箱，點擊信中連結即可直接進入。
                </p>
              )}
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
              disabled={isSubmitting || socialLoading !== null}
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
                "發送信箱登入認證連結"
              )}
            </button>
          </form>

          <div className="pt-1 text-center">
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
              電子郵件（將寄送認證連結至此信箱）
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
            disabled={isSubmitting || socialLoading !== null}
            className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                寄送認證連結中...
              </>
            ) : (
              "發送信箱認證連結並註冊"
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

      {/* Subtle Legal Footer */}
      <p className="mt-7 text-center text-[11px] text-[#6E6E73]">
        登入或註冊即表示同意{" "}
        <Link href="/terms" className="underline hover:text-[#111111]">
          服務條款
        </Link>{" "}
        與{" "}
        <Link href="/privacy" className="underline hover:text-[#111111]">
          隱私權政策
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-full flex items-center justify-center bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-[#FF5500]" />
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
