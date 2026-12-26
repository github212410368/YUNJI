"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  LocateFixed,
  Lock,
  MapPin,
  MessageSquareText,
  Radar,
  Send,
  ShieldCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { isAdminEmail } from "@/lib/admin";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { evaluateProximityArea } from "@/lib/geo";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { TaiwanRegionSelector } from "@/components/ui/TaiwanRegionSelector";
import type {
  ClientBookingStatus,
  CoachTier,
  CourseCategory,
} from "@/types/yunji";

type CoachViewTab = "SCHEDULE" | "NEARBY_LEARNERS";
type ScheduleFilter = "ALL" | "TODAY" | "PENDING" | "CONFIRMED" | "COMPLETED";

const STATUS_META: Record<
  ClientBookingStatus,
  { label: string; variant: "lime" | "orange" | "success" | "danger" }
> = {
  CONFIRMED: { label: "已確認排程", variant: "lime" },
  PENDING: { label: "待教練確認", variant: "orange" },
  COMPLETED: { label: "已完課", variant: "success" },
  CANCELLED: { label: "已取消", variant: "danger" },
};

export default function CoachSchedulePage() {
  const user = useYunjiStore((s) => s.user);
  const coachApplication = useYunjiStore((s) => s.coachApplication);
  const submitCoachApplication = useYunjiStore((s) => s.submitCoachApplication);
  const setAppRoleMode = useYunjiStore((s) => s.setAppRoleMode);
  const schedules = useYunjiStore((s) => s.coachClientSchedules);
  const nearbyLearners = useYunjiStore((s) => s.nearbyLearners);
  const isDetectingGps = useYunjiStore((s) => s.isDetectingGps);
  const updateClientBookingStatus = useYunjiStore(
    (s) => s.updateClientBookingStatus
  );
  const setUserDistrict = useYunjiStore((s) => s.setUserDistrict);
  const detectUserDistrictByGps = useYunjiStore(
    (s) => s.detectUserDistrictByGps
  );
  const sendTrialInviteToLearner = useYunjiStore(
    (s) => s.sendTrialInviteToLearner
  );

  const [viewTab, setViewTab] = useState<CoachViewTab>("SCHEDULE");
  const [filter, setFilter] = useState<ScheduleFilter>("ALL");
  const [onlyNearbyDistrict, setOnlyNearbyDistrict] = useState(true);

  // Quick Coach Verification Application State (shown when user is NOT yet verified coach)
  const [applyTier, setApplyTier] = useState<CoachTier>("ELITE_COACH");
  const [applyCategory, setApplyCategory] =
    useState<CourseCategory>("健身 Fitness");
  const [applyCert, setApplyCert] = useState("");
  const [applyStory, setApplyStory] = useState("");

  const isVerifiedTeacher =
    Boolean(user.isVerifiedCoach) ||
    Boolean(user.isAdmin) ||
    isAdminEmail(user.email) ||
    coachApplication.status === "APPROVED";

  const stats = useMemo(() => {
    const todayCount = schedules.filter(
      (s) => s.scheduledDate.includes("今天") && s.status !== "CANCELLED"
    ).length;
    const pendingCount = schedules.filter((s) => s.status === "PENDING").length;
    const expectedNet = schedules
      .filter((s) => s.status !== "CANCELLED")
      .reduce((sum, s) => sum + s.coachNetTokens, 0);
    return { todayCount, pendingCount, expectedNet };
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((item) => {
      if (filter === "TODAY") return item.scheduledDate.includes("今天");
      if (filter === "PENDING") return item.status === "PENDING";
      if (filter === "CONFIRMED") return item.status === "CONFIRMED";
      if (filter === "COMPLETED") return item.status === "COMPLETED";
      return true;
    });
  }, [schedules, filter]);

  const learnersWithProximity = useMemo(() => {
    return nearbyLearners
      .map((learner) => ({
        learner,
        proximity: evaluateProximityArea(
          user.districtId,
          learner.districtId,
          10
        ),
      }))
      .filter((item) => !onlyNearbyDistrict || item.proximity.isNearby);
  }, [nearbyLearners, user.districtId, onlyNearbyDistrict]);

  const handleQuickApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCoachApplication({
      targetTier: applyTier,
      selectedCategories: [applyCategory],
      specialtyMuscleGroups: [user.primaryGoal, "1對1 指導"],
      certificationSummary:
        applyCert.trim() || "專業健身教學經歷（待管理員審核）",
      transformationStory:
        applyStory.trim() ||
        `你好，我是 ${user.name}，申請開通雲集 ${user.districtLabel} 教練工作台與公開名單。`,
    });
  };

  // ==================== Verified Coach Gate ====================
  if (!isVerifiedTeacher) {
    const isUnderReview =
      coachApplication.status === "UNDER_REVIEW" ||
      coachApplication.status === "SUBMITTED" ||
      coachApplication.status === "INTERVIEW_SCHEDULED";
    const isRejected = coachApplication.status === "REJECTED";

    return (
      <div className="space-y-4">
        <Card
          padding="lg"
          className="bg-[#111111] text-white border-[#111111] space-y-3"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5500] text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-base font-extrabold">
                教練後台需審核開通
              </h1>
              <p className="text-[11px] text-white/70">
                保障學員教學品質・由雲集營運後台專人審核認證
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs">
            <span className="text-white/75">目前資格狀態</span>
            <Badge
              variant={
                isUnderReview ? "orange" : isRejected ? "danger" : "default"
              }
            >
              {isUnderReview
                ? "審核中（等待管理員核准）"
                : isRejected
                  ? "需補件重送"
                  : "尚未申請"}
            </Badge>
          </div>
        </Card>

        {isUnderReview ? (
          <Card padding="lg" className="space-y-3 text-center">
            <Award className="h-10 w-10 text-[#FF5500] mx-auto" />
            <h2 className="text-base font-extrabold text-[#111111]">
              已收到你的教練資格申請！
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              {coachApplication.reviewerNote ||
                "管理員審核通過後，將自動幫你解鎖「客戶排程」「附近學員雷達」並上架你的公開教練卡片。"}
            </p>
            <div className="rounded-xl bg-[#F5F6F8] p-3 text-left text-[11px] text-text-secondary space-y-1">
              <p>
                申請人：<strong className="text-[#111111]">{user.name}</strong>
              </p>
              <p>
                服務區域：
                <strong className="text-[#111111]">{user.districtLabel}</strong>
              </p>
              <p>送件日期：{coachApplication.submittedAt || "今天"}</p>
            </div>
            <Link href="/home" className="block">
              <Button
                variant="primary"
                fullWidth
                onClick={() => setAppRoleMode("USER")}
              >
                先返回用戶模式使用
              </Button>
            </Link>
          </Card>
        ) : (
          <Card padding="lg" className="space-y-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#111111]">
                {isRejected ? "補充資料並重新申請成為教練" : "快速申請成為雲集認證教練"}
              </h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                {isRejected && coachApplication.reviewerNote
                  ? `審核備註：${coachApplication.reviewerNote}`
                  : "送出後將直接進入雲集管理後台審核，核准即開通老師工作台與 70%–85% 高分潤！"}
              </p>
            </div>

            <form onSubmit={handleQuickApplySubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={applyTier}
                  onChange={(e) => setApplyTier(e.target.value as CoachTier)}
                  aria-label="申請教練層級"
                  className="h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-semibold text-[#111111]"
                >
                  <option value="ELITE_COACH">專業教練 Elite</option>
                  <option value="PRO_BODY_MENTOR">達人體格教練</option>
                  <option value="REHAB_SPECIALIST">復健治療師</option>
                </select>
                <select
                  value={applyCategory}
                  onChange={(e) =>
                    setApplyCategory(e.target.value as CourseCategory)
                  }
                  aria-label="主要教授分類"
                  className="h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-semibold text-[#111111]"
                >
                  {COURSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#111111]">
                  預計服務縣市與區域（全台灣 22 縣市）
                </span>
                <TaiwanRegionSelector
                  idPrefix="coach-apply-region"
                  size="sm"
                  value={user.districtId}
                  onChange={setUserDistrict}
                />
              </div>

              <input
                type="text"
                required
                value={applyCert}
                onChange={(e) => setApplyCert(e.target.value)}
                placeholder="證照或教學背景（例如：NASM-CPT、3 年重訓教學）"
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 text-xs text-[#111111]"
              />

              <textarea
                rows={3}
                required
                value={applyStory}
                onChange={(e) => setApplyStory(e.target.value)}
                placeholder="簡述你的教學專長、體態成果或帶課風格…"
                className="w-full rounded-xl bg-[#F5F6F8] border border-border-subtle p-2.5 text-xs text-[#111111]"
              />

              <Button type="submit" variant="accent" fullWidth>
                送出教練資格審核申請
              </Button>
            </form>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Coach Mode Header Card */}
      <Card
        variant="default"
        padding="lg"
        className="bg-[#111111] text-white border-[#111111] space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5500] px-2.5 py-0.5 text-[10px] font-bold text-white">
              教練模式・{user.districtLabel}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-white mt-1.5">
              {user.name} 教練
            </h1>
            <p className="text-xs text-white/70 mt-0.5">
              管理客戶預約時段，並探索附近區域潛在學員
            </p>
          </div>
          <Link href="/coach/courses">
            <button
              type="button"
              className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/15"
            >
              管理課程
            </button>
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-white/10 p-2.5 text-center">
            <span className="font-display text-lg font-extrabold text-white block">
              {stats.todayCount}
            </span>
            <span className="text-[10px] text-white/70">今日預約</span>
          </div>
          <div className="rounded-xl bg-white/10 p-2.5 text-center">
            <span className="font-display text-lg font-extrabold text-[#FF5500] block">
              {stats.pendingCount}
            </span>
            <span className="text-[10px] text-white/70">待確認申請</span>
          </div>
          <div className="rounded-xl bg-white/10 p-2.5 text-center">
            <span className="font-display text-lg font-extrabold text-white block">
              +{stats.expectedNet}
            </span>
            <span className="text-[10px] text-white/70">預計實得幣</span>
          </div>
        </div>
      </Card>

      {/* Top 2-Tab Switcher: 客戶預約排程 vs 📍 附近學員雷達 */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1">
        <button
          type="button"
          onClick={() => setViewTab("SCHEDULE")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
            viewTab === "SCHEDULE"
              ? "bg-[#111111] text-white shadow-xs"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          客戶排程 ({schedules.length})
        </button>
        <button
          type="button"
          onClick={() => setViewTab("NEARBY_LEARNERS")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
            viewTab === "NEARBY_LEARNERS"
              ? "bg-[#FF5500] text-white shadow-xs"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          <Radar className="h-3.5 w-3.5" />
          附近學員 ({learnersWithProximity.length})
        </button>
      </div>

      {viewTab === "SCHEDULE" ? (
        <>
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: "ALL" as const, label: `全部 (${schedules.length})` },
              { id: "TODAY" as const, label: `今天 (${stats.todayCount})` },
              {
                id: "PENDING" as const,
                label: `待確認 (${stats.pendingCount})`,
              },
              { id: "CONFIRMED" as const, label: "已確認" },
              { id: "COMPLETED" as const, label: "已完課" },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                    active
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-text-secondary border-border-subtle hover:border-[#111111]/40"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Client Booking Schedule Cards */}
          <section className="space-y-3">
            <SectionHeader
              title="客戶預約時間表"
              subtitle="顯示預約學員、上課時間與你負責的課程內容"
            />

            {filteredSchedules.map((item) => {
              const meta = STATUS_META[item.status];
              return (
                <Card key={item.id} padding="md" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111111]">
                      <CalendarClock className="h-3.5 w-3.5 text-[#FF5500]" />
                      {item.scheduledDate} • {item.startTime}–{item.endTime}
                    </span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#111111] font-display text-xs font-extrabold text-white">
                      {item.clientAvatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-extrabold text-[#111111] truncate">
                          {item.clientName}
                        </h3>
                        <Badge variant="default">目標：{item.clientGoal}</Badge>
                      </div>
                      <p className="text-xs font-semibold text-[#52525B] mt-0.5">
                        負責課程：{item.courseTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {item.format === "ONE_ON_ONE" ? "1對1 指導" : "多人小班"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {item.locationLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-display font-bold text-[#111111]">
                      <Coins className="h-3 w-3 text-[#FF5500]" />
                      實得 +{item.coachNetTokens} 幣
                    </span>
                  </div>

                  {item.clientNote && (
                    <div className="flex items-start gap-2 rounded-xl bg-[#F5F6F8] px-3 py-2 text-[11px] text-text-secondary">
                      <MessageSquareText className="h-3.5 w-3.5 text-[#FF5500] shrink-0 mt-0.5" />
                      <span>學員備註：{item.clientNote}</span>
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-display text-[10px] text-text-muted">
                      <Clock className="h-3 w-3" />
                      房號 {item.meetingRoomCode}
                    </span>

                    {item.status === "PENDING" ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateClientBookingStatus(item.id, "CANCELLED")
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                          婉拒
                        </Button>
                        <Button
                          size="sm"
                          variant="accent"
                          onClick={() =>
                            updateClientBookingStatus(item.id, "CONFIRMED")
                          }
                        >
                          <Check className="h-3.5 w-3.5" />
                          確認接課
                        </Button>
                      </div>
                    ) : item.status === "CONFIRMED" ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            updateClientBookingStatus(item.id, "COMPLETED")
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          標記完課
                        </Button>
                        <Link href={`/session/${item.sessionId}`}>
                          <Button size="sm" variant="primary">
                            <Video className="h-3.5 w-3.5 text-[#FF5500]" />
                            進入開課
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <span className="text-[11px] font-semibold text-text-muted">
                        {item.status === "COMPLETED"
                          ? "已完成授課"
                          : "已取消排程"}
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}

            {filteredSchedules.length === 0 && (
              <Card className="text-center py-8 space-y-2">
                <p className="text-sm font-bold text-[#111111]">
                  此篩選條件目前無客戶預約
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFilter("ALL")}
                >
                  顯示全部排程
                </Button>
              </Card>
            )}
          </section>
        </>
      ) : (
        /* ======================== 📍 附近學員雷達（隱私安全） ======================== */
        <section className="space-y-3.5">
          {/* Privacy-Safe GPS District Control */}
          <Card variant="elevated" padding="sm" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="h-4 w-4 text-[#FF5500] shrink-0" />
                <span className="text-xs font-bold text-[#111111] truncate">
                  雷達中心：{user.districtLabel}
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

            <TaiwanRegionSelector
              idPrefix="coach-radar-region"
              size="sm"
              value={user.districtId}
              onChange={setUserDistrict}
              cityAriaLabel="選擇雷達搜尋縣市"
              districtAriaLabel="選擇雷達搜尋鄉鎮市區"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-[#111111] shrink-0" />
                僅配對附近約 10 公里區域，不公開精準定位
              </span>
              <button
                type="button"
                onClick={() => setOnlyNearbyDistrict((prev) => !prev)}
                className={`rounded-xl px-2.5 h-7 text-[11px] font-bold border shrink-0 ${
                  onlyNearbyDistrict
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-text-secondary border-border-subtle"
                }`}
              >
                {onlyNearbyDistrict ? "僅看附近區域" : "顯示全台學員"}
              </button>
            </div>
          </Card>

          <SectionHeader
            title={`附近潛在學員 (${learnersWithProximity.length})`}
            subtitle="偵測附近有訓練需求之學員，可主動發送試課邀請"
          />

          <div className="space-y-2.5">
            {learnersWithProximity.map(({ learner, proximity }) => (
              <Card key={learner.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#111111] font-display text-xs font-extrabold text-white">
                      {learner.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-extrabold text-[#111111]">
                          {learner.name}
                        </h3>
                        {learner.isRealRegistered && (
                          <Badge variant="orange">真人註冊</Badge>
                        )}
                        <Badge variant="default">
                          目標：{learner.primaryGoal}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-text-secondary mt-0.5">
                        {learner.activeStatusLabel}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={proximity.isSameDistrict ? "orange" : "outline"}>
                    <MapPin className="h-2.5 w-2.5" />
                    {proximity.proximityLabel}
                  </Badge>
                  {learner.preferredCategories.map((cat) => (
                    <Badge key={cat} variant="default">
                      {cat}
                    </Badge>
                  ))}
                </div>

                <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
                  <span className="text-[10px] text-text-muted">
                    僅顯示區域標籤・保障雙方隱私
                  </span>
                  <Button
                    size="sm"
                    variant={learner.invitedByCoach ? "secondary" : "primary"}
                    disabled={learner.invitedByCoach}
                    onClick={() => sendTrialInviteToLearner(learner.id)}
                  >
                    <Send className="h-3 w-3" />
                    {learner.invitedByCoach ? "已發送試課邀請" : "發送試課邀請"}
                  </Button>
                </div>
              </Card>
            ))}

            {learnersWithProximity.length === 0 && (
              <Card className="text-center py-8 space-y-2">
                <p className="text-sm font-bold text-[#111111]">
                  {user.districtLabel} 附近目前尚無學員紀錄
                </p>
                <p className="text-xs text-text-muted">
                  可切換其他行政區或點下方檢視全台公開需求學員
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setOnlyNearbyDistrict(false)}
                >
                  顯示全台學員
                </Button>
              </Card>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
