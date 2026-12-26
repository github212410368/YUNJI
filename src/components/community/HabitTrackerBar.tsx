"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Droplets,
  Flame,
  PartyPopper,
  Plus,
  Sparkles,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { Badge, Button, Card } from "@/components/ui";

interface HabitTrackerBarProps {
  onOpenComposer: () => void;
}

export function HabitTrackerBar({ onOpenComposer }: HabitTrackerBarProps) {
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);

  const waterPercent = Math.min(
    100,
    Math.round((todayHabit.waterIntakeMl / todayHabit.waterGoalMl) * 100)
  );
  const isWaterGoalReached = todayHabit.waterIntakeMl >= todayHabit.waterGoalMl;

  const totalMealCalories = todayHabit.mealLogs.reduce(
    (sum, item) => sum + item.calories,
    0
  );

  // Trigger celebratory micro-animation when crossing 100%
  const prevReachedRef = useRef(isWaterGoalReached);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    if (!prevReachedRef.current && isWaterGoalReached) {
      setCelebrating(true);
      const timer = window.setTimeout(() => setCelebrating(false), 3200);
      prevReachedRef.current = true;
      return () => window.clearTimeout(timer);
    }
    prevReachedRef.current = isWaterGoalReached;
  }, [isWaterGoalReached]);

  return (
    <Card
      variant={isWaterGoalReached ? "highlight-lime" : "elevated"}
      padding="md"
      className={`relative overflow-hidden space-y-3.5 transition-all duration-300 ${
        celebrating ? "ring-2 ring-brand-lime shadow-glow-lime scale-[1.01]" : ""
      }`}
    >
      {/* Celebration Sparkle Overlay */}
      {celebrating && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-end p-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2.5 py-1 text-[11px] font-extrabold text-text-inverse shadow-glow-lime animate-bounce">
            <PartyPopper className="h-3.5 w-3.5" />
            達標慶祝！+30 雲集幣
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#FF5500]">
            <Droplets className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#111111]">
              今日健康工具列
            </h2>
            <p className="text-[10px] text-text-muted">
              喝水提醒器 • AI 拍照記卡路里
            </p>
          </div>
        </div>
        {isWaterGoalReached ? (
          <Badge variant="lime" dot>
            <CheckCircle2 className="h-3 w-3" />
            喝水達標
          </Badge>
        ) : (
          <Badge variant="default">{waterPercent}% 補水中</Badge>
        )}
      </div>

      {/* Visual Water Cup + Quick Add Controls */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-3">
        {/* Visual Animated Water Cup on Light Surface */}
        <div className="relative h-20 w-14 shrink-0 rounded-b-2xl rounded-t-md border-2 border-[#D4D4D8] bg-white overflow-hidden">
          {/* Rising Water Fill */}
          <div
            className={`absolute bottom-0 inset-x-0 transition-all duration-700 ease-out ${
              isWaterGoalReached
                ? "bg-gradient-to-t from-[#111111] to-[#3F3F46]"
                : "bg-gradient-to-t from-[#FF5500] to-[#FF8547]"
            }`}
            style={{ height: `${Math.max(8, waterPercent)}%` }}
          >
            <div className="h-1 w-full bg-white/35" />
          </div>

          {/* Center Percentage */}
          <div className="relative z-10 h-full flex items-center justify-center">
            <span
              className={`font-display text-xs font-extrabold tabular-nums ${
                waterPercent >= 45 ? "text-white" : "text-[#111111]"
              }`}
            >
              {waterPercent}%
            </span>
          </div>
        </div>

        {/* Water Status & Buttons */}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs font-bold text-text-primary">
                每日喝水進度
              </span>
              <span className="font-display text-xs font-extrabold text-brand-cyan tabular-nums">
                {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl} ml
              </span>
            </div>
            <p className="text-[10px] text-text-muted mt-0.5">
              {isWaterGoalReached
                ? "🎉 打卡完成！保持穩定代謝與肌肉修復"
                : `再喝 ${Math.max(0, todayHabit.waterGoalMl - todayHabit.waterIntakeMl)} ml 即可解鎖 +30 雲集幣`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1 h-8 text-xs"
              onClick={() => addWaterIntake(250, "馬克杯補水")}
            >
              <Plus className="h-3 w-3 text-brand-cyan" />
              250ml
            </Button>
            <Button
              size="sm"
              variant={isWaterGoalReached ? "outline" : "primary"}
              className="flex-1 h-8 text-xs"
              onClick={() => addWaterIntake(500, "運動水壺補水")}
            >
              <Plus className="h-3 w-3" />
              500ml
            </Button>
          </div>
        </div>
      </div>

      {/* Photo Calorie & Fitness Log Action Strip */}
      <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-bg-primary/65 border border-border-subtle px-3 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-orange-dim text-brand-orange">
            <Flame className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-text-primary truncate">
              今日飲食 {totalMealCalories} kcal（{todayHabit.mealLogs.length} 筆）
            </p>
            <p className="text-[10px] text-text-muted truncate">
              支援本地照片預覽＋模擬 AI 估算卡路里
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="accent"
          onClick={onOpenComposer}
          className="shrink-0"
        >
          <Camera className="h-3.5 w-3.5" />
          新增紀錄
        </Button>
      </div>

      {/* Tiny visual hint if celebrating */}
      {isWaterGoalReached && (
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-lime px-1">
          <Sparkles className="h-3 w-3" />
          <span>今日補水習慣已達標並自動計入 30 天減脂挑戰積分！</span>
        </div>
      )}
    </Card>
  );
}
