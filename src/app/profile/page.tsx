"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  Briefcase,
  ChevronRight,
  Edit3,
  GraduationCap,
  LogOut,
  MapPin,
  Moon,
  Rocket,
  Save,
  Share2,
  ShieldCheck,
  Sun,
  SunMoon,
  UserRound,
  Video,
} from "lucide-react";
import { isAdminEmail } from "@/lib/admin";
import { useYunjiStore } from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { Badge, Button, Card } from "@/components/ui";
import { CoachWorkbenchView } from "@/components/profile/CoachWorkbenchView";
import type { FitnessGoal } from "@/types/yunji";

const APPLICATION_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "尚未申請",
  DRAFT: "尚未送出",
  SUBMITTED: "審核中",
  UNDER_REVIEW: "審核中",
  INTERVIEW_SCHEDULED: "面談中",
  APPROVED: "已通過認證",
  REJECTED: "需補件重送",
};

export default function ProfilePage() {
  const router = useRouter();
  const currentAccount = useYunjiStore((s) => s.currentAccount);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setAppRoleMode = useYunjiStore((s) => s.setAppRoleMode);
  const logout = useYunjiStore((s) => s.logout);

  const user = useYunjiStore((s) => s.user);
  const courses = useYunjiStore((s) => s.courses);
  const sessions = useYunjiStore((s) => s.sessions);
  const enrolledCourseIds = useYunjiStore((s) => s.enrolledCourseIds);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const updateFitnessGoal = useYunjiStore((s) => s.updateFitnessGoal);
  const updateBodyMetrics = useYunjiStore((s) => s.updateBodyMetrics);
  const updateNutritionGoals = useYunjiStore((s) => s.updateNutritionGoals);
  const cancelSession = useYunjiStore((s) => s.cancelSession);
  const themePreference = useYunjiStore((s) => s.themePreference);
  const setThemePreference = useYunjiStore((s) => s.setThemePreference);
  const showToast = useYunjiStore((s) => s.showToast);

  const isCoachWorkbench = appRoleMode === "COACH";
  const isSuperAdmin =
    Boolean(user.isAdmin) ||
    isAdminEmail(user.email) ||
    isAdminEmail(currentAccount?.email);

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
  const [calorieGoalInput, setCalorieGoalInput] = useState(
    String(user.dailyCalorieGoal)
  );
  const [proteinGoalInput, setProteinGoalInput] = useState(
    String(user.dailyProteinGoalG)
  );

  const ownedCourses = courses.filter((c) => enrolledCourseIds.includes(c.id));
  const bookedSessions = sessions.filter((s) =>
    bookedSessionIds.includes(s.id)
  );

  const handleToggleAppRole = () => {
    const next = isCoachWorkbench ? "USER" : "COACH";
    setAppRoleMode(next);
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const handleShareApp = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練",
          text: "快來試用雲集 YUNJI！支援 AI 拍照算熱量、AI 菜單課表與認證教練預約。",
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("已複製雲集 App 分享網址！", "lime");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSaveBodyMetrics = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightInput);
    const w = Number(weightInput);
    const bf = Number(bodyFatInput);
    if (!h || !w || !bf) {
      showToast("請輸入有效的身高、體重與體脂數值", "orange");
      return;
    }
    updateBodyMetrics({ heightCm: h, weightKg: w, bodyFatPercent: bf });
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

  return (
    <div className="space-y-4">
      {/* Super Admin Quick Console Entry (only yunji.gym@gmail.com) */}
      {isSuperAdmin && (
        <Link href="/admin" className="block">
          <Card
            padding="md"
            className="bg-[#111111] text-white border-[#111111] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5500] text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white">
                  營運管理後台（/admin）
                </p>
                <p className="text-[11px] text-white/70 truncate">
                  審核轉教練・新增教練・管理老師與會員
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#FF5500] shrink-0" />
          </Card>
        </Link>
      )}

      {/* 1. Compact Member Profile & 3 Core Metrics */}
      <Card variant="default" padding="md" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#111111] font-display text-sm font-extrabold text-white">
              {user.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-extrabold text-[#111111] truncate">
                  {user.name}
                </h1>
                <Badge variant={appRoleMode === "COACH" ? "orange" : "default"}>
                  {appRoleMode === "COACH" ? "教練" : "學員"}
                </Badge>
              </div>
              <p className="text-[11px] text-text-muted truncate">
                {currentAccount?.email || user.email}
              </p>
              <p className="inline-flex items-center gap-1 text-[10px] text-text-muted mt-0.5">
                <MapPin className="h-3 w-3 text-[#FF5500]" />
                {user.districtLabel}・目標 {user.primaryGoal}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setHeightInput(String(user.bodyMetrics.heightCm));
              setWeightInput(String(user.bodyMetrics.weightKg));
              setBodyFatInput(String(user.bodyMetrics.bodyFatPercent));
              setCalorieGoalInput(String(user.dailyCalorieGoal));
              setProteinGoalInput(String(user.dailyProteinGoalG));
              setIsEditingBody((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 py-1.5 text-[11px] font-bold text-[#111111] shrink-0"
          >
            <Edit3 className="h-3 w-3 text-[#FF5500]" />
            {isEditingBody ? "取消" : "編輯"}
          </button>
        </div>

        {isEditingBody ? (
          <form
            onSubmit={handleSaveBodyMetrics}
            className="pt-3 border-t border-border-subtle space-y-2.5"
          >
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  身高 (cm)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  體重 (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  體脂 (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={bodyFatInput}
                  onChange={(e) => setBodyFatInput(e.target.value)}
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  健身目標
                </label>
                <select
                  value={user.primaryGoal}
                  onChange={(e) =>
                    updateFitnessGoal(e.target.value as FitnessGoal)
                  }
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                >
                  {FITNESS_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  每日熱量
                </label>
                <input
                  type="number"
                  step="50"
                  value={calorieGoalInput}
                  onChange={(e) => setCalorieGoalInput(e.target.value)}
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-0.5">
                  蛋白質 (g)
                </label>
                <input
                  type="number"
                  step="5"
                  value={proteinGoalInput}
                  onChange={(e) => setProteinGoalInput(e.target.value)}
                  className="w-full h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2 text-xs font-bold text-[#111111]"
                />
              </div>
            </div>

            <Button type="submit" size="sm" variant="accent" fullWidth>
              <Save className="h-3.5 w-3.5" />
              儲存個人數據
            </Button>
          </form>
        ) : (
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-[#F5F6F8] py-2 text-center">
              <span className="text-[10px] text-text-muted block">身高</span>
              <span className="font-display text-sm font-extrabold text-[#111111]">
                {user.bodyMetrics.heightCm} cm
              </span>
            </div>
            <div className="rounded-xl bg-[#F5F6F8] py-2 text-center">
              <span className="text-[10px] text-text-muted block">體重</span>
              <span className="font-display text-sm font-extrabold text-[#111111]">
                {user.bodyMetrics.weightKg} kg
              </span>
            </div>
            <div className="rounded-xl bg-[#F5F6F8] py-2 text-center">
              <span className="text-[10px] text-text-muted block">體脂</span>
              <span className="font-display text-sm font-extrabold text-[#FF5500]">
                {user.bodyMetrics.bodyFatPercent}%
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* 2. Clean Grouped Settings & Quick Tools Card */}
      <Card padding="none" className="divide-y divide-border-subtle overflow-hidden">
        {/* Coach Mode Toggle */}
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {isCoachWorkbench ? (
              <Briefcase className="h-4 w-4 text-[#FF5500] shrink-0" />
            ) : (
              <UserRound className="h-4 w-4 text-[#FF5500] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111111]">切換為教練工作台</p>
              <p className="text-[10px] text-text-muted truncate">
                {isCoachWorkbench ? "目前：教練排程與收益模式" : "目前：學員模式"}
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

        {/* Appearance Theme Row */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <span className="text-xs font-bold text-[#111111]">外觀色調</span>
          <div className="inline-flex items-center gap-1 rounded-xl bg-[#F5F6F8] p-0.5">
            {[
              { id: "auto" as const, label: "自動", icon: SunMoon },
              { id: "light" as const, label: "白", icon: Sun },
              { id: "dark" as const, label: "黑", icon: Moon },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = themePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemePreference(opt.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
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
        </div>

        {/* AI Meal & Workout Planner Shortcut */}
        <Link
          href="/ai-advisor"
          className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#F5F6F8] transition-colors"
        >
          <span className="inline-flex items-center gap-2.5 text-xs font-bold text-[#111111]">
            <Bot className="h-4 w-4 text-[#FF5500]" />
            AI 飲食菜單與週訓練規劃師
          </span>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </Link>

        {/* Share App Row */}
        <button
          type="button"
          onClick={() => void handleShareApp()}
          className="w-full flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#F5F6F8] transition-colors text-left"
        >
          <span className="inline-flex items-center gap-2.5 text-xs font-bold text-[#111111]">
            <Share2 className="h-4 w-4 text-[#FF5500]" />
            分享雲集 App 給朋友
          </span>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </button>
      </Card>

      {/* 3. Coach Workbench OR Learner Essentials */}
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
          {/* My Booked Sessions */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-extrabold text-[#111111]">
                我的預約課表 ({bookedSessions.length})
              </h2>
              <Link
                href="/coaches"
                className="text-xs font-bold text-[#FF5500] hover:underline"
              >
                預約新課
              </Link>
            </div>

            {bookedSessions.length > 0 ? (
              <div className="space-y-2">
                {bookedSessions.map((ses) => (
                  <Card
                    key={ses.id}
                    padding="sm"
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F8] text-[#FF5500]">
                        <Video className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111111] truncate">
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
                        <Button size="sm" variant="accent">
                          進入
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
                <span className="text-xs text-text-muted">目前尚無預約課表</span>
                <Link href="/coaches">
                  <Button size="sm" variant="outline">
                    找教練
                  </Button>
                </Link>
              </Card>
            )}
          </section>

          {/* Compact Coach Application Status Row */}
          <Link href="/coach" className="block">
            <Card
              interactive
              padding="sm"
              className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Rocket className="h-4 w-4 text-[#FF5500] shrink-0" />
                <span className="text-xs font-bold text-[#111111] truncate">
                  轉教練資格審核
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge variant="orange">
                  {APPLICATION_STATUS_LABELS[coachApplication.status]}
                </Badge>
                <ChevronRight className="h-4 w-4 text-text-muted" />
              </div>
            </Card>
          </Link>

          {/* Owned Courses (Compact) */}
          {ownedCourses.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-sm font-extrabold text-[#111111]">
                  已購課程 ({ownedCourses.length})
                </h2>
                <Link
                  href="/store"
                  className="text-xs font-bold text-[#FF5500] hover:underline"
                >
                  逛商城
                </Link>
              </div>
              <div className="space-y-2">
                {ownedCourses.map((course) => (
                  <Card
                    key={course.id}
                    padding="sm"
                    interactive
                    onClick={() => showToast(`繼續學習：${course.title}`, "lime")}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GraduationCap className="h-4 w-4 text-[#FF5500] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111111] truncate">
                          {course.title}
                        </p>
                        <p className="text-[10px] text-text-muted truncate">
                          {course.coachName}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-text-muted shrink-0" />
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Clean Logout Button */}
      <Button
        type="button"
        size="md"
        variant="outline"
        fullWidth
        onClick={handleLogout}
        className="border-red-500/30 text-red-500 hover:bg-red-500/10"
      >
        <LogOut className="h-4 w-4" />
        登出帳號
      </Button>
    </div>
  );
}
