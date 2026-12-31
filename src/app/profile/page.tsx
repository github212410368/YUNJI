"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { isAdminEmail } from "@/lib/admin";
import { useYunjiStore } from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { CoachWorkbenchView } from "@/components/profile/CoachWorkbenchView";
import { formatTokens } from "@/lib/utils";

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
  const themePreference = useYunjiStore((s) => s.themePreference);
  const cycleThemePreference = useYunjiStore((s) => s.cycleThemePreference);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const updateFitnessGoal = useYunjiStore((s) => s.updateFitnessGoal);
  const updateBodyMetrics = useYunjiStore((s) => s.updateBodyMetrics);
  const updateNutritionGoals = useYunjiStore((s) => s.updateNutritionGoals);
  const showToast = useYunjiStore((s) => s.showToast);

  const [showEditBodyModal, setShowEditBodyModal] = useState(false);
  const [heightInput, setHeightInput] = useState(
    String(user.bodyMetrics.heightCm)
  );
  const [weightInput, setWeightInput] = useState(
    String(user.bodyMetrics.weightKg)
  );
  const [bodyFatInput, setBodyFatInput] = useState(
    String(user.bodyMetrics.bodyFatPercent)
  );
  const [calorieInput, setCalorieInput] = useState(
    String(user.dailyCalorieGoal)
  );
  const [proteinInput, setProteinInput] = useState(
    String(user.dailyProteinGoalG)
  );

  const isCoachWorkbench = appRoleMode === "COACH";
  const isVip = user.subscription.status === "ACTIVE";
  const isSuperAdmin =
    Boolean(user.isAdmin) ||
    isAdminEmail(user.email) ||
    isAdminEmail(currentAccount?.email);

  const themeLabel =
    themePreference === "auto"
      ? "自動晝夜"
      : themePreference === "dark"
      ? "夜間深色"
      : "日間極簡白";

  const handleShareApp = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練",
          text: "快來體驗雲集 YUNJI！AI 拍照算熱量、碳循環日程表與三層級認證教練。",
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("已複製雲集 App 分享網址", "lime");
      }
    } catch {
      // dismissed
    }
  };

  const handleSaveBody = (e: React.FormEvent) => {
    e.preventDefault();
    updateBodyMetrics({
      heightCm: Number(heightInput) || user.bodyMetrics.heightCm,
      weightKg: Number(weightInput) || user.bodyMetrics.weightKg,
      bodyFatPercent: Number(bodyFatInput) || user.bodyMetrics.bodyFatPercent,
    });
    updateNutritionGoals({
      dailyCalorieGoal: Number(calorieInput) || user.dailyCalorieGoal,
      dailyProteinGoalG: Number(proteinInput) || user.dailyProteinGoalG,
    });
    setShowEditBodyModal(false);
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  if (isCoachWorkbench) {
    return (
      <div className="space-y-4 pb-4">
        <div className="flex items-center justify-between rounded-2xl bg-[#F6F6F7] px-4 py-3">
          <div>
            <p className="text-xs font-bold text-[#111111]">目前為教練工作台</p>
            <p className="text-[11px] text-[#6E6E73]">
              可隨時切回一般學員模式
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAppRoleMode("USER")}
            className="rounded-full bg-[#111111] text-white px-3.5 py-1.5 text-xs font-bold"
          >
            切回學員
          </button>
        </div>
        <CoachWorkbenchView />
      </div>
    );
  }

  const bonusTokensEstimate = Math.min(200, tokenBalance);
  const paidTokensEstimate = Math.max(0, tokenBalance - bonusTokensEstimate);

  return (
    <div className="space-y-5 pb-4">
      {/* 1. User Header (Exact Template) */}
      <section className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-[#111111] truncate">
            {user.name}
          </h1>
          <p className="text-xs text-[#6E6E73] mt-0.5 tabular-nums">
            {user.primaryGoal}目標 • {user.bodyMetrics.heightCm} cm •{" "}
            {user.bodyMetrics.weightKg} kg • 體脂{" "}
            {user.bodyMetrics.bodyFatPercent}%
          </p>
        </div>

        <span className="shrink-0 px-3 py-1 rounded-full bg-[#F6F6F7] text-xs font-bold text-[#111111]">
          {isVip ? "VIP 會員" : "一般會員"}
        </span>
      </section>

      {/* 2. Lightweight Health Card (Heart Rate & Steps — Exact Template) */}
      <section className="rounded-2xl bg-[#F6F6F7] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#111111]">
            心率與步數紀錄
          </span>
          <Link
            href="/schedule"
            className="text-xs font-bold text-[#FF5500]"
          >
            更新 / 同步
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-white p-3">
            <p className="text-[#6E6E73]">最新心率</p>
            <p className="text-lg font-bold text-[#111111] tabular-nums mt-0.5">
              {todayHabit.heartRateBpm ?? 74} BPM
            </p>
          </div>
          <div className="rounded-xl bg-white p-3">
            <p className="text-[#6E6E73]">今日步數</p>
            <p className="text-lg font-bold text-[#111111] tabular-nums mt-0.5">
              {(todayHabit.dailySteps ?? 6840).toLocaleString("zh-TW")} 步
            </p>
          </div>
        </div>
      </section>

      {/* 3. FIFO Point Lots Transparency Card (Exact Template) */}
      <button
        type="button"
        onClick={() => setWalletModalOpen(true)}
        className="w-full rounded-2xl bg-[#F6F6F7] p-4 text-left space-y-2 text-xs hover:opacity-95 transition-opacity"
      >
        <div className="flex justify-between font-bold">
          <span className="text-[#111111]">FIFO 點數效期明細</span>
          <span className="text-[#FF5500] tabular-nums">
            {formatTokens(tokenBalance)} 幣
          </span>
        </div>
        <div className="flex justify-between text-[#6E6E73]">
          <span>活動贈點（先到期優先扣除）</span>
          <span className="font-bold tabular-nums">
            {formatTokens(bonusTokensEstimate)} 幣
          </span>
        </div>
        <div className="flex justify-between text-[#6E6E73]">
          <span>實付購買點數（依實收現金折算課酬）</span>
          <span className="font-bold tabular-nums">
            {formatTokens(paidTokensEstimate)} 幣
          </span>
        </div>
      </button>

      {/* 4. Ultra-Clean Hairline Action List (Exact Template Divide-Y Rhythm) */}
      <section className="divide-y divide-border-subtle text-xs font-bold text-[#111111]">
        {isSuperAdmin && (
          <Link
            href="/admin"
            className="w-full py-3.5 flex items-center justify-between text-[#FF5500]"
          >
            <span>進入營運管理後台（/admin）</span>
            <span>→</span>
          </Link>
        )}

        <Link
          href="/schedule"
          className="w-full py-3.5 flex items-center justify-between"
        >
          <span>
            開啟完整日程表（{schedulePlanner.carbCycle}／圍度／經期）
          </span>
          <span className="text-[#6E6E73]">→</span>
        </Link>

        <button
          type="button"
          onClick={() => setAppRoleMode("COACH")}
          className="w-full py-3.5 flex items-center justify-between text-left"
        >
          <span>切換為「我是教練」工作台（15%–30% 拆帳）</span>
          <span className="text-[#6E6E73]">→</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHeightInput(String(user.bodyMetrics.heightCm));
            setWeightInput(String(user.bodyMetrics.weightKg));
            setBodyFatInput(String(user.bodyMetrics.bodyFatPercent));
            setCalorieInput(String(user.dailyCalorieGoal));
            setProteinInput(String(user.dailyProteinGoalG));
            setShowEditBodyModal(true);
          }}
          className="w-full py-3.5 flex items-center justify-between text-left"
        >
          <span>編輯身體數據與每日目標</span>
          <span className="text-[#6E6E73]">→</span>
        </button>

        <button
          type="button"
          onClick={cycleThemePreference}
          className="w-full py-3.5 flex items-center justify-between text-left"
        >
          <span>外觀色調</span>
          <span className="text-[#6E6E73]">{themeLabel} →</span>
        </button>

        <button
          type="button"
          onClick={handleShareApp}
          className="w-full py-3.5 flex items-center justify-between text-left"
        >
          <span>分享雲集 YUNJI App</span>
          <span className="text-[#6E6E73]">→</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3.5 flex items-center justify-between text-left text-red-600"
        >
          <span>登出帳號（{currentAccount?.email || user.email}）</span>
          <span>→</span>
        </button>
      </section>

      {/* Clean Body Metrics & Goals Modal */}
      {showEditBodyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowEditBodyModal(false)}
        >
          <form
            onSubmit={handleSaveBody}
            className="w-full sm:max-w-[396px] rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111111]">
                編輯身體數據與目標
              </h3>
              <button
                type="button"
                onClick={() => setShowEditBodyModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#6E6E73]">主要健身目標</p>
              <div className="flex flex-wrap gap-1.5">
                {FITNESS_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateFitnessGoal(g)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                      user.primaryGoal === g
                        ? "bg-[#111111] text-white"
                        : "bg-[#F6F6F7] text-[#111111]"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[#6E6E73]">身高 (cm)</span>
                <input
                  type="number"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F6F7] px-3 py-2 font-bold text-[#111111]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6E73]">體重 (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F6F7] px-3 py-2 font-bold text-[#111111]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6E73]">體脂 (%)</span>
                <input
                  type="number"
                  step="0.1"
                  value={bodyFatInput}
                  onChange={(e) => setBodyFatInput(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F6F7] px-3 py-2 font-bold text-[#111111]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[#6E6E73]">每日熱量目標 (kcal)</span>
                <input
                  type="number"
                  value={calorieInput}
                  onChange={(e) => setCalorieInput(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F6F7] px-3 py-2 font-bold text-[#111111]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E6E73]">蛋白質目標 (g)</span>
                <input
                  type="number"
                  value={proteinInput}
                  onChange={(e) => setProteinInput(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F6F7] px-3 py-2 font-bold text-[#111111]"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold"
            >
              儲存變更
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
