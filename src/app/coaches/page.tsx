"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Award,
  BadgeCheck,
  Bookmark,
  Calendar,
  Coins,
  Flame,
  LocateFixed,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
  Star,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import {
  TAIWAN_DISTRICTS,
  evaluateProximityArea,
} from "@/lib/geo";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { CoachDetailDrawer } from "@/components/coaches/CoachDetailDrawer";
import type { CoachProfile, CoachTier, CourseCategory } from "@/types/yunji";

type TierFilter = "ALL" | CoachTier;
type CategoryFilter = "ALL" | CourseCategory;
type SpotlightFilter = "ALL" | "HOT" | "STAR" | "NEARBY" | "REAL";

const TIER_TABS: { id: TierFilter; label: string; shortEn: string }[] = [
  { id: "ALL", label: "全部", shortEn: "All" },
  { id: "ELITE_COACH", label: "專業教練", shortEn: "Elite" },
  { id: "PRO_BODY_MENTOR", label: "達人體格", shortEn: "Pro Body" },
  { id: "REHAB_SPECIALIST", label: "復健治療師", shortEn: "Rehab" },
];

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
        // Real newly registered coaches & same-district nearby coaches surface cleanly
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

  return (
    <div className="space-y-4">
      <SectionHeader
        title="探索認證教練"
        subtitle="熱門、明星、附近區域與真人進駐教練一鍵篩選"
        className="mb-1"
      />

      {/* Privacy-Safe GPS District Bar */}
      <Card variant="elevated" padding="sm" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="h-4 w-4 text-[#FF5500] shrink-0" />
            <span className="text-xs font-bold text-[#111111] truncate">
              目前區域：{user.districtLabel}
            </span>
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

        <div className="flex items-center justify-between gap-2">
          <select
            value={user.districtId}
            onChange={(e) => setUserDistrict(e.target.value)}
            aria-label="手動選擇所在行政區"
            className="flex-1 h-8 rounded-xl bg-white border border-border-subtle px-2.5 text-[11px] font-semibold text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            {TAIWAN_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                切換區域：{d.label}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1 text-[10px] text-text-muted shrink-0">
            <ShieldCheck className="h-3 w-3 text-[#111111]" />
            不公開精準定位
          </span>
        </div>
      </Card>

      {/* Featured Spotlight Tabs: 全部 / 熱門 / 明星 / 附近區域 / 真人進駐 */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { id: "ALL" as const, label: `全部 (${coaches.length})`, icon: null },
          { id: "HOT" as const, label: `熱門教練 (${counts.hot})`, icon: Flame },
          {
            id: "STAR" as const,
            label: `明星教練 (${counts.star})`,
            icon: Star,
          },
          {
            id: "NEARBY" as const,
            label: `附近區域 (${counts.nearby})`,
            icon: MapPin,
          },
          ...(counts.real > 0
            ? [
                {
                  id: "REAL" as const,
                  label: `真人進駐 (${counts.real})`,
                  icon: Sparkles,
                },
              ]
            : []),
        ].map((item) => {
          const active = spotlightFilter === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSpotlightFilter(item.id)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold border transition-all ${
                active
                  ? item.id === "HOT" || item.id === "NEARBY"
                    ? "bg-[#FF5500] text-white border-[#FF5500]"
                    : "bg-[#111111] text-white border-[#111111]"
                  : "bg-white text-text-secondary border-border-subtle hover:border-[#111111]/40"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋教練姓名、行政區（如淡水區）、認證或專長..."
          className="w-full h-10 rounded-2xl bg-[#F5F6F8] border border-border-subtle pl-10 pr-4 text-xs text-[#111111] placeholder:text-text-muted focus:outline-none focus:bg-white focus:border-[#111111] transition-colors"
        />
      </div>

      {/* 3-Tier Switcher Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1">
        {TIER_TABS.map((tab) => {
          const active = tierFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTierFilter(tab.id)}
              className={`rounded-xl py-1.5 px-1 text-center transition-all ${
                active
                  ? "bg-[#111111] text-white shadow-xs"
                  : "text-text-secondary hover:text-[#111111]"
              }`}
            >
              <span className="block text-[11px] font-bold leading-tight">
                {tab.label}
              </span>
              <span
                className={`block font-display text-[9px] mt-0.5 ${
                  active ? "text-white/75" : "text-text-muted"
                }`}
              >
                {tab.shortEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* "僅看目前可即時連線" Toggle Switch */}
      <div className="flex items-center justify-between rounded-2xl bg-[#F5F6F8] border border-border-subtle px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs font-semibold text-[#111111]">
            僅看目前可即時連線
          </span>
          <span className="text-[11px] text-text-muted">
            ({counts.online} 位在線)
          </span>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={onlineOnly}
          aria-label="僅看目前可即時連線"
          onClick={() => setOnlineOnly((prev) => !prev)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            onlineOnly ? "bg-[#111111]" : "bg-[#D4D4D8]"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              onlineOnly ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* 6 Course Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setCategoryFilter("ALL")}
          className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
            categoryFilter === "ALL"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white text-text-muted border-border-subtle"
          }`}
        >
          全部分類
        </button>
        {COURSE_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                active
                  ? "bg-[#FFF1EB] text-[#FF5500] border-[#FF5500]/35"
                  : "bg-white text-text-muted border-border-subtle hover:text-[#111111]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-[11px] text-text-muted px-0.5">
        <span>共 {filteredCoaches.length} 位符合條件教練</span>
        {(spotlightFilter !== "ALL" ||
          tierFilter !== "ALL" ||
          categoryFilter !== "ALL" ||
          onlineOnly ||
          query) && (
          <button
            type="button"
            onClick={() => {
              setSpotlightFilter("ALL");
              setTierFilter("ALL");
              setCategoryFilter("ALL");
              setOnlineOnly(false);
              setQuery("");
            }}
            className="text-[#FF5500] font-semibold hover:underline"
          >
            重設篩選
          </button>
        )}
      </div>

      {/* Coach Cards */}
      <div className="space-y-3">
        {filteredCoaches.map(({ coach, proximity }) => {
          const isSaved = savedCoachIds.includes(coach.id);

          return (
            <Card
              key={coach.id}
              interactive
              onClick={() => setSelectedCoach(coach)}
              className="space-y-3"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${coach.avatarGradient} font-display text-sm font-extrabold text-white`}
                    >
                      {coach.avatarInitials}
                    </div>
                    {coach.isOnlineNow && (
                      <span
                        title="目前可即時連線"
                        className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-[15px] font-bold text-[#111111]">
                        {coach.name}
                      </h3>
                      <span className="font-display text-xs text-text-muted">
                        {coach.englishName}
                      </span>
                      <BadgeCheck className="h-4 w-4 text-[#FF5500] shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {coach.isRealRegistered && (
                        <Badge variant="orange">真人進駐</Badge>
                      )}
                      {coach.isStarCoach && <Badge variant="lime">明星</Badge>}
                      {coach.isHotCoach && !coach.isRealRegistered && (
                        <Badge variant="orange">熱門</Badge>
                      )}
                      <Badge variant="default">{coach.tierLabel}</Badge>
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-[#111111] font-display font-bold">
                        <Star className="h-3 w-3 text-[#FF5500] fill-current" />
                        {coach.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveCoach(coach.id);
                  }}
                  aria-label={isSaved ? "取消收藏教練" : "收藏教練"}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isSaved
                      ? "bg-[#111111] border-[#111111] text-white"
                      : "bg-[#F5F6F8] border-border-subtle text-text-muted hover:text-[#111111]"
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                  />
                </button>
              </div>

              {/* Proximity & Credential Highlight */}
              <div className="rounded-xl bg-[#F5F6F8] px-3 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111] truncate">
                    {coach.tier === "REHAB_SPECIALIST" ? (
                      <ShieldPlus className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                    ) : (
                      <Award className="h-3.5 w-3.5 text-[#111111] shrink-0" />
                    )}
                    <span className="truncate">
                      {coach.rehabLicenseCode
                        ? `執照：${coach.rehabLicenseCode}`
                        : coach.promotionBadge || coach.title}
                    </span>
                  </span>
                  {proximity.isNearby && (
                    <Badge variant="orange" className="shrink-0">
                      {proximity.isSameDistrict ? "同區域" : "附近區域"}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-text-secondary line-clamp-2">
                  {coach.highlightAchievement}
                </p>
              </div>

              {/* Categories & Live status */}
              <div className="flex flex-wrap gap-1.5">
                {coach.categories.map((cat) => (
                  <Badge key={cat} variant="outline">
                    {cat}
                  </Badge>
                ))}
                {coach.isOnlineNow && (
                  <Badge variant="success" dot>
                    <Radio className="h-2.5 w-2.5" />
                    可即時連線
                  </Badge>
                )}
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                <div className="space-y-1 text-[11px] text-text-muted min-w-0">
                  <div className="flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 text-[#FF5500] shrink-0" />
                    <span className="truncate">{proximity.proximityLabel}</span>
                  </div>
                  <div className="flex items-center gap-1 text-text-secondary">
                    <Calendar className="h-3 w-3 text-[#111111] shrink-0" />
                    <span>最快：{coach.nextAvailableSlot}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="inline-flex items-center gap-1 font-display text-xs font-extrabold text-[#111111]">
                    <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
                    {coach.hourlyTokens} 幣 / 堂
                  </span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCoach(coach);
                    }}
                  >
                    詳情與預約
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}

        {filteredCoaches.length === 0 && (
          <Card className="text-center py-8 space-y-2">
            <p className="text-sm font-bold text-[#111111]">
              此篩選條件下目前沒有教練
            </p>
            <p className="text-xs text-text-muted">
              可以切換其他行政區（例如新北市淡水區／台北市信義區）或點下方重設篩選
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSpotlightFilter("ALL");
                setTierFilter("ALL");
                setCategoryFilter("ALL");
                setOnlineOnly(false);
                setQuery("");
              }}
            >
              顯示全部教練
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
          正在載入教練生態圈...
        </div>
      }
    >
      <CoachesContent />
    </Suspense>
  );
}
