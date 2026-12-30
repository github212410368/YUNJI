import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  checkRateLimit,
  getClientIp,
  isAllowedOrigin,
  validateImageUpload,
} from "@/lib/server/security";
import type {
  FitnessGoal,
  FoodItemAnalysis,
  MealPeriod,
  MealVisionResult,
} from "@/types/yunji";

interface AnalyzeFoodRequestBody {
  imageBase64?: string;
  mimeType?: string;
  fitnessGoal?: FitnessGoal;
  mealTypeHint?: MealPeriod;
}

const DEFAULT_VISION_MODEL = "gemini-2.5-flash";

const DEMO_NOTICE_TEXT =
  "目前為示範辨識模式，於 .env.local 填入 GEMINI_API_KEY 即可啟用真實 AI 拍照辨識";

/**
 * 移除可能夾帶的 `data:image/...;base64,` Data URL 前綴與空白字元，
 * 並盡可能從前綴自動補齊實際的 mimeType。
 */
function parseImageBase64Payload(
  rawBase64: string,
  providedMimeType?: string
): { cleanBase64: string; mimeType: string } {
  const trimmed = rawBase64.trim();
  const dataUrlMatch = /^data:([^;]+);base64,/i.exec(trimmed);
  const extractedMime = dataUrlMatch?.[1]?.trim();

  const withoutPrefix = trimmed.replace(/^data:[^;]+;base64,/i, "");
  const cleanBase64 = withoutPrefix.replace(/\s+/g, "");
  const mimeType = providedMimeType?.trim() || extractedMime || "image/jpeg";

  return { cleanBase64, mimeType };
}

function extractGeminiErrorDetails(err: unknown): {
  status: number;
  message: string;
} {
  let status = 502;
  let message = "未知錯誤，請檢查伺服器 console 日誌";

  if (err && typeof err === "object") {
    const maybeStatus = (err as { status?: unknown }).status;
    if (
      typeof maybeStatus === "number" &&
      maybeStatus >= 400 &&
      maybeStatus < 600
    ) {
      status = maybeStatus;
    }

    const maybeMessage = (err as { message?: unknown }).message;
    if (typeof maybeMessage === "string" && maybeMessage.trim()) {
      message = maybeMessage.trim();
    }
  } else if (typeof err === "string" && err.trim()) {
    message = err.trim();
  }

  return { status, message };
}

function inferMealPeriodByClock(hint?: MealPeriod): MealPeriod {
  if (hint) return hint;
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 15) return "lunch";
  if (hour >= 17 && hour < 22) return "dinner";
  return "snack";
}

function buildDemoCoachTip(goal: FitnessGoal): string {
  const tips: Record<FitnessGoal, string> = {
    減脂: "優質蛋白充足，若想更減脂紫米飯可先吃 0.5x 份量！",
    增肌: "蛋白質達 48g 很棒，練後可再搭一杯無糖豆漿補碳水。",
    復健: "蔬果與優質蛋白均衡，有助關節修復與降低發炎反應。",
    健康維護: "原型食物比例高、油脂清爽，是很標準的均衡健康餐！",
    塑形舞蹈: "低脂高纖不怕水腫，練舞前 90 分鐘吃完能量最穩！",
  };
  return tips[goal] || tips["減脂"];
}

function buildTaiwanBentoDemoResult(
  fitnessGoal: FitnessGoal,
  mealTypeHint?: MealPeriod
): MealVisionResult {
  const items: FoodItemAnalysis[] = [
    {
      id: "demo_item_1",
      name: "舒肥香草雞胸肉",
      portionText: "約 130g（5 片）",
      baseCalories: 195,
      proteinG: 34,
      carbsG: 1,
      fatG: 5,
      multiplier: 1,
      included: true,
    },
    {
      id: "demo_item_2",
      name: "紫米五穀飯",
      portionText: "約 120g（半碗）",
      baseCalories: 175,
      proteinG: 4,
      carbsG: 37,
      fatG: 1,
      multiplier: 1,
      included: true,
    },
    {
      id: "demo_item_3",
      name: "半熟溏心蛋",
      portionText: "1 顆（55g）",
      baseCalories: 78,
      proteinG: 6,
      carbsG: 1,
      fatG: 5,
      multiplier: 1,
      included: true,
    },
    {
      id: "demo_item_4",
      name: "水煮青花菜與杏鮑菇",
      portionText: "約 100g（清燙少油）",
      baseCalories: 46,
      proteinG: 3,
      carbsG: 7,
      fatG: 1,
      multiplier: 1,
      included: true,
    },
    {
      id: "demo_item_5",
      name: "冰烤栗香地瓜塊",
      portionText: "約 60g（2 小塊）",
      baseCalories: 74,
      proteinG: 1,
      carbsG: 17,
      fatG: 0,
      multiplier: 1,
      included: true,
    },
  ];

  const totalCalories = items.reduce((s, i) => s + i.baseCalories, 0);
  const totalProteinG = items.reduce((s, i) => s + i.proteinG, 0);
  const totalCarbsG = items.reduce((s, i) => s + i.carbsG, 0);
  const totalFatG = items.reduce((s, i) => s + i.fatG, 0);

  return {
    mealTitle: "台灣舒肥雞胸紫米健康餐盒",
    mealType: inferMealPeriodByClock(mealTypeHint),
    items,
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    confidenceScore: 95,
    aiCoachTip: buildDemoCoachTip(fitnessGoal),
  };
}

const mealVisionResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    mealTitle: {
      type: Type.STRING,
      description: "整份餐點的繁體中文台灣習慣名稱（例如：舒肥雞胸健康餐盒、滷味拼盤、乾意麵配燙青菜）",
    },
    mealType: {
      type: Type.STRING,
      enum: ["breakfast", "lunch", "dinner", "snack"],
      description: "餐點時段分類",
    },
    items: {
      type: Type.ARRAY,
      description: "照片中每一道獨立可辨識的食物品項明細",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "食物品項繁體中文名稱",
          },
          portionText: {
            type: Type.STRING,
            description: "估算份量描述（例如：約 130g、半碗、1 顆、1 杯 500ml）",
          },
          baseCalories: {
            type: Type.NUMBER,
            description: "此品項估算熱量（kcal 整數）",
          },
          proteinG: {
            type: Type.NUMBER,
            description: "蛋白質克數（g）",
          },
          carbsG: {
            type: Type.NUMBER,
            description: "碳水化合物克數（g）",
          },
          fatG: {
            type: Type.NUMBER,
            description: "脂肪克數（g）",
          },
        },
        required: [
          "name",
          "portionText",
          "baseCalories",
          "proteinG",
          "carbsG",
          "fatG",
        ],
      },
    },
    confidenceScore: {
      type: Type.NUMBER,
      description: "AI 辨識信心分數（0 到 100 之間整數）",
    },
    aiCoachTip: {
      type: Type.STRING,
      description: "針對用戶健身目標的繁體中文實用營養建議，嚴格限制 30 字以內",
    },
  },
  required: ["mealTitle", "mealType", "items", "confidenceScore", "aiCoachTip"],
};

interface RawGeminiMealOutput {
  mealTitle?: string;
  mealType?: MealPeriod;
  items?: Array<{
    name?: string;
    portionText?: string;
    baseCalories?: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
  }>;
  confidenceScore?: number;
  aiCoachTip?: string;
}

export async function POST(req: NextRequest) {
  // 1) 防跨站盜連（Origin 驗證）
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      {
        ok: false,
        error: "FORBIDDEN_ORIGIN",
        message: "拒絕未授權的外部網站請求。",
      },
      { status: 403 }
    );
  }

  // 2) 單一 IP 頻率限制（每分鐘最多 10 次 AI 拍照辨識，防刷爆 API 額度）
  const clientIp = getClientIp(req);
  const limit = checkRateLimit(`ai_food:${clientIp}`, {
    maxRequests: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMIT_EXCEEDED",
        message: `AI 拍照辨識請求過於頻繁，請於 ${limit.retryAfterSec} 秒後再試。`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  let body: AnalyzeFoodRequestBody;
  try {
    body = (await req.json()) as AnalyzeFoodRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  const fitnessGoal: FitnessGoal = body.fitnessGoal || "減脂";
  const mealTypeHint = body.mealTypeHint;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName =
    process.env.GEMINI_VISION_MODEL?.trim() || DEFAULT_VISION_MODEL;

  // 僅在 GEMINI_API_KEY 為空時，才回傳示範辨識模式與示範餐盒資料
  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      mode: "demo" as const,
      model: modelName,
      demoNotice: DEMO_NOTICE_TEXT,
      result: buildTaiwanBentoDemoResult(fitnessGoal, mealTypeHint),
    });
  }

  if (!body.imageBase64) {
    return NextResponse.json(
      {
        ok: false,
        mode: "gemini" as const,
        model: modelName,
        error: "IMAGE_BASE64_REQUIRED",
        message: "缺少圖片資料（imageBase64），請重新拍照或選擇圖片。",
      },
      { status: 400 }
    );
  }

  const { cleanBase64, mimeType } = parseImageBase64Payload(
    body.imageBase64,
    body.mimeType
  );

  if (!cleanBase64) {
    return NextResponse.json(
      {
        ok: false,
        mode: "gemini" as const,
        model: modelName,
        error: "INVALID_IMAGE_BASE64",
        message: "圖片 Base64 內容無效或為空，請重新選擇有效圖片。",
      },
      { status: 400 }
    );
  }

  // 3) 圖片格式白名單與大小上限檢查（上限 4MB）
  const imgCheck = validateImageUpload(cleanBase64, mimeType, 4 * 1024 * 1024);
  if (!imgCheck.ok) {
    return NextResponse.json(
      {
        ok: false,
        mode: "gemini" as const,
        model: modelName,
        error: "INVALID_IMAGE_UPLOAD",
        message: imgCheck.message,
      },
      { status: imgCheck.status }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = [
      "你是「雲集 YUNJI APP」專屬的台灣營養師與 AI 智能健身教練。",
      `用戶目前的健身目標為：「${fitnessGoal}」。`,
      "請仔細分析這張餐點照片，以繁體中文（符合台灣常見飲食習慣，如台式便當、健康餐盒、滷味、麵食、超商高蛋白、手搖飲等）拆解照片中所有食物品項，估算合理克數、熱量（kcal）、蛋白質（g）、碳水化合物（g）與脂肪（g）。",
      "最後請針對用戶的健身目標給出一句 30 字以內、具體且鼓勵性的飲食建議（aiCoachTip）。",
      mealTypeHint
        ? `若圖片無法判斷餐別，可參考提示餐別：${mealTypeHint}。`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: mealVisionResponseSchema,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("EMPTY_GEMINI_RESPONSE");
    }

    const parsed = JSON.parse(rawText) as RawGeminiMealOutput;
    const normalizedItems: FoodItemAnalysis[] = (parsed.items || []).map(
      (item, idx) => ({
        id: `ai_item_${Date.now()}_${idx}`,
        name: item.name?.trim() || `辨識品項 ${idx + 1}`,
        portionText: item.portionText?.trim() || "約 1 份",
        baseCalories: Math.max(0, Math.round(Number(item.baseCalories) || 0)),
        proteinG: Math.max(0, Math.round(Number(item.proteinG) || 0)),
        carbsG: Math.max(0, Math.round(Number(item.carbsG) || 0)),
        fatG: Math.max(0, Math.round(Number(item.fatG) || 0)),
        multiplier: 1,
        included: true,
      })
    );

    if (normalizedItems.length === 0) {
      throw new Error("NO_FOOD_ITEMS_PARSED");
    }

    const totalCalories = normalizedItems.reduce(
      (s, i) => s + i.baseCalories,
      0
    );
    const totalProteinG = normalizedItems.reduce((s, i) => s + i.proteinG, 0);
    const totalCarbsG = normalizedItems.reduce((s, i) => s + i.carbsG, 0);
    const totalFatG = normalizedItems.reduce((s, i) => s + i.fatG, 0);

    const validMealTypes: MealPeriod[] = [
      "breakfast",
      "lunch",
      "dinner",
      "snack",
    ];
    const resolvedMealType =
      parsed.mealType && validMealTypes.includes(parsed.mealType)
        ? parsed.mealType
        : inferMealPeriodByClock(mealTypeHint);

    const result: MealVisionResult = {
      mealTitle: parsed.mealTitle?.trim() || "AI 辨識營養餐點",
      mealType: resolvedMealType,
      items: normalizedItems,
      totalCalories,
      totalProteinG,
      totalCarbsG,
      totalFatG,
      confidenceScore: Math.min(
        99,
        Math.max(60, Math.round(Number(parsed.confidenceScore) || 90))
      ),
      aiCoachTip: (
        parsed.aiCoachTip?.trim() || buildDemoCoachTip(fitnessGoal)
      ).slice(0, 40),
    };

    return NextResponse.json({
      ok: true,
      mode: "gemini" as const,
      model: modelName,
      result,
    });
  } catch (err) {
    console.error("[/api/ai/analyze-food] Gemini API 呼叫失敗:", err);
    const { status, message } = extractGeminiErrorDetails(err);

    return NextResponse.json(
      {
        ok: false,
        mode: "gemini" as const,
        model: modelName,
        error: "GEMINI_API_ERROR",
        message: `Gemini（${modelName}）辨識失敗：${message}`,
        detail: message,
      },
      { status }
    );
  }
}
