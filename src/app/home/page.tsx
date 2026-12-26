"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Bot,
  Building2,
  CalendarCheck2,
  Camera,
  Droplets,
  Dumbbell,
  Flame,
  HeartPulse,
  Moon,
  Music2,
  Package,
  Plus,
  Radio,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Video,
  Wind,
  Zap,
} from "lucide-react";
import {
  selectTodayNutritionTotals,
  useYunjiStore,
} from "@/store/useYunjiStore";
import { FITNESS_GOALS } from "@/data/mockSeed";
import { getRecommendedCoachesForGoal } from "@/lib/recommendations";
import {
  getTimeGreetingContext,
  type TimeGreetingContext,
} from "@/lib/timeGreeting";
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SectionHeader,
} from "@/components/ui";
import type { CourseCategory } from "@/types/yunji";

const CATEGORY_CHIPS: {
  category: CourseCategory;
  zhLabel: string;
  enLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { category: "瑜珈 Yoga", zhLabel: "瑜珈", enLabel: "Yoga", icon: Wind },
  {
    category: "普拉提斯 Pilates",
    zhLabel: "普拉提斯",
    enLabel: "Pilates",
    icon: Sparkles,
  },
  { category: "舞蹈 Dance", zhLabel: "舞蹈", enLabel: "Dance", icon: Music2 },
  {
    category: "有氧運動 HIIT",
    zhLabel: "有氧",
    enLabel: "HIIT",
    icon: Flame,
  },
  {
    category: "功能性訓練 FT",
    zhLabel: "功能訓練",
    enLabel: "FT",
    icon: Activity,
  },
  {
    category: "健身 Fitness",
    zhLabel: "健身",
    enLabel: "Fitness",
    icon: Dumbbell,
  },
];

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
  const themePreference = useYunjiStore((s) => s.themePreference);
  const cycleThemePreference = useYunjiStore((s) => s.cycleThemePreference);
  const showToast = useYunjiStore((s) => s.showToast);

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
    () => getRecommendedCoachesForGoal(coaches, user.primaryGoal, 3),
    [coaches, user.primaryGoal]
  );

  const activeBookedSession = useMemo(() => {
    return (
      sessions.find((s) => bookedSessionIds.includes(s.id)) || sessions[0]
    );
  }, [sessions, bookedSessionIds]);

  const waterPercent = Math.min(
    100,
    Math.round((todayHabit.waterIntakeMl / todayHabit.waterGoalMl) * 100)
  );

  // SVG Calorie Ring
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - Math.min(100, nutrition.caloriePercent) / 100);
  const isOverCalorieGoal = nutrition.remainingCalories < 0;

  return (
    <div className="space-y-6">
      {/* 1. 依真實時間動態切換問候、情境文案與晝夜色調 */}
      <section className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] border border-border-subtle px-2 py-0.5 text-[10px] font-bold text-[#111111]">
                {timeCtx.period === "MORNING" ? (
                  <Sun className="h-3 w-3 text-[#FF5500]" />
                ) : timeCtx.period === "AFTERNOON" ? (
                  <Sunset className="h-3 w-3 text-[#FF5500]" />
                ) : (
                  <Moon className="h-3 w-3 text-[#FF5500]" />
                )}
                {timeCtx.periodBadge}
              </span>
              <button
                type="button"
                onClick={cycleThemePreference}
                className="text-[10px] font-semibold text-text-muted hover:text-[#111111] underline decoration-dotted underline-offset-2"
              >
                {themePreference === "auto"
                  ? "隨時間晝夜自動切換"
                  : themePreference === "dark"
                    ? "夜間黑模式"
                    : "日間白模式"}
              </button>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111111] mt-1">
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
            {todayHabit.checkedIn ? "今日已簽到" : "簽到 +50"}
          </Button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {timeCtx.motivationalCopy}
        </p>
        <p className="text-[11px] font-medium text-text-muted">
          目標：{user.primaryGoal} • 連續打卡 {user.streakDays} 天
        </p>
      </section>

      {/* 1.5 ✨ AI 智能健身與飲食配餐教練快捷入口 */}
      <Card
        variant="highlight-orange"
        padding="md"
        className="space-y-3"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500]">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold text-[#111111]">
                  AI 專屬飲食菜單＆訓練排課
                </h2>
                <Badge variant="orange">Gemini AI</Badge>
              </div>
              <p className="text-[11px] text-text-secondary mt-0.5">
                輸入減脂／增肌目標與外食習慣，秒產台灣實戰菜單與週課表
              </p>
            </div>
          </div>
          <Link href="/ai-advisor" className="shrink-0">
            <Button size="sm" variant="accent" className="h-8 px-3 text-[11px]">
              開始規劃
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            {
              label: "減脂外食超商菜單",
              href: "/ai-advisor?goal=%E6%B8%9B%E8%84%82&note=%E6%88%91%E6%98%AF%E4%B8%8A%E7%8F%AD%E6%97%8F%E5%A4%96%E9%A3%9F%E5%B1%85%E5%A4%9A%EF%BC%8C%E5%B8%B8%E5%90%83%E8%B6%85%E5%95%86%E8%B7%9F%E5%81%A5%E5%BA%B7%E9%A4%90%E7%9B%92%EF%BC%8C%E6%83%B3%E7%98%A6%E8%82%9A%E5%AD%90",
            },
            {
              label: "增肌 4 天健身房課表",
              href: "/ai-advisor?goal=%E5%A2%9E%E8%82%8C&note=%E6%83%B3%E5%A2%9E%E5%8A%A0%E8%83%B8%E8%83%8C%E8%82%8C%E8%82%89%E9%87%8F%EF%BC%8C%E6%AF%8F%E9%80%B1%E5%8E%BB%E5%81%A5%E8%BA%AB%E6%88%BF4%E5%A4%A9",
            },
            {
              label: "居家徒手不跳躍燃脂",
              href: "/ai-advisor?goal=%E6%B8%9B%E8%84%82&note=%E5%9C%A8%E5%AE%B6%E5%BE%92%E6%89%8B%E9%81%8B%E5%8B%95%EF%BC%8C%E8%86%9D%E8%93%8B%E4%B8%8D%E6%83%B3%E8%B7%B3%E8%BA%8D%EF%BC%8C%E6%AF%8F%E6%AC%A130%E5%88%86%E9%90%98",
            },
          ].map((preset) => (
            <Link
              key={preset.label}
              href={preset.href}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white border border-border-subtle px-2.5 py-1 text-[10px] font-bold text-[#111111] hover:border-[#FF5500] transition-colors"
            >
              <Sparkles className="h-2.5 w-2.5 text-[#FF5500]" />
              {preset.label}
            </Link>
          ))}
        </div>
      </Card>

      {/* 2. 今日熱量與喝水核心摘要卡（純白極簡卡片＋單一活力橘重點） */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#111111]">
              今日熱量與營養摘要
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              每日目標 {nutrition.calorieGoal.toLocaleString("zh-TW")} kcal
            </p>
          </div>
          <Button
            size="sm"
            variant="accent"
            className="h-8 px-3 text-[11px]"
            onClick={() => setFoodScannerOpen(true)}
          >
            <Camera className="h-3.5 w-3.5" />
            拍照記一餐
          </Button>
        </div>

        {/* Ring + 3 Clean Macro Bars */}
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="var(--color-border-subtle)"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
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
                className={`font-display text-lg font-extrabold tabular-nums ${
                  isOverCalorieGoal ? "text-red-600" : "text-[#111111]"
                }`}
              >
                {Math.abs(nutrition.remainingCalories)}
              </span>
              <span className="text-[9px] text-text-muted">kcal</span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-text-secondary">
                已攝取{" "}
                <strong className="font-display text-[#111111]">
                  {nutrition.totalCalories}
                </strong>{" "}
                kcal
              </span>
              <span className="font-display text-[10px] text-text-muted">
                / {nutrition.calorieGoal} kcal
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="font-semibold text-[#111111]">蛋白質</span>
                <span className="font-display text-text-secondary tabular-nums">
                  {nutrition.totalProteinG} / {nutrition.proteinGoalG}g
                </span>
              </div>
              <ProgressBar
                value={nutrition.totalProteinG}
                max={nutrition.proteinGoalG}
                tone="lime"
                className="h-1.5"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="font-semibold text-[#52525B]">碳水</span>
                <span className="font-display text-text-secondary tabular-nums">
                  {nutrition.totalCarbsG} / {nutrition.carbsGoalG}g
                </span>
              </div>
              <ProgressBar
                value={nutrition.totalCarbsG}
                max={nutrition.carbsGoalG}
                tone="cyan"
                className="h-1.5"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="font-semibold text-[#FF5500]">脂肪</span>
                <span className="font-display text-text-secondary tabular-nums">
                  {nutrition.totalFatG} / {nutrition.fatGoalG}g
                </span>
              </div>
              <ProgressBar
                value={nutrition.totalFatG}
                max={nutrition.fatGoalG}
                tone="orange"
                className="h-1.5"
              />
            </div>
          </div>
        </div>

        {/* Today's Logged Meals Strip */}
        <div className="pt-3 border-t border-border-subtle">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setFoodScannerOpen(true)}
              className="shrink-0 w-20 h-[72px] rounded-xl border border-dashed border-[#D4D4D8] bg-[#F9FAFB] flex flex-col items-center justify-center gap-1 text-[#111111] hover:border-[#111111] active:scale-95 transition-all"
            >
              <Plus className="h-4 w-4 text-[#FF5500]" />
              <span className="text-[10px] font-bold">記一餐</span>
            </button>

            {todayHabit.mealLogs.map((meal) => (
              <div
                key={meal.id}
                className="shrink-0 w-36 h-[72px] rounded-xl overflow-hidden border border-border-subtle bg-[#F5F6F8] flex flex-col justify-between relative p-2.5"
              >
                {meal.imageUrl && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={meal.imageUrl}
                      alt={meal.mealName}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/15" />
                  </>
                )}

                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span
                    className={`text-[9px] font-semibold ${
                      meal.imageUrl ? "text-white/90" : "text-text-muted"
                    }`}
                  >
                    {meal.mealType}
                  </span>
                  <span
                    className={`font-display text-[10px] font-extrabold ${
                      meal.imageUrl ? "text-white" : "text-[#FF5500]"
                    }`}
                  >
                    {meal.calories} kcal
                  </span>
                </div>

                <div className="relative z-10">
                  <p
                    className={`text-[11px] font-bold truncate ${
                      meal.imageUrl ? "text-white" : "text-[#111111]"
                    }`}
                  >
                    {meal.mealName}
                  </p>
                  <p
                    className={`text-[9px] ${
                      meal.imageUrl ? "text-white/80" : "text-text-muted"
                    }`}
                  >
                    蛋白 {meal.proteinG}g • {meal.loggedAt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compact Daily Water Row */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F6F8] px-3 py-2.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold text-[#111111]">
                <Droplets className="h-3.5 w-3.5 text-[#FF5500]" />
                今日喝水 {waterPercent}%
              </span>
              <span className="font-display font-bold text-text-secondary tabular-nums">
                {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl} ml
              </span>
            </div>
            <ProgressBar
              value={todayHabit.waterIntakeMl}
              max={todayHabit.waterGoalMl}
              tone="lime"
              className="h-1.5"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-2">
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

      {/* Active Booked Live Classroom Entry */}
      {activeBookedSession && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#111111] text-white px-4 py-3.5 shadow-card">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5500] px-2 py-0.5 text-[10px] font-bold text-white">
                <Radio className="h-2.5 w-2.5" />
                視訊就緒
              </span>
              <span className="text-[11px] text-white/70">
                {activeBookedSession.startTime}
              </span>
            </div>
            <p className="text-xs font-bold text-white truncate mt-1.5">
              {activeBookedSession.courseTitle}
            </p>
          </div>
          <Link href={`/session/${activeBookedSession.id}`} className="shrink-0">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#111111] px-3 py-2 text-xs font-extrabold hover:bg-white/90 active:scale-95 transition-all"
            >
              <Video className="h-3.5 w-3.5 text-[#FF5500]" />
              進入教室
            </button>
          </Link>
        </div>
      )}

      {/* 3. 六大運動分類快選（統一極簡灰白卡片，零雜色） */}
      <section>
        <SectionHeader
          title="運動分類探索"
          action={
            <Link
              href="/coaches"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:underline"
            >
              全部教練
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        <div className="grid grid-cols-3 gap-2">
          {CATEGORY_CHIPS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.category}
                href={`/coaches?category=${encodeURIComponent(item.category)}`}
                className="group"
              >
                <div className="flex flex-col items-start gap-2 rounded-2xl bg-[#F5F6F8] border border-transparent hover:border-[#D4D4D8] p-3 active:scale-[0.98] transition-all">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#111111] shadow-xs group-hover:text-[#FF5500] transition-colors">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#111111]">
                      {item.zhLabel}
                    </p>
                    <p className="font-display text-[10px] font-medium text-text-muted mt-0.5">
                      {item.enLabel}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. 為你智能推薦教練 */}
      <section className="space-y-3">
        <SectionHeader
          title="為你推薦教練"
          subtitle={`依「${user.primaryGoal}」目標排序`}
          className="mb-1"
        />

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FITNESS_GOALS.map((goal) => {
            const active = user.primaryGoal === goal;
            return (
              <button
                key={goal}
                type="button"
                onClick={() => updateFitnessGoal(goal)}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold border transition-all ${
                  active
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-text-secondary border-border-subtle hover:border-[#111111]/40"
                }`}
              >
                {goal}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {recommendedCoaches.map(({ coach, matchScore, matchReason }) => (
            <Link
              key={coach.id}
              href={`/coaches?coachId=${coach.id}`}
              className="block"
            >
              <Card interactive padding="md" className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${coach.avatarGradient} font-display text-xs font-extrabold text-white`}
                      >
                        {coach.avatarInitials}
                      </div>
                      {coach.isOnlineNow && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <h3 className="text-sm font-bold text-[#111111] truncate">
                          {coach.name}
                        </h3>
                        <BadgeCheck className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                      </div>
                      <p className="text-[11px] text-text-secondary truncate mt-0.5">
                        {coach.tierLabel} •{" "}
                        <Star className="inline h-3 w-3 text-[#FF5500] fill-current -mt-0.5" />{" "}
                        {coach.rating.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <Badge variant="orange">契合 {matchScore}%</Badge>
                    <p className="font-display text-xs font-extrabold text-[#111111] mt-1">
                      {coach.hourlyTokens} 幣/堂
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-text-muted pt-2 border-t border-border-subtle">
                  <span className="truncate">{matchReason}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-text-muted shrink-0" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. 合作夥伴與 B2B 專區（極簡兩欄＋單列） */}
      <section className="space-y-2.5">
        <SectionHeader title="合作夥伴與企業專區" />

        <div className="grid grid-cols-2 gap-2.5">
          <Card
            interactive
            variant="elevated"
            padding="sm"
            onClick={() =>
              showToast("已開啟「OMO 智慧穿戴器材」聯名專區", "lime")
            }
            className="space-y-1.5"
          >
            <HeartPulse className="h-4 w-4 text-[#111111]" />
            <h3 className="text-xs font-bold text-[#111111]">智慧穿戴器材</h3>
            <p className="text-[10px] text-text-muted">會員專屬 88 折優惠</p>
          </Card>

          <Card
            interactive
            variant="elevated"
            padding="sm"
            onClick={() =>
              showToast("已開啟「嚴選乳清與機能營養」聯合專區", "orange")
            }
            className="space-y-1.5"
          >
            <Package className="h-4 w-4 text-[#FF5500]" />
            <h3 className="text-xs font-bold text-[#111111]">高蛋白機能補給</h3>
            <p className="text-[10px] text-text-muted">雲集幣直接折抵</p>
          </Card>
        </div>

        <Card
          interactive
          padding="sm"
          onClick={() =>
            showToast("已開啟企業健康與醫療復健院所 B2B 洽詢窗口", "info")
          }
          className="flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F8] text-[#111111]">
              <Building2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111111] truncate">
                企業健康方案 × 醫療復健院所聯盟
              </p>
              <p className="text-[10px] text-text-muted truncate">
                B2B 企業運動點數與遠距物理治療轉介
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-text-muted shrink-0" />
        </Card>
      </section>

      {/* Subtle footer streak note */}
      <div className="flex items-center justify-center gap-1.5 text-[10px] text-text-muted pt-1">
        <Zap className="h-3 w-3 text-[#FF5500]" />
        <span>雲集 YUNJI • 你的口袋健身房</span>
      </div>
    </div>
  );
}
