"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Minus,
  Moon,
  Plus,
  Ruler,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import {
  selectTodayNutritionTotals,
  useYunjiStore,
} from "@/store/useYunjiStore";
import {
  countWeeklyCarbModes,
  getCarbModeTargets,
  getWeekCalendarSlots,
  WEEK_DAY_KEYS,
  type DayKey,
} from "@/lib/taiwanHolidays";
import { ProgressBar } from "@/components/ui";
import type { CarbCycleMode, PeriodPhase } from "@/types/yunji";

type ScheduleTab = "TRAINING" | "DIET" | "BODY";

// 兩段式快速訓練項目選單（1. 先選大類 → 2. 直接點選細項）
const WORKOUT_CATALOG: {
  category: string;
  items: string[];
}[] = [
  {
    category: "健身",
    items: ["練腿", "練胸", "練背", "練肩", "手臂", "核心腹肌", "全身重訓"],
  },
  {
    category: "跳舞",
    items: ["Locking", "Hip-Hop", "K-Pop", "Popping", "Jazz Funk", "現代舞"],
  },
  {
    category: "有氧",
    items: ["慢跑", "HIIT 間歇", "飛輪", "跳繩", "游泳", "爬坡快走"],
  },
  {
    category: "瑜珈",
    items: ["流動瑜珈", "伸展放鬆", "核心瑜珈", "陰瑜珈"],
  },
  {
    category: "普拉提斯",
    items: ["墊上核心", "器械核心", "骨盆穩定", "肩頸雕塑"],
  },
  {
    category: "功能訓練",
    items: ["壺鈴", "TRX 懸吊", "HYROX", "爆發力"],
  },
];

const WEEKLY_PRESETS: {
  label: string;
  high: number;
  low: number;
  note: string;
}[] = [
  { label: "經典減脂", high: 2, low: 3, note: "2高・2中・3低" },
  { label: "進階燃脂", high: 2, low: 5, note: "2高・0中・5低" },
  { label: "增肌平衡", high: 3, low: 2, note: "3高・2中・2低" },
];

const PERIOD_PHASES: { phase: PeriodPhase; tip: string }[] = [
  { phase: "經期中", tip: "建議溫和伸展、瑜珈與核心呼吸，多補溫水" },
  { phase: "濾泡期", tip: "恢復力佳，適合安排力量訓練或中／高碳日" },
  { phase: "排卵期", tip: "體能高峰期，注意熱身與關節保護" },
  { phase: "黃體期", tip: "可採中強度穩定有氧並保持充足睡眠" },
];

function cycleNextCarb(mode: CarbCycleMode): CarbCycleMode {
  if (mode === "高碳日") return "中碳日";
  if (mode === "中碳日") return "低碳日";
  return "高碳日";
}

function carbBadgeClass(mode: CarbCycleMode, isActiveDay: boolean): string {
  if (mode === "高碳日") {
    return isActiveDay
      ? "bg-[#FF5500] text-white"
      : "bg-[#FF5500]/15 text-[#FF5500]";
  }
  if (mode === "低碳日") {
    return isActiveDay
      ? "bg-emerald-500 text-white"
      : "bg-emerald-500/15 text-emerald-600";
  }
  return isActiveDay
    ? "bg-white/20 text-white"
    : "bg-black/5 text-[#6E6E73]";
}

export default function SchedulePage() {
  const user = useYunjiStore((s) => s.user);
  const sessions = useYunjiStore((s) => s.sessions);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const schedulePlanner = useYunjiStore((s) => s.schedulePlanner);

  const setScheduleDayKey = useYunjiStore((s) => s.setScheduleDayKey);
  const setWeeklyCarbCounts = useYunjiStore((s) => s.setWeeklyCarbCounts);
  const setDayCarbOverride = useYunjiStore((s) => s.setDayCarbOverride);
  const addScheduleWorkout = useYunjiStore((s) => s.addScheduleWorkout);
  const toggleScheduleWorkout = useYunjiStore((s) => s.toggleScheduleWorkout);
  const removeScheduleWorkout = useYunjiStore((s) => s.removeScheduleWorkout);
  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);
  const updateScheduleBody = useYunjiStore((s) => s.updateScheduleBody);
  const updateHealthSnapshot = useYunjiStore((s) => s.updateHealthSnapshot);
  const updatePeriodTracker = useYunjiStore((s) => s.updatePeriodTracker);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);

  const [weekOffset, setWeekOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<ScheduleTab>("TRAINING");
  const [showWeeklyCarbEditor, setShowWeeklyCarbEditor] = useState(false);
  const [showWorkoutPicker, setShowWorkoutPicker] = useState(false);

  // 兩段式訓練選擇器狀態
  const [selectedCategory, setSelectedCategory] = useState<string>(
    WORKOUT_CATALOG[0].category
  );
  const [selectedSubItem, setSelectedSubItem] = useState<string>(
    WORKOUT_CATALOG[0].items[0]
  );
  const [customNote, setCustomNote] = useState("");
  const [workoutTime, setWorkoutTime] = useState("19:00");

  // 身體與生活紀錄表單
  const [sleepHours, setSleepHours] = useState(
    String(schedulePlanner.sleepHours)
  );
  const [sleepQuality, setSleepQuality] = useState(
    schedulePlanner.sleepQuality
  );
  const [weightKg, setWeightKg] = useState(String(user.bodyMetrics.weightKg));
  const [bodyFat, setBodyFat] = useState(
    String(user.bodyMetrics.bodyFatPercent)
  );
  const [heightCm, setHeightCm] = useState(String(user.bodyMetrics.heightCm));
  const [waistCm, setWaistCm] = useState(
    String(schedulePlanner.measurements.waistCm)
  );
  const [hipCm, setHipCm] = useState(
    String(schedulePlanner.measurements.hipCm)
  );
  const [chestCm, setChestCm] = useState(
    String(schedulePlanner.measurements.chestCm)
  );
  const [armCm, setArmCm] = useState(
    String(schedulePlanner.measurements.armCm)
  );
  const [bpmInput, setBpmInput] = useState(
    String(todayHabit.heartRateBpm ?? 74)
  );
  const [stepsInput, setStepsInput] = useState(
    String(todayHabit.dailySteps ?? 6840)
  );

  const weekSlots = useMemo(
    () => getWeekCalendarSlots(weekOffset),
    [weekOffset]
  );

  const selectedDayKey = (
    WEEK_DAY_KEYS.includes(schedulePlanner.selectedDayKey as DayKey)
      ? schedulePlanner.selectedDayKey
      : "週一"
  ) as DayKey;

  const selectedSlot = useMemo(
    () => weekSlots.find((s) => s.dayKey === selectedDayKey) || weekSlots[0],
    [weekSlots, selectedDayKey]
  );

  const weeklyPlan = schedulePlanner.weeklyCarbPlan;
  const weeklyCounts = useMemo(
    () => countWeeklyCarbModes(weeklyPlan),
    [weeklyPlan]
  );

  const selectedDayCarbMode: CarbCycleMode =
    weeklyPlan[selectedDayKey] || "中碳日";
  const selectedCarbTarget = useMemo(
    () => getCarbModeTargets(selectedDayCarbMode),
    [selectedDayCarbMode]
  );

  const activeCategoryGroup = useMemo(
    () =>
      WORKOUT_CATALOG.find((c) => c.category === selectedCategory) ||
      WORKOUT_CATALOG[0],
    [selectedCategory]
  );

  const weekRangeLabel = `${weekSlots[0].monthDayLabel}–${weekSlots[6].monthDayLabel}`;

  const nutrition = useMemo(
    () => selectTodayNutritionTotals({ todayHabit, user }),
    [todayHabit, user]
  );

  const bookedSessions = useMemo(
    () => sessions.filter((s) => bookedSessionIds.includes(s.id)),
    [sessions, bookedSessionIds]
  );

  const dayWorkouts = useMemo(
    () => schedulePlanner.workouts.filter((w) => w.dayKey === selectedDayKey),
    [schedulePlanner.workouts, selectedDayKey]
  );

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    const group = WORKOUT_CATALOG.find((c) => c.category === cat);
    if (group && group.items.length > 0) {
      setSelectedSubItem(group.items[0]);
    }
  };

  const handleAdjustHighDays = (delta: number) => {
    const nextHigh = Math.max(0, Math.min(7, weeklyCounts.high + delta));
    const nextLow = Math.min(weeklyCounts.low, 7 - nextHigh);
    setWeeklyCarbCounts(nextHigh, nextLow);
  };

  const handleAdjustLowDays = (delta: number) => {
    const nextLow = Math.max(0, Math.min(7, weeklyCounts.low + delta));
    const nextHigh = Math.min(weeklyCounts.high, 7 - nextLow);
    setWeeklyCarbCounts(nextHigh, nextLow);
  };

  const handleConfirmAddWorkout = () => {
    addScheduleWorkout({
      dayKey: selectedDayKey,
      time: workoutTime || "今日",
      title: `${selectedCategory}・${selectedSubItem}`,
      detail: customNote.trim() || `${selectedDayCarbMode}自主訓練`,
    });
    setCustomNote("");
    setShowWorkoutPicker(false);
  };

  const handleSaveBodyMetrics = (e: React.FormEvent) => {
    e.preventDefault();
    updateScheduleBody({
      sleepHours: Number(sleepHours) || schedulePlanner.sleepHours,
      sleepQuality,
      weightKg: Number(weightKg) || user.bodyMetrics.weightKg,
      bodyFatPercent: Number(bodyFat) || user.bodyMetrics.bodyFatPercent,
      heightCm: Number(heightCm) || user.bodyMetrics.heightCm,
      measurements: {
        waistCm: Number(waistCm) || schedulePlanner.measurements.waistCm,
        hipCm: Number(hipCm) || schedulePlanner.measurements.hipCm,
        chestCm: Number(chestCm) || schedulePlanner.measurements.chestCm,
        armCm: Number(armCm) || schedulePlanner.measurements.armCm,
      },
    });
    updateHealthSnapshot({
      heartRateBpm: Number(bpmInput) || todayHabit.heartRateBpm,
      dailySteps: Number(stepsInput) || todayHabit.dailySteps,
    });
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Compact Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/home"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#6E6E73] hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" />
          今日
        </Link>

        <div className="inline-flex items-center gap-1 rounded-full bg-[#F6F6F7] px-2 py-1 text-xs font-bold text-[#111111]">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="上一週"
            className="p-0.5 text-[#6E6E73] hover:text-[#111111]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className="px-1.5 tabular-nums"
          >
            {weekOffset === 0 ? `本週 ${weekRangeLabel}` : weekRangeLabel}
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            aria-label="下一週"
            className="p-0.5 text-[#6E6E73] hover:text-[#111111]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Title */}
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
          日程表
        </h1>
        <span className="text-xs font-semibold text-[#6E6E73] tabular-nums">
          {selectedSlot.monthDayLabel} ({selectedSlot.dayKey.replace("週", "")})
          {selectedSlot.holiday ? ` • ${selectedSlot.holiday.name}` : ""}
        </span>
      </div>

      {/* 7-Day Real Calendar Strip */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekSlots.map((slot) => {
          const active = slot.dayKey === selectedDayKey;
          const dayCarb = weeklyPlan[slot.dayKey] || "中碳日";
          const shortCarb =
            dayCarb === "高碳日" ? "高" : dayCarb === "低碳日" ? "低" : "中";

          return (
            <button
              key={slot.dateIso}
              type="button"
              onClick={() => setScheduleDayKey(slot.dayKey)}
              className={`rounded-2xl py-2 px-1 flex flex-col items-center gap-1 transition-all ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F6F7] text-[#111111] hover:opacity-85"
              }`}
            >
              <span
                className={`text-[10px] font-bold ${
                  active ? "text-white/70" : "text-[#6E6E73]"
                }`}
              >
                {slot.dayKey.replace("週", "")}
              </span>
              <span className="text-xs font-bold tabular-nums leading-none">
                {slot.monthDayLabel.split("/")[1]}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none ${carbBadgeClass(
                  dayCarb,
                  active
                )}`}
              >
                {shortCarb}
              </span>
              {slot.holiday ? (
                <span
                  className={`text-[9px] font-bold truncate max-w-full leading-none ${
                    active ? "text-[#F5C563]" : "text-[#FF5500]"
                  }`}
                >
                  {slot.holiday.shortLabel}
                </span>
              ) : slot.isToday ? (
                <span
                  className={`text-[9px] font-bold leading-none ${
                    active ? "text-[#FF5500]" : "text-[#6E6E73]"
                  }`}
                >
                  今天
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Special Holiday Compact Banner */}
      {selectedSlot.holiday && (
        <div className="rounded-2xl bg-[#FFF8F5] border border-[#FF5500]/20 px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#FF5500] inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {selectedSlot.holiday.name}（{selectedSlot.monthDayLabel}）
            </p>
            <p className="text-[11px] text-[#52525B] truncate mt-0.5">
              {selectedSlot.holiday.fitnessTip}
            </p>
          </div>
          {selectedSlot.holiday.isFeastDay &&
            selectedDayCarbMode !== "高碳日" && (
              <button
                type="button"
                onClick={() => setDayCarbOverride(selectedDayKey, "高碳日")}
                className="shrink-0 rounded-full bg-[#FF5500] text-white px-2.5 py-1 text-[10px] font-bold"
              >
                改高碳
              </button>
            )}
        </div>
      )}

      {/* 3 Clean Tabs */}
      <div className="flex gap-5 border-b border-border-subtle">
        {[
          { id: "TRAINING" as const, label: "運動・碳循環" },
          { id: "DIET" as const, label: "飲食・喝水" },
          { id: "BODY" as const, label: "睡眠・圍度・經期" },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2 text-xs font-bold border-b-2 transition-colors ${
                active
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 精簡週碳循環 ＋ 兩段式快選訓練 ==================== */}
      {activeTab === "TRAINING" && (
        <div className="space-y-6">
          {/* Compact Weekly Carb Card */}
          <section className="rounded-3xl bg-[#F6F6F7] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Flame className="h-4 w-4 text-[#FF5500] shrink-0" />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold shrink-0 ${
                    selectedDayCarbMode === "高碳日"
                      ? "bg-[#FF5500] text-white"
                      : selectedDayCarbMode === "低碳日"
                      ? "bg-emerald-600 text-white"
                      : "bg-[#111111] text-white"
                  }`}
                >
                  {selectedDayCarbMode}
                </span>
                <span className="text-xs font-bold text-[#6E6E73] truncate tabular-nums">
                  {selectedCarbTarget.caloriesGoal} kcal • 本週{" "}
                  {weeklyCounts.high}高/{weeklyCounts.medium}中/
                  {weeklyCounts.low}低
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowWeeklyCarbEditor((v) => !v)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#111111]"
              >
                <SlidersHorizontal className="h-3 w-3 text-[#FF5500]" />
                {showWeeklyCarbEditor ? "完成" : "週設定"}
              </button>
            </div>

            {showWeeklyCarbEditor && (
              <div className="pt-3 border-t border-border-subtle space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {WEEKLY_PRESETS.map((p) => {
                    const isSelected =
                      weeklyCounts.high === p.high &&
                      weeklyCounts.low === p.low;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setWeeklyCarbCounts(p.high, p.low)}
                        className={`rounded-2xl py-2 px-1 text-center ${
                          isSelected
                            ? "bg-[#111111] text-white"
                            : "bg-white text-[#111111]"
                        }`}
                      >
                        <p className="text-xs font-bold">{p.label}</p>
                        <p
                          className={`text-[10px] ${
                            isSelected ? "text-white/75" : "text-[#6E6E73]"
                          }`}
                        >
                          {p.note}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl bg-white px-3 py-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FF5500]">高碳</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdjustHighDays(-1)}
                        className="h-6 w-6 rounded-full bg-[#F6F6F7] flex items-center justify-center"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold tabular-nums w-6 text-center">
                        {weeklyCounts.high}天
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustHighDays(1)}
                        className="h-6 w-6 rounded-full bg-[#F6F6F7] flex items-center justify-center"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white px-3 py-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-600">低碳</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdjustLowDays(-1)}
                        className="h-6 w-6 rounded-full bg-[#F6F6F7] flex items-center justify-center"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold tabular-nums w-6 text-center">
                        {weeklyCounts.low}天
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustLowDays(1)}
                        className="h-6 w-6 rounded-full bg-[#F6F6F7] flex items-center justify-center"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {WEEK_DAY_KEYS.map((dk) => {
                    const mode = weeklyPlan[dk];
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() =>
                          setDayCarbOverride(dk, cycleNextCarb(mode))
                        }
                        className="rounded-xl bg-white py-1.5 flex flex-col items-center gap-1"
                      >
                        <span className="text-[10px] font-bold text-[#6E6E73]">
                          {dk.replace("週", "")}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${carbBadgeClass(
                            mode,
                            false
                          )}`}
                        >
                          {mode.replace("碳日", "")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Booked OMO Session (Compact 1-row) */}
          {bookedSessions.length > 0 && (
            <div className="space-y-2">
              {bookedSessions.map((ses) => (
                <div
                  key={ses.id}
                  className="keep-dark-card rounded-2xl bg-[#111111] text-white px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#FF5500]">
                      已預約 • {ses.startTime} • {ses.coachName}
                    </p>
                    <p className="text-xs font-bold truncate mt-0.5 text-white">
                      {ses.courseTitle}
                    </p>
                  </div>
                  <Link
                    href={`/session/${ses.id}`}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white text-[#111111] px-3 py-1.5 text-xs font-bold"
                  >
                    <Video className="h-3.5 w-3.5 text-[#FF5500]" />
                    教室
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Day's Workouts + Super Simple 2-Step Picker */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">
                {selectedDayKey}訓練清單
              </h2>
              <button
                type="button"
                onClick={() => setShowWorkoutPicker((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-[#111111] text-white px-3 py-1.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5 text-[#FF5500]" />
                {showWorkoutPicker ? "收合" : "新增訓練"}
              </button>
            </div>

            {/* 2-Step Cascading Quick Picker: 1. 運動類型 → 2. 對應細項 */}
            {showWorkoutPicker && (
              <div className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
                {/* Step 1: Category */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6E6E73]">
                    1. 選擇項目類型
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {WORKOUT_CATALOG.map((c) => {
                      const active = selectedCategory === c.category;
                      return (
                        <button
                          key={c.category}
                          type="button"
                          onClick={() => handleSelectCategory(c.category)}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? "bg-[#111111] text-white"
                              : "bg-white text-[#111111]"
                          }`}
                        >
                          {c.category}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Sub-items linked to Step 1 */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6E6E73]">
                    2. 選擇「{selectedCategory}」細項
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCategoryGroup.items.map((item) => {
                      const active = selectedSubItem === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setSelectedSubItem(item)}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? "bg-[#FF5500] text-white"
                              : "bg-white text-[#111111]"
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional quick time + note */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <input
                    type="text"
                    value={workoutTime}
                    onChange={(e) => setWorkoutTime(e.target.value)}
                    placeholder="時間"
                    className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#111111]"
                  />
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="備註（選填，如 4組×12下）"
                    className="col-span-2 rounded-xl bg-white px-3 py-2 text-xs text-[#111111]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleConfirmAddWorkout}
                  className="w-full py-3 rounded-full bg-[#111111] text-white text-xs font-bold"
                >
                  加入 {selectedDayKey}：{selectedCategory}・{selectedSubItem}
                </button>
              </div>
            )}

            {/* Existing day workouts */}
            {dayWorkouts.length === 0 ? (
              <div className="rounded-2xl bg-[#F6F6F7] p-4 text-center text-xs text-[#6E6E73]">
                尚未安排項目，點右上「＋ 新增訓練」快速選擇
              </div>
            ) : (
              <div className="space-y-2">
                {dayWorkouts.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-[#F6F6F7] px-3.5 py-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleScheduleWorkout(w.id)}
                      className="flex items-center gap-3 min-w-0 text-left flex-1"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          w.done
                            ? "bg-[#FF5500] border-[#FF5500] text-white"
                            : "bg-white border-border-strong"
                        }`}
                      >
                        {w.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold truncate ${
                            w.done
                              ? "line-through text-[#6E6E73]"
                              : "text-[#111111]"
                          }`}
                        >
                          {w.title}
                        </p>
                        <p className="text-[11px] text-[#6E6E73]">
                          {w.time} • {w.detail}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeScheduleWorkout(w.id)}
                      aria-label="刪除訓練紀錄"
                      className="p-1 text-[#6E6E73] hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: 飲食・喝水 ==================== */}
      {activeTab === "DIET" && (
        <div className="space-y-4">
          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111111]">
                  {selectedDayKey}飲食（{selectedDayCarbMode}）
                </h2>
                <p className="text-xs text-[#6E6E73] mt-0.5 tabular-nums">
                  {nutrition.totalCalories} / {selectedCarbTarget.caloriesGoal}{" "}
                  kcal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFoodScannerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-3.5 py-2 text-xs font-bold"
              >
                <Camera className="h-3.5 w-3.5 text-[#FF5500]" />
                AI 拍照記餐
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-white p-2.5">
                <p className="text-[#6E6E73]">蛋白質</p>
                <p className="font-bold text-[#111111] mt-0.5 tabular-nums">
                  {nutrition.totalProteinG}/{nutrition.proteinGoalG}g
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5">
                <p className="text-[#6E6E73]">碳水</p>
                <p className="font-bold text-[#111111] mt-0.5 tabular-nums">
                  {nutrition.totalCarbsG}/{nutrition.carbsGoalG}g
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5">
                <p className="text-[#6E6E73]">脂肪</p>
                <p className="font-bold text-[#111111] mt-0.5 tabular-nums">
                  {nutrition.totalFatG}/{nutrition.fatGoalG}g
                </p>
              </div>
            </div>

            <div className="divide-y divide-border-subtle pt-1">
              {todayHabit.mealLogs.map((m) => (
                <div
                  key={m.id}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#111111] truncate">
                      {m.mealName}
                    </p>
                    <p className="text-[#6E6E73]">
                      {m.mealType} • {m.loggedAt} • 蛋白 {m.proteinG}g
                    </p>
                  </div>
                  <span className="font-bold text-[#111111] tabular-nums shrink-0">
                    {m.calories} kcal
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Droplets className="h-4 w-4 text-[#FF5500]" />
                今日喝水
              </h2>
              <span className="text-xs font-bold text-[#FF5500] tabular-nums">
                {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl} ml
              </span>
            </div>
            <ProgressBar
              value={todayHabit.waterIntakeMl}
              max={todayHabit.waterGoalMl}
              tone="orange"
              className="h-2"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => addWaterIntake(250, "日程表補水")}
                className="flex-1 py-2.5 rounded-full bg-white text-xs font-bold text-[#111111]"
              >
                + 250 ml
              </button>
              <button
                type="button"
                onClick={() => addWaterIntake(500, "水壺補水")}
                className="flex-1 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold"
              >
                + 500 ml
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: 睡眠・體重・身高圍度・經期 ==================== */}
      {activeTab === "BODY" && (
        <div className="space-y-4">
          <form onSubmit={handleSaveBodyMetrics} className="space-y-4">
            <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Moon className="h-4 w-4 text-[#FF5500]" />
                睡眠、心率與步數
              </h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">睡眠 (小時)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="w-full rounded-xl bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">品質</span>
                  <select
                    value={sleepQuality}
                    onChange={(e) =>
                      setSleepQuality(
                        e.target.value as typeof schedulePlanner.sleepQuality
                      )
                    }
                    className="w-full rounded-xl bg-white px-3 py-2 font-bold text-[#111111]"
                  >
                    <option value="極佳">極佳</option>
                    <option value="良好">良好</option>
                    <option value="普通">普通</option>
                    <option value="偏累">偏累</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73] inline-flex items-center gap-1">
                    <HeartPulse className="h-3 w-3 text-[#FF5500]" /> 心率
                  </span>
                  <input
                    type="number"
                    value={bpmInput}
                    onChange={(e) => setBpmInput(e.target.value)}
                    className="w-full rounded-xl bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73] inline-flex items-center gap-1">
                    <Footprints className="h-3 w-3" /> 步數
                  </span>
                  <input
                    type="number"
                    value={stepsInput}
                    onChange={(e) => setStepsInput(e.target.value)}
                    className="w-full rounded-xl bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[#FF5500]" />
                體重、身高與圍度
              </h2>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">體重 (kg)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">體脂 (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFat}
                    onChange={(e) => setBodyFat(e.target.value)}
                    className="w-full rounded-xl bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">身高 (cm)</span>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-border-subtle">
                <p className="text-xs font-bold text-[#6E6E73] mb-2 inline-flex items-center gap-1">
                  <Ruler className="h-3.5 w-3.5 text-[#FF5500]" />
                  圍度 (cm)
                </p>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#6E6E73]">腰圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      className="w-full rounded-xl bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#6E6E73]">臀圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={hipCm}
                      onChange={(e) => setHipCm(e.target.value)}
                      className="w-full rounded-xl bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#6E6E73]">胸圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={chestCm}
                      onChange={(e) => setChestCm(e.target.value)}
                      className="w-full rounded-xl bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#6E6E73]">臂圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={armCm}
                      onChange={(e) => setArmCm(e.target.value)}
                      className="w-full rounded-xl bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#111111] text-white text-xs font-bold"
              >
                儲存紀錄
              </button>
            </section>
          </form>

          {/* Menstrual Cycle */}
          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">經期紀錄</h2>
              <button
                type="button"
                onClick={() =>
                  updatePeriodTracker({
                    periodEnabled: !schedulePlanner.periodEnabled,
                  })
                }
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  schedulePlanner.periodEnabled
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#6E6E73]"
                }`}
              >
                {schedulePlanner.periodEnabled ? "已開啟" : "開啟"}
              </button>
            </div>

            {schedulePlanner.periodEnabled && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {PERIOD_PHASES.map((item) => {
                    const active = schedulePlanner.periodPhase === item.phase;
                    return (
                      <button
                        key={item.phase}
                        type="button"
                        onClick={() =>
                          updatePeriodTracker({
                            periodPhase: item.phase,
                            periodNote: item.tip,
                          })
                        }
                        className={`rounded-xl py-2 text-xs font-bold ${
                          active
                            ? "bg-[#FF5500] text-white"
                            : "bg-white text-[#111111]"
                        }`}
                      >
                        {item.phase}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#52525B] rounded-2xl bg-white p-3">
                  {schedulePlanner.periodNote}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
