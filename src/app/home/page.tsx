"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CalendarCheck2,
  Camera,
  Coins,
  Droplets,
  Moon,
  Radio,
  Star,
  Sun,
  Sunset,
  Video,
} from "lucide-react";
import {
  selectTodayNutritionTotals,
  useYunjiStore,
} from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { getRecommendedCoachesForGoal } from "@/lib/recommendations";
import { getCoachCoverImage } from "@/lib/coachVisuals";
import {
  getTimeGreetingContext,
  type TimeGreetingContext,
} from "@/lib/timeGreeting";
import { Button, Card, ProgressBar } from "@/components/ui";
import type { FitnessGoal } from "@/types/yunji";

export default function HomePage() {
  const user = useYunjiStore((s) => s.user);
  const coaches = useYunjiStore((s) => s.coaches);
  const sessions = useYunjiStore((s) => s.sessions);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const claimDailyCheckIn = useYunjiStore((s) => s.claimDailyCheckIn);
  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);
  const updateFitnessGoal = useYunjiStore((s) => s.updateFitnessGoal);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);

  const [timeCtx, setTimeCtx] = useState<TimeGreetingContext>(() =>
    getTimeGreetingContext(new Date())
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

  const recommendedCoaches = useMemo(
    () => getRecommendedCoachesForGoal(coaches, user.primaryGoal, 2),
    [coaches, user.primaryGoal]
  );

  const activeBookedSession = useMemo(() => {
    return sessions.find((s) => bookedSessionIds.includes(s.id)) || null;
  }, [sessions, bookedSessionIds]);

  const waterPercent = Math.min(
    100,
    Math.round((todayHabit.waterIntakeMl / todayHabit.waterGoalMl) * 100)
  );

  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - Math.min(100, nutrition.caloriePercent) / 100);
  const isOverCalorieGoal = nutrition.remainingCalories < 0;

  return (
    <div className="space-y-5">
      {/* 1. 時段動態問候與今日簽到 */}
      <section className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] border border-border-subtle px-2.5 py-0.5 text-[10px] font-bold text-[#111111]">
              {timeCtx.period === "MORNING" ? (
                <Sun className="h-3 w-3 text-[#FF5500]" />
              ) : timeCtx.period === "AFTERNOON" ? (
                <Sunset className="h-3 w-3 text-[#FF5500]" />
              ) : (
                <Moon className="h-3 w-3 text-[#FF5500]" />
              )}
              {timeCtx.periodBadge}・連續 {user.streakDays} 天
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111111] mt-1.5">
              {timeCtx.greeting}，{user.name}
            </h1>
          </div>
          <Button
            size="sm"
            variant={todayHabit.checkedIn ? "secondary" : "primary"}
            onClick={claimDailyCheckIn}
            className="shrink-0 mt-1"
          >
            <CalendarCheck2 className="h-3.5 w-3.5" />
            {todayHabit.checkedIn ? "已簽到" : "簽到 +50"}
          </Button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {timeCtx.motivationalCopy}
        </p>
      </section>

      {/* 2. 今日焦點：熱量環形圖 ＋ 喝水一行搞定 */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#111111]">今日健康摘要</h2>
            <p className="text-[11px] text-text-muted">
              已記錄 {todayHabit.mealLogs.length} 餐・目標{" "}
              {nutrition.calorieGoal.toLocaleString("zh-TW")} kcal
            </p>
          </div>
          <Button
            size="sm"
            variant="accent"
            className="h-8 px-3 text-[11px]"
            onClick={() => setFoodScannerOpen(true)}
          >
            <Camera className="h-3.5 w-3.5" />
            拍照記熱量
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 92 92">
              <circle
                cx="46"
                cy="46"
                r={ringRadius}
                fill="none"
                stroke="var(--color-border-subtle)"
                strokeWidth="7"
              />
              <circle
                cx="46"
                cy="46"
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
              <span className="text-[9px] text-text-muted">
                {isOverCalorieGoal ? "超出" : "剩餘"}
              </span>
              <span
                className={`font-display text-base font-extrabold tabular-nums ${
                  isOverCalorieGoal ? "text-red-600" : "text-[#111111]"
                }`}
              >
                {Math.abs(nutrition.remainingCalories)}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            {[
              {
                label: "蛋白質",
                val: nutrition.totalProteinG,
                max: nutrition.proteinGoalG,
                tone: "lime" as const,
              },
              {
                label: "碳水",
                val: nutrition.totalCarbsG,
                max: nutrition.carbsGoalG,
                tone: "cyan" as const,
              },
              {
                label: "脂肪",
                val: nutrition.totalFatG,
                max: nutrition.fatGoalG,
                tone: "orange" as const,
              },
            ].map((m) => (
              <div key={m.label} className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="font-semibold text-[#111111]">{m.label}</span>
                  <span className="font-display text-text-muted tabular-nums">
                    {m.val} / {m.max}g
                  </span>
                </div>
                <ProgressBar value={m.val} max={m.max} tone={m.tone} className="h-1.5" />
              </div>
            ))}
          </div>
        </div>

        {/* Compact Water Row */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F6F8] px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <Droplets className="h-4 w-4 text-[#FF5500] shrink-0" />
            <span className="text-xs font-bold text-[#111111] truncate">
              喝水 {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl}ml ({waterPercent}%)
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-[10px]"
              onClick={() => addWaterIntake(250, "即時補水")}
            >
              +250
            </Button>
            <Button
              size="sm"
              variant="primary"
              className="h-7 px-2 text-[10px]"
              onClick={() => addWaterIntake(500, "水壺補水")}
            >
              +500
            </Button>
          </div>
        </div>
      </Card>

      {/* Active Booked Live Classroom (Only shown if user has a booked session) */}
      {activeBookedSession && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#111111] text-white px-4 py-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FF5500]">
              <Radio className="h-2.5 w-2.5" />
              即將開課・{activeBookedSession.startTime}
            </span>
            <p className="text-xs font-bold text-white truncate mt-0.5">
              {activeBookedSession.courseTitle}
            </p>
          </div>
          <Link href={`/session/${activeBookedSession.id}`} className="shrink-0">
            <Button size="sm" variant="accent">
              <Video className="h-3.5 w-3.5" />
              進入教室
            </Button>
          </Link>
        </div>
      )}

      {/* 3. AI 客製飲食菜單與週訓練排課（單一焦點卡） */}
      <Link href="/ai-advisor" className="block">
        <Card
          interactive
          variant="highlight-orange"
          padding="md"
          className="flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500]">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#111111]">
                AI 專屬飲食菜單＆訓練排課
              </h2>
              <p className="text-[11px] text-text-secondary truncate mt-0.5">
                輸入減脂／增肌目標，秒產台灣實戰配餐與每週課表
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#FF5500] shrink-0" />
        </Card>
      </Link>

      {/* 4. 為你推薦教練（清楚下拉目標切換 ＋ 16:9 攝影大圖卡片） */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              為你推薦教練
            </h2>
            <p className="text-[11px] text-text-muted">依你的健身目標精選</p>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="home-goal-select" className="sr-only">
              切換健身目標
            </label>
            <select
              id="home-goal-select"
              value={user.primaryGoal}
              onChange={(e) => updateFitnessGoal(e.target.value as FitnessGoal)}
              className="h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
            >
              {FITNESS_GOALS.map((g) => (
                <option key={g} value={g}>
                  目標：{g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {recommendedCoaches.map(({ coach, matchScore }) => {
            const cover = getCoachCoverImage(coach);
            return (
              <Link
                key={coach.id}
                href={`/coaches?coachId=${coach.id}`}
                className="block"
              >
                <Card interactive padding="none" className="overflow-hidden">
                  <div className="relative h-40 w-full bg-[#181E2C]">
                    <Image
                      src={cover.src}
                      alt={cover.alt}
                      fill
                      sizes="(max-width: 480px) 100vw, 420px"
                      className="object-cover object-center"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-[#FF5500] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      目標契合 {matchScore}%
                    </span>
                    <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="text-base font-extrabold text-white truncate">
                            {coach.name}
                          </h3>
                          <BadgeCheck className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-display font-bold ml-1">
                            <Star className="h-2.5 w-2.5 text-[#FF5500] fill-current" />
                            {coach.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/80 truncate">
                          {coach.tierLabel}・{coach.districtLabel}
                        </p>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-black/60 backdrop-blur-md px-2 py-1 font-display text-xs font-extrabold text-white">
                        <Coins className="h-3 w-3 text-[#FF5500]" />
                        {coach.hourlyTokens} 幣
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        <Link href="/coaches" className="block">
          <Button variant="outline" fullWidth size="md">
            查看全部認證教練
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </section>
    </div>
  );
}
