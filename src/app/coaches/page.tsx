"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LocateFixed, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { evaluateProximityArea } from "@/lib/geo";
import { getCoachCoverImage } from "@/lib/coachVisuals";
import { TaiwanRegionSelector } from "@/components/ui/TaiwanRegionSelector";
import { CoachDetailDrawer } from "@/components/coaches/CoachDetailDrawer";
import type {
  CoachProfile,
  CoachTier,
  CourseCategory,
  OmoMode,
} from "@/types/yunji";

type TierFilter = "ALL" | CoachTier;
type OmoFilter = "ALL" | OmoMode | "NEARBY" | "REAL";
type CategoryFilter = "ALL" | CourseCategory;

const TIER_TABS: { id: TierFilter; label: string }[] = [
  { id: "ALL", label: "全部" },
  { id: "ELITE_COACH", label: "專業教練" },
  { id: "PRO_BODY_MENTOR", label: "達人體格" },
  { id: "REHAB_SPECIALIST", label: "復健治療師" },
];

const OMO_PILLS: { id: OmoFilter; label: string }[] = [
  { id: "ALL", label: "全部模式" },
  { id: "OFFLINE", label: "實體場館" },
  { id: "ONLINE", label: "線上視訊" },
  { id: "HYBRID", label: "OMO 混合" },
  { id: "NEARBY", label: "附近 10km" },
  { id: "REAL", label: "真人進駐" },
];

function omoLabel(mode: OmoMode): string {
  if (mode === "HYBRID") return "OMO 混合";
  if (mode === "ONLINE") return "線上視訊";
  return "實體場館";
}

function CoachesContent() {
  const searchParams = useSearchParams();
  const user = useYunjiStore((s) => s.user);
  const coaches = useYunjiStore((s) => s.coaches);
  const isDetectingGps = useYunjiStore((s) => s.isDetectingGps);
  const setUserDistrict = useYunjiStore((s) => s.setUserDistrict);
  const detectUserDistrictByGps = useYunjiStore(
    (s) => s.detectUserDistrictByGps
  );

  const [tierFilter, setTierFilter] = useState<TierFilter>("ALL");
  const [omoFilter, setOmoFilter] = useState<OmoFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [query, setQuery] = useState("");
  const [showAreaSheet, setShowAreaSheet] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState<CoachProfile | null>(null);

  const isVip = user.subscription.status === "ACTIVE";

  useEffect(() => {
    const catParam = searchParams.get("category");
    if (catParam && COURSE_CATEGORIES.includes(catParam as CourseCategory)) {
      setCategoryFilter(catParam as CourseCategory);
    }
    const coachIdParam = searchParams.get("coachId");
    if (coachIdParam) {
      const found = coaches.find((c) => c.id === coachIdParam);
      if (found) setSelectedCoach(found);
    }
  }, [searchParams, coaches]);

  const coachesWithProximity = useMemo(() => {
    return coaches
      .filter((c) => c.isPublished !== false)
      .map((coach) => ({
        coach,
        proximity: evaluateProximityArea(user.districtId, coach.districtId, 10),
      }));
  }, [coaches, user.districtId]);

  const filteredCoaches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coachesWithProximity
      .filter(({ coach, proximity }) => {
        if (tierFilter !== "ALL" && coach.tier !== tierFilter) return false;
        if (omoFilter === "NEARBY" && !proximity.isNearby) return false;
        if (omoFilter === "REAL" && !coach.isRealRegistered) return false;
        if (
          (omoFilter === "OFFLINE" ||
            omoFilter === "ONLINE" ||
            omoFilter === "HYBRID") &&
          coach.mode !== omoFilter
        ) {
          return false;
        }
        if (
          categoryFilter !== "ALL" &&
          !coach.categories.includes(categoryFilter)
        ) {
          return false;
        }
        if (!q) return true;
        return (
          coach.name.toLowerCase().includes(q) ||
          coach.englishName.toLowerCase().includes(q) ||
          coach.title.toLowerCase().includes(q) ||
          coach.districtLabel.toLowerCase().includes(q) ||
          coach.specialties.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.coach.isRealRegistered !== b.coach.isRealRegistered) {
          return a.coach.isRealRegistered ? -1 : 1;
        }
        if (a.proximity.isNearby !== b.proximity.isNearby) {
          return a.proximity.isNearby ? -1 : 1;
        }
        return b.coach.rating - a.coach.rating;
      });
  }, [coachesWithProximity, tierFilter, omoFilter, categoryFilter, query]);

  return (
    <div className="space-y-4 pb-4">
      {/* Header + Compact Region/Filter Button (Exact Template Cleanliness) */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
            三層級認證教練
          </h1>
          <p className="text-xs text-[#6E6E73] mt-0.5">
            點卡片查看完整資歷、OMO 規則與預約
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAreaSheet(true)}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F6F6F7] px-3 py-1.5 text-xs font-bold text-[#111111]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF5500]" />
          <span>篩選</span>
        </button>
      </div>

      {/* NTC Clean Underlined Tier Tabs (Exact Template) */}
      <div className="flex gap-4 overflow-x-auto no-scrollbar border-b border-border-subtle">
        {TIER_TABS.map((t) => {
          const active = tierFilter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTierFilter(t.id)}
              className={`shrink-0 pb-2 text-xs font-bold border-b-2 transition-colors ${
                active
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6E6E73] hover:text-[#111111]"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Single Clean OMO & Proximity Filter Strip (Exact Template) */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {OMO_PILLS.map((o) => {
          const active = omoFilter === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setOmoFilter(o.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F6F7] text-[#111111]"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {/* Active GPS Area Chip (Subtle 1-line indicator when filtering nearby/search) */}
      {(categoryFilter !== "ALL" || query.trim() || omoFilter === "NEARBY") && (
        <div className="flex items-center justify-between text-xs text-[#6E6E73] px-1">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#FF5500]" />
            目前地區：{user.districtLabel}
            {categoryFilter !== "ALL" ? ` • ${categoryFilter}` : ""}
          </span>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("ALL");
              setQuery("");
              setOmoFilter("ALL");
            }}
            className="font-bold text-[#FF5500]"
          >
            重設
          </button>
        </div>
      )}

      {/* Clean Borderless Coach Cards (Exact Template Match) */}
      {filteredCoaches.length === 0 ? (
        <div className="rounded-3xl bg-[#F6F6F7] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#111111]">
            目前篩選條件下尚無教練
          </p>
          <p className="text-xs text-[#6E6E73]">
            試著切換其他模式或地區條件查看所有認證教練
          </p>
          <button
            type="button"
            onClick={() => {
              setTierFilter("ALL");
              setOmoFilter("ALL");
              setCategoryFilter("ALL");
              setQuery("");
            }}
            className="mt-2 px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-bold"
          >
            顯示全部教練
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCoaches.map(({ coach, proximity }) => {
            const displayPrice = isVip
              ? Math.round(coach.hourlyTokens * 0.85)
              : coach.hourlyTokens;
            const cover = getCoachCoverImage(coach);

            return (
              <button
                key={coach.id}
                type="button"
                onClick={() => setSelectedCoach(coach)}
                className="keep-dark-card group relative w-full h-44 rounded-3xl overflow-hidden text-left active:scale-[0.99] transition-transform"
              >
                {/* Full-bleed Coach Portrait seamlessly merged into the card */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cover.src}
                  alt={cover.alt}
                  style={{ objectPosition: cover.objectPosition }}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Smooth Editorial Gradient Scrim */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(15,15,18,0.22) 0%, rgba(15,15,18,0.42) 45%, rgba(15,15,18,0.92) 100%)",
                  }}
                />

                {/* Card Content Overlaid Cleanly */}
                <div className="relative z-10 h-full p-4 flex flex-col justify-between text-white">
                  {/* Top Row: Tier + Online + OMO */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FF5500] text-white">
                        {coach.tierLabel}
                      </span>
                      {coach.isRealRegistered && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#111111]">
                          真人進駐
                        </span>
                      )}
                      {coach.isOnlineNow && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/45 backdrop-blur-xs text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          在線
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/40 backdrop-blur-xs text-white/95">
                      {omoLabel(coach.mode)}
                    </span>
                  </div>

                  {/* Bottom Info fused cleanly with photo */}
                  <div className="space-y-2">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <h2 className="text-lg font-bold text-white tracking-tight">
                          {coach.name}
                        </h2>
                        <span className="text-xs font-semibold text-white/75">
                          {coach.englishName}
                        </span>
                      </div>
                      <p className="text-xs text-white/80 truncate mt-0.5">
                        {coach.title}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/15">
                      <span className="text-white/80 truncate">
                        {proximity.isNearby
                          ? proximity.proximityLabel
                          : coach.districtLabel}{" "}
                        • ★ {coach.rating.toFixed(1)} •{" "}
                        <strong className="text-white tabular-nums">
                          {displayPrice} 幣
                        </strong>
                        {isVip && (
                          <span className="ml-1 text-[#F5C563] font-bold">
                            VIP 85折
                          </span>
                        )}
                      </span>
                      <span className="font-bold text-[#FF5500] shrink-0">
                        詳情 →
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible Region / Search / Category Filter Sheet */}
      {showAreaSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAreaSheet(false)}
        >
          <div
            className="w-full sm:max-w-[396px] rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 max-h-[85dvh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111111]">
                地區定位與分類篩選
              </h3>
              <button
                type="button"
                onClick={() => setShowAreaSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F6F7] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search */}
            <div className="flex items-center gap-2 rounded-2xl bg-[#F6F6F7] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-[#6E6E73]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋教練姓名、專長或行政區..."
                className="w-full bg-transparent text-xs text-[#111111] focus:outline-none"
              />
            </div>

            {/* GPS Privacy Area */}
            <div className="rounded-2xl bg-[#F6F6F7] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#111111]">
                    隱私 GPS 行政區配對
                  </p>
                  <p className="text-[11px] text-[#6E6E73]">
                    僅配對約 10 公里內區域，不公開精準座標
                  </p>
                </div>
                <button
                  type="button"
                  onClick={detectUserDistrictByGps}
                  disabled={isDetectingGps}
                  className="inline-flex items-center gap-1 rounded-full bg-[#111111] text-white px-3 py-1.5 text-xs font-bold shrink-0"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[#FF5500]" />
                  {isDetectingGps ? "定位中" : "自動定位"}
                </button>
              </div>
              <TaiwanRegionSelector
                value={user.districtId}
                onChange={setUserDistrict}
              />
            </div>

            {/* 6 Course Categories */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#111111]">六大運動分類</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("ALL")}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                    categoryFilter === "ALL"
                      ? "bg-[#111111] text-white"
                      : "bg-[#F6F6F7] text-[#111111]"
                  }`}
                >
                  全部
                </button>
                {COURSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                      categoryFilter === cat
                        ? "bg-[#111111] text-white"
                        : "bg-[#F6F6F7] text-[#111111]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAreaSheet(false)}
              className="w-full py-3 rounded-full bg-[#111111] text-white text-xs font-bold"
            >
              套用篩選（{filteredCoaches.length} 位教練）
            </button>
          </div>
        </div>
      )}

      {/* Existing Full Coach Detail & Booking Drawer */}
      <CoachDetailDrawer
        coach={selectedCoach}
        onClose={() => setSelectedCoach(null)}
      />
    </div>
  );
}

export default function CoachesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[#6E6E73]">
          載入認證教練名單中...
        </div>
      }
    >
      <CoachesContent />
    </Suspense>
  );
}
