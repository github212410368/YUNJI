"use client";

import React, { useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  ImagePlus,
  Rocket,
  Sparkles,
  X,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { Badge, Button } from "@/components/ui";
import type { CourseCategory } from "@/types/yunji";

interface CoachPromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MUSCLE_GROUPS = [
  "核心腹肌",
  "臀腿雕塑",
  "胸背增肌",
  "肩臂線條",
  "減脂心肺",
  "體態矯正",
  "功能爆發",
  "燃脂律動",
];

const SAMPLE_BODY_RESULT_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#172410"/>
          <stop offset="50%" stop-color="#121722"/>
          <stop offset="100%" stop-color="#2a140a"/>
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#g)"/>
      <rect x="44" y="54" width="236" height="218" rx="18" fill="#0d1119" stroke="#ffffff" stroke-opacity="0.16"/>
      <rect x="320" y="54" width="236" height="218" rx="18" fill="#132010" stroke="#c8ff00" stroke-width="2" stroke-opacity="0.65"/>
      <text x="162" y="102" fill="#94a3b8" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">BEFORE • Day 1</text>
      <text x="162" y="168" fill="#f8fafc" font-family="sans-serif" font-size="34" font-weight="800" text-anchor="middle">22.1%</text>
      <text x="162" y="198" fill="#64748b" font-family="sans-serif" font-size="13" text-anchor="middle">體重 79.3 kg</text>
      <text x="438" y="102" fill="#c8ff00" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">AFTER • Day 90</text>
      <text x="438" y="168" fill="#c8ff00" font-family="sans-serif" font-size="34" font-weight="800" text-anchor="middle">18.4%</text>
      <text x="438" y="198" fill="#e2e8f0" font-family="sans-serif" font-size="13" text-anchor="middle">體重 73.5 kg (-5.8kg)</text>
      <text x="300" y="312" fill="#ff5c00" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">YUNJI PRO BODY MENTOR • 體態成果認證預覽</text>
    </svg>`
  );

export function CoachPromotionModal({
  isOpen,
  onClose,
}: CoachPromotionModalProps) {
  const coachApplication = useYunjiStore((s) => s.coachApplication);
  const submitCoachApplication = useYunjiStore((s) => s.submitCoachApplication);
  const showToast = useYunjiStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string | null>(
    coachApplication.transformationPhotoUrl || null
  );
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>(
    coachApplication.specialtyMuscleGroups.length > 0
      ? coachApplication.specialtyMuscleGroups
      : ["核心腹肌", "胸背增肌"]
  );
  const [selectedCategories, setSelectedCategories] = useState<CourseCategory[]>(
    coachApplication.selectedCategories
  );
  const [bodyFatSummary, setBodyFatSummary] = useState(
    coachApplication.bodyFatChangeSummary
  );
  const [story, setStory] = useState(coachApplication.transformationStory);

  if (!isOpen) return null;

  const isUnderReview =
    coachApplication.status === "UNDER_REVIEW" ||
    coachApplication.status === "SUBMITTED" ||
    coachApplication.status === "INTERVIEW_SCHEDULED" ||
    coachApplication.status === "APPROVED";

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleMuscle = (muscle: string) => {
    setSelectedMuscles((prev) =>
      prev.includes(muscle)
        ? prev.filter((m) => m !== muscle)
        : [...prev, muscle]
    );
  };

  const toggleCategory = (cat: CourseCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMuscles.length === 0) {
      showToast("請至少選擇 1 項專長肌群", "orange");
      return;
    }

    submitCoachApplication({
      targetTier: "PRO_BODY_MENTOR",
      selectedCategories:
        selectedCategories.length > 0 ? selectedCategories : ["健身 Fitness"],
      specialtyMuscleGroups: selectedMuscles,
      transformationPhotoUrl: photoUrl || SAMPLE_BODY_RESULT_SVG,
      transformationStory: story.trim() || coachApplication.transformationStory,
      bodyFatChangeSummary:
        bodyFatSummary.trim() || coachApplication.bodyFatChangeSummary,
      certificationSummary: coachApplication.certificationSummary,
    });
    onClose();
  };

  return (
    <div
      className="fixed sm:absolute inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[90%] flex flex-col rounded-t-3xl bg-white border-t border-border-subtle p-5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7] shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-orange-dim text-brand-orange">
              <Rocket className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-extrabold text-text-primary">
                  挑戰成為達人體格教練
                </h3>
                <Badge variant={isUnderReview ? "lime" : "orange"}>
                  {isUnderReview ? "審核中" : "Pro Body Mentor"}
                </Badge>
              </div>
              <p className="text-[11px] text-text-muted mt-0.5">
                通過認證即可開啟 1對1 / 小班分潤授課，最高實得 75% 課費
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉教練申請視窗"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-0.5"
        >
          {/* Application Thresholds Checklist */}
          <div className="rounded-2xl bg-bg-primary/75 border border-border-subtle p-3 space-y-2">
            <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-brand-lime" />
              晉升門檻檢核（已達成 2/3）
            </p>
            <div className="space-y-1.5">
              {coachApplication.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex items-center justify-between text-[11px] rounded-xl bg-white border border-border-subtle px-2.5 py-1.5"
                >
                  <span className="inline-flex items-center gap-1.5 text-text-primary">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        ms.completed || (ms.id === "ms_03" && photoUrl)
                          ? "text-brand-lime"
                          : "text-text-muted"
                      }`}
                    />
                    {ms.label}
                  </span>
                  <span className="text-[10px] text-text-muted shrink-0 ml-2">
                    {ms.id === "ms_03" && photoUrl ? "已附圖" : ms.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Upload Transformation Photo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-text-primary">
                上傳體態成果對比照
              </label>
              <button
                type="button"
                onClick={() => setPhotoUrl(SAMPLE_BODY_RESULT_SVG)}
                className="text-[11px] font-semibold text-brand-lime hover:underline"
              >
                套用範例成果照
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />

            {photoUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-brand-lime/50 bg-bg-primary">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="體態成果照預覽"
                  className="w-full h-36 object-cover"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute top-2 right-2 rounded-lg bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-white"
                >
                  更換照片
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-24 rounded-2xl border-2 border-dashed border-brand-orange/45 bg-brand-orange-dim/20 hover:border-brand-orange flex flex-col items-center justify-center gap-1 text-text-secondary transition-colors"
              >
                <ImagePlus className="h-5 w-5 text-brand-orange" />
                <span className="text-xs font-semibold text-text-primary">
                  點擊上傳 Before / After 體態成果照
                </span>
                <span className="text-[10px] text-text-muted">
                  僅供教研審核團隊檢視，或點右上角套用範例圖
                </span>
              </button>
            )}
          </div>

          {/* Specialty Muscle Groups */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-text-primary">
              選擇你的專長肌群與強項（可複選）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_GROUPS.map((muscle) => {
                const active = selectedMuscles.includes(muscle);
                return (
                  <button
                    key={muscle}
                    type="button"
                    onClick={() => toggleMuscle(muscle)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                      active
                        ? "bg-brand-lime text-text-inverse border-brand-lime shadow-glow-lime"
                        : "bg-bg-primary/60 text-text-secondary border-border-subtle"
                    }`}
                  >
                    #{muscle}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Teaching Categories */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-text-primary">
              預計開設課程分類
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COURSE_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-all ${
                      active
                        ? "bg-brand-orange-dim text-brand-orange border-brand-orange/50"
                        : "bg-bg-primary/60 text-text-muted border-border-subtle"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body Fat & Story */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-text-primary">
              體態變化摘要與實戰心得
            </label>
            <input
              type="text"
              value={bodyFatSummary}
              onChange={(e) => setBodyFatSummary(e.target.value)}
              placeholder="例如：90 天體脂 22% → 15%，減重 6kg"
              className="w-full h-9 rounded-xl bg-bg-primary border border-border-subtle px-3 text-xs text-text-primary focus:outline-none focus:border-brand-lime/60"
            />
            <textarea
              rows={2}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="分享你的蛻變歷程與最想幫助哪一類型的學員..."
              className="w-full rounded-xl bg-bg-primary border border-border-subtle p-2.5 text-xs text-text-primary focus:outline-none focus:border-brand-lime/60 resize-none"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            variant={isUnderReview ? "secondary" : "accent"}
            fullWidth
            disabled={isUnderReview}
          >
            <Award className="h-4 w-4" />
            {isUnderReview
              ? "已提交申請（個人中心顯示審核中）"
              : "提交達人體格教練審核"}
          </Button>
        </form>
      </div>
    </div>
  );
}
