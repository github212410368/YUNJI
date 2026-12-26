"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Loader2,
  Share2,
  Sparkles,
  Utensils,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import type { AiFitnessPlanResult } from "@/app/api/ai/plan-coach/route";
import type { FitnessGoal } from "@/types/yunji";

const LS_SAVED_AI_PLAN_KEY = "yunji_saved_ai_plan_v1";

const GOAL_OPTIONS = [
  "減脂",
  "增肌",
  "健身塑形",
  "復健舒緩",
  "健康維護",
];

const EQUIPMENT_OPTIONS = [
  "商業健身房全器材",
  "居家啞鈴與彈力帶",
  "居家純徒手（免器材）",
];

const DIET_OPTIONS = [
  "外食族＆台灣超商",
  "健康餐盒＆自助餐",
  "自己開伙備餐",
  "低碳高蛋白飲食",
  "蛋奶素高蛋白",
];

const QUICK_PROMPTS = [
  "上班族外食居多，常吃 7-11 跟自助餐，想 2 個月瘦 5 公斤",
  "想把胸肌跟背練厚，每週練 4 天，練後常喝乳清",
  "久坐腰痠想練核心與臀腿，膝蓋不想有跳躍衝擊",
];

function AiAdvisorContent() {
  const searchParams = useSearchParams();
  const user = useYunjiStore((s) => s.user);
  const updateNutritionGoals = useYunjiStore((s) => s.updateNutritionGoals);
  const updateFitnessGoal = useYunjiStore((s) => s.updateFitnessGoal);
  const createCommunityPost = useYunjiStore((s) => s.createCommunityPost);
  const showToast = useYunjiStore((s) => s.showToast);

  // User Form Inputs (prioritize URL ?goal= and ?note= presets)
  const [goal, setGoal] = useState<string>(
    () => searchParams.get("goal") || user.primaryGoal || "減脂"
  );
  const [heightCm, setHeightCm] = useState(String(user.bodyMetrics.heightCm));
  const [weightKg, setWeightKg] = useState(String(user.bodyMetrics.weightKg));
  const [bodyFat, setBodyFat] = useState(
    String(user.bodyMetrics.bodyFatPercent)
  );
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [sessionMinutes, setSessionMinutes] = useState(45);
  const [equipment, setEquipment] = useState(EQUIPMENT_OPTIONS[0]);
  const [dietPreference, setDietPreference] = useState(DIET_OPTIONS[0]);
  const [customNotes, setCustomNotes] = useState(
    () => searchParams.get("note") || ""
  );

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [planMode, setPlanMode] = useState<"gemini" | "demo" | null>(null);
  const [planResult, setPlanResult] = useState<AiFitnessPlanResult | null>(
    null
  );
  const [resultTab, setResultTab] = useState<"MEAL" | "WORKOUT">("MEAL");
  const [appliedToHome, setAppliedToHome] = useState(false);

  // Hydrate URL query presets & last saved plan
  useEffect(() => {
    const goalParam = searchParams.get("goal");
    const noteParam = searchParams.get("note");
    if (goalParam) setGoal(goalParam);
    if (noteParam) setCustomNotes(noteParam);

    try {
      const saved = window.localStorage.getItem(LS_SAVED_AI_PLAN_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          mode?: "gemini" | "demo";
          result?: AiFitnessPlanResult;
        };
        if (parsed?.result?.planTitle) {
          setPlanResult(parsed.result);
          setPlanMode(parsed.mode || "gemini");
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, [searchParams]);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;
    setErrorMsg(null);
    setAppliedToHome(false);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/ai/plan-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          heightCm: Number(heightCm) || user.bodyMetrics.heightCm,
          weightKg: Number(weightKg) || user.bodyMetrics.weightKg,
          bodyFatPercent: Number(bodyFat) || user.bodyMetrics.bodyFatPercent,
          daysPerWeek,
          sessionMinutes,
          equipment,
          dietPreference,
          customNotes,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        mode?: "gemini" | "demo";
        result?: AiFitnessPlanResult;
        message?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.result) {
        setErrorMsg(
          json.message || json.error || "AI 規劃暫時無法回應，請稍後再試。"
        );
        return;
      }

      setPlanResult(json.result);
      setPlanMode(json.mode || "gemini");
      try {
        window.localStorage.setItem(
          LS_SAVED_AI_PLAN_KEY,
          JSON.stringify({ mode: json.mode, result: json.result })
        );
      } catch {
        // Ignore storage quota errors
      }
      showToast(
        json.mode === "gemini"
          ? "Gemini AI 已為你量身產出專屬飲食菜單與週訓練課表！"
          : "已為你產出專屬飲食與訓練示範課表！",
        "lime"
      );
    } catch {
      setErrorMsg("網路連線異常，請確認連線後再試一次。");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyGoalsToHome = () => {
    if (!planResult) return;
    updateNutritionGoals({
      dailyCalorieGoal: planResult.dailyTargets.caloriesKcal,
      dailyProteinGoalG: planResult.dailyTargets.proteinG,
    });
    if (
      goal === "減脂" ||
      goal === "增肌" ||
      goal === "復健" ||
      goal === "健康維護" ||
      goal === "塑形舞蹈"
    ) {
      updateFitnessGoal(goal as FitnessGoal);
    }
    setAppliedToHome(true);
    showToast(
      `已套用！首頁今日目標更新為 ${planResult.dailyTargets.caloriesKcal} kcal / 蛋白質 ${planResult.dailyTargets.proteinG}g`,
      "lime"
    );
  };

  const handleSharePlanToCommunity = () => {
    if (!planResult) return;
    createCommunityPost({
      postType: "WORKOUT_LOG",
      category: goal.includes("減脂") ? "有氧運動 HIIT" : "健身 Fitness",
      content: `剛用雲集 Gemini AI 排好我的專屬計畫：「${planResult.planTitle}」！每日目標 ${planResult.dailyTargets.caloriesKcal} kcal、蛋白質 ${planResult.dailyTargets.proteinG}g，每週 ${planResult.weeklyWorkoutPlan.length} 練開跑，一起打卡監督！`,
      workoutSummary: `${planResult.planTitle} • ${planResult.dailyTargets.caloriesKcal} kcal / P ${planResult.dailyTargets.proteinG}g`,
      tags: ["AI客製課表", goal, "雲集打卡"],
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Back Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回探索首頁
        </Link>
        <Badge variant="orange">Gemini AI 真實運算</Badge>
      </div>

      {/* Hero Intro Card */}
      <Card
        padding="lg"
        className="bg-[#111111] text-white border-[#111111] space-y-2.5"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF5500] text-white">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              AI 智能飲食菜單＆訓練規劃師
            </h1>
            <p className="text-[11px] text-white/75">
              告訴 AI 你的減脂／健身目標、器材與台灣飲食習慣，一鍵生成完整配餐與週課表
            </p>
          </div>
        </div>
      </Card>

      {/* Interactive Input Form */}
      <Card padding="md">
        <form onSubmit={handleGeneratePlan} className="space-y-4">
          {/* 1. Primary Goal */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-[#111111]">
              1. 你的主要目標是什麼？
            </label>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-all ${
                    goal === g
                      ? "bg-[#FF5500] text-white border-[#FF5500]"
                      : "bg-[#F5F6F8] text-[#111111] border-border-subtle"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Body Metrics */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-[#111111]">
              2. 目前身體數據（已自動帶入個人檔案，可微調）
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <span className="text-[10px] text-text-muted">身高 (cm)</span>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-text-muted">體重 (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-text-muted">體脂 (%)</span>
                <input
                  type="number"
                  step="0.1"
                  value={bodyFat}
                  onChange={(e) => setBodyFat(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
                />
              </div>
            </div>
          </div>

          {/* 3. Frequency & Duration */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label
                htmlFor="ai-days-week"
                className="text-xs font-extrabold text-[#111111]"
              >
                3. 每週可練幾天
              </label>
              <select
                id="ai-days-week"
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                {[2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    每週 {d} 天
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="ai-session-min"
                className="text-xs font-extrabold text-[#111111]"
              >
                每次訓練時間
              </label>
              <select
                id="ai-session-min"
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(Number(e.target.value))}
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                {[30, 45, 60, 75, 90].map((m) => (
                  <option key={m} value={m}>
                    約 {m} 分鐘
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. Equipment & Diet Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label
                htmlFor="ai-equipment"
                className="text-xs font-extrabold text-[#111111]"
              >
                4. 訓練場地與器材
              </label>
              <select
                id="ai-equipment"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                {EQUIPMENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ai-diet"
                className="text-xs font-extrabold text-[#111111]"
              >
                5. 平常飲食習慣
              </label>
              <select
                id="ai-diet"
                value={dietPreference}
                onChange={(e) => setDietPreference(e.target.value)}
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                {DIET_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 6. Custom Free-Text Prompt */}
          <div className="space-y-1.5">
            <label
              htmlFor="ai-custom-notes"
              className="text-xs font-extrabold text-[#111111]"
            >
              6. 還有什麼特別需求想告訴 AI？（選填）
            </label>
            <textarea
              id="ai-custom-notes"
              rows={3}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="例如：我是上班族外食居多，想瘦肚子跟練出背肌線條，膝蓋微痛不想跳躍…"
              className="w-full rounded-xl bg-[#F5F6F8] border border-border-subtle p-3 text-xs text-[#111111] placeholder:text-text-muted focus:outline-none focus:border-[#FF5500]"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setCustomNotes(q)}
                  className="rounded-lg bg-[#F5F6F8] border border-border-subtle px-2 py-1 text-[10px] text-text-secondary hover:border-[#FF5500] text-left"
                >
                  ＋ {q.slice(0, 18)}…
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#991B1B]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            variant="accent"
            fullWidth
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Gemini AI 正在量身計算熱量、配餐與訓練課表…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                讓 AI 為我量身配餐＆排訓練課表
              </>
            )}
          </Button>
        </form>
      </Card>

      {/* ======================== AI GENERATED PLAN RESULT ======================== */}
      {planResult && (
        <section className="space-y-4">
          <SectionHeader
            title={planResult.planTitle}
            subtitle={
              planMode === "gemini"
                ? "由 Google Gemini AI 依你的條件即時客製生成"
                : "雲集示範規劃結果"
            }
          />

          {/* Summary & Daily Nutrition Targets */}
          <Card variant="highlight-orange" padding="md" className="space-y-3">
            <p className="text-xs text-[#111111] leading-relaxed font-medium">
              {planResult.coachSummary}
            </p>

            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl bg-white border border-border-subtle p-2">
                <span className="text-[10px] text-text-muted block">每日熱量</span>
                <span className="font-display text-sm font-extrabold text-[#FF5500]">
                  {planResult.dailyTargets.caloriesKcal}
                </span>
                <span className="text-[9px] text-text-muted block">kcal</span>
              </div>
              <div className="rounded-xl bg-white border border-border-subtle p-2">
                <span className="text-[10px] text-text-muted block">蛋白質</span>
                <span className="font-display text-sm font-extrabold text-[#111111]">
                  {planResult.dailyTargets.proteinG}g
                </span>
                <span className="text-[9px] text-text-muted block">Protein</span>
              </div>
              <div className="rounded-xl bg-white border border-border-subtle p-2">
                <span className="text-[10px] text-text-muted block">碳水</span>
                <span className="font-display text-sm font-extrabold text-[#111111]">
                  {planResult.dailyTargets.carbsG}g
                </span>
                <span className="text-[9px] text-text-muted block">Carbs</span>
              </div>
              <div className="rounded-xl bg-white border border-border-subtle p-2">
                <span className="text-[10px] text-text-muted block">脂肪</span>
                <span className="font-display text-sm font-extrabold text-[#111111]">
                  {planResult.dailyTargets.fatG}g
                </span>
                <span className="text-[9px] text-text-muted block">Fat</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-text-secondary">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Droplets className="h-3.5 w-3.5 text-[#FF5500]" />
                建議每日喝水：{planResult.dailyTargets.waterMl.toLocaleString()} ml
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                size="sm"
                variant={appliedToHome ? "secondary" : "primary"}
                onClick={handleApplyGoalsToHome}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {appliedToHome ? "已套用至首頁" : "套用為我的熱量目標"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleSharePlanToCommunity}
              >
                <Share2 className="h-3.5 w-3.5" />
                分享計畫到社群
              </Button>
            </div>
          </Card>

          {/* 2-Tab Result Switcher: 飲食菜單 vs 週訓練課表 */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1">
            <button
              type="button"
              onClick={() => setResultTab("MEAL")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
                resultTab === "MEAL"
                  ? "bg-[#111111] text-white shadow-xs"
                  : "text-text-secondary hover:text-[#111111]"
              }`}
            >
              <Utensils className="h-3.5 w-3.5 text-[#FF5500]" />
              一日配餐菜單 ({planResult.mealPlan.length})
            </button>
            <button
              type="button"
              onClick={() => setResultTab("WORKOUT")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
                resultTab === "WORKOUT"
                  ? "bg-[#FF5500] text-white shadow-xs"
                  : "text-text-secondary hover:text-[#111111]"
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5" />
              每週訓練課表 ({planResult.weeklyWorkoutPlan.length} 天)
            </button>
          </div>

          {resultTab === "MEAL" ? (
            <div className="space-y-2.5">
              {planResult.mealPlan.map((meal, idx) => (
                <Card key={`${meal.mealPeriod}-${idx}`} padding="md" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="orange">{meal.mealPeriod}</Badge>
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        {meal.title}
                      </h3>
                    </div>
                    <span className="font-display text-xs font-extrabold text-[#111111] shrink-0">
                      {meal.caloriesKcal} kcal・P {meal.proteinG}g
                    </span>
                  </div>
                  <p className="text-xs text-[#111111] leading-relaxed">
                    {meal.items}
                  </p>
                  <p className="rounded-xl bg-[#F5F6F8] px-2.5 py-1.5 text-[11px] text-text-secondary">
                    💡 替換建議：{meal.swapTip}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {planResult.weeklyWorkoutPlan.map((day, idx) => (
                <Card key={`${day.dayLabel}-${idx}`} padding="md" className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge variant="lime">{day.dayLabel}</Badge>
                      <h3 className="text-sm font-extrabold text-[#111111] truncate">
                        {day.focus}
                      </h3>
                    </div>
                    <Badge
                      variant={
                        day.intensity === "高強度"
                          ? "orange"
                          : day.intensity === "恢復修復"
                            ? "success"
                            : "default"
                      }
                    >
                      {day.intensity}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {day.durationMin} 分鐘
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3 w-3 text-[#FF5500]" />
                      預估消耗 {day.estCalories} kcal
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    {day.exercises.map((ex, eIdx) => (
                      <div
                        key={`${ex.name}-${eIdx}`}
                        className="rounded-xl bg-[#F5F6F8] border border-border-subtle p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#111111]">
                            {eIdx + 1}. {ex.name}
                          </span>
                          <span className="font-display text-[11px] font-bold text-[#FF5500] shrink-0">
                            {ex.setsReps}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-secondary">
                          休 {ex.restSec} ・ {ex.tip}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Pro Tips */}
          {planResult.proTips && planResult.proTips.length > 0 && (
            <Card padding="md" className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#111111] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#FF5500]" />
                AI 教練重點叮嚀
              </h3>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {planResult.proTips.map((tip, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {tip}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      )}
    </div>
  );
}

export default function AiAdvisorPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-xs text-text-muted">
          正在載入 AI 智能教練規劃師…
        </div>
      }
    >
      <AiAdvisorContent />
    </Suspense>
  );
}
