"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  BellRing,
  Bot,
  Camera,
  CheckCircle2,
  Dumbbell,
  Flame,
  HeartPulse,
  Moon,
  RefreshCw,
  ScanLine,
  Sparkles,
  Utensils,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SectionHeader,
} from "@/components/ui";
import type { FitnessGoal } from "@/types/yunji";

type PoseExercise = "SQUAT" | "DEADLIFT" | "PLANK";

interface WeeklyPlanDay {
  day: string;
  focus: string;
  exercises: string;
  durationMin: number;
  estCalories: number;
  intensity: "高強度" | "中強度" | "恢復修復";
}

const POSE_PRESETS: Record<
  PoseExercise,
  {
    label: string;
    primaryMetric: string;
    primaryValue: string;
    stability: string;
    tip: string;
  }
> = {
  SQUAT: {
    label: "深蹲 Squat",
    primaryMetric: "髖膝屈曲角度",
    primaryValue: "92° 達標",
    stability: "雙膝軌跡對稱 96%",
    tip: "重心穩定落於足中，下蹲深度已達平行線以下。",
  },
  DEADLIFT: {
    label: "硬舉 Deadlift",
    primaryMetric: "腰椎中立角",
    primaryValue: "178° 優良",
    stability: "槓鈴垂直偏移 < 1.2cm",
    tip: "啟動前背闊夾緊表現極佳，無下背代償風險。",
  },
  PLANK: {
    label: "棒式 Plank",
    primaryMetric: "骨盆水平度",
    primaryValue: "±0.8° 穩定",
    stability: "核心張力維持 94%",
    tip: "臀部未下塌，維持均勻腹式呼吸 45 秒。",
  },
};

function generatePersonalizedWeeklyPlan(
  goal: FitnessGoal,
  weightKg: number,
  bodyFatPercent: number,
  variantSeed: number
): WeeklyPlanDay[] {
  const calFactor = Math.max(0.85, Math.min(1.25, weightKg / 70));
  const extraSetNote =
    bodyFatPercent > 20 ? "（加碼 10 分鐘有氧收尾）" : "（控制組休 60 秒）";

  const templates: Record<FitnessGoal, WeeklyPlanDay[]> = {
    減脂: [
      {
        day: "週一",
        focus: "下肢肌力＋HIIT 燃脂",
        exercises: `深蹲 4×12、羅馬尼亞硬舉 3×12、戰繩間歇 12 分鐘${extraSetNote}`,
        durationMin: 45,
        estCalories: Math.round(460 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週二",
        focus: "核心抗旋轉＋快走 Zone 2",
        exercises: "死蟲式 3×15、側棒式 3×40秒、坡度快走 25 分鐘",
        durationMin: 40,
        estCalories: Math.round(330 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週三",
        focus: "上肢推拉循環訓練",
        exercises: `啞鈴臥推 4×10、划船 4×12、波比跳 3 組${variantSeed % 2 === 1 ? "＋壺鈴擺盪" : ""}`,
        durationMin: 45,
        estCalories: Math.round(420 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週四",
        focus: "主動恢復・流動瑜珈",
        exercises: "胸椎伸展、髖屈肌放鬆、深度腹式呼吸 20 分鐘",
        durationMin: 25,
        estCalories: Math.round(125 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週五",
        focus: "全身代謝功能性循環 (FT)",
        exercises: "高腳杯深蹲、農夫走路、藥球砸地 4 循環",
        durationMin: 40,
        estCalories: Math.round(480 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週六",
        focus: "OMO 團課／律動有氧",
        exercises: "高能量燃脂團課或戶外 5km 節奏跑",
        durationMin: 45,
        estCalories: Math.round(490 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週日",
        focus: "完全休息與筋膜滾筒修復",
        exercises: "滾筒放鬆大腿前後側＋步行 7,000 步",
        durationMin: 20,
        estCalories: Math.round(110 * calFactor),
        intensity: "恢復修復",
      },
    ],
    增肌: [
      {
        day: "週一",
        focus: "胸肩推舉肌肥大日",
        exercises: "槓鈴臥推 4×8、上斜啞鈴 3×10、側平舉 4×15",
        durationMin: 55,
        estCalories: Math.round(380 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週二",
        focus: "背肌與二頭拉舉日",
        exercises: "引體向上 4×8、槓鈴划船 4×10、臉拉 3×15",
        durationMin: 55,
        estCalories: Math.round(390 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週三",
        focus: "核心穩定與伸展恢復",
        exercises: "懸吊舉腿 3×12、筋膜釋放 20 分鐘",
        durationMin: 30,
        estCalories: Math.round(160 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週四",
        focus: "下肢力量主訓日",
        exercises: "背蹲舉 5×5、保加利亞分腿蹲 3×10、腿後勾 4×12",
        durationMin: 60,
        estCalories: Math.round(470 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週五",
        focus: "上肢弱點補強與泵感訓練",
        exercises: "雙槓臂屈伸 4×10、坐姿划船 4×12、三頭下壓 3×15",
        durationMin: 50,
        estCalories: Math.round(360 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週六",
        focus: "功能性爆發與 Zone 2 心肺",
        exercises: "壺鈴擺盪 4×15、跑步機坡度快走 20 分鐘",
        durationMin: 35,
        estCalories: Math.round(310 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週日",
        focus: "超量恢復與高蛋白補充日",
        exercises: "睡眠目標 8 小時＋輕鬆散步伸展",
        durationMin: 15,
        estCalories: Math.round(90 * calFactor),
        intensity: "恢復修復",
      },
    ],
    復健: [
      {
        day: "週一",
        focus: "骨盆中立與深層核心啟動",
        exercises: "死蟲式呼吸 3×10、臀橋 3×12、鳥狗式 3×10",
        durationMin: 30,
        estCalories: Math.round(160 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週二",
        focus: "低衝擊下肢關節穩定",
        exercises: "彈力帶螃蟹走 3×12、靠牆靜蹲 3×30秒、腳踝活動度",
        durationMin: 30,
        estCalories: Math.round(180 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週三",
        focus: "肩胛控制與胸椎延展",
        exercises: "彈力帶外旋 3×12、牆面天使 3×10、治療性瑜珈",
        durationMin: 25,
        estCalories: Math.round(130 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週四",
        focus: "物理治療師 1對1 視訊檢視",
        exercises: "紅繩核心評估、步態與對稱發力微調",
        durationMin: 45,
        estCalories: Math.round(210 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週五",
        focus: "銀髮／傷後功能性平衡訓練",
        exercises: "單腳支撐平衡 3×20秒、坐站肌力 3×12",
        durationMin: 30,
        estCalories: Math.round(170 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週六",
        focus: "輕柔伸展與呼吸放鬆",
        exercises: "下背舒緩伸展、橫膈膜呼吸 20 分鐘",
        durationMin: 20,
        estCalories: Math.round(100 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週日",
        focus: "完全休養與關節保養",
        exercises: "溫水泡腳與輕度步行",
        durationMin: 15,
        estCalories: Math.round(80 * calFactor),
        intensity: "恢復修復",
      },
    ],
    健康維護: [
      {
        day: "週一",
        focus: "全身肌力維持訓練",
        exercises: "深蹲 3×12、伏地挺身 3×10、彈力帶划船 3×15",
        durationMin: 35,
        estCalories: Math.round(290 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週二",
        focus: "晨間流動瑜珈與姿勢舒緩",
        exercises: "太陽致敬式、肩頸開胸伸展 30 分鐘",
        durationMin: 30,
        estCalories: Math.round(160 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週三",
        focus: "心肺耐力 Zone 2 有氧",
        exercises: "快走或飛輪穩定心率 130–140 bpm",
        durationMin: 35,
        estCalories: Math.round(310 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週四",
        focus: "核心普拉提斯控制",
        exercises: "百次拍擊、骨盆捲動、側臥抬腿",
        durationMin: 30,
        estCalories: Math.round(200 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週五",
        focus: "功能性協調與活動度",
        exercises: "壺鈴輕量擺盪、弓箭步轉體 3 循環",
        durationMin: 35,
        estCalories: Math.round(300 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週六",
        focus: "戶外健走或輕度團課",
        exercises: "戶外步行 8,000 步或伸展課程",
        durationMin: 40,
        estCalories: Math.round(260 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週日",
        focus: "睡眠修復與補水整理",
        exercises: "滾筒按摩 15 分鐘",
        durationMin: 15,
        estCalories: Math.round(85 * calFactor),
        intensity: "恢復修復",
      },
    ],
    塑形舞蹈: [
      {
        day: "週一",
        focus: "K-Pop 燃脂律動有氧",
        exercises: "40 分鐘節奏燃脂舞＋肩頸美背收操",
        durationMin: 40,
        estCalories: Math.round(390 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週二",
        focus: "墊上普拉提斯・馬甲線雕塑",
        exercises: "捲腹變化式、剪刀腳、側腰線條精雕",
        durationMin: 35,
        estCalories: Math.round(240 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週三",
        focus: "蜜桃臀腿線條肌力",
        exercises: "臀推 4×12、相撲深蹲 3×15、彈力帶後踢",
        durationMin: 40,
        estCalories: Math.round(340 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週四",
        focus: "優雅體態伸展瑜珈",
        exercises: "天鵝頸開肩、開髖伸展、腳背延展",
        durationMin: 30,
        estCalories: Math.round(150 * calFactor),
        intensity: "恢復修復",
      },
      {
        day: "週五",
        focus: "多人小班舞動派對直播",
        exercises: "流行編舞拆解＋全曲連跳燃脂",
        durationMin: 45,
        estCalories: Math.round(430 * calFactor),
        intensity: "高強度",
      },
      {
        day: "週六",
        focus: "美背與儀態穩定訓練",
        exercises: "啞鈴划船、反向飛鳥、核心棒式",
        durationMin: 35,
        estCalories: Math.round(260 * calFactor),
        intensity: "中強度",
      },
      {
        day: "週日",
        focus: "拉筋修復與水分平衡",
        exercises: "深度腿部拉筋 20 分鐘",
        durationMin: 20,
        estCalories: Math.round(95 * calFactor),
        intensity: "恢復修復",
      },
    ],
  };

  return templates[goal];
}

export default function AiAdvisorPage() {
  const user = useYunjiStore((s) => s.user);
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const showToast = useYunjiStore((s) => s.showToast);

  const [poseMode, setPoseMode] = useState<PoseExercise>("SQUAT");
  const [planSeed, setPlanSeed] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const { heightCm, weightKg, bodyFatPercent } = user.bodyMetrics;
  const bmi = (weightKg / Math.pow(heightCm / 100, 2)).toFixed(1);
  const recommendedProteinG = Math.round(weightKg * (user.primaryGoal === "增肌" ? 2.0 : 1.7));
  const loggedProteinG = todayHabit.mealLogs.reduce(
    (sum, m) => sum + m.proteinG,
    0
  );
  const loggedCalories = todayHabit.mealLogs.reduce(
    (sum, m) => sum + m.calories,
    0
  );
  const proteinGapG = Math.max(0, recommendedProteinG - loggedProteinG);

  const weeklyPlan = useMemo(
    () =>
      generatePersonalizedWeeklyPlan(
        user.primaryGoal,
        weightKg,
        bodyFatPercent,
        planSeed
      ),
    [user.primaryGoal, weightKg, bodyFatPercent, planSeed]
  );

  const activePose = POSE_PRESETS[poseMode];

  const handleRegeneratePlan = () => {
    setIsGenerating(true);
    window.setTimeout(() => {
      setPlanSeed((prev) => prev + 1);
      setIsGenerating(false);
      showToast(
        `已依最新數據（${heightCm}cm / ${weightKg}kg / 體脂 ${bodyFatPercent}%）重算週菜單！`,
        "lime"
      );
    }, 550);
  };

  return (
    <div className="space-y-5">
      {/* Top Back Bar & Phase 2 Hero */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-brand-lime"
        >
          <ArrowLeft className="h-4 w-4" />
          返回個人中心
        </Link>
        <Badge variant="cyan" dot>
          PHASE 2 概念預覽
        </Badge>
      </div>

      <Card
        variant="default"
        padding="lg"
        className="relative overflow-hidden bg-[#111111] text-white border-[#111111] space-y-3"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FF5500]">
            <Bot className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-white">
              AI 智能健身顧問
            </h1>
            <p className="text-xs text-white/70">
              雲集下一代多模態隨身教練系統
            </p>
          </div>
        </div>

        {/* Live Synced Body Profile Strip */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <span className="rounded-full bg-[#FF5500] px-2.5 py-0.5 text-[11px] font-bold text-white">
            目標：{user.primaryGoal}
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white">
            {heightCm} cm / {weightKg} kg
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white">
            體脂 {bodyFatPercent}% • BMI {bmi}
          </span>
        </div>
      </Card>

      {/* ===================================================================== */}
      {/* 模組一：AI 相機姿勢偵測                                                */}
      {/* ===================================================================== */}
      <section className="space-y-2.5">
        <SectionHeader
          title="模組 01｜AI 相機姿勢偵測"
          subtitle="零穿戴設備，單鏡頭即時追蹤 33 個骨骼關鍵點"
          action={<Badge variant="lime">Computer Vision</Badge>}
        />

        <Card variant="default" className="space-y-3">
          {/* Exercise Selector */}
          <div className="grid grid-cols-3 gap-1.5">
            {(["SQUAT", "DEADLIFT", "PLANK"] as PoseExercise[]).map((key) => {
              const active = poseMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPoseMode(key)}
                  className={`rounded-xl py-1.5 text-[11px] font-bold border transition-all ${
                    active
                      ? "bg-brand-lime text-text-inverse border-brand-lime"
                      : "bg-bg-primary/60 text-text-secondary border-border-subtle"
                  }`}
                >
                  {POSE_PRESETS[key].label}
                </button>
              );
            })}
          </div>

          {/* Simulated Vision Viewport */}
          <div className="relative rounded-2xl overflow-hidden bg-[#F5F6F8] border border-border-subtle p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#111111]">
                <ScanLine className="h-3.5 w-3.5 text-[#FF5500] animate-pulse" />
                即時骨骼軌跡模擬
              </span>
              <Badge variant="default">60 FPS</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white border border-border-subtle p-2.5">
                <span className="text-[10px] text-text-muted block">
                  {activePose.primaryMetric}
                </span>
                <span className="font-display text-sm font-extrabold text-[#111111]">
                  {activePose.primaryValue}
                </span>
              </div>
              <div className="rounded-xl bg-white border border-border-subtle p-2.5">
                <span className="text-[10px] text-text-muted block">
                  動作對稱與穩定度
                </span>
                <span className="font-display text-sm font-extrabold text-[#FF5500]">
                  {activePose.stability}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-white border border-border-subtle px-3 py-2 text-[11px] text-[#111111]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#FF5500] shrink-0 mt-0.5" />
              <span>{activePose.tip}</span>
            </div>

            <Link href="/session/ses_01" className="block">
              <Button size="sm" variant="primary" fullWidth>
                <Camera className="h-3.5 w-3.5" />
                進入視訊教室體驗 AI 姿勢矯正
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* ===================================================================== */}
      {/* 模組二：個人化訓練菜單自動生成（依當前身高/體重/體脂即時產出）          */}
      {/* ===================================================================== */}
      <section className="space-y-2.5">
        <SectionHeader
          title="模組 02｜個人化訓練菜單自動生成"
          subtitle={`依你的 ${heightCm}cm / ${weightKg}kg / 體脂 ${bodyFatPercent}% 與「${user.primaryGoal}」目標即時演算`}
          action={
            <Button
              size="sm"
              variant="outline"
              isLoading={isGenerating}
              onClick={handleRegeneratePlan}
            >
              <RefreshCw className="h-3 w-3" />
              重新生成
            </Button>
          }
        />

        <Card variant="highlight-lime" padding="md" className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-text-primary">
              <Dumbbell className="h-4 w-4 text-brand-lime" />
              專屬 7 日週期課表
            </span>
            <span className="font-display text-[11px] font-bold text-brand-lime">
              建議日蛋白 {recommendedProteinG}g
            </span>
          </div>

          <div className="space-y-2">
            {weeklyPlan.map((item) => (
              <div
                key={item.day}
                className="rounded-xl bg-white border border-border-subtle px-3 py-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-brand-lime-dim px-2 py-0.5 font-display text-[11px] font-extrabold text-brand-lime">
                      {item.day}
                    </span>
                    <span className="text-xs font-bold text-text-primary">
                      {item.focus}
                    </span>
                  </div>
                  <Badge
                    variant={
                      item.intensity === "高強度"
                        ? "orange"
                        : item.intensity === "中強度"
                        ? "cyan"
                        : "outline"
                    }
                  >
                    {item.intensity}
                  </Badge>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  {item.exercises}
                </p>
                <div className="flex items-center gap-3 text-[10px] text-text-muted pt-0.5">
                  <span>{item.durationMin} 分鐘</span>
                  <span className="inline-flex items-center gap-0.5 text-brand-orange">
                    <Flame className="h-3 w-3" />
                    約 {item.estCalories} kcal
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* ===================================================================== */}
      {/* 模組三：整合睡眠／飲食／心率的 AI 健康提醒                             */}
      {/* ===================================================================== */}
      <section className="space-y-2.5">
        <SectionHeader
          title="模組 03｜睡眠・飲食・心率 AI 健康提醒"
          subtitle="跨裝置整合穿戴數據，動態給出恢復與營養建議"
          action={
            <Badge variant="orange">
              <BellRing className="h-3 w-3" />
              主動預警
            </Badge>
          }
        />

        <Card variant="elevated" className="space-y-3.5">
          {/* Readiness Score */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-text-primary">
                <Sparkles className="h-3.5 w-3.5 text-brand-cyan" />
                今日身體訓練準備度
              </span>
              <span className="font-display text-sm font-extrabold text-brand-lime">
                91 / 100
              </span>
            </div>
            <ProgressBar value={91} max={100} tone="lime" />
          </div>

          {/* 3 Integrated Biometric Pills */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-violet-300">
                <Moon className="h-3 w-3" />
                昨晚睡眠
              </span>
              <p className="font-display text-sm font-extrabold text-text-primary mt-1">
                {todayHabit.sleepHours} hr
              </p>
              <span className="text-[9px] text-emerald-400">深睡充足</span>
            </div>

            <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-brand-orange">
                <Utensils className="h-3 w-3" />
                今日攝取
              </span>
              <p className="font-display text-sm font-extrabold text-text-primary mt-1">
                {loggedCalories} kcal
              </p>
              <span className="text-[9px] text-text-muted">
                蛋白 {loggedProteinG}g
              </span>
            </div>

            <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-rose-400">
                <HeartPulse className="h-3 w-3" />
                靜息心率
              </span>
              <p className="font-display text-sm font-extrabold text-text-primary mt-1">
                58 bpm
              </p>
              <span className="text-[9px] text-brand-cyan">HRV 74 ms</span>
            </div>
          </div>

          {/* Actionable AI Alerts */}
          <div className="space-y-2">
            <div className="flex items-start gap-2.5 rounded-xl bg-bg-primary/70 border border-border-subtle p-3 text-xs">
              <Activity className="h-4 w-4 text-brand-lime shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-text-primary">
                  心率恢復優異，適合安排高強度課表
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  昨晚 HRV 74ms 高於 7 日均值 8%，今日可執行 Zone 4 HIIT 或漸進超負荷訓練。
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-brand-orange-dim/40 border border-brand-orange/35 p-3 text-xs">
              <Utensils className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-text-primary">
                  蛋白質補給提醒：距離建議值尚缺 {proteinGapG}g
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  建議訓練後 45 分鐘內補充 1 份乳清蛋白或 150g 舒肥雞胸，並補足剩餘水分。
                </p>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
