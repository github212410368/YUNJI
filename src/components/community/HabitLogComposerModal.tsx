"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  Dumbbell,
  Edit3,
  ImagePlus,
  Info,
  Plus,
  ScanLine,
  Send,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { analyzeFoodPhoto } from "@/services/api";
import { compressImageToJpeg } from "@/lib/imageCompression";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { Badge, Button } from "@/components/ui";
import type {
  CourseCategory,
  FoodItemAnalysis,
  MealPeriod,
} from "@/types/yunji";

interface HabitLogComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MULTIPLIERS = [0.5, 1, 1.5, 2];

const MEAL_PERIOD_OPTIONS: {
  id: MealPeriod;
  label: "早餐" | "午餐" | "晚餐" | "運動補給";
  short: string;
}[] = [
  { id: "breakfast", label: "早餐", short: "早餐" },
  { id: "lunch", label: "午餐", short: "午餐" },
  { id: "dinner", label: "晚餐", short: "晚餐" },
  { id: "snack", label: "運動補給", short: "點心補給" },
];

const SCAN_PROGRESS_MESSAGES = [
  "正在壓縮影像（長邊 ≤ 1024px）…",
  "正在辨識台灣飲食食材品項…",
  "正在估算份量克數與三大營養素…",
];

// High-contrast Taiwan Healthy Bento sample visual (renders into Canvas JPEG for instant testing)
const SAMPLE_TAIWAN_BENTO_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#17241a"/>
          <stop offset="55%" stop-color="#111827"/>
          <stop offset="100%" stop-color="#2b160c"/>
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#bg)"/>
      <rect x="85" y="65" width="630" height="380" rx="44" fill="#1e293b" stroke="#c8ff00" stroke-width="4" stroke-opacity="0.45"/>
      <rect x="115" y="95" width="275" height="165" rx="24" fill="#3b2640" stroke="#a855f7" stroke-opacity="0.4"/>
      <text x="252" y="185" fill="#e9d5ff" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">紫米五穀飯</text>
      <rect x="410" y="95" width="275" height="165" rx="24" fill="#3a2a1d" stroke="#f59e0b" stroke-opacity="0.5"/>
      <text x="548" y="185" fill="#fde68a" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">舒肥香草雞胸肉</text>
      <rect x="115" y="280" width="185" height="135" rx="24" fill="#143525" stroke="#22c55e" stroke-opacity="0.5"/>
      <text x="207" y="354" fill="#bbf7d0" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle">青花菜・杏鮑菇</text>
      <rect x="315" y="280" width="175" height="135" rx="24" fill="#3b2411" stroke="#fb923c" stroke-opacity="0.5"/>
      <text x="402" y="354" fill="#fed7aa" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle">半熟溏心蛋</text>
      <rect x="505" y="280" width="180" height="135" rx="24" fill="#3b1d12" stroke="#facc15" stroke-opacity="0.5"/>
      <text x="595" y="354" fill="#fef08a" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle">冰烤地瓜塊</text>
      <rect x="30" y="22" width="235" height="34" rx="17" fill="#090b0f" fill-opacity="0.82" stroke="#c8ff00" stroke-opacity="0.6"/>
      <text x="148" y="44" fill="#c8ff00" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">YUNJI AI FOOD VISION</text>
    </svg>`
  );

function getPeriodZhLabel(
  period: MealPeriod
): "早餐" | "午餐" | "晚餐" | "運動補給" {
  return (
    MEAL_PERIOD_OPTIONS.find((p) => p.id === period)?.label || "運動補給"
  );
}

export function HabitLogComposerModal({
  isOpen,
  onClose,
}: HabitLogComposerModalProps) {
  const user = useYunjiStore((s) => s.user);
  const logMealCalorie = useYunjiStore((s) => s.logMealCalorie);
  const createCommunityPost = useYunjiStore((s) => s.createCommunityPost);
  const showToast = useYunjiStore((s) => s.showToast);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const albumInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<"MEAL_PHOTO" | "WORKOUT_LOG">("MEAL_PHOTO");

  // Photo + AI Scan state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compressedInfo, setCompressedInfo] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMsgIdx, setScanMsgIdx] = useState(0);
  const [visionMode, setVisionMode] = useState<"gemini" | "demo" | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [confidenceScore, setConfidenceScore] = useState<number | null>(null);
  const [aiCoachTip, setAiCoachTip] = useState<string | null>(null);

  // Structured meal state
  const [mealTitle, setMealTitle] = useState("");
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>("lunch");
  const [items, setItems] = useState<FoodItemAnalysis[]>([]);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Manual add missed item mini-form
  const [showAddItemForm, setShowAddItemForm] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPortion, setNewItemPortion] = useState("1 份");
  const [newItemCal, setNewItemCal] = useState("150");
  const [newItemP, setNewItemP] = useState("10");
  const [newItemC, setNewItemC] = useState("15");
  const [newItemF, setNewItemF] = useState("5");

  // Workout log fallback state
  const [workoutTitle, setWorkoutTitle] = useState("");
  const [workoutCalories, setWorkoutCalories] = useState("340");

  // Shared post state
  const [category, setCategory] = useState<CourseCategory>("有氧運動 HIIT");
  const [note, setNote] = useState("");
  const [publishToFeed, setPublishToFeed] = useState(true);

  // Cycle laser-scan status text while analyzing
  useEffect(() => {
    if (!isScanning) return;
    const id = window.setInterval(() => {
      setScanMsgIdx((prev) => (prev + 1) % SCAN_PROGRESS_MESSAGES.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [isScanning]);

  // Real-time recalculated totals across all included items * multiplier
  const liveTotals = useMemo(() => {
    const activeItems = items.filter((i) => i.included);
    return activeItems.reduce(
      (acc, item) => ({
        calories: acc.calories + Math.round(item.baseCalories * item.multiplier),
        proteinG: acc.proteinG + Math.round(item.proteinG * item.multiplier),
        carbsG: acc.carbsG + Math.round(item.carbsG * item.multiplier),
        fatG: acc.fatG + Math.round(item.fatG * item.multiplier),
        count: acc.count + 1,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, count: 0 }
    );
  }, [items]);

  if (!isOpen) return null;

  const runPhotoVisionPipeline = async (source: File | string) => {
    setMode("MEAL_PHOTO");
    setIsScanning(true);
    setScanMsgIdx(0);
    setDemoNotice(null);
    setScanError(null);

    try {
      // 1) Compress via Canvas (long edge <= 1024px, JPEG 0.8)
      const compressed = await compressImageToJpeg(source, 1024, 0.8);
      setPreviewUrl(compressed.dataUrl);
      setCompressedInfo(
        `${compressed.width}×${compressed.height} • ${compressed.sizeKB} KB`
      );

      // 2) Call real backend route POST /api/ai/analyze-food (minimum scan visual duration 850ms)
      const [apiRes] = await Promise.all([
        analyzeFoodPhoto({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          fitnessGoal: user.primaryGoal,
          mealTypeHint: mealPeriod,
        }),
        new Promise((r) => window.setTimeout(r, 850)),
      ]);

      setVisionMode(apiRes.mode);
      setDemoNotice(apiRes.demoNotice || null);
      setMealTitle(apiRes.result.mealTitle);
      setMealPeriod(apiRes.result.mealType);
      setItems(apiRes.result.items);
      setConfidenceScore(apiRes.result.confidenceScore);
      setAiCoachTip(apiRes.result.aiCoachTip);

      showToast(
        apiRes.mode === "gemini"
          ? `AI 識食完成！共偵測 ${apiRes.result.items.length} 道品項`
          : `示範 AI 識食完成：${apiRes.result.mealTitle}（${apiRes.result.totalCalories} kcal）`,
        "lime"
      );
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "圖片壓縮或 Gemini 辨識發生未知錯誤，請檢查伺服器 console 日誌";
      setItems([]);
      setConfidenceScore(null);
      setAiCoachTip(null);
      setScanError(errorMessage);
      showToast(errorMessage, "orange");
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void runPhotoVisionPipeline(file);
  };

  const toggleItemIncluded = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, included: !item.included } : item
      )
    );
  };

  const setItemMultiplier = (id: string, multiplier: number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, multiplier } : item))
    );
  };

  const updateItemNumericField = (
    id: string,
    field: "baseCalories" | "proteinG" | "carbsG" | "fatG",
    rawValue: string
  ) => {
    const val = Math.max(0, Math.round(Number(rawValue) || 0));
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddManualItem = () => {
    const trimmed = newItemName.trim();
    if (!trimmed) {
      showToast("請輸入食物品項名稱", "orange");
      return;
    }
    const created: FoodItemAnalysis = {
      id: `manual_${Date.now()}`,
      name: trimmed,
      portionText: newItemPortion.trim() || "1 份",
      baseCalories: Math.max(0, Math.round(Number(newItemCal) || 0)),
      proteinG: Math.max(0, Math.round(Number(newItemP) || 0)),
      carbsG: Math.max(0, Math.round(Number(newItemC) || 0)),
      fatG: Math.max(0, Math.round(Number(newItemF) || 0)),
      multiplier: 1,
      included: true,
    };
    setItems((prev) => [...prev, created]);
    setNewItemName("");
    setShowAddItemForm(false);
    showToast(`已新增品項「${trimmed}」`, "info");
  };

  const resetAndClose = () => {
    setPreviewUrl(null);
    setCompressedInfo(null);
    setVisionMode(null);
    setDemoNotice(null);
    setScanError(null);
    setConfidenceScore(null);
    setAiCoachTip(null);
    setMealTitle("");
    setItems([]);
    setEditingItemId(null);
    setShowAddItemForm(false);
    setNote("");
    onClose();
  };

  const handleConfirmLog = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "MEAL_PHOTO") {
      if (items.length === 0) {
        showToast("請先拍照／選擇餐點照，或手動新增至少 1 項食物", "orange");
        return;
      }

      const finalTitle = mealTitle.trim() || "AI 拍照健康餐點";
      const includedItems = items.filter((i) => i.included);
      const zhMealType = getPeriodZhLabel(mealPeriod);

      logMealCalorie({
        mealName: finalTitle,
        mealType: zhMealType,
        mealPeriod,
        calories: liveTotals.calories,
        proteinG: liveTotals.proteinG,
        carbsG: liveTotals.carbsG,
        fatG: liveTotals.fatG,
        photoGradient: "from-[#1f3b26] via-[#13221a] to-[#0f172a]",
        photoEmoji: "🍱",
        imageUrl: previewUrl || undefined,
        items: includedItems,
        confidenceScore: confidenceScore || 95,
        aiCoachTip: aiCoachTip || undefined,
      });

      if (publishToFeed) {
        createCommunityPost({
          postType: "MEAL_PHOTO",
          category,
          content:
            note.trim() ||
            `AI 拍照記熱量：${finalTitle}（共 ${liveTotals.count} 道品項，總計 ${liveTotals.calories} kcal，蛋白質 ${liveTotals.proteinG}g）！${aiCoachTip ? `🤖 ${aiCoachTip}` : ""}`,
          locationTag: `AI 拍照識食 • ${zhMealType}`,
          workoutSummary: `總熱量 ${liveTotals.calories} kcal • 蛋白 ${liveTotals.proteinG}g / 碳水 ${liveTotals.carbsG}g / 脂肪 ${liveTotals.fatG}g`,
          imageUrl: previewUrl || undefined,
          mealSnapshot: {
            dishName: finalTitle,
            calories: liveTotals.calories,
            proteinG: liveTotals.proteinG,
            carbsG: liveTotals.carbsG,
            fatG: liveTotals.fatG,
            aiConfidence: confidenceScore || 95,
            visualGradient: "from-[#1d2e1b] via-[#141c24] to-[#11151d]",
          },
          tags: ["AI拍照識食", zhMealType, user.primaryGoal],
        });
      }

      resetAndClose();
      return;
    }

    // Workout log mode
    const finalWorkout = workoutTitle.trim() || "自主核心與燃脂循環訓練";
    const burned = Math.max(0, Math.round(Number(workoutCalories) || 320));
    if (publishToFeed) {
      createCommunityPost({
        postType: "WORKOUT_LOG",
        category,
        content:
          note.trim() ||
          `完成今日「${finalWorkout}」訓練日誌，估算消耗 ${burned} kcal！`,
        locationTag: "雲集健身日誌",
        workoutSummary: `健身日誌 • ${category} • 消耗 ${burned} kcal`,
        imageUrl: previewUrl || undefined,
        tags: ["健身日誌", category.split(" ")[0]],
      });
    } else {
      showToast(`已儲存健身日誌「${finalWorkout}」`, "lime");
    }
    resetAndClose();
  };

  return (
    <div
      className="fixed sm:absolute inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-h-[92%] flex flex-col rounded-t-3xl bg-white border-t border-border-subtle p-4 sm:p-5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7] shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-lime-dim text-brand-lime">
              <ScanLine className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-text-primary truncate">
                AI 拍照識食與熱量入帳
              </h3>
              <p className="text-[11px] text-text-muted truncate">
                自動壓縮辨識台灣飲食 • 即時重算大卡與三大營養素
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="關閉拍照識食視窗"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden Dual File Inputs: Camera (rear) & Photo Album */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileInputChange}
          className="hidden"
        />
        <input
          ref={albumInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <form
          onSubmit={handleConfirmLog}
          className="flex-1 overflow-y-auto no-scrollbar space-y-3.5 pr-0.5"
        >
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-bg-primary/70 border border-border-subtle p-1">
            <button
              type="button"
              onClick={() => setMode("MEAL_PHOTO")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "MEAL_PHOTO"
                  ? "bg-brand-lime text-text-inverse shadow-glow-lime"
                  : "text-text-secondary"
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              AI 拍照識食
            </button>
            <button
              type="button"
              onClick={() => setMode("WORKOUT_LOG")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "WORKOUT_LOG"
                  ? "bg-brand-orange text-white shadow-glow-orange"
                  : "text-text-secondary"
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5" />
              健身訓練日誌
            </button>
          </div>

          {mode === "MEAL_PHOTO" ? (
            <>
              {/* Step 1: Camera / Album Capture Buttons OR Photo Preview with Laser Scan */}
              {previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-brand-lime/45 bg-bg-primary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="AI 辨識餐點照片"
                    className="w-full h-44 object-cover"
                  />

                  {/* Laser Scan Overlay Animation */}
                  {isScanning && (
                    <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center">
                      {/* Sweeping Neon Laser Beam */}
                      <div className="animate-laser-scan absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-brand-lime to-transparent shadow-[0_0_18px_4px_rgba(200,255,0,0.85)]" />
                      <div className="relative z-10 rounded-2xl bg-black/75 border border-brand-lime/50 px-3.5 py-2.5 text-center space-y-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-lime">
                          <Sparkles className="h-3.5 w-3.5 animate-spin" />
                          Gemini Vision 分析中
                        </span>
                        <p className="text-[11px] text-text-primary font-medium">
                          {SCAN_PROGRESS_MESSAGES[scanMsgIdx]}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Top-right Recapture Controls */}
                  {!isScanning && (
                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="rounded-lg bg-black/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md"
                      >
                        重拍
                      </button>
                      <button
                        type="button"
                        onClick={() => albumInputRef.current?.click()}
                        className="rounded-lg bg-black/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md"
                      >
                        換圖
                      </button>
                    </div>
                  )}

                  {/* Bottom-left Metadata Badge */}
                  {!isScanning && (
                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5 flex-wrap">
                      {confidenceScore && (
                        <Badge
                          variant="lime"
                          className="backdrop-blur-md bg-black/70"
                        >
                          {visionMode === "gemini" ? "Gemini AI" : "示範辨識"}{" "}
                          {confidenceScore}%
                        </Badge>
                      )}
                      {compressedInfo && (
                        <span className="rounded-full bg-black/70 px-2 py-0.5 text-[9px] text-slate-300 backdrop-blur-md">
                          {compressedInfo}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-brand-lime/40 bg-bg-primary/60 p-3.5 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-brand-lime-dim border border-brand-lime/45 py-4 px-2 text-brand-lime hover:brightness-110 active:scale-95 transition-all"
                    >
                      <Camera className="h-6 w-6" />
                      <span className="text-xs font-extrabold">
                        開啟相機拍照
                      </span>
                      <span className="text-[10px] text-brand-lime/80">
                        後置鏡頭即拍即算
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => albumInputRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-bg-elevated border border-border-strong py-4 px-2 text-text-primary hover:border-brand-lime/50 active:scale-95 transition-all"
                    >
                      <ImagePlus className="h-6 w-6 text-brand-cyan" />
                      <span className="text-xs font-extrabold">
                        從相簿選擇照片
                      </span>
                      <span className="text-[10px] text-text-muted">
                        自動壓縮 ≤ 1024px
                      </span>
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    fullWidth
                    onClick={() =>
                      void runPhotoVisionPipeline(SAMPLE_TAIWAN_BENTO_SVG)
                    }
                    className="border-brand-lime/45 text-brand-lime"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    套用範例健康餐盒照（立即測試 AI 掃描辨識）
                  </Button>
                </div>
              )}

              {/* Soft Demo Mode Notice Banner */}
              {demoNotice && !isScanning && (
                <div className="flex items-start gap-2 rounded-xl bg-[#F5F6F8] border border-border-strong px-3 py-2 text-[11px] text-[#3F3F46] leading-relaxed">
                  <Info className="h-3.5 w-3.5 text-[#111111] shrink-0 mt-0.5" />
                  <span>{demoNotice}</span>
                </div>
              )}

              {/* Concrete Gemini API Error Diagnostic Banner */}
              {scanError && !isScanning && (
                <div className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 text-[11px] text-[#991B1B] leading-relaxed break-words">
                  <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold text-[#DC2626]">
                      AI 視覺辨識失敗（請檢視錯誤資訊）
                    </p>
                    <p className="font-mono text-[10px] text-[#7F1D1D] break-all">
                      {scanError}
                    </p>
                  </div>
                </div>
              )}

              {/* Live Recalculated Nutrition Summary + AI Coach Tip */}
              {items.length > 0 && !isScanning && (
                <div className="rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={mealTitle}
                      onChange={(e) => setMealTitle(e.target.value)}
                      placeholder="輸入餐點名稱..."
                      className="flex-1 min-w-0 bg-transparent text-sm font-extrabold text-[#111111] focus:outline-none border-b border-transparent focus:border-[#111111]"
                    />
                    <span className="font-display text-lg font-extrabold text-[#FF5500] shrink-0 tabular-nums">
                      {liveTotals.calories} kcal
                    </span>
                  </div>

                  {/* Meal Period Selector */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {MEAL_PERIOD_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMealPeriod(opt.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition-colors ${
                          mealPeriod === opt.id
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-text-muted border-border-subtle"
                        }`}
                      >
                        {opt.short}
                      </button>
                    ))}
                  </div>

                  {/* P / C / F Live Macro Grid */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white border border-border-subtle py-1.5 px-2">
                      <span className="text-[10px] text-text-muted block">
                        蛋白質
                      </span>
                      <span className="font-display text-sm font-extrabold text-[#111111] tabular-nums">
                        {liveTotals.proteinG}g
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-border-subtle py-1.5 px-2">
                      <span className="text-[10px] text-text-muted block">
                        碳水
                      </span>
                      <span className="font-display text-sm font-extrabold text-[#52525B] tabular-nums">
                        {liveTotals.carbsG}g
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-border-subtle py-1.5 px-2">
                      <span className="text-[10px] text-text-muted block">
                        脂肪
                      </span>
                      <span className="font-display text-sm font-extrabold text-[#FF5500] tabular-nums">
                        {liveTotals.fatG}g
                      </span>
                    </div>
                  </div>

                  {/* AI Coach Tip Badge */}
                  {aiCoachTip && (
                    <div className="flex items-start gap-1.5 rounded-xl bg-[#FFF8F5] border border-[#FF5500]/20 px-2.5 py-2 text-[11px] text-[#111111]">
                      <Sparkles className="h-3.5 w-3.5 text-[#FF5500] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#FF5500]">AI 教練點評：</strong>
                        {aiCoachTip}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Detected Food Items Breakdown List */}
              {!isScanning && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-text-primary">
                      偵測食材明細（{liveTotals.count}/{items.length} 項計入）
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddItemForm((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-lime hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      手動新增遺漏品項
                    </button>
                  </div>

                  {/* Manual Add Item Mini-Form */}
                  {showAddItemForm && (
                    <div className="rounded-2xl bg-bg-primary/85 border border-brand-lime/40 p-3 space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          value={newItemName}
                          onChange={(e) => setNewItemName(e.target.value)}
                          placeholder="品項（如無糖豆漿）"
                          className="col-span-2 h-8 rounded-lg bg-bg-secondary border border-border-subtle px-2.5 text-xs text-text-primary focus:outline-none focus:border-brand-lime"
                        />
                        <input
                          type="text"
                          value={newItemPortion}
                          onChange={(e) => setNewItemPortion(e.target.value)}
                          placeholder="份量"
                          className="h-8 rounded-lg bg-bg-secondary border border-border-subtle px-2 text-xs text-text-primary focus:outline-none focus:border-brand-lime"
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        <div>
                          <span className="text-[9px] text-text-muted block">
                            大卡
                          </span>
                          <input
                            type="number"
                            value={newItemCal}
                            onChange={(e) => setNewItemCal(e.target.value)}
                            className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-2 font-display text-xs text-brand-orange"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-text-muted block">
                            蛋白g
                          </span>
                          <input
                            type="number"
                            value={newItemP}
                            onChange={(e) => setNewItemP(e.target.value)}
                            className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-2 font-display text-xs text-brand-lime"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-text-muted block">
                            碳水g
                          </span>
                          <input
                            type="number"
                            value={newItemC}
                            onChange={(e) => setNewItemC(e.target.value)}
                            className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-2 font-display text-xs text-brand-cyan"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-text-muted block">
                            脂肪g
                          </span>
                          <input
                            type="number"
                            value={newItemF}
                            onChange={(e) => setNewItemF(e.target.value)}
                            className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-2 font-display text-xs text-text-primary"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 text-[11px]"
                          onClick={() => setShowAddItemForm(false)}
                        >
                          取消
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          className="h-7 text-[11px]"
                          onClick={handleAddManualItem}
                        >
                          加入品項
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Food Item Cards */}
                  <div className="space-y-2">
                    {items.map((item) => {
                      const scaledCal = Math.round(
                        item.baseCalories * item.multiplier
                      );
                      const scaledP = Math.round(
                        item.proteinG * item.multiplier
                      );
                      const scaledC = Math.round(item.carbsG * item.multiplier);
                      const scaledF = Math.round(item.fatG * item.multiplier);
                      const isEditing = editingItemId === item.id;

                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-2.5 space-y-2 transition-all ${
                            item.included
                              ? "bg-bg-primary/75 border-border-subtle"
                              : "bg-bg-primary/30 border-border-subtle/50 opacity-55"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleItemIncluded(item.id)}
                              className="flex items-start gap-2 text-left min-w-0 flex-1"
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                                  item.included
                                    ? "bg-brand-lime border-brand-lime text-text-inverse"
                                    : "border-border-strong bg-transparent"
                                }`}
                              >
                                {item.included && (
                                  <Check className="h-3 w-3 stroke-[3]" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`text-xs font-bold truncate ${
                                    item.included
                                      ? "text-text-primary"
                                      : "text-text-muted line-through"
                                  }`}
                                >
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-text-muted">
                                  {item.portionText} • P {scaledP}g / C{" "}
                                  {scaledC}g / F {scaledF}g
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="font-display text-xs font-extrabold text-brand-orange tabular-nums mr-1">
                                {scaledCal} kcal
                              </span>
                              <button
                                type="button"
                                aria-label={`編輯 ${item.name} 數值`}
                                onClick={() =>
                                  setEditingItemId(isEditing ? null : item.id)
                                }
                                className="p-1 text-text-muted hover:text-brand-lime"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`刪除 ${item.name}`}
                                onClick={() => removeItem(item.id)}
                                className="p-1 text-text-muted hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Portion Multiplier Pills (0.5x / 1x / 1.5x / 2x) */}
                          <div className="flex items-center justify-between gap-2 pl-6">
                            <span className="text-[10px] text-text-muted">
                              份量倍率
                            </span>
                            <div className="flex items-center gap-1">
                              {MULTIPLIERS.map((m) => {
                                const active = item.multiplier === m;
                                return (
                                  <button
                                    key={m}
                                    type="button"
                                    disabled={!item.included}
                                    onClick={() => setItemMultiplier(item.id, m)}
                                    className={`rounded-lg px-2 py-0.5 font-display text-[10px] font-bold border transition-colors ${
                                      active
                                        ? "bg-brand-lime text-text-inverse border-brand-lime"
                                        : "bg-bg-secondary text-text-secondary border-border-subtle hover:border-border-strong"
                                    }`}
                                  >
                                    {m}x
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Inline Direct Numeric Editor */}
                          {isEditing && (
                            <div className="grid grid-cols-4 gap-1.5 pl-6 pt-1 border-t border-border-subtle">
                              <div>
                                <span className="text-[9px] text-text-muted block">
                                  基準大卡
                                </span>
                                <input
                                  type="number"
                                  value={item.baseCalories}
                                  onChange={(e) =>
                                    updateItemNumericField(
                                      item.id,
                                      "baseCalories",
                                      e.target.value
                                    )
                                  }
                                  className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-1.5 font-display text-xs text-brand-orange"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-text-muted block">
                                  蛋白g
                                </span>
                                <input
                                  type="number"
                                  value={item.proteinG}
                                  onChange={(e) =>
                                    updateItemNumericField(
                                      item.id,
                                      "proteinG",
                                      e.target.value
                                    )
                                  }
                                  className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-1.5 font-display text-xs text-brand-lime"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-text-muted block">
                                  碳水g
                                </span>
                                <input
                                  type="number"
                                  value={item.carbsG}
                                  onChange={(e) =>
                                    updateItemNumericField(
                                      item.id,
                                      "carbsG",
                                      e.target.value
                                    )
                                  }
                                  className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-1.5 font-display text-xs text-brand-cyan"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-text-muted block">
                                  脂肪g
                                </span>
                                <input
                                  type="number"
                                  value={item.fatG}
                                  onChange={(e) =>
                                    updateItemNumericField(
                                      item.id,
                                      "fatG",
                                      e.target.value
                                    )
                                  }
                                  className="w-full h-7 rounded-lg bg-bg-secondary border border-border-subtle px-1.5 font-display text-xs text-text-primary"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Workout Log Mode */
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-text-primary block mb-1.5">
                  訓練主題與消耗熱量
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={workoutTitle}
                    onChange={(e) => setWorkoutTitle(e.target.value)}
                    placeholder="例如：核心＋燃脂循環"
                    className="col-span-2 h-10 rounded-xl bg-bg-primary border border-border-subtle px-3 text-xs text-text-primary focus:outline-none focus:border-brand-lime"
                  />
                  <input
                    type="number"
                    value={workoutCalories}
                    onChange={(e) => setWorkoutCalories(e.target.value)}
                    placeholder="340 kcal"
                    className="h-10 rounded-xl bg-bg-primary border border-border-subtle px-3 font-display text-xs font-bold text-brand-orange focus:outline-none focus:border-brand-lime"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COURSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      category === cat
                        ? "bg-brand-lime text-text-inverse border-brand-lime"
                        : "bg-bg-primary/60 text-text-muted border-border-subtle"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Note */}
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="補充今天的心情、飽足感或訓練備註（選填）..."
            className="w-full rounded-xl bg-bg-primary border border-border-subtle p-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-lime/60 resize-none"
          />

          {/* Share to Community Toggle */}
          <div className="flex items-center justify-between rounded-xl bg-bg-primary/70 border border-border-subtle px-3 py-2.5">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-bold text-text-primary">
                同步分享到社群動態牆
              </p>
              <p className="text-[10px] text-text-muted">
                附帶總熱量與 P/C/F 營養標籤，公開發文再領 +20 雲集幣
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={publishToFeed}
              aria-label="同步分享到社群動態牆"
              onClick={() => setPublishToFeed((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                publishToFeed ? "bg-brand-lime" : "bg-white/15"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-bg-primary transition-transform ${
                  publishToFeed ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <Button
            type="submit"
            size="lg"
            variant="primary"
            fullWidth
            disabled={isScanning}
          >
            <Send className="h-4 w-4" />
            {mode === "MEAL_PHOTO"
              ? `確認並記錄熱量${items.length > 0 ? `（${liveTotals.calories} kcal）` : ""}`
              : "確認並發布訓練日誌"}
          </Button>
        </form>
      </div>
    </div>
  );
}
