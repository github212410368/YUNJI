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
  { phase: "經期中", tip: "建議改為溫和伸展、瑜珈與核心呼吸，多補溫水" },
  { phase: "濾泡期", tip: "體力與恢復力佳，適合安排力量訓練或中／高碳日" },
  { phase: "排卵期", tip: "運動表現高峰期，注意熱身與關節保護" },
  { phase: "黃體期", tip: "易水腫與疲勞，可採中強度穩定有氧與充足睡眠" },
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

  const [workoutTitle, setWorkoutTitle] = useState("");
  const [workoutDetail, setWorkoutDetail] = useState("");
  const [workoutTime, setWorkoutTime] = useState("18:30");

  // Body & Lifestyle Form States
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

  // 真實日期週曆（支援切換上週／本週／下週與台灣／國際特別節日）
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

  const weekRangeLabel = `${weekSlots[0].monthDayLabel} – ${weekSlots[6].monthDayLabel}`;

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

  const handleAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutTitle.trim()) return;
    addScheduleWorkout({
      dayKey: selectedDayKey,
      time: workoutTime || "今日",
      title: workoutTitle,
      detail: workoutDetail || "自主訓練紀錄",
    });
    setWorkoutTitle("");
    setWorkoutDetail("");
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
    <div className="space-y-5 pb-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/home"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#6E6E73] hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回今日
        </Link>

        {/* Week Navigation (Prev / Current / Next) */}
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

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
          日程表與健康紀錄
        </h1>
        <p className="text-xs text-[#6E6E73] mt-0.5">
          {selectedSlot.fullDateLabel}
          {selectedSlot.holiday ? ` • ${selectedSlot.holiday.name}` : ""}
        </p>
      </div>

      {/* 7-Day Real Calendar Strip with Carb Tag & Special Holiday Marker */}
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
              className={`relative rounded-2xl py-2 px-1 flex flex-col items-center gap-1 transition-all ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F6F7] text-[#111111] hover:opacity-85"
              }`}
            >
              <span
                className={`text-[10px] font-bold ${
                  active ? "text-white/75" : "text-[#6E6E73]"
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
              {slot.holiday && (
                <span
                  className={`text-[9px] font-bold truncate max-w-full leading-none ${
                    active ? "text-[#F5C563]" : "text-[#FF5500]"
                  }`}
                >
                  {slot.holiday.shortLabel}
                </span>
              )}
              {slot.isToday && !slot.holiday && (
                <span
                  className={`text-[9px] font-bold leading-none ${
                    active ? "text-[#FF5500]" : "text-[#6E6E73]"
                  }`}
                >
                  今天
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Special Holiday Banner (Auto-appears on New Year, Christmas, Lunar New Year, etc.) */}
      {selectedSlot.holiday && (
        <section className="rounded-3xl bg-[#FFF8F5] border border-[#FF5500]/25 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5500]">
              <Sparkles className="h-3.5 w-3.5" />
              特別節日・{selectedSlot.holiday.name}（{selectedSlot.monthDayLabel}）
            </span>
            {selectedSlot.holiday.isFeastDay &&
              selectedDayCarbMode !== "高碳日" && (
                <button
                  type="button"
                  onClick={() => setDayCarbOverride(selectedDayKey, "高碳日")}
                  className="shrink-0 rounded-full bg-[#FF5500] text-white px-2.5 py-1 text-[10px] font-bold"
                >
                  聚餐日・設高碳
                </button>
              )}
          </div>
          <p className="text-xs text-[#52525B] leading-relaxed">
            {selectedSlot.holiday.fitnessTip}
          </p>
        </section>
      )}

      {/* 3 Clean Underlined Tabs */}
      <div className="flex gap-5 border-b border-border-subtle">
        {[
          { id: "TRAINING" as const, label: "運動・週碳循環" },
          { id: "DIET" as const, label: "飲食・喝水" },
          { id: "BODY" as const, label: "睡眠・圍度・經期" },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                active
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73] hover:text-[#111111]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 每週碳循環 ＋ 運動課表 ==================== */}
      {activeTab === "TRAINING" && (
        <div className="space-y-5">
          {/* Today's Carb Status (Derived automatically from Weekly Plan — No daily reset!) */}
          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6E6E73]">
                    <Flame className="h-3.5 w-3.5 text-[#FF5500]" />
                    {selectedSlot.dayKey}（{selectedSlot.monthDayLabel}）
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      selectedDayCarbMode === "高碳日"
                        ? "bg-[#FF5500] text-white"
                        : selectedDayCarbMode === "低碳日"
                        ? "bg-emerald-600 text-white"
                        : "bg-[#111111] text-white"
                    }`}
                  >
                    {selectedDayCarbMode}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#111111]">
                  建議 {selectedCarbTarget.caloriesGoal} kcal •{" "}
                  {selectedCarbTarget.carbsLabel}
                </p>
                <p className="text-[11px] text-[#6E6E73]">
                  {selectedCarbTarget.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowWeeklyCarbEditor((v) => !v)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#111111]"
              >
                <SlidersHorizontal className="h-3 w-3 text-[#FF5500]" />
                {showWeeklyCarbEditor ? "完成" : "設定本週"}
              </button>
            </div>

            {/* Compact Weekly Summary Line */}
            <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between text-[11px]">
              <span className="text-[#6E6E73]">本週碳循環配比（設定一次自動套用）</span>
              <span className="font-bold text-[#111111] tabular-nums">
                {weeklyCounts.high}高 / {weeklyCounts.medium}中 /{" "}
                {weeklyCounts.low}低
              </span>
            </div>

            {/* Collapsible Weekly Carb Cycling Planner */}
            {showWeeklyCarbEditor && (
              <div className="pt-3 border-t border-border-subtle space-y-3.5">
                {/* Quick Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6E6E73]">
                    一鍵套用常用週配比
                  </p>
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
                          className={`rounded-2xl p-2.5 text-center transition-colors ${
                            isSelected
                              ? "bg-[#111111] text-white"
                              : "bg-white text-[#111111]"
                          }`}
                        >
                          <p className="text-xs font-bold">{p.label}</p>
                          <p
                            className={`text-[10px] mt-0.5 ${
                              isSelected ? "text-white/75" : "text-[#6E6E73]"
                            }`}
                          >
                            {p.note}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Weekly Day Counters */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white p-3 space-y-2">
                    <p className="text-[11px] font-bold text-[#FF5500]">
                      本週高碳天數
                    </p>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleAdjustHighDays(-1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-base font-bold text-[#111111] tabular-nums">
                        {weeklyCounts.high} 天
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustHighDays(1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white p-3 space-y-2">
                    <p className="text-[11px] font-bold text-emerald-600">
                      本週低碳天數
                    </p>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleAdjustLowDays(-1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-base font-bold text-[#111111] tabular-nums">
                        {weeklyCounts.low} 天
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustLowDays(1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Per-day tap to fine-tune */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6E6E73]">
                    點擊星期幾可微調單日高／中／低碳（其餘自動為中碳 {weeklyCounts.medium} 天）
                  </p>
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
                          className="rounded-xl bg-white py-2 px-0.5 flex flex-col items-center gap-1"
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
              </div>
            )}
          </section>

          {/* Booked OMO Sessions */}
          {bookedSessions.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#111111]">
                已預約教練課程
              </h2>
              <div className="space-y-2">
                {bookedSessions.map((ses) => (
                  <div
                    key={ses.id}
                    className="keep-dark-card rounded-2xl bg-[#111111] text-white p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#FF5500]">
                        {ses.startTime} • {ses.coachName} 教練
                      </p>
                      <p className="text-sm font-bold truncate mt-0.5 text-white">
                        {ses.courseTitle}
                      </p>
                    </div>
                    <Link
                      href={`/session/${ses.id}`}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white text-[#111111] px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Video className="h-3.5 w-3.5 text-[#FF5500]" />
                      教室
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Custom Workout Log */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-[#111111]">
              {selectedDayKey} 自主訓練紀錄
            </h2>

            {dayWorkouts.length === 0 ? (
              <div className="rounded-2xl bg-[#F6F6F7] p-4 text-center text-xs text-[#6E6E73]">
                {selectedDayKey} 尚未安排自主訓練，下方可立即新增
              </div>
            ) : (
              <div className="space-y-2">
                {dayWorkouts.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-[#F6F6F7] p-3.5 flex items-center justify-between gap-2"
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
                        <p className="text-[11px] text-[#6E6E73] mt-0.5">
                          {w.time} • {w.detail}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeScheduleWorkout(w.id)}
                      aria-label="刪除訓練紀錄"
                      className="p-1.5 text-[#6E6E73] hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddWorkout}
              className="rounded-2xl bg-[#F6F6F7] p-3.5 space-y-2.5"
            >
              <p className="text-xs font-bold text-[#111111]">
                新增訓練項目（{selectedDayKey}）
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={workoutTime}
                  onChange={(e) => setWorkoutTime(e.target.value)}
                  placeholder="時間"
                  className="rounded-xl bg-white px-3 py-2 text-xs text-[#111111]"
                />
                <input
                  type="text"
                  value={workoutTitle}
                  onChange={(e) => setWorkoutTitle(e.target.value)}
                  placeholder="動作（例：深蹲 4×12）"
                  className="col-span-2 rounded-xl bg-white px-3 py-2 text-xs text-[#111111]"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={workoutDetail}
                  onChange={(e) => setWorkoutDetail(e.target.value)}
                  placeholder="重量或備註（例：40kg • 休 90 秒）"
                  className="flex-1 rounded-xl bg-white px-3 py-2 text-xs text-[#111111]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#111111] text-white px-4 py-2 text-xs font-bold shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  新增
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: 飲食・喝水 ==================== */}
      {activeTab === "DIET" && (
        <div className="space-y-5">
          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111111]">
                  {selectedDayKey}飲食與營養（{selectedDayCarbMode}）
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
                今日喝水紀錄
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
        <div className="space-y-5">
          <form onSubmit={handleSaveBodyMetrics} className="space-y-4">
            <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Moon className="h-4 w-4 text-[#FF5500]" />
                睡眠、心率與步數
              </h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">睡眠時數 (小時)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="w-full rounded-xl bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">睡眠品質</span>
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
                    <HeartPulse className="h-3 w-3 text-[#FF5500]" /> 心率 (BPM)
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
                    <Footprints className="h-3 w-3" /> 今日步數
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
                體重、身高與身體圍度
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
                  圍度追蹤 (cm)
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
                儲存身體與睡眠紀錄
              </button>
            </section>
          </form>

          {/* Menstrual Cycle Tracker */}
          <section className="rounded-3xl bg-[#F6F6F7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">
                經期與生理週期紀錄
              </h2>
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
                {schedulePlanner.periodEnabled ? "已開啟" : "點此開啟"}
              </button>
            </div>

            {schedulePlanner.periodEnabled ? (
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
                        className={`rounded-xl py-2 text-xs font-bold transition-colors ${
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
                <p className="text-xs text-[#52525B] leading-relaxed rounded-2xl bg-white p-3">
                  <strong className="text-[#111111]">
                    {schedulePlanner.periodPhase}建議：
                  </strong>
                  {schedulePlanner.periodNote}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#6E6E73]">
                可依個人需求自由開啟，記錄生理週期並取得對應的運動強度調整建議。
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
