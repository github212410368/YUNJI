"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Coins,
  Percent,
  Radio,
  Sparkles,
  TrendingUp,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { calculateRevenueSplit } from "@/data/mockSeed";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { formatCurrencyTWD, formatTokens } from "@/lib/utils";
import type { CoachTier } from "@/types/yunji";

const TIER_FEE_PRESETS: {
  tier: CoachTier;
  label: string;
  rate: number;
  desc: string;
}[] = [
  {
    tier: "REHAB_SPECIALIST",
    label: "復健治療師",
    rate: 0.15,
    desc: "國家執照醫療合作優惠費率 15%",
  },
  {
    tier: "ELITE_COACH",
    label: "專業教練",
    rate: 0.2,
    desc: "IFBB / NASM / ACE 認證標準費率 20%",
  },
  {
    tier: "PRO_BODY_MENTOR",
    label: "達人體格教練",
    rate: 0.28,
    desc: "平台流量導流與挑戰晉升費率 28%",
  },
];

export function CoachWorkbenchView() {
  const sessions = useYunjiStore((s) => s.sessions);
  const orders = useYunjiStore((s) => s.orders);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const [selectedTier, setSelectedTier] = useState<CoachTier>("ELITE_COACH");

  const activeTierConfig =
    TIER_FEE_PRESETS.find((t) => t.tier === selectedTier) ||
    TIER_FEE_PRESETS[1];

  // Combine realistic baseline weekly teaching gross + live course/session orders from Zustand store
  const revenueOrders = useMemo(
    () => orders.filter((o) => Boolean(o.revenueSplit)),
    [orders]
  );

  const liveOrdersGross = useMemo(
    () => revenueOrders.reduce((sum, o) => sum + o.tokensPaid, 0),
    [revenueOrders]
  );

  const baselineWeeklyGross = 8400; // 本週模擬既有授課基礎營業額（雲集幣）
  const totalGrossTokens = baselineWeeklyGross + liveOrdersGross;
  const split = calculateRevenueSplit(totalGrossTokens, activeTierConfig.rate);

  const platformPct = Math.round(split.platformFeeRate * 100);
  const coachNetPct = 100 - platformPct;

  const upcomingTeachingSessions = useMemo(
    () => sessions.filter((s) => s.videoStatus !== "COMPLETED").slice(0, 4),
    [sessions]
  );

  return (
    <div className="space-y-5">
      {/* Coach Tier Commission Preview Selector */}
      <Card variant="elevated" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-text-primary">
              教練層級與服務費率（15%–30%）
            </p>
            <p className="text-[10px] text-text-muted mt-0.5">
              {activeTierConfig.desc}
            </p>
          </div>
          <Badge variant="lime">工作台模式</Badge>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {TIER_FEE_PRESETS.map((preset) => {
            const active = selectedTier === preset.tier;
            return (
              <button
                key={preset.tier}
                type="button"
                onClick={() => setSelectedTier(preset.tier)}
                className={`rounded-xl py-2 px-1.5 text-center border transition-all ${
                  active
                    ? "bg-brand-lime text-text-inverse border-brand-lime shadow-glow-lime"
                    : "bg-bg-primary/60 text-text-secondary border-border-subtle hover:border-border-strong"
                }`}
              >
                <span className="block text-[11px] font-bold">
                  {preset.label}
                </span>
                <span
                  className={`block font-display text-[10px] mt-0.5 ${
                    active ? "text-text-inverse/80 font-extrabold" : "text-text-muted"
                  }`}
                >
                  抽成 {Math.round(preset.rate * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Revenue & Net Payout Dashboard */}
      <Card variant="highlight-lime" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-lime-dim text-brand-lime">
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-text-primary">
                本週教練財務結算
              </h2>
              <p className="text-[10px] text-text-muted">
                即時彙整單堂預約、小班課與課程包拆帳
              </p>
            </div>
          </div>
          <Badge variant="lime" dot>
            自動拆帳
          </Badge>
        </div>

        {/* Highlight Coach Net Earnings */}
        <div className="rounded-2xl bg-[#111111] text-white p-4">
          <p className="text-[11px] text-white/70">教練預估淨收益</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-extrabold text-white tabular-nums">
                {formatTokens(split.coachNetTokens)}
              </span>
              <span className="text-xs font-bold text-[#FF5500]">
                雲集幣
              </span>
            </div>
            <span className="font-display text-xs font-bold text-white/90">
              ≈ {formatCurrencyTWD(split.coachNetTokens)}
            </span>
          </div>

          {/* Visual Split Ratio Bar */}
          <div className="mt-3 space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-white/15">
              <div
                className="h-full bg-white transition-all duration-300"
                style={{ width: `${coachNetPct}%` }}
              />
              <div
                className="h-full bg-[#FF5500] transition-all duration-300"
                style={{ width: `${platformPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-white font-semibold">
                教練實得 {coachNetPct}%（{formatTokens(split.coachNetTokens)} 幣）
              </span>
              <span className="text-[#FF8547] font-semibold">
                平台服務費 {platformPct}%（{formatTokens(split.platformFeeTokens)} 幣）
              </span>
            </div>
          </div>
        </div>

        {/* 3 Key Financial KPIs */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
            <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
              <Coins className="h-3 w-3 text-amber-400" />
              總營業額
            </span>
            <p className="font-display text-sm font-extrabold text-text-primary mt-1 tabular-nums">
              {formatTokens(split.grossTokens)} 幣
            </p>
          </div>
          <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
            <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
              <Percent className="h-3 w-3 text-brand-orange" />
              平台服務費
            </span>
            <p className="font-display text-sm font-extrabold text-brand-orange mt-1 tabular-nums">
              -{formatTokens(split.platformFeeTokens)} 幣
            </p>
          </div>
          <div className="rounded-xl bg-bg-primary/75 border border-border-subtle p-2.5">
            <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
              <Wallet className="h-3 w-3 text-brand-lime" />
              淨收益率
            </span>
            <p className="font-display text-sm font-extrabold text-brand-lime mt-1 tabular-nums">
              {coachNetPct}%
            </p>
          </div>
        </div>
      </Card>

      {/* This Week's Upcoming Teaching Schedule */}
      <section>
        <SectionHeader
          title={`本週待上課程 (${upcomingTeachingSessions.length})`}
          subtitle="點擊即可開啟教練端視訊互動教室"
          action={
            <Badge variant="cyan" dot>
              視訊就緒
            </Badge>
          }
        />

        <div className="space-y-2.5">
          {upcomingTeachingSessions.length === 0 && (
            <Card padding="md" className="text-center space-y-1">
              <p className="text-xs font-bold text-text-primary">
                本週待上課程皆已圓滿完成
              </p>
              <p className="text-[11px] text-text-muted">
                可至教練端排程開啟下週可預約時段，持續累積學員評價！
              </p>
            </Card>
          )}
          {upcomingTeachingSessions.map((ses) => {
            const sesGross =
              ses.format === "SMALL_GROUP"
                ? ses.tokenPrice * Math.max(1, ses.enrolledCount)
                : ses.tokenPrice;
            const sesSplit = calculateRevenueSplit(
              sesGross,
              activeTierConfig.rate
            );

            return (
              <Card key={ses.id} padding="sm" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {ses.videoStatus === "LIVE" ? (
                        <Badge variant="danger" dot>
                          <Radio className="h-2.5 w-2.5" />
                          進行中
                        </Badge>
                      ) : (
                        <Badge variant="cyan">
                          {ses.format === "ONE_ON_ONE"
                            ? "1對1 指導"
                            : "多人小班"}
                        </Badge>
                      )}
                      <span className="text-[10px] text-text-muted">
                        {ses.category}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-text-primary truncate mt-1">
                      {ses.courseTitle}
                    </h3>
                  </div>

                  <Link href={`/session/${ses.id}`} className="shrink-0">
                    <Button size="sm" variant="primary">
                      <Video className="h-3.5 w-3.5" />
                      開課
                    </Button>
                  </Link>
                </div>

                <div className="flex items-center justify-between text-[10px] text-text-muted pt-2 border-t border-border-subtle">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {ses.scheduledDate.slice(5)} {ses.startTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {ses.enrolledCount}/{ses.maxParticipants} 人
                    </span>
                  </div>
                  <span className="font-display font-bold text-brand-lime">
                    預估實得 +{formatTokens(sesSplit.coachNetTokens)} 幣
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Recent Revenue Split Orders */}
      <section>
        <SectionHeader
          title="近期學員訂單拆帳紀錄"
          subtitle={`共 ${revenueOrders.length} 筆即時同步訂單`}
        />
        <div className="space-y-2">
          {revenueOrders.slice(0, 4).map((ord) => (
            <Card key={ord.id} padding="sm" className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-text-primary truncate">
                  {ord.itemTitle}
                </span>
                <span className="font-display font-bold text-brand-lime shrink-0">
                  +{ord.revenueSplit?.coachNetTokens ?? 0} 幣
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-text-muted">
                <span>
                  {ord.createdAt} • 總額 {ord.tokensPaid} 幣
                </span>
                <span>
                  平台抽成{" "}
                  {Math.round((ord.revenueSplit?.platformFeeRate ?? 0.2) * 100)}%
                  （-{ord.revenueSplit?.platformFeeTokens ?? 0} 幣）
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Promotion status note */}
      <Card padding="sm" className="flex items-center gap-2 text-[11px] text-text-secondary">
        <Sparkles className="h-4 w-4 text-brand-orange shrink-0" />
        <span>
          目前達人晉升狀態：
          <strong className="text-text-primary ml-1">
            {coachApplication.status === "UNDER_REVIEW" ||
            coachApplication.status === "SUBMITTED"
              ? "審核中"
              : "模擬預覽模式"}
          </strong>
        </span>
      </Card>
    </div>
  );
}
