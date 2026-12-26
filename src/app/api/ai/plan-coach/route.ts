import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
} from "@/lib/server/security";

export const dynamic = "force-dynamic";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface AiPlanRequestBody {
  goal?: string;
  heightCm?: number;
  weightKg?: number;
  bodyFatPercent?: number;
  daysPerWeek?: number;
  sessionMinutes?: number;
  equipment?: string;
  dietPreference?: string;
  customNotes?: string;
}

export interface AiMealSlot {
  mealPeriod: string;
  title: string;
  items: string;
  caloriesKcal: number;
  proteinG: number;
  swapTip: string;
}

export interface AiWorkoutExercise {
  name: string;
  setsReps: string;
  restSec: string;
  tip: string;
}

export interface AiWorkoutDay {
  dayLabel: string;
  focus: string;
  durationMin: number;
  estCalories: number;
  intensity: "高強度" | "中強度" | "恢復修復";
  exercises: AiWorkoutExercise[];
}

export interface AiFitnessPlanResult {
  planTitle: string;
  coachSummary: string;
  dailyTargets: {
    caloriesKcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    waterMl: number;
  };
  mealPlan: AiMealSlot[];
  weeklyWorkoutPlan: AiWorkoutDay[];
  proTips: string[];
}

const planResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    planTitle: { type: Type.STRING },
    coachSummary: { type: Type.STRING },
    dailyTargets: {
      type: Type.OBJECT,
      properties: {
        caloriesKcal: { type: Type.INTEGER },
        proteinG: { type: Type.INTEGER },
        carbsG: { type: Type.INTEGER },
        fatG: { type: Type.INTEGER },
        waterMl: { type: Type.INTEGER },
      },
      required: ["caloriesKcal", "proteinG", "carbsG", "fatG", "waterMl"],
    },
    mealPlan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          mealPeriod: { type: Type.STRING },
          title: { type: Type.STRING },
          items: { type: Type.STRING },
          caloriesKcal: { type: Type.INTEGER },
          proteinG: { type: Type.INTEGER },
          swapTip: { type: Type.STRING },
        },
        required: [
          "mealPeriod",
          "title",
          "items",
          "caloriesKcal",
          "proteinG",
          "swapTip",
        ],
      },
    },
    weeklyWorkoutPlan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayLabel: { type: Type.STRING },
          focus: { type: Type.STRING },
          durationMin: { type: Type.INTEGER },
          estCalories: { type: Type.INTEGER },
          intensity: { type: Type.STRING },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                setsReps: { type: Type.STRING },
                restSec: { type: Type.STRING },
                tip: { type: Type.STRING },
              },
              required: ["name", "setsReps", "restSec", "tip"],
            },
          },
        },
        required: [
          "dayLabel",
          "focus",
          "durationMin",
          "estCalories",
          "intensity",
          "exercises",
        ],
      },
    },
    proTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "planTitle",
    "coachSummary",
    "dailyTargets",
    "mealPlan",
    "weeklyWorkoutPlan",
    "proTips",
  ],
};

function buildFallbackDemoPlan(req: Required<AiPlanRequestBody>): AiFitnessPlanResult {
  const isFatLoss = req.goal.includes("減脂");
  const isBulk = req.goal.includes("增肌");
  const baseCal = Math.round(
    (10 * req.weightKg + 6.25 * req.heightCm - 145) *
      1.45 *
      (isFatLoss ? 0.82 : isBulk ? 1.12 : 0.96)
  );
  const proteinG = Math.round(req.weightKg * (isBulk ? 2.0 : 1.8));
  const fatG = Math.round((baseCal * 0.25) / 9);
  const carbsG = Math.max(80, Math.round((baseCal - proteinG * 4 - fatG * 9) / 4));

  const sampleDays: AiWorkoutDay[] = [
    {
      dayLabel: "Day 1",
      focus: isFatLoss ? "下肢肌力＋代謝燃脂" : "胸肩推力主訓",
      durationMin: req.sessionMinutes,
      estCalories: isFatLoss ? 420 : 350,
      intensity: "高強度",
      exercises: [
        {
          name: req.equipment.includes("徒手") ? "高腳杯深蹲／保加利亞分腿蹲" : "槓鈴深蹲 / 啞鈴胸推",
          setsReps: "4 組 × 10–12 下",
          restSec: "75 秒",
          tip: "核心收緊，下放控制 2 秒不借力反彈。",
        },
        {
          name: "羅馬尼亞硬舉 / 伏地挺身",
          setsReps: "3 組 × 12 下",
          restSec: "60 秒",
          tip: "維持脊椎中立，專注目標肌群收縮。",
        },
        {
          name: "死蟲式核心穩定",
          setsReps: "3 組 × 15 下",
          restSec: "45 秒",
          tip: "下背緊貼地面，配合吐氣延伸。",
        },
      ],
    },
    {
      dayLabel: "Day 2",
      focus: "背部拉力＋核心雕塑",
      durationMin: req.sessionMinutes,
      estCalories: 360,
      intensity: "中強度",
      exercises: [
        {
          name: req.equipment.includes("徒手") ? "彈力帶划船 / 反向划船" : "滑輪下拉 / 啞鈴單臂划船",
          setsReps: "4 組 × 12 下",
          restSec: "60 秒",
          tip: "肩胛先下壓後收，避免聳肩代償。",
        },
        {
          name: "臀橋 / 側棒式",
          setsReps: "3 組 × 40 秒",
          restSec: "45 秒",
          tip: "頂端停頓 1 秒感受臀肌與側腹發力。",
        },
      ],
    },
    {
      dayLabel: "Day 3",
      focus: isFatLoss ? "全身循環燃脂＋Zone 2 有氧" : "下肢與功能性爆發",
      durationMin: req.sessionMinutes,
      estCalories: 440,
      intensity: "高強度",
      exercises: [
        {
          name: "弓箭步蹲走",
          setsReps: "3 組 × 每邊 12 步",
          restSec: "60 秒",
          tip: "膝蓋對齊第二腳趾，保持骨盆水平。",
        },
        {
          name: "間歇快走 / 登階有氧",
          setsReps: "18 分鐘（快 1 分＋慢 1 分）",
          restSec: "無",
          tip: "心率維持在微喘但能說短句的燃脂區間。",
        },
      ],
    },
  ];

  const days = Array.from({ length: Math.min(6, Math.max(2, req.daysPerWeek)) }).map(
    (_, idx) => {
      const tpl = sampleDays[idx % sampleDays.length];
      return {
        ...tpl,
        dayLabel: `Day ${idx + 1}`,
      };
    }
  );

  return {
    planTitle: `雲集專屬 ${req.goal} 計畫（每週 ${days.length} 練・${req.dietPreference}）`,
    coachSummary: `依你 ${req.heightCm}cm / ${req.weightKg}kg 規劃每日約 ${baseCal} kcal 與 ${proteinG}g 蛋白質，搭配每週 ${days.length} 天 ${req.equipment} 訓練穩健達標。`,
    dailyTargets: {
      caloriesKcal: baseCal,
      proteinG,
      carbsG,
      fatG,
      waterMl: Math.max(2000, Math.round(req.weightKg * 35)),
    },
    mealPlan: [
      {
        mealPeriod: "早餐",
        title: "超商高蛋白活力組",
        items: "無糖高纖豆漿 450ml ＋ 茶葉蛋 2 顆 ＋ 中型烤地瓜 1 條",
        caloriesKcal: Math.round(baseCal * 0.24),
        proteinG: Math.round(proteinG * 0.23),
        swapTip: "趕時間可改為希臘優格＋無糖拿鐵＋香蕉半根。",
      },
      {
        mealPeriod: "午餐",
        title: "台灣健康餐盒均衡配",
        items: "舒肥雞胸肉 150g ＋ 紫米飯半碗（增肌改一碗）＋ 三樣水煮時蔬 ＋ 滷豆腐",
        caloriesKcal: Math.round(baseCal * 0.34),
        proteinG: Math.round(proteinG * 0.35),
        swapTip: "自助餐記得主菜選滷雞腿去皮或清蒸魚，青菜過熱水去多餘油脂。",
      },
      {
        mealPeriod: "晚餐",
        title: "清爽高蛋白修復餐",
        items: "香煎鮭魚或板腱牛 130g ＋ 大量深綠色蔬菜 ＋ 蒸蛋 1 碗 ＋ 適量地瓜/糙米",
        caloriesKcal: Math.round(baseCal * 0.3),
        proteinG: Math.round(proteinG * 0.3),
        swapTip: "外食麵店可點燙青菜＋嘴邊肉/豆干海帶＋少醬乾麵半份。",
      },
      {
        mealPeriod: "練後點心",
        title: "黃金補充小點",
        items: "分離乳清蛋白 1 匙 或 超商雞胸肉半包 ＋ 小蘋果 1 顆",
        caloriesKcal: Math.round(baseCal * 0.12),
        proteinG: Math.round(proteinG * 0.12),
        swapTip: "訓練後 60 分鐘內補充蛋白質與少許碳水，修復效果最好。",
      },
    ],
    weeklyWorkoutPlan: days,
    proTips: [
      `每日喝水建議達 ${Math.max(2000, Math.round(req.weightKg * 35))} ml，可利用 App 喝水按鈕分段打卡。`,
      "每週記錄體重取 7 天平均值，不要因單日水腫而過度節食。",
      req.customNotes
        ? `已納入你的需求提醒（「${req.customNotes.slice(0, 40)}」），動作過程若有不適請即時降重。`
        : "每次訓練前先做 5 分鐘動態熱身，大幅降低運動傷害風險。",
    ],
  };
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "FORBIDDEN_ORIGIN", message: "拒絕未授權外部請求。" },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(`ai_plan:${getClientIp(req)}`, {
    maxRequests: 8,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMIT_EXCEEDED",
        message: `AI 規劃請求過於頻繁，請於 ${limit.retryAfterSec} 秒後再試。`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: AiPlanRequestBody;
  try {
    body = (await req.json()) as AiPlanRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY", message: "請求資料格式無效。" },
      { status: 400 }
    );
  }

  const normalized: Required<AiPlanRequestBody> = {
    goal: (body.goal || "減脂").trim(),
    heightCm: Math.min(230, Math.max(120, Number(body.heightCm) || 172)),
    weightKg: Math.min(200, Math.max(35, Number(body.weightKg) || 68)),
    bodyFatPercent: Math.min(55, Math.max(5, Number(body.bodyFatPercent) || 21)),
    daysPerWeek: Math.min(6, Math.max(2, Math.round(Number(body.daysPerWeek) || 4))),
    sessionMinutes: Math.min(120, Math.max(20, Math.round(Number(body.sessionMinutes) || 45))),
    equipment: (body.equipment || "商業健身房全器材").trim(),
    dietPreference: (body.dietPreference || "外食族＆台灣超商").trim(),
    customNotes: (body.customNotes || "").trim().slice(0, 300),
  };

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_VISION_MODEL?.trim() || DEFAULT_MODEL;

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      model: modelName,
      result: buildFallbackDemoPlan(normalized),
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      "你是「雲集 YUNJI APP」首席台灣國家級營養師與國際認證私人教練（NASM-CPT / CSCS）。",
      "請根據以下用戶真實條件，以「繁體中文（台灣日常用語與飲食習慣）」量身打造一份可直接執行的「一日飲食菜單」與「每週訓練課表」：",
      `- 健身目標：${normalized.goal}`,
      `- 身體數據：身高 ${normalized.heightCm} cm、體重 ${normalized.weightKg} kg、體脂率約 ${normalized.bodyFatPercent}%`,
      `- 訓練頻率與時長：每週 ${normalized.daysPerWeek} 天，每次約 ${normalized.sessionMinutes} 分鐘`,
      `- 可用器材環境：${normalized.equipment}`,
      `- 飲食偏好：${normalized.dietPreference}`,
      normalized.customNotes
        ? `- 用戶特別需求／限制：${normalized.customNotes}`
        : "- 用戶特別需求：無特殊傷痛，重視永續好執行",
      "",
      "輸出要求：",
      "1. dailyTargets 請依 Mifflin-St Jeor 合理估算每日建議熱量 (caloriesKcal)、蛋白質 (proteinG)、碳水 (carbsG)、脂肪 (fatG) 與喝水量 (waterMl)。",
      "2. mealPlan 固定提供 4 餐：早餐、午餐、晚餐、練後點心，餐點必須是台灣容易取得的食物（例如超商舒肥雞胸、茶葉蛋、地瓜、無糖豆漿、自助餐夾菜、健康餐盒等），並附具體克數與外食替代建議 (swapTip)。",
      `3. weeklyWorkoutPlan 必須剛好產生 ${normalized.daysPerWeek} 個訓練日（Day 1 ~ Day ${normalized.daysPerWeek}），每天包含 3～4 個符合「${normalized.equipment}」的動作，含組數次數 (setsReps)、組間休息 (restSec) 與發力要領 (tip)。intensity 必須是「高強度」「中強度」或「恢復修復」之一。`,
      "4. proTips 提供 3 條精簡實用的執行建議，若有特別需求務必直接回應。",
    ].join("\n");

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: planResponseSchema,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Gemini 未回傳規劃內容");
    }

    const parsed = JSON.parse(rawText) as AiFitnessPlanResult;
    return NextResponse.json({
      ok: true,
      mode: "gemini",
      model: modelName,
      result: parsed,
    });
  } catch (err) {
    console.error("[YUNJI /api/ai/plan-coach] Gemini error:", err);
    const msg =
      err instanceof Error ? err.message : "AI 規劃服務暫時忙碌，請稍後再試。";
    return NextResponse.json(
      {
        ok: false,
        mode: "gemini",
        error: "GEMINI_PLAN_FAILED",
        message: `AI 課表規劃失敗：${msg}`,
      },
      { status: 502 }
    );
  }
}
