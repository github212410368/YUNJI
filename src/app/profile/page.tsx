"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Bot,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Coins,
  Droplets,
  Edit3,
  Footprints,
  GraduationCap,
  HeartPulse,
  LogOut,
  MapPin,
  Moon,
  Rocket,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  SunMoon,
  UserRound,
  Video,
  Zap,
} from "lucide-react";
import { isAdminEmail } from "@/lib/admin";
import { useYunjiStore } from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SectionHeader,
} from "@/components/ui";
import { CoachWorkbenchView } from "@/components/profile/CoachWorkbenchView";
import { formatTokens } from "@/lib/utils";

const APPLICATION_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "尚未開始",
  DRAFT: "草稿準備中",
  SUBMITTED: "審核中",
  UNDER_REVIEW: "審核中",
  INTERVIEW_SCHEDULED: "已安排試教面談",
  APPROVED: "恭喜晉升達人教練",
  REJECTED: "需補件重送",
};

export default function ProfilePage() {
  const router = useRouter();
  const currentAccount = useYunjiStore((s) => s.currentAccount);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setAppRoleMode = useYunjiStore((s) => s.setAppRoleMode);
  const logout = useYunjiStore((s) => s.logout);

  const user = useYunjiStore((s) => s.user);
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const schedulePlanner = useYunjiStore((s) => s.schedulePlanner);
  const courses = useYunjiStore((s) => s.courses);
  const sessions = useYunjiStore((s) => s.sessions);
  const enrolledCourseIds = useYunjiStore((s) => s.enrolledCourseIds);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const updateFitnessGoal = useYunjiStore((s) => s.updateFitnessGoal);
  const updateBodyMetrics = useYunjiStore((s) => s.updateBodyMetrics);
  const updateNutritionGoals = useYunjiStore((s) => s.updateNutritionGoals);
  const submitCoachApplication = useYunjiStore((s) => s.submitCoachApplication);
  const cancelSession = useYunjiStore((s) => s.cancelSession);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const themePreference = useYunjiStore((s) => s.themePreference);
  const setThemePreference = useYunjiStore((s) => s.setThemePreference);
  const showToast = useYunjiStore((s) => s.showToast);

  const handleShareApp = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練",
          text: "快來試用雲集 YUNJI！支援 AI 拍照算熱量、AI 課表菜單與認證教練預約。",
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("已複製雲集 App 分享網址，可直接貼給朋友！", "lime");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  // Synced with global User / Coach App Role Mode
  const isCoachWorkbench = appRoleMode === "COACH";

  const handleToggleAppRole = () => {
    const next = isCoachWorkbench ? "USER" : "COACH";
    setAppRoleMode(next);
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  // Body Metrics Inline Editor State
  const [isEditingBody, setIsEditingBody] = useState(false);
  const [heightInput, setHeightInput] = useState(
    String(user.bodyMetrics.heightCm)
  );
  const [weightInput, setWeightInput] = useState(
    String(user.bodyMetrics.weightKg)
  );
  const [bodyFatInput, setBodyFatInput] = useState(
    String(user.bodyMetrics.bodyFatPercent)
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    String(user.bodyMetrics.targetWeightKg)
  );
  const [calorieGoalInput, setCalorieGoalInput] = useState(
    String(user.dailyCalorieGoal)
  );
  const [proteinGoalInput, setProteinGoalInput] = useState(
    String(user.dailyProteinGoalG)
  );

  const ownedCourses = courses.filter((c) => enrolledCourseIds.includes(c.id));
  const bookedSessions = sessions.filter((s) => bookedSessionIds.includes(s.id));

  const bmi = (
    user.bodyMetrics.weightKg /
    Math.pow(user.bodyMetrics.heightCm / 100, 2)
  ).toFixed(1);

  const isSubmitted =
    coachApplication.status !== "DRAFT" &&
    coachApplication.status !== "NOT_STARTED";

  const handleSaveBodyMetrics = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightInput);
    const w = Number(weightInput);
    const bf = Number(bodyFatInput);
    const tw = Number(targetWeightInput);
    if (!h || !w || !bf) {
      showToast("請輸入有效的身高、體重與體脂數值", "orange");
      return;
    }
    updateBodyMetrics({
      heightCm: h,
      weightKg: w,
      bodyFatPercent: bf,
      targetWeightKg: tw || user.bodyMetrics.targetWeightKg,
    });
    const calG = Number(calorieGoalInput);
    const proG = Number(proteinGoalInput);
    if (calG && proG) {
      updateNutritionGoals({
        dailyCalorieGoal: calG,
        dailyProteinGoalG: proG,
      });
    }
    setIsEditingBody(false);
  };

  const isSuperAdmin =
    Boolean(user.isAdmin) ||
    isAdminEmail(user.email) ||
    isAdminEmail(currentAccount?.email);

  return (
    <div className="space-y-5">
      {/* Super Admin Quick Console Entry Card (only visible to yunji.gym@gmail.com) */}
      {isSuperAdmin && (
        <Link href="/admin" className="block">
          <Card
            padding="md"
            className="bg-[#111111] text-white border-[#111111] flex items-center justify-between gap-3 hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF5500] text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white">
                  進入營運管理後台（/admin）
                </p>
                <p className="text-[11px] text-white/70 truncate">
                  審核轉教練申請・手動新增教練・看全部老師後台與會員資料
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#FF5500] shrink-0" />
          </Card>
        </Link>
      )}

      {/* Quick Schedule & Health Summary (Heart Rate / Steps / Carb Cycle / FIFO Points) */}
      {!isCoachWorkbench && (
        <div className="space-y-3">
          <Link
            href="/schedule"
            className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-4 flex items-center justify-between gap-3 hover:border-[#111111]/30 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-[#FF5500]">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111111]">
                  完整日程表與健康紀錄
                </p>
                <p className="text-xs text-text-muted truncate">
                  {schedulePlanner.carbCycle} • 睡眠 {schedulePlanner.sleepHours}h • 腰圍 {schedulePlanner.measurements.waistCm}cm
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-text-muted shrink-0" />
          </Link>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/schedule"
              className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 space-y-1"
            >
              <p className="text-[11px] font-semibold text-text-muted inline-flex items-center gap-1">
                <HeartPulse className="h-3.5 w-3.5 text-[#FF5500]" />
                心率與步數
              </p>
              <p className="text-sm font-bold text-[#111111] tabular-nums">
                {todayHabit.heartRateBpm ?? 74} BPM
              </p>
              <p className="text-[11px] text-text-muted inline-flex items-center gap-1 tabular-nums">
                <Footprints className="h-3 w-3" />
                {(todayHabit.dailySteps ?? 6840).toLocaleString("zh-TW")} 步
              </p>
            </Link>

            <button
              type="button"
              onClick={() => setWalletModalOpen(true)}
              className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 text-left space-y-1"
            >
              <p className="text-[11px] font-semibold text-text-muted inline-flex items-center gap-1">
                <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
                FIFO 效期點數
              </p>
              <p className="text-sm font-bold text-[#111111] tabular-nums">
                {formatTokens(tokenBalance)} 幣
              </p>
              <p className="text-[11px] text-text-muted">
                活動贈點優先扣除
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Dual-Role Perspective Switcher Bar */}
      <div className="flex items-center justify-between rounded-2xl bg-bg-secondary border border-border-strong px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              isCoachWorkbench
                ? "bg-brand-lime-dim text-brand-lime"
                : "bg-brand-orange-dim text-brand-orange"
            }`}
          >
            {isCoachWorkbench ? (
              <Briefcase className="h-4 w-4" />
            ) : (
              <UserRound className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-text-primary">
              切換為教練工作台
            </p>
            <p className="text-[10px] text-text-muted truncate">
              {isCoachWorkbench
                ? "目前檢視：教練端待上課表與收益拆帳"
                : "目前檢視：學員個人檔案與預約課表"}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isCoachWorkbench}
          aria-label="切換為教練模式"
          onClick={handleToggleAppRole}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            isCoachWorkbench ? "bg-[#FF5500]" : "bg-[#D4D4D8]"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              isCoachWorkbench ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Compact Appearance (Auto/Light/Dark) + Share App Row */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-bg-secondary border border-border-subtle px-3 py-2">
        <div className="inline-flex items-center gap-1">
          {[
            { id: "auto" as const, label: "自動", icon: SunMoon },
            { id: "light" as const, label: "日間白", icon: Sun },
            { id: "dark" as const, label: "夜間黑", icon: Moon },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = themePreference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemePreference(opt.id)}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all ${
                  active
                    ? "bg-[#111111] text-white"
                    : "text-text-secondary hover:text-[#111111]"
                }`}
              >
                <Icon className={`h-3 w-3 ${active ? "text-[#FF5500]" : ""}`} />
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void handleShareApp()}
          className="inline-flex items-center gap-1 rounded-xl bg-white border border-border-subtle px-2.5 py-1 text-[11px] font-bold text-[#111111] hover:border-[#FF5500] shrink-0"
        >
          <Share2 className="h-3 w-3 text-[#FF5500]" />
          分享 App
        </button>
      </div>

      {/* Render Coach Workbench OR Learner Profile */}
      {isCoachWorkbench ? (
        <>
          <CoachWorkbenchView />
          <div className="grid grid-cols-2 gap-2">
            <Link href="/coach">
              <Button size="md" variant="primary" fullWidth>
                前往客戶排程
              </Button>
            </Link>
            <Link href="/coach/courses">
              <Button size="md" variant="outline" fullWidth>
                管理負責課程
              </Button>
            </Link>
          </div>
        </>
      ) : (
        <>
          {/* 1. Member Profile + Body Metrics & Fitness Goal Editor */}
          <Card variant="elevated" padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#111111] font-bold text-base text-white">
                  {user.avatarInitials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg font-extrabold text-text-primary">
                      {user.name}
                    </h1>
                    <Badge
                      variant={
                        user.subscription.status === "ACTIVE"
                          ? "lime"
                          : "outline"
                      }
                    >
                      {user.subscription.status === "ACTIVE"
                        ? user.subscription.planName
                        : "一般會員"}
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted mt-0.5">
                    {user.handle} • BMI {bmi}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-text-secondary mt-1">
                    <MapPin className="h-3 w-3 text-brand-orange" />
                    {user.preferredGym}
                  </p>
                </div>
              </div>
            </div>

            {/* Body Metrics Display / Inline Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">
                  身體數據檔案
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHeightInput(String(user.bodyMetrics.heightCm));
                    setWeightInput(String(user.bodyMetrics.weightKg));
                    setBodyFatInput(String(user.bodyMetrics.bodyFatPercent));
                    setTargetWeightInput(
                      String(user.bodyMetrics.targetWeightKg)
                    );
                    setCalorieGoalInput(String(user.dailyCalorieGoal));
                    setProteinGoalInput(String(user.dailyProteinGoalG));
                    setIsEditingBody((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-lime hover:underline"
                >
                  <Edit3 className="h-3 w-3" />
                  {isEditingBody ? "取消編輯" : "編輯數據"}
                </button>
              </div>

              {isEditingBody ? (
                <form
                  onSubmit={handleSaveBodyMetrics}
                  className="rounded-2xl bg-bg-primary/80 border border-brand-lime/40 p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        身高 (cm)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={heightInput}
                        onChange={(e) => setHeightInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-text-primary focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        體重 (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-brand-lime focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        體脂率 (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={bodyFatInput}
                        onChange={(e) => setBodyFatInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-brand-orange focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        目標體重 (kg)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={targetWeightInput}
                        onChange={(e) => setTargetWeightInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-brand-cyan focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        每日熱量目標 (kcal)
                      </label>
                      <input
                        type="number"
                        step="50"
                        value={calorieGoalInput}
                        onChange={(e) => setCalorieGoalInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-brand-orange focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted block mb-1">
                        每日蛋白目標 (g)
                      </label>
                      <input
                        type="number"
                        step="5"
                        value={proteinGoalInput}
                        onChange={(e) => setProteinGoalInput(e.target.value)}
                        className="w-full h-9 rounded-xl bg-bg-secondary border border-border-subtle px-2.5 font-display text-xs font-bold text-brand-lime focus:outline-none focus:border-brand-lime"
                      />
                    </div>
                  </div>
                  <Button type="submit" size="sm" variant="primary" fullWidth>
                    <Save className="h-3.5 w-3.5" />
                    儲存數據與營養目標（同步首頁與 AI 菜單）
                  </Button>
                </form>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2.5 text-center">
                    <span className="text-[10px] text-text-muted block">
                      身高
                    </span>
                    <span className="font-display text-sm font-extrabold text-text-primary">
                      {user.bodyMetrics.heightCm} cm
                    </span>
                  </div>
                  <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2.5 text-center">
                    <span className="text-[10px] text-text-muted block">
                      體重
                    </span>
                    <span className="font-display text-sm font-extrabold text-brand-lime">
                      {user.bodyMetrics.weightKg} kg
                    </span>
                  </div>
                  <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2.5 text-center">
                    <span className="text-[10px] text-text-muted block">
                      體脂率
                    </span>
                    <span className="font-display text-sm font-extrabold text-brand-orange">
                      {user.bodyMetrics.bodyFatPercent}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Fitness Goal Switcher (Syncs /home Intelligent Recommendations) */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-text-secondary">
                健身目標（修改後探索首頁智能推薦將即時同步）：
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FITNESS_GOALS.map((goal) => {
                  const active = user.primaryGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => updateFitnessGoal(goal)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                        active
                          ? "bg-brand-lime text-text-inverse border-brand-lime shadow-glow-lime"
                          : "bg-bg-primary/60 text-text-secondary border-border-subtle hover:border-border-strong"
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* XP Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-text-primary">
                  運動等級{" "}
                  <span className="font-display text-brand-lime">
                    Lv.{user.level}
                  </span>
                </span>
                <span className="font-display text-[11px] text-text-secondary tabular-nums">
                  {user.xp} / {user.nextLevelXp} XP
                </span>
              </div>
              <ProgressBar value={user.xp} max={user.nextLevelXp} tone="lime" />
            </div>
          </Card>

          {/* 2. AI 智能健身顧問（Phase 2 預覽入口） */}
          <Link href="/ai-advisor" className="block group">
            <Card
              variant="default"
              padding="md"
              interactive
              className="relative overflow-hidden border-[#111111]/15 bg-[#111111] text-white space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5500] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  PHASE 2 預覽
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-white/90 group-hover:translate-x-0.5 transition-transform">
                  搶先體驗
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FF5500]">
                  <Bot className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-white">
                    AI 智能健身顧問
                  </h2>
                  <p className="text-[11px] text-white/70 mt-0.5 leading-snug">
                    相機姿勢偵測・個人化週菜單生成・睡眠飲食心率健康提醒
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          {/* Quick Telemetry Row */}
          <section className="grid grid-cols-3 gap-2">
            <Card padding="sm" className="text-center space-y-1">
              <Zap className="h-4 w-4 text-brand-lime mx-auto" />
              <p className="font-display text-sm font-extrabold text-text-primary">
                {user.streakDays} 天
              </p>
              <p className="text-[10px] text-text-muted">連續打卡</p>
            </Card>
            <Card padding="sm" className="text-center space-y-1">
              <Droplets className="h-4 w-4 text-brand-cyan mx-auto" />
              <p className="font-display text-sm font-extrabold text-text-primary">
                {todayHabit.waterIntakeMl}ml
              </p>
              <p className="text-[10px] text-text-muted">
                目標 {user.dailyWaterGoalMl}ml
              </p>
            </Card>
            <button
              type="button"
              onClick={() => setWalletModalOpen(true)}
              className="text-left"
            >
              <Card
                padding="sm"
                className="text-center space-y-1 h-full hover:border-brand-lime/50"
              >
                <Coins className="h-4 w-4 text-amber-400 mx-auto" />
                <p className="font-display text-sm font-extrabold text-brand-lime">
                  {formatTokens(tokenBalance)}
                </p>
                <p className="text-[10px] text-text-muted">雲集幣餘額</p>
              </Card>
            </button>
          </section>

          {/* 3. 我的預約課表（可直接進入 Step 3 視訊互動教室） */}
          <section>
            <SectionHeader
              title={`我的預約課表 (${bookedSessions.length})`}
              subtitle="點擊即可進入即時視訊互動教室"
              action={
                <Link
                  href="/coaches"
                  className="text-xs font-semibold text-brand-lime hover:underline"
                >
                  預約新課
                </Link>
              }
            />
            {bookedSessions.length > 0 ? (
              <div className="space-y-2">
                {bookedSessions.map((ses) => (
                  <Card
                    key={ses.id}
                    padding="sm"
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/15 text-brand-cyan">
                        <Video className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary truncate">
                          {ses.courseTitle}
                        </p>
                        <p className="text-[10px] text-text-muted truncate">
                          {ses.coachName} • {ses.scheduledDate.slice(5)}{" "}
                          {ses.startTime}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Link href={`/session/${ses.id}`}>
                        <Button size="sm" variant="primary">
                          進入教室
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => cancelSession(ses.id)}
                      >
                        退課
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card padding="sm" className="flex items-center justify-between">
                <span className="text-xs text-text-muted">
                  目前尚無預約排程
                </span>
                <Link href="/coaches">
                  <Button size="sm" variant="outline">
                    找教練預約
                  </Button>
                </Link>
              </Card>
            )}
          </section>

          {/* 4. 「挑戰成為達人體格教練」審核狀態卡片 */}
          <Card variant="highlight-orange" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Rocket className="h-4 w-4 text-brand-orange" />
                <h2 className="text-sm font-extrabold text-text-primary">
                  挑戰成為「達人體格教練」
                </h2>
              </div>
              <Badge variant={isSubmitted ? "lime" : "orange"}>
                {APPLICATION_STATUS_LABELS[coachApplication.status]}
              </Badge>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              {coachApplication.bodyFatChangeSummary}・
              {isSubmitted
                ? coachApplication.reviewerNote
                : "完成里程碑即可申請晉升並開啟雲集分潤授課！"}
            </p>

            {coachApplication.transformationPhotoUrl && (
              <div className="rounded-xl overflow-hidden border border-brand-lime/40 bg-black/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coachApplication.transformationPhotoUrl}
                  alt="已提交之體態成果照"
                  className="w-full h-28 object-cover"
                />
              </div>
            )}

            {coachApplication.specialtyMuscleGroups.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {coachApplication.specialtyMuscleGroups.map((muscle) => (
                  <Badge key={muscle} variant="lime">
                    #{muscle}
                  </Badge>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              {coachApplication.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex items-center justify-between rounded-xl bg-white border border-border-subtle px-2.5 py-2 text-[11px]"
                >
                  <span className="inline-flex items-center gap-1.5 text-text-primary">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        ms.completed ? "text-brand-lime" : "text-text-muted"
                      }`}
                    />
                    {ms.label}
                  </span>
                  <span className="text-[10px] text-text-muted shrink-0 ml-2">
                    {ms.detail}
                  </span>
                </div>
              ))}
            </div>

            <Button
              size="sm"
              variant={isSubmitted ? "secondary" : "accent"}
              fullWidth
              disabled={isSubmitted}
              onClick={() =>
                submitCoachApplication({
                  targetTier: "PRO_BODY_MENTOR",
                  selectedCategories: ["健身 Fitness", "有氧運動 HIIT"],
                  specialtyMuscleGroups: coachApplication.specialtyMuscleGroups,
                  transformationStory: coachApplication.transformationStory,
                  certificationSummary: coachApplication.certificationSummary,
                  demoVideoUrl: "https://yunji.app/demo/yuxuan-squat-60s",
                })
              }
            >
              <Award className="h-3.5 w-3.5" />
              {isSubmitted
                ? "申請審核中（教研團隊檢視中）"
                : "送出教練晉升申請"}
            </Button>
          </Card>

          {/* 5. Owned Courses */}
          <section>
            <SectionHeader
              title={`我的已購課程 (${ownedCourses.length})`}
              action={
                <Link
                  href="/store"
                  className="text-xs font-semibold text-brand-lime hover:underline"
                >
                  前往商城
                </Link>
              }
            />
            {ownedCourses.length > 0 ? (
              <div className="space-y-2">
                {ownedCourses.map((course) => (
                  <Card
                    key={course.id}
                    padding="sm"
                    interactive
                    onClick={() => showToast(`繼續學習：${course.title}`, "lime")}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-lime-dim text-brand-lime">
                        <GraduationCap className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary truncate">
                          {course.title}
                        </p>
                        <p className="text-[10px] text-text-muted truncate">
                          {course.coachName} • {course.category}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-text-muted shrink-0" />
                  </Card>
                ))}
              </div>
            ) : (
              <Card padding="sm" className="flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted">
                  目前尚未購買任何系統課表
                </span>
                <Link href="/store">
                  <Button size="sm" variant="outline">
                    逛逛商城
                  </Button>
                </Link>
              </Card>
            )}
          </section>
        </>
      )}

      {/* Account Session & Logout Card (Always available in both User & Coach modes) */}
      <Card variant="elevated" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#111111]">目前登入帳號</p>
            <p className="text-[11px] text-text-muted truncate">
              {currentAccount?.email || user.email}（
              {appRoleMode === "COACH" ? "教練模式" : "用戶模式"}）
            </p>
          </div>
          <Badge variant={appRoleMode === "COACH" ? "orange" : "lime"}>
            {appRoleMode === "COACH" ? "教練" : "學員"}
          </Badge>
        </div>

        <Button
          type="button"
          size="md"
          variant="outline"
          fullWidth
          onClick={handleLogout}
          className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
        >
          <LogOut className="h-4 w-4" />
          登出帳號
        </Button>
      </Card>
    </div>
  );
}
