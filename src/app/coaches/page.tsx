"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronUp,
  Coins,
  Flame,
  LocateFixed,
  MapPin,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { evaluateProximityArea } from "@/lib/geo";
import { getCoachCoverImage } from "@/lib/coachVisuals";
import { Button, Card } from "@/components/ui";
import { TaiwanRegionSelector } from "@/components/ui/TaiwanRegionSelector";
import { CoachDetailDrawer } from "@/components/coaches/CoachDetailDrawer";
import type { CoachProfile, CoachTier, CourseCategory } from "@/types/yunji";

type TierFilter = "ALL" | CoachTier;
type CategoryFilter = "ALL" | CourseCategory;
type SpotlightFilter = "ALL" | "HOT" | "STAR" | "NEARBY" | "REAL";

function CoachesContent() {
  const searchParams = useSearchParams();
  const user = useYunjiStore((s) => s.user);
  const coaches = useYunjiStore((s) => s.coaches);
  const savedCoachIds = useYunjiStore((s) => s.savedCoachIds);
  const isDetectingGps = useYunjiStore((s) => s.isDetectingGps);
  const toggleSaveCoach = useYunjiStore((s) => s.toggleSaveCoach);
  const setUserDistrict = useYunjiStore((s) => s.setUserDistrict);
  const detectUserDistrictByGps = useYunjiStore(
    (s) => s.detectUserDistrictByGps
  );

  const [query, setQuery] = useState("");
  const [spotlightFilter, setSpotlightFilter] =
    useState<SpotlightFilter>("ALL");
  const [tierFilter, setTierFilter] = useState<TierFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [isRegionOpen, setIsRegionOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(true);
  const [selectedCoach, setSelectedCoach] = useState<CoachProfile | null>(null);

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
    return coaches.map((coach) => ({
      coach,
      proximity: evaluateProximityArea(user.districtId, coach.districtId, 10),
    }));
  }, [coaches, user.districtId]);

  const counts = useMemo(() => {
    const online = coaches.filter((c) => c.isOnlineNow).length;
    const hot = coaches.filter((c) => c.isHotCoach).length;
    const star = coaches.filter((c) => c.isStarCoach).length;
    const nearby = coachesWithProximity.filter(
      (item) => item.proximity.isNearby
    ).length;
    const real = coaches.filter((c) => c.isRealRegistered).length;
    return { online, hot, star, nearby, real };
  }, [coaches, coachesWithProximity]);

  const activeFilterCount =
    (spotlightFilter !== "ALL" ? 1 : 0) +
    (tierFilter !== "ALL" ? 1 : 0) +
    (categoryFilter !== "ALL" ? 1 : 0) +
    (onlineOnly ? 1 : 0);

  const filteredCoaches = useMemo(() => {
    return coachesWithProximity
      .filter(({ coach, proximity }) => {
        if (spotlightFilter === "HOT" && !coach.isHotCoach) return false;
        if (spotlightFilter === "STAR" && !coach.isStarCoach) return false;
        if (spotlightFilter === "NEARBY" && !proximity.isNearby) return false;
        if (spotlightFilter === "REAL" && !coach.isRealRegistered) return false;

        const matchTier = tierFilter === "ALL" || coach.tier === tierFilter;
        const matchCat =
          categoryFilter === "ALL" || coach.categories.includes(categoryFilter);
        const matchOnline = !onlineOnly || coach.isOnlineNow;
        const q = query.trim().toLowerCase();
        const matchQuery =
          !q ||
          coach.name.toLowerCase().includes(q) ||
          coach.englishName.toLowerCase().includes(q) ||
          coach.districtLabel.toLowerCase().includes(q) ||
          coach.credentials.some((c) => c.toLowerCase().includes(q)) ||
          coach.specialties.some((s) => s.toLowerCase().includes(q)) ||
          coach.categories.some((c) => c.toLowerCase().includes(q));
        return matchTier && matchCat && matchOnline && matchQuery;
      })
      .sort((a, b) => {
        if (a.coach.isRealRegistered !== b.coach.isRealRegistered) {
          return a.coach.isRealRegistered ? -1 : 1;
        }
        if (spotlightFilter === "NEARBY") {
          if (a.proximity.isSameDistrict !== b.proximity.isSameDistrict) {
            return a.proximity.isSameDistrict ? -1 : 1;
          }
        }
        return b.coach.rating - a.coach.rating;
      });
  }, [
    coachesWithProximity,
    spotlightFilter,
    tierFilter,
    categoryFilter,
    onlineOnly,
    query,
  ]);

  const resetAllFilters = () => {
    setSpotlightFilter("ALL");
    setTierFilter("ALL");
    setCategoryFilter("ALL");
    setOnlineOnly(false);
    setQuery("");
  };

  return (
    <div className="space-y-4">
      {/* 1. Compact Header + Location Pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-[#111111]">
            找教練
          </h1>
          <p className="text-[11px] text-text-muted">
            點擊照片卡片查看執照與預約 1對1／團課
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsRegionOpen((prev) => !prev)}
          aria-expanded={isRegionOpen}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] border border-border-subtle px-3 py-1.5 text-xs font-bold text-[#111111] hover:border-[#FF5500] transition-colors shrink-0"
        >
          <MapPin className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
          <span className="max-w-[116px] truncate">{user.districtLabel}</span>
          {isRegionOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-text-muted" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-text-muted" />
          )}
        </button>
      </div>

      {/* Collapsible Privacy-Safe Taiwan 22-City / 368-District Panel */}
      {isRegionOpen && (
        <Card variant="elevated" padding="sm" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#111111]">
                設定所在縣市與區域（找附近教練用）
              </p>
              <p className="text-[10px] text-text-muted">
                全台灣 22 縣市・368 鄉鎮市區，僅配對區域絕不公開精準位置
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              isLoading={isDetectingGps}
              onClick={detectUserDistrictByGps}
              className="h-7 px-2.5 text-[11px] shrink-0"
            >
              <LocateFixed className="h-3 w-3 text-[#FF5500]" />
              GPS 定位
            </Button>
          </div>

          <TaiwanRegionSelector
            idPrefix="coaches-region"
            size="sm"
            value={user.districtId}
            onChange={setUserDistrict}
            cityAriaLabel="選擇探索縣市"
            districtAriaLabel="選擇探索鄉鎮市區"
          />

          <div className="flex items-center justify-between text-[10px] text-text-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#FF5500]" />
              隱私安全：僅顯示同區域／鄰近區域標籤
            </span>
            <button
              type="button"
              onClick={() => setIsRegionOpen(false)}
              className="font-bold text-[#111111] hover:underline"
            >
              完成收合
            </button>
          </div>
        </Card>
      )}

      {/* 2. Search Bar + Collapsible Labeled Dropdown Filter Box */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋教練姓名、區域或專長…"
              className="w-full h-10 rounded-2xl bg-[#F5F6F8] border border-border-subtle pl-9 pr-3 text-xs text-[#111111] placeholder:text-text-muted focus:outline-none focus:bg-white focus:border-[#FF5500] transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            aria-expanded={isFilterOpen}
            className={`inline-flex items-center gap-1.5 h-10 rounded-2xl px-3 text-xs font-bold border transition-colors shrink-0 ${
              isFilterOpen || activeFilterCount > 0
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-[#F5F6F8] text-[#111111] border-border-subtle"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF5500]" />
            <span>篩選{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
          </button>
        </div>

        {/* Clean 2x2 Labeled Dropdowns — Every box clearly says what it filters */}
        {isFilterOpen && (
          <Card variant="elevated" padding="sm" className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="filter-spotlight"
                  className="text-[10px] font-bold text-text-muted pl-0.5 block"
                >
                  精選推薦
                </label>
                <select
                  id="filter-spotlight"
                  value={spotlightFilter}
                  onChange={(e) =>
                    setSpotlightFilter(e.target.value as SpotlightFilter)
                  }
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
                >
                  <option value="ALL">全部教練 ({coaches.length})</option>
                  <option value="HOT">熱門教練 ({counts.hot})</option>
                  <option value="STAR">明星教練 ({counts.star})</option>
                  <option value="NEARBY">附近區域 ({counts.nearby})</option>
                  {counts.real > 0 && (
                    <option value="REAL">真人進駐 ({counts.real})</option>
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="filter-tier"
                  className="text-[10px] font-bold text-text-muted pl-0.5 block"
                >
                  教練層級
                </label>
                <select
                  id="filter-tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as TierFilter)}
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
                >
                  <option value="ALL">全部層級</option>
                  <option value="ELITE_COACH">專業教練 Elite</option>
                  <option value="PRO_BODY_MENTOR">達人體格 Pro Body</option>
                  <option value="REHAB_SPECIALIST">復健治療師 Rehab</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="filter-category"
                  className="text-[10px] font-bold text-text-muted pl-0.5 block"
                >
                  運動項目
                </label>
                <select
                  id="filter-category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CategoryFilter)
                  }
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
                >
                  <option value="ALL">全部運動分類</option>
                  {COURSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="filter-online"
                  className="text-[10px] font-bold text-text-muted pl-0.5 block"
                >
                  連線狀態
                </label>
                <select
                  id="filter-online"
                  value={onlineOnly ? "ONLINE" : "ALL"}
                  onChange={(e) => setOnlineOnly(e.target.value === "ONLINE")}
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
                >
                  <option value="ALL">不限在線狀態</option>
                  <option value="ONLINE">
                    僅看即時在線 ({counts.online})
                  </option>
                </select>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Results Count + Quick Reset */}
      <div className="flex items-center justify-between text-[11px] text-text-muted px-0.5">
        <span>
          找到 <strong className="text-[#111111]">{filteredCoaches.length}</strong>{" "}
          位符合條件教練
        </span>
        {(activeFilterCount > 0 || query) && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-[#FF5500] font-bold hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            清除條件
          </button>
        )}
      </div>

      {/* 3. Big Editorial Photo Coach Cards */}
      <div className="space-y-4">
        {filteredCoaches.map(({ coach, proximity }) => {
          const isSaved = savedCoachIds.includes(coach.id);
          const cover = getCoachCoverImage(coach);

          // Show at most 1 signature spotlight tag to keep photo super clean
          const spotlightTag = coach.isRealRegistered
            ? { label: "真人進駐", icon: Sparkles, bg: "bg-[#FF5500] text-white" }
            : coach.isStarCoach
              ? { label: "明星教練", icon: Star, bg: "bg-[#111111]/90 text-white" }
              : coach.isHotCoach
                ? { label: "熱門推薦", icon: Flame, bg: "bg-[#FF5500] text-white" }
                : null;
          const SpotlightIcon = spotlightTag?.icon;

          return (
            <Card
              key={coach.id}
              interactive
              padding="none"
              onClick={() => setSelectedCoach(coach)}
              className="overflow-hidden"
            >
              {/* Big 16:9 Studio Cover Photo with Crisp Text Scrim */}
              <div className="relative h-48 w-full overflow-hidden bg-[#181E2C]">
                <Image
                  src={cover.src}
                  alt={cover.alt}
                  fill
                  sizes="(max-width: 480px) 100vw, 420px"
                  className="object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10"
                />

                {/* Top-Left: Spotlight + Live Dot */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  {spotlightTag && SpotlightIcon && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm backdrop-blur-md ${spotlightTag.bg}`}
                    >
                      <SpotlightIcon className="h-3 w-3" />
                      {spotlightTag.label}
                    </span>
                  )}
                  {coach.isOnlineNow && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                      <Radio className="h-2.5 w-2.5 animate-pulse" />
                      即時在線
                    </span>
                  )}
                </div>

                {/* Top-Right: Frosted Bookmark */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveCoach(coach.id);
                  }}
                  aria-label={isSaved ? "取消收藏教練" : "收藏教練"}
                  className={`absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md border transition-colors ${
                    isSaved
                      ? "bg-[#FF5500] border-[#FF5500] text-white"
                      : "bg-black/45 border-white/20 text-white hover:bg-black/65"
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`}
                  />
                </button>

                {/* Bottom Overlay on Photo: Identity + Price */}
                <div className="absolute bottom-3 inset-x-3.5 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-lg font-extrabold tracking-tight text-white leading-none">
                        {coach.name}
                      </h3>
                      <BadgeCheck className="h-4 w-4 text-[#FF5500] shrink-0" />
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 backdrop-blur-md px-1.5 py-0.5 font-display text-[11px] font-bold text-white">
                        <Star className="h-2.5 w-2.5 text-[#FF5500] fill-current" />
                        {coach.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-white/85 font-medium mt-1 truncate">
                      {coach.tierLabel} ・ {cover.categoryLabel}
                    </p>
                  </div>

                  <div className="shrink-0 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 px-2.5 py-1.5 text-right">
                    <span className="inline-flex items-center gap-1 font-display text-xs font-extrabold text-white">
                      <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
                      {coach.hourlyTokens}
                    </span>
                    <span className="block text-[9px] text-white/70 leading-none mt-0.5">
                      幣 / 堂
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean Compact Bottom Info Area (2 lines only — zero clutter) */}
              <div className="p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-[#111111] line-clamp-1">
                  {coach.highlightAchievement || coach.title}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle">
                  <div className="space-y-0.5 text-[11px] text-text-muted min-w-0">
                    <div className="flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 text-[#FF5500] shrink-0" />
                      <span
                        className={`truncate ${
                          proximity.isNearby ? "font-bold text-[#111111]" : ""
                        }`}
                      >
                        {proximity.proximityLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-text-muted">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>最快：{coach.nextAvailableSlot}</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="accent"
                    className="shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCoach(coach);
                    }}
                  >
                    查看與預約
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}

        {filteredCoaches.length === 0 && (
          <Card className="text-center py-8 space-y-2">
            <p className="text-sm font-bold text-[#111111]">
              目前篩選條件下沒有符合的教練
            </p>
            <p className="text-xs text-text-muted">
              可切換其他縣市區域或重設篩選條件檢視所有認證教練
            </p>
            <Button size="sm" variant="outline" onClick={resetAllFilters}>
              重設篩選條件
            </Button>
          </Card>
        )}
      </div>

      {/* Coach Detail & Booking Drawer */}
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
        <div className="py-12 text-center text-xs text-text-muted">
          正在載入認證教練名單…
        </div>
      }
    >
      <CoachesContent />
    </Suspense>
  );
}
