"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Radio,
  Sparkles,
  Trophy,
  Video,
  X,
} from "lucide-react";
import {
  selectTodayNutritionTotals,
  useYunjiStore,
} from "@/store/useYunjiStore";
import {
  getTimeGreetingContext,
  type TimeGreetingContext,
} from "@/lib/timeGreeting";
import { ProgressBar } from "@/components/ui";

export default function HomePage() {
  const user = useYunjiStore((s) => s.user);
  const sessions = useYunjiStore((s) => s.sessions);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const schedulePlanner = useYunjiStore((s) => s.schedulePlanner);
  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);
  const updateHealthSnapshot = useYunjiStore((s) => s.updateHealthSnapshot);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);
  const showToast = useYunjiStore((s) => s.showToast);

  const [timeCtx, setTimeCtx] = useState<TimeGreetingContext>(() =>
    getTimeGreetingContext(new Date())
  );
  const [showNutritionSheet, setShowNutritionSheet] = useState(false);
  const [showSessionSheet, setShowSessionSheet] = useState(false);
  const [showHealthSheet, setShowHealthSheet] = useState(false);

  const [bpmInput, setBpmInput] = useState(
    String(todayHabit.heartRateBpm ?? 74)
  );
  const [stepsInput, setStepsInput] = useState(
    String(todayHabit.dailySteps ?? 6840)
  );

  useEffect(() => {
    const syncClock = () => setTimeCtx(getTimeGreetingContext(new Date()));
    syncClock();
    const timer = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const nutrition = useMemo(
    () => selectTodayNutritionTotals({ todayHabit, user }),
    [todayHabit, user]
  );

  const activeBookedSession = useMemo(() => {
    return (
      sessions.find((s) => bookedSessionIds.includes(s.id)) || sessions[0]
    );
  }, [sessions, bookedSessionIds]);

  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - Math.min(100, nutrition.caloriePercent) / 100);
  const isOverCalorieGoal = nutrition.remainingCalories < 0;

  const heartRateBpm = todayHabit.heartRateBpm ?? 74;
  const dailySteps = todayHabit.dailySteps ?? 6840;

  const handleOpenHealthSheet = () => {
    setBpmInput(String(heartRateBpm));
    setStepsInput(String(dailySteps));
    setShowHealthSheet(true);
  };

  const handleSimulateWatchSync = () => {
    const syncedBpm = 68 + Math.floor(Math.random() * 14);
    const syncedSteps = dailySteps + 480;
    setBpmInput(String(syncedBpm));
    setStepsInput(String(syncedSteps));
    showToast("已帶入手錶最新心率與步數數據", "info");
  };

  const handleSaveHealth = () => {
    const parsedBpm = Number(bpmInput);
    const parsedSteps = Number(stepsInput);
    updateHealthSnapshot({
      heartRateBpm:
        Number.isFinite(parsedBpm) && parsedBpm > 30 ? parsedBpm : heartRateBpm,
      dailySteps:
        Number.isFinite(parsedSteps) && parsedSteps >= 0
          ? parsedSteps
          : dailySteps,
    });
    setShowHealthSheet(false);
  };

  return (
    <div className="space-y-5 pb-4">
      {/* 1. 極簡問候 ＋ 醒目純淨「日程表」按鈕（無 Emoji、首頁零充值） */}
      <section className="flex items-end justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text-muted">
            {timeCtx.greeting}，{user.name} • {schedulePlanner.carbCycle} •{" "}
            {user.bodyMetrics.weightKg}kg
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111] mt-1">
            今天吃對、練準
          </h1>
        </div>

        <Link
          href="/schedule"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-4 py-2 text-xs font-bold shadow-[0_6px_18px_rgba(17,17,17,0.16)] hover:opacity-90 active:scale-95 transition-all"
        >
          <CalendarDays className="h-3.5 w-3.5 text-[#FF5500]" />
          <span>日程表</span>
        </Link>
      </section>

      {/* 2. 主角卡 #1：今日熱量環 ＋ AI 拍照識別食物（點擊卡片看完整營養與餐食詳情） */}
      <section
        role="button"
        tabIndex={0}
        onClick={() => setShowNutritionSheet(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setShowNutritionSheet(true);
        }}
        className="rounded-3xl bg-[#F5F6F8] p-5 space-y-4 cursor-pointer transition-transform active:scale-[0.99] border border-border-subtle"
      >
        <div className="flex items-center justify-between gap-3.5">
          <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                fill="none"
                stroke="var(--color-border-strong)"
                strokeWidth="7"
              />
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                fill="none"
                stroke={isOverCalorieGoal ? "#DC2626" : "#FF5500"}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
              <span className="text-[10px] text-text-muted">
                {isOverCalorieGoal ? "超出" : "剩餘"}
              </span>
              <span
                className={`font-display text-lg font-bold tabular-nums ${
                  isOverCalorieGoal ? "text-red-600" : "text-[#111111]"
                }`}
              >
                {Math.abs(nutrition.remainingCalories)}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">今日熱量</h2>
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-text-muted">
                詳情
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="text-xs font-bold text-text-secondary tabular-nums">
              {nutrition.totalCalories} / {nutrition.calorieGoal} kcal
            </p>
            <p className="text-xs text-text-muted tabular-nums">
              蛋白 {nutrition.totalProteinG}g • 碳水 {nutrition.totalCarbsG}g •
              脂 {nutrition.totalFatG}g
            </p>
          </div>
        </div>

        {/* 核心主 CTA：AI 拍照識別食物 */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFoodScannerOpen(true);
          }}
          className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
        >
          <Camera className="h-4 w-4 text-[#FF5500]" />
          <span>AI 拍照識別食物・1 秒自動入帳</span>
        </button>

        {/* 輕量健康紀錄列：心率 / 步數 / 飲水 */}
        <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenHealthSheet();
            }}
            className="inline-flex items-center gap-2.5 text-text-secondary hover:text-[#111111] transition-colors"
          >
            <span className="inline-flex items-center gap-1">
              <HeartPulse className="h-3.5 w-3.5 text-[#FF5500]" />
              <strong className="font-bold text-[#111111] tabular-nums">
                {heartRateBpm}
              </strong>{" "}
              BPM
            </span>
            <span className="text-border-strong">•</span>
            <span className="inline-flex items-center gap-1">
              <Footprints className="h-3.5 w-3.5 text-text-muted" />
              <strong className="font-bold text-[#111111] tabular-nums">
                {dailySteps.toLocaleString("zh-TW")}
              </strong>{" "}
              步
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              addWaterIntake(250, "首頁快速補水");
            }}
            className="inline-flex items-center gap-1 font-bold text-[#FF5500] active:scale-95 transition-transform"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span className="tabular-nums">{todayHabit.waterIntakeMl}ml +</span>
          </button>
        </div>
      </section>

      {/* 3. 主角卡 #2：今日 OMO 預約課程（Nike Training 風格深色大卡，點開看詳情） */}
      {activeBookedSession && (
        <section
          role="button"
          tabIndex={0}
          onClick={() => setShowSessionSheet(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setShowSessionSheet(true);
          }}
          className="rounded-3xl p-5 text-white space-y-4 cursor-pointer transition-transform active:scale-[0.99] shadow-card"
          style={{
            background:
              "linear-gradient(145deg, #18181B 0%, #27272A 60%, #FF5500 155%)",
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 font-bold">
              <Radio className="h-3 w-3 text-[#FF5500]" />
              {activeBookedSession.mode === "HYBRID"
                ? "OMO 混合課"
                : activeBookedSession.mode === "ONLINE"
                ? "線上視訊課"
                : "實體場館課"}{" "}
              • {activeBookedSession.startTime}
            </span>
            <span className="text-white/75 font-semibold">查看詳情 →</span>
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">
              {activeBookedSession.courseTitle}
            </h2>
            <p className="text-xs text-white/75 mt-1">
              {activeBookedSession.coachName} 教練 • 開課前 15 分鐘解鎖視訊連結
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/session/${activeBookedSession.id}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#111111] px-5 py-2.5 text-xs font-bold hover:bg-white/90 active:scale-95 transition-all"
            >
              <Video className="h-3.5 w-3.5 text-[#FF5500]" />
              進入教室
            </Link>
            <Link
              href="/coaches"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-4 py-2.5 text-xs font-bold hover:bg-white/25 transition-colors"
            >
              探索教練
            </Link>
          </div>
        </section>
      )}

      {/* 4. 探索與活動（橫向極簡卡片，零充值推銷） */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111111]">探索與活動</h2>
          <Link
            href="/community"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-text-muted hover:text-[#111111]"
          >
            全部
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          <Link
            href="/community"
            className="shrink-0 w-52 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-1.5 hover:border-[#111111]/30 transition-colors"
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF5500]">
              <Trophy className="h-3.5 w-3.5" />
              台灣公開賽事
            </span>
            <p className="text-sm font-bold text-[#111111] leading-snug">
              路跑・馬拉松・HYROX
            </p>
            <p className="text-xs text-text-muted">附官方報名連結 →</p>
          </Link>

          <Link
            href="/ai-advisor"
            className="shrink-0 w-52 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-1.5 hover:border-[#111111]/30 transition-colors"
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF5500]">
              <Sparkles className="h-3.5 w-3.5" />
              GEMINI AI
            </span>
            <p className="text-sm font-bold text-[#111111] leading-snug">
              專屬菜單與週課表
            </p>
            <p className="text-xs text-text-muted">減脂外食超商配餐 →</p>
          </Link>

          <Link
            href="/community?apply=1"
            className="shrink-0 w-52 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-1.5 hover:border-[#111111]/30 transition-colors"
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF5500]">
              <Flame className="h-3.5 w-3.5" />
              體態晉升通道
            </span>
            <p className="text-sm font-bold text-[#111111] leading-snug">
              挑戰成為達人體格教練
            </p>
            <p className="text-xs text-text-muted">審查通過享 70%–85% 課酬</p>
          </Link>
        </div>
      </section>

      {/* ============ 漸進式詳情彈窗 1：今日營養與餐食明細 ============ */}
      {showNutritionSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowNutritionSheet(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 max-h-[85dvh] overflow-y-auto no-scrollbar border border-border-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#FF5500]">
                  {schedulePlanner.carbCycle}目標
                </p>
                <h3 className="text-lg font-bold text-[#111111]">
                  今日營養與餐食明細
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNutritionSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#F5F6F8] p-3">
                <p className="text-xs text-text-muted">蛋白質</p>
                <p className="text-sm font-bold text-[#111111] mt-1 tabular-nums">
                  {nutrition.totalProteinG} / {nutrition.proteinGoalG}g
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F6F8] p-3">
                <p className="text-xs text-text-muted">碳水</p>
                <p className="text-sm font-bold text-[#111111] mt-1 tabular-nums">
                  {nutrition.totalCarbsG} / {nutrition.carbsGoalG}g
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F6F8] p-3">
                <p className="text-xs text-text-muted">脂肪</p>
                <p className="text-sm font-bold text-[#111111] mt-1 tabular-nums">
                  {nutrition.totalFatG} / {nutrition.fatGoalG}g
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F6F8] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#111111]">今日飲水</span>
                <span className="font-bold text-[#FF5500] tabular-nums">
                  {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl} ml
                </span>
              </div>
              <ProgressBar
                value={todayHabit.waterIntakeMl}
                max={todayHabit.waterGoalMl}
                tone="orange"
                className="h-1.5"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addWaterIntake(250, "飲水紀錄")}
                  className="rounded-full border border-border-subtle bg-white px-3 py-1 text-xs font-bold text-[#111111]"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  onClick={() => addWaterIntake(500, "水壺補水")}
                  className="rounded-full bg-[#111111] px-3 py-1 text-xs font-bold text-white"
                >
                  +500 ml
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#111111]">
                  今日已記錄餐食
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setShowNutritionSheet(false);
                    setFoodScannerOpen(true);
                  }}
                  className="text-xs font-bold text-[#FF5500]"
                >
                  + AI 拍照記餐
                </button>
              </div>

              <div className="divide-y divide-border-subtle">
                {todayHabit.mealLogs.map((meal) => (
                  <div
                    key={meal.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111111] truncate">
                        {meal.mealName}
                      </p>
                      <p className="text-xs text-text-muted mt-0.5">
                        {meal.mealType} • {meal.loggedAt} • 蛋白 {meal.proteinG}g
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#111111] tabular-nums shrink-0">
                      {meal.calories} kcal
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ 漸進式詳情彈窗 2：OMO 課程與視訊解鎖詳情 ============ */}
      {showSessionSheet && activeBookedSession && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowSessionSheet(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 border border-border-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111111]">
                預約課程與 OMO 詳情
              </h3>
              <button
                type="button"
                onClick={() => setShowSessionSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-border-subtle text-xs">
              <div className="py-3 flex justify-between">
                <span className="text-text-muted">課程名稱</span>
                <span className="font-bold text-[#111111]">
                  {activeBookedSession.courseTitle}
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-text-muted">上課模式</span>
                <span className="font-bold text-[#111111]">
                  {activeBookedSession.mode === "HYBRID"
                    ? "hybrid（實體場館＋線上視訊）"
                    : activeBookedSession.mode === "ONLINE"
                    ? "online_live（線上視訊）"
                    : "in_person（實體場館）"}
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-text-muted">視訊解密規則</span>
                <span className="font-bold text-[#111111]">
                  開課前 15 分鐘自動解密連結
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-text-muted">名額狀態</span>
                <span className="font-bold text-[#111111]">
                  {activeBookedSession.enrolledCount} /{" "}
                  {activeBookedSession.maxParticipants}（滿額支援自動候補）
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-text-muted">出席紀錄</span>
                <span className="font-bold text-[#111111]">
                  進教室自動記錄線上出席時長
                </span>
              </div>
            </div>

            <Link
              href={`/session/${activeBookedSession.id}`}
              className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <Video className="h-4 w-4 text-[#FF5500]" />
              立即進入視訊教室
            </Link>
          </div>
        </div>
      )}

      {/* ============ 漸進式詳情彈窗 3：輕量心率與步數紀錄 ============ */}
      {showHealthSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowHealthSheet(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 border border-border-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#FF5500]">
                  輕量健康數據
                </p>
                <h3 className="text-lg font-bold text-[#111111]">
                  記錄心率與今日步數
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHealthSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1.5">
                <span className="font-semibold text-text-muted">
                  心率 (BPM)
                </span>
                <input
                  type="number"
                  value={bpmInput}
                  onChange={(e) => setBpmInput(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-[#F5F6F8] px-3.5 py-2.5 text-base font-bold text-[#111111]"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-text-muted">今日步數</span>
                <input
                  type="number"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-[#F5F6F8] px-3.5 py-2.5 text-base font-bold text-[#111111]"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSimulateWatchSync}
                className="flex-1 py-3 rounded-full border border-border-strong text-xs font-bold text-[#111111]"
              >
                從手錶同步
              </button>
              <button
                type="button"
                onClick={handleSaveHealth}
                className="flex-1 py-3 rounded-full bg-[#111111] text-white text-xs font-bold"
              >
                儲存紀錄
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
