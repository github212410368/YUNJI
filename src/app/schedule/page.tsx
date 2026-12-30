"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Plus,
  Ruler,
  Scale,
  Trash2,
  Video,
} from "lucide-react";
import {
  selectTodayNutritionTotals,
  useYunjiStore,
} from "@/store/useYunjiStore";
import { ProgressBar } from "@/components/ui";
import type { CarbCycleMode, PeriodPhase } from "@/types/yunji";

type ScheduleTab = "TRAINING" | "DIET" | "BODY";

const WEEK_DAYS = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];

const CARB_OPTIONS: { mode: CarbCycleMode; kcal: string; desc: string }[] = [
  { mode: "高碳日", kcal: "2,150 kcal", desc: "大肌群／高強度訓練日" },
  { mode: "中碳日", kcal: "1,850 kcal", desc: "常規肌力與有氧日" },
  { mode: "低碳日", kcal: "1,550 kcal", desc: "休息日或低強度燃脂日" },
];

const PERIOD_PHASES: { phase: PeriodPhase; tip: string }[] = [
  { phase: "經期中", tip: "建議改為溫和伸展、瑜珈與核心呼吸，多補溫水" },
  { phase: "濾泡期", tip: "體力與恢復力佳，適合安排力量訓練或中／高碳日" },
  { phase: "排卵期", tip: "運動表現高峰期，注意熱身與關節保護" },
  { phase: "黃體期", tip: "易水腫與疲勞，可採中強度穩定有氧與充足睡眠" },
];

export default function SchedulePage() {
  const user = useYunjiStore((s) => s.user);
  const sessions = useYunjiStore((s) => s.sessions);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const schedulePlanner = useYunjiStore((s) => s.schedulePlanner);

  const setScheduleDayKey = useYunjiStore((s) => s.setScheduleDayKey);
  const setCarbCycleMode = useYunjiStore((s) => s.setCarbCycleMode);
  const addScheduleWorkout = useYunjiStore((s) => s.addScheduleWorkout);
  const toggleScheduleWorkout = useYunjiStore((s) => s.toggleScheduleWorkout);
  const removeScheduleWorkout = useYunjiStore((s) => s.removeScheduleWorkout);
  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);
  const updateScheduleBody = useYunjiStore((s) => s.updateScheduleBody);
  const updateHealthSnapshot = useYunjiStore((s) => s.updateHealthSnapshot);
  const updatePeriodTracker = useYunjiStore((s) => s.updatePeriodTracker);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);

  const [activeTab, setActiveTab] = useState<ScheduleTab>("TRAINING");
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

  const nutrition = useMemo(
    () => selectTodayNutritionTotals({ todayHabit, user }),
    [todayHabit, user]
  );

  const bookedSessions = useMemo(
    () => sessions.filter((s) => bookedSessionIds.includes(s.id)),
    [sessions, bookedSessionIds]
  );

  const dayWorkouts = useMemo(
    () =>
      schedulePlanner.workouts.filter(
        (w) => w.dayKey === schedulePlanner.selectedDayKey
      ),
    [schedulePlanner.workouts, schedulePlanner.selectedDayKey]
  );

  const handleAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutTitle.trim()) return;
    addScheduleWorkout({
      dayKey: schedulePlanner.selectedDayKey,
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
          className="inline-flex items-center gap-1 text-xs font-bold text-text-secondary hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回今日
        </Link>
        <span className="text-xs font-bold text-[#FF5500]">
          {schedulePlanner.selectedDayKey} • {schedulePlanner.carbCycle}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
          日程表與健康紀錄
        </h1>
        <p className="text-xs text-text-muted mt-1">
          整合運動課表、碳循環、飲食喝水、睡眠、身高圍度與生理週期
        </p>
      </div>

      {/* 7-Day Selector */}
      <div className="grid grid-cols-7 gap-1.5">
        {WEEK_DAYS.map((day) => {
          const active = schedulePlanner.selectedDayKey === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setScheduleDayKey(day)}
              className={`py-2 rounded-xl text-xs font-bold transition-all ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* 3 Clean Underlined Tabs */}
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
              className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                active
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-text-muted hover:text-[#111111]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 運動・安排課程・碳循環 ==================== */}
      {activeTab === "TRAINING" && (
        <div className="space-y-5">
          {/* Carb Cycling Card */}
          <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#FF5500]" />
                碳循環排程
              </h2>
              <span className="text-xs font-bold text-[#FF5500]">
                {schedulePlanner.carbCycle}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {CARB_OPTIONS.map((opt) => {
                const active = schedulePlanner.carbCycle === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setCarbCycleMode(opt.mode)}
                    className={`rounded-2xl p-3 text-center border transition-all ${
                      active
                        ? "bg-[#111111] text-white border-[#111111]"
                        : "bg-white text-[#111111] border-border-subtle hover:border-[#111111]/40"
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.mode}</p>
                    <p
                      className={`text-[10px] mt-0.5 tabular-nums ${
                        active ? "text-white/75" : "text-text-muted"
                      }`}
                    >
                      {opt.kcal}
                    </p>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-text-muted">
              {
                CARB_OPTIONS.find((x) => x.mode === schedulePlanner.carbCycle)
                  ?.desc
              }
              ・切換後自動聯動首頁每日熱量與碳水目標（目前碳水目標{" "}
              <strong className="text-[#111111]">
                {nutrition.carbsGoalG}g
              </strong>
              ）
            </p>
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
                    className="rounded-2xl bg-[#111111] text-white p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#FF5500]">
                        {ses.startTime} • {ses.coachName} 教練
                      </p>
                      <p className="text-sm font-bold truncate mt-0.5">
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
              {schedulePlanner.selectedDayKey} 自主訓練紀錄
            </h2>

            {dayWorkouts.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F6F8] p-4 text-center text-xs text-text-muted">
                {schedulePlanner.selectedDayKey} 尚未安排自主訓練，下方可立即新增
              </div>
            ) : (
              <div className="space-y-2">
                {dayWorkouts.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 flex items-center justify-between gap-2"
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
                              ? "line-through text-text-muted"
                              : "text-[#111111]"
                          }`}
                        >
                          {w.title}
                        </p>
                        <p className="text-[11px] text-text-muted mt-0.5">
                          {w.time} • {w.detail}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeScheduleWorkout(w.id)}
                      aria-label="刪除訓練紀錄"
                      className="p-1.5 text-text-muted hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddWorkout}
              className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 space-y-2.5"
            >
              <p className="text-xs font-bold text-[#111111]">
                新增訓練項目（{schedulePlanner.selectedDayKey}）
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={workoutTime}
                  onChange={(e) => setWorkoutTime(e.target.value)}
                  placeholder="時間"
                  className="rounded-xl border border-border-subtle bg-white px-3 py-2 text-xs text-[#111111]"
                />
                <input
                  type="text"
                  value={workoutTitle}
                  onChange={(e) => setWorkoutTitle(e.target.value)}
                  placeholder="動作（例：深蹲 4×12）"
                  className="col-span-2 rounded-xl border border-border-subtle bg-white px-3 py-2 text-xs text-[#111111]"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={workoutDetail}
                  onChange={(e) => setWorkoutDetail(e.target.value)}
                  placeholder="重量或備註（例：40kg • 休 90 秒）"
                  className="flex-1 rounded-xl border border-border-subtle bg-white px-3 py-2 text-xs text-[#111111]"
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
          <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111111]">
                  今日飲食與營養（{schedulePlanner.carbCycle}）
                </h2>
                <p className="text-xs text-text-muted mt-0.5 tabular-nums">
                  {nutrition.totalCalories} / {nutrition.calorieGoal} kcal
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
                <p className="text-text-muted">蛋白質</p>
                <p className="font-bold text-[#111111] mt-0.5 tabular-nums">
                  {nutrition.totalProteinG}/{nutrition.proteinGoalG}g
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5">
                <p className="text-text-muted">碳水</p>
                <p className="font-bold text-[#111111] mt-0.5 tabular-nums">
                  {nutrition.totalCarbsG}/{nutrition.carbsGoalG}g
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5">
                <p className="text-text-muted">脂肪</p>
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
                    <p className="text-text-muted">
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

          <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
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
                className="flex-1 py-2.5 rounded-full border border-border-strong bg-white text-xs font-bold text-[#111111]"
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
            {/* Sleep & Health Snapshot */}
            <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Moon className="h-4 w-4 text-[#FF5500]" />
                睡眠、心率與步數
              </h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-text-muted">睡眠時數 (小時)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-text-muted">睡眠品質</span>
                  <select
                    value={sleepQuality}
                    onChange={(e) =>
                      setSleepQuality(
                        e.target.value as typeof schedulePlanner.sleepQuality
                      )
                    }
                    className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 font-bold text-[#111111]"
                  >
                    <option value="極佳">極佳</option>
                    <option value="良好">良好</option>
                    <option value="普通">普通</option>
                    <option value="偏累">偏累</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-text-muted inline-flex items-center gap-1">
                    <HeartPulse className="h-3 w-3 text-[#FF5500]" /> 心率 (BPM)
                  </span>
                  <input
                    type="number"
                    value={bpmInput}
                    onChange={(e) => setBpmInput(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-text-muted inline-flex items-center gap-1">
                    <Footprints className="h-3 w-3" /> 今日步數
                  </span>
                  <input
                    type="number"
                    value={stepsInput}
                    onChange={(e) => setStepsInput(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 font-bold text-[#111111]"
                  />
                </label>
              </div>
            </section>

            {/* Weight, Height & Body Measurements */}
            <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[#FF5500]" />
                體重、身高與身體圍度
              </h2>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-text-muted">體重 (kg)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-text-muted">體脂 (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFat}
                    onChange={(e) => setBodyFat(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-text-muted">身高 (cm)</span>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-white px-2.5 py-2 font-bold text-[#111111]"
                  />
                </label>
              </div>

              <div className="pt-1 border-t border-border-subtle">
                <p className="text-xs font-bold text-text-secondary mb-2 inline-flex items-center gap-1">
                  <Ruler className="h-3.5 w-3.5 text-[#FF5500]" />
                  圍度追蹤 (cm)
                </p>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-text-muted">腰圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-text-muted">臀圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={hipCm}
                      onChange={(e) => setHipCm(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-text-muted">胸圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={chestCm}
                      onChange={(e) => setChestCm(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-white px-2 py-2 font-bold text-[#111111]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-text-muted">臂圍</span>
                    <input
                      type="number"
                      step="0.5"
                      value={armCm}
                      onChange={(e) => setArmCm(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-white px-2 py-2 font-bold text-[#111111]"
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

          {/* Menstrual Cycle / Period Tracker */}
          <section className="rounded-3xl bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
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
                className={`rounded-full px-3 py-1 text-xs font-bold border ${
                  schedulePlanner.periodEnabled
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-text-secondary border-border-subtle"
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
                            : "bg-white text-[#111111] border border-border-subtle"
                        }`}
                      >
                        {item.phase}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-text-secondary leading-relaxed rounded-2xl bg-white p-3 border border-border-subtle">
                  <strong className="text-[#111111]">
                    {schedulePlanner.periodPhase}建議：
                  </strong>
                  {schedulePlanner.periodNote}
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-muted">
                可依個人需求自由開啟，記錄生理週期並取得對應的運動強度調整建議。
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
