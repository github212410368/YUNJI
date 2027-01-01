"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Coins,
  MapPin,
  ShieldPlus,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { calculateRevenueSplit } from "@/data/mockSeed";
import { getCoachCoverImage } from "@/lib/coachVisuals";
import { Badge, Button } from "@/components/ui";
import { formatTokens } from "@/lib/utils";
import type { CoachProfile } from "@/types/yunji";

interface CoachDetailDrawerProps {
  coach: CoachProfile | null;
  onClose: () => void;
}

const ONE_ON_ONE_SLOTS = [
  "立即即時連線",
  "今天 19:30",
  "今天 21:00",
  "明天 10:00",
];

export function CoachDetailDrawer({ coach, onClose }: CoachDetailDrawerProps) {
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const sessions = useYunjiStore((s) => s.sessions);
  const bookedSessionIds = useYunjiStore((s) => s.bookedSessionIds);
  const bookCoachOneOnOne = useYunjiStore((s) => s.bookCoachOneOnOne);
  const bookSession = useYunjiStore((s) => s.bookSession);

  const [bookingFormat, setBookingFormat] = useState<"ONE_ON_ONE" | "SMALL_GROUP">(
    "ONE_ON_ONE"
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(ONE_ON_ONE_SLOTS[0]);
  const [selectedGroupSessionId, setSelectedGroupSessionId] = useState<string | null>(
    null
  );
  const [confirmedSessionId, setConfirmedSessionId] = useState<string | null>(
    null
  );
  const [showInsufficientAlert, setShowInsufficientAlert] = useState(false);

  const coachGroupSessions = useMemo(() => {
    if (!coach) return [];
    return sessions.filter(
      (s) => s.coachId === coach.id && s.format === "SMALL_GROUP"
    );
  }, [coach, sessions]);

  const coachId = coach?.id ?? null;

  useEffect(() => {
    if (!coach) return;
    setBookingFormat("ONE_ON_ONE");
    setSelectedSlot(coach.isOnlineNow ? "立即即時連線" : coach.nextAvailableSlot);
    setSelectedGroupSessionId(coachGroupSessions[0]?.id ?? null);
    setConfirmedSessionId(null);
    setShowInsufficientAlert(false);
    // Only reset drawer state when switching to a different coach
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachId]);

  if (!coach) return null;

  const activeGroupSession =
    coachGroupSessions.find((s) => s.id === selectedGroupSessionId) ||
    coachGroupSessions[0] ||
    null;

  const isGroupSelected =
    bookingFormat === "SMALL_GROUP" && Boolean(activeGroupSession);

  const currentPrice = isGroupSelected
    ? activeGroupSession!.tokenPrice
    : coach.hourlyTokens;

  const currentCommissionRate = isGroupSelected
    ? activeGroupSession!.platformCommissionRate
    : coach.platformCommissionRate;

  const split = calculateRevenueSplit(currentPrice, currentCommissionRate);
  const isBalanceEnough = tokenBalance >= currentPrice;
  const shortageTokens = Math.max(0, currentPrice - tokenBalance);

  const tierVariant =
    coach.tier === "ELITE_COACH"
      ? "lime"
      : coach.tier === "PRO_BODY_MENTOR"
      ? "orange"
      : "cyan";

  const handleBookNow = () => {
    if (!isBalanceEnough) {
      setShowInsufficientAlert(true);
      return;
    }

    setShowInsufficientAlert(false);

    if (isGroupSelected && activeGroupSession) {
      const res = bookSession(activeGroupSession.id);
      if (res.ok && res.sessionId) {
        setConfirmedSessionId(res.sessionId);
      } else if (res.reason === "ALREADY_BOOKED" && res.sessionId) {
        setConfirmedSessionId(res.sessionId);
      } else if (res.reason === "INSUFFICIENT_BALANCE") {
        setShowInsufficientAlert(true);
      }
      return;
    }

    const res = bookCoachOneOnOne(coach.id, selectedSlot);
    if (res.ok && res.sessionId) {
      setConfirmedSessionId(res.sessionId);
    } else if (res.reason === "INSUFFICIENT_BALANCE") {
      setShowInsufficientAlert(true);
    }
  };

  return (
    <div
      className="fixed sm:absolute inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[88%] flex flex-col rounded-t-3xl bg-white border-t border-border-subtle p-5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7] shrink-0" />

        {/* Header with Real Coach Photo */}
        <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0 h-16 w-16 rounded-2xl overflow-hidden bg-[#18181B]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getCoachCoverImage(coach).src}
                alt={getCoachCoverImage(coach).alt}
                style={{ objectPosition: getCoachCoverImage(coach).objectPosition }}
                className="h-full w-full object-cover"
              />
              {coach.isOnlineNow && (
                <span className="absolute bottom-1 right-1 h-3 w-3 rounded-full bg-emerald-400 border-2 border-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-extrabold text-text-primary truncate">
                  {coach.name}
                </h2>
                <span className="font-display text-xs text-text-muted">
                  {coach.englishName}
                </span>
                <BadgeCheck className="h-4 w-4 text-brand-lime shrink-0" />
              </div>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <Badge variant={tierVariant}>
                  {coach.tierLabel} • {coach.tierBadgeEn}
                </Badge>
                {coach.isOnlineNow && (
                  <Badge variant="success" dot>
                    可即時連線
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉教練詳情"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-0.5">
          {/* Stats & Location */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2 text-center">
              <span className="inline-flex items-center gap-0.5 font-display text-sm font-extrabold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                {coach.rating.toFixed(1)}
              </span>
              <span className="block text-[10px] text-text-muted">
                {coach.reviewCount} 則評價
              </span>
            </div>
            <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2 text-center">
              <span className="font-display text-sm font-extrabold text-text-primary">
                {coach.completedSessions.toLocaleString("zh-TW")}
              </span>
              <span className="block text-[10px] text-text-muted">
                累計授課堂數
              </span>
            </div>
            <div className="rounded-xl bg-bg-primary/70 border border-border-subtle p-2 text-center">
              <span className="font-display text-sm font-extrabold text-brand-lime">
                {coach.hourlyTokens} 幣
              </span>
              <span className="block text-[10px] text-text-muted">
                1對1 基礎定價
              </span>
            </div>
          </div>

          {/* Credentials / Rehab License / Transformation Proof */}
          <div className="rounded-2xl bg-bg-primary/75 border border-border-subtle p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
              {coach.tier === "REHAB_SPECIALIST" ? (
                <ShieldPlus className="h-4 w-4 text-brand-cyan shrink-0" />
              ) : (
                <Award className="h-4 w-4 text-brand-lime shrink-0" />
              )}
              <span>
                {coach.rehabLicenseCode
                  ? `物理治療師執照：${coach.rehabLicenseCode}`
                  : coach.promotionBadge || coach.title}
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              {coach.highlightAchievement}
            </p>
            <p className="text-[11px] text-text-muted leading-relaxed">
              {coach.bio}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {coach.credentials.map((cred) => (
                <Badge key={cred} variant={tierVariant}>
                  {cred}
                </Badge>
              ))}
              {coach.categories.map((cat) => (
                <Badge key={cat} variant="default">
                  {cat}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-text-muted pt-1">
              <MapPin className="h-3.5 w-3.5 text-text-secondary" />
              <span>{coach.location}</span>
            </div>
          </div>

          {/* Course Format Selector: 1對1 vs 多人小班 */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-text-primary">
              選擇課程類型與時段
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBookingFormat("ONE_ON_ONE");
                  setConfirmedSessionId(null);
                  setShowInsufficientAlert(false);
                }}
                className={`rounded-xl p-2.5 text-left border transition-all ${
                  bookingFormat === "ONE_ON_ONE"
                    ? "bg-brand-lime-dim border-brand-lime/55 text-text-primary"
                    : "bg-bg-primary/60 border-border-subtle text-text-secondary"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold">
                    <Video className="h-3.5 w-3.5 text-brand-lime" />
                    1對1 專屬指導
                  </span>
                </div>
                <p className="font-display text-xs font-extrabold text-brand-lime mt-1">
                  {coach.hourlyTokens} 雲集幣 / 50分
                </p>
              </button>

              <button
                type="button"
                disabled={coachGroupSessions.length === 0}
                onClick={() => {
                  setBookingFormat("SMALL_GROUP");
                  setConfirmedSessionId(null);
                  setShowInsufficientAlert(false);
                }}
                className={`rounded-xl p-2.5 text-left border transition-all disabled:opacity-45 ${
                  bookingFormat === "SMALL_GROUP"
                    ? "bg-brand-orange-dim border-brand-orange/55 text-text-primary"
                    : "bg-bg-primary/60 border-border-subtle text-text-secondary"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold">
                    <Users className="h-3.5 w-3.5 text-brand-orange" />
                    多人小班排程
                  </span>
                </div>
                <p className="font-display text-xs font-extrabold text-brand-orange mt-1">
                  {activeGroupSession
                    ? `${activeGroupSession.tokenPrice} 雲集幣 / 堂`
                    : "近期無小班場次"}
                </p>
              </button>
            </div>

            {/* Time Slots or Group Session Selector */}
            {bookingFormat === "ONE_ON_ONE" ? (
              <div className="flex flex-wrap gap-1.5">
                {ONE_ON_ONE_SLOTS.map((slot) => {
                  const active = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition-colors ${
                        active
                          ? "bg-brand-lime text-text-inverse border-brand-lime"
                          : "bg-bg-primary/60 text-text-secondary border-border-subtle"
                      }`}
                    >
                      <Calendar className="h-3 w-3" />
                      {slot}
                    </button>
                  );
                })}
              </div>
            ) : activeGroupSession ? (
              <div className="space-y-2">
                {coachGroupSessions.map((ses) => {
                  const active = ses.id === activeGroupSession.id;
                  const alreadyBooked = bookedSessionIds.includes(ses.id);
                  return (
                    <button
                      key={ses.id}
                      type="button"
                      onClick={() => setSelectedGroupSessionId(ses.id)}
                      className={`w-full rounded-xl p-3 text-left border transition-all ${
                        active
                          ? "bg-brand-orange-dim/60 border-brand-orange/50"
                          : "bg-bg-primary/60 border-border-subtle"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-text-primary">
                          {ses.courseTitle}
                        </span>
                        <Badge variant={alreadyBooked ? "lime" : "orange"}>
                          {alreadyBooked
                            ? "已預約"
                            : `名額 ${ses.enrolledCount}/${ses.maxParticipants}`}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-text-muted mt-1">
                        {ses.scheduledDate} {ses.startTime}–{ses.endTime} •{" "}
                        {ses.locationLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Transparent 15%–30% Platform Commission & Coach Split Box */}
          <div className="rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-text-secondary">
                <Sparkles className="h-3 w-3 text-brand-lime" />
                自動拆帳透明預覽
              </span>
              <span className="font-display font-bold text-text-primary">
                總計 {formatTokens(split.grossTokens)} 雲集幣
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-text-muted">
              <span>
                平台服務抽成 {Math.round(split.platformFeeRate * 100)}%（
                {split.platformFeeTokens} 幣）
              </span>
              <span className="text-brand-lime font-semibold">
                教練實得 {split.coachNetTokens} 幣
              </span>
            </div>
          </div>

          {/* Insufficient Balance Alert with Store Redirect */}
          {(showInsufficientAlert || !isBalanceEnough) && !confirmedSessionId && (
            <div className="rounded-2xl bg-brand-orange-dim border border-brand-orange/45 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-text-primary">
                    雲集幣餘額不足（尚缺 {formatTokens(shortageTokens)} 幣）
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    目前餘額 {formatTokens(tokenBalance)} 幣，預約此課程需{" "}
                    {formatTokens(currentPrice)} 幣。前往商城階梯儲值最高再贈 25%！
                  </p>
                </div>
              </div>
              <Link href="/store" onClick={onClose} className="block">
                <Button size="sm" variant="accent" fullWidth>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  前往商城儲值雲集幣
                </Button>
              </Link>
            </div>
          )}

          {/* Confirmed Booking -> Enter Live Video Classroom CTA */}
          {confirmedSessionId && (
            <div className="rounded-2xl bg-brand-lime-dim border border-brand-lime/50 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-lime">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>預約完成並已扣款拆帳！專屬視訊教室已開啟</span>
              </div>
              <Link
                href={`/session/${confirmedSessionId}`}
                onClick={onClose}
                className="block"
              >
                <Button size="md" variant="primary" fullWidth>
                  <Video className="h-4 w-4" />
                  立即進入視訊互動教室
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Bottom Primary Booking Bar */}
        {!confirmedSessionId && (
          <div className="pt-3 mt-3 border-t border-border-subtle flex items-center justify-between gap-3 shrink-0">
            <div>
              <p className="text-[10px] text-text-muted">
                目前餘額 {formatTokens(tokenBalance)} 幣
              </p>
              <div className="flex items-center gap-1 font-display text-base font-extrabold text-brand-lime">
                <Coins className="h-4 w-4" />
                <span>{formatTokens(currentPrice)} 雲集幣</span>
              </div>
            </div>

            {isBalanceEnough ? (
              <Button
                size="md"
                variant="primary"
                className="flex-1"
                onClick={handleBookNow}
              >
                立即預約並扣款
              </Button>
            ) : (
              <Link href="/store" onClick={onClose} className="flex-1">
                <Button size="md" variant="accent" fullWidth>
                  餘額不足・前往儲值
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
