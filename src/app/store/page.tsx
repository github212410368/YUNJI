"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  ReceiptText,
  Sparkles,
  Star,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES, calculateRevenueSplit } from "@/data/mockSeed";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { formatCurrencyTWD, formatTokens } from "@/lib/utils";
import type { CourseCategory } from "@/types/yunji";

type CategoryFilter = "ALL" | CourseCategory;
type ProductFormatFilter = "ALL" | "PACK" | "SINGLE";

export default function StorePage() {
  const user = useYunjiStore((s) => s.user);
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const courses = useYunjiStore((s) => s.courses);
  const tokenPacks = useYunjiStore((s) => s.tokenPacks);
  const subscriptionPlans = useYunjiStore((s) => s.subscriptionPlans);
  const orders = useYunjiStore((s) => s.orders);
  const enrolledCourseIds = useYunjiStore((s) => s.enrolledCourseIds);

  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const topUpTokenPack = useYunjiStore((s) => s.topUpTokenPack);
  const subscribeMonthlyPlan = useYunjiStore((s) => s.subscribeMonthlyPlan);
  const cancelMonthlySubscription = useYunjiStore(
    (s) => s.cancelMonthlySubscription
  );
  const purchaseCourse = useYunjiStore((s) => s.purchaseCourse);

  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [formatFilter, setFormatFilter] = useState<ProductFormatFilter>("ALL");

  const isSubActive = user.subscription.status === "ACTIVE";
  const activeSubPlan = useMemo(
    () =>
      isSubActive
        ? subscriptionPlans.find((p) => p.tier === user.subscription.tier) ||
          subscriptionPlans[0]
        : null,
    [isSubActive, subscriptionPlans, user.subscription.tier]
  );

  const discountRate = activeSubPlan
    ? activeSubPlan.courseDiscountPercent / 100
    : 0;
  const discountLabel = activeSubPlan
    ? `${Math.round((1 - discountRate) * 100)} 折`
    : null;

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchCat = category === "ALL" || c.category === category;
      const matchFormat =
        formatFilter === "ALL" ||
        (formatFilter === "PACK" ? Boolean(c.isBundlePack) : !c.isBundlePack);
      return matchCat && matchFormat;
    });
  }, [courses, category, formatFilter]);

  return (
    <div className="space-y-5">
      {/* 1. 頂部「雲集代幣錢包」卡片與交易明細抽屜入口 */}
      <Card
        variant="highlight-lime"
        padding="lg"
        className="relative overflow-hidden space-y-3.5"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-lime/15 blur-2xl" />

        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-lime-dim text-brand-lime">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-text-primary">
                雲集代幣錢包
              </p>
              <p className="text-[10px] text-text-muted">
                已累計 {orders.length} 筆商城訂單流水
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => setWalletModalOpen(true)}
          >
            <ReceiptText className="h-3.5 w-3.5 text-brand-lime" />
            交易明細
          </Button>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] text-text-secondary">目前可用餘額</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="font-display text-3xl font-extrabold text-brand-lime tabular-nums">
                {formatTokens(tokenBalance)}
              </span>
              <span className="text-xs font-bold text-text-secondary">
                雲集幣 (YJ)
              </span>
            </div>
          </div>

          {isSubActive && discountLabel ? (
            <Badge variant="lime" dot>
              訂閱購課 {discountLabel} 生效中
            </Badge>
          ) : (
            <Badge variant="outline">尚未啟用月訂閱</Badge>
          )}
        </div>

        <div className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
          <span>FIFO 規則：即將到期贈點優先扣除</span>
          <span className="font-semibold text-[#FF5500]">
            續課享降抽成回饋（防私下跳單）
          </span>
        </div>
      </Card>

      {/* 2. 代幣儲值專區：4 個階梯儲值方案（買越多送越多） */}
      <section>
        <SectionHeader
          title="代幣階梯儲值專區"
          subtitle="買越多送越多！點擊立即模擬儲值並同步全站餘額"
          action={
            <Badge variant="orange">
              <Gift className="h-3 w-3" />
              最高送 1,000 幣
            </Badge>
          }
        />

        <div className="grid grid-cols-2 gap-2.5">
          {tokenPacks.map((pack) => (
            <Card
              key={pack.id}
              variant={pack.isPopular ? "highlight-orange" : "default"}
              padding="sm"
              className="flex flex-col justify-between space-y-2.5"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-text-primary">
                    儲值 {formatTokens(pack.baseTokens)}
                  </span>
                  <Badge variant={pack.isPopular ? "orange" : "lime"}>
                    送 {formatTokens(pack.bonusTokens)}
                  </Badge>
                </div>

                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-lg font-extrabold text-brand-lime tabular-nums">
                    {formatTokens(pack.totalTokens)}
                  </span>
                  <span className="text-[10px] text-text-muted">總入帳幣</span>
                </div>

                <p className="text-[10px] text-text-secondary mt-0.5">
                  {pack.name}・加贈 {pack.bonusPercent}%
                </p>
              </div>

              <Button
                size="sm"
                variant={pack.isPopular ? "accent" : "secondary"}
                fullWidth
                onClick={() => topUpTokenPack(pack.id)}
              >
                {formatCurrencyTWD(pack.priceTwd)} 立即儲值
              </Button>
            </Card>
          ))}
        </div>
      </section>

      {/* 3. 月訂閱方案卡片（購課 85 折 + 每月免費團課額度 + 一鍵啟用/取消） */}
      <section className="space-y-3">
        <SectionHeader
          title="雲集月訂閱會員方案"
          subtitle="專屬購課折扣與每月免費多元團課體驗額度"
          className="mb-1"
          action={
            <Badge variant={isSubActive ? "lime" : "outline"} dot>
              {isSubActive ? "訂閱啟用中" : "已停用"}
            </Badge>
          }
        />

        <div className="space-y-2.5">
          {subscriptionPlans.map((plan) => {
            const isThisPlanActive =
              isSubActive && user.subscription.tier === plan.tier;

            return (
              <Card
                key={plan.id}
                variant={
                  isThisPlanActive
                    ? "highlight-lime"
                    : plan.isRecommended
                    ? "elevated"
                    : "default"
                }
                padding="md"
                className="space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Crown
                        className={`h-4 w-4 ${
                          plan.accentTone === "lime"
                            ? "text-brand-lime"
                            : "text-brand-orange"
                        }`}
                      />
                      <h3 className="text-sm font-extrabold text-text-primary">
                        {plan.name}
                      </h3>
                      {isThisPlanActive && <Badge variant="lime">使用中</Badge>}
                    </div>
                    <p className="text-[11px] text-text-secondary mt-1">
                      {plan.tagline}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-display text-base font-extrabold text-text-primary">
                      {formatCurrencyTWD(plan.priceTwd)}
                    </span>
                    <span className="block text-[10px] text-text-muted">
                      / 每月續訂
                    </span>
                  </div>
                </div>

                {/* Highlight Perks Badges */}
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="lime">
                    購課 {100 - plan.courseDiscountPercent} 折
                  </Badge>
                  <Badge variant="cyan">
                    <Ticket className="h-3 w-3" />
                    每月 {plan.tier === "BLACK_VIP" ? 8 : 4} 堂免費多元團課
                  </Badge>
                  <Badge variant="orange">
                    月贈 +{plan.monthlyBonusTokens} 幣
                  </Badge>
                </div>

                <ul className="space-y-1">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-1.5 text-[11px] text-text-secondary"
                    >
                      <Check className="h-3.5 w-3.5 text-brand-lime shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {isThisPlanActive ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-brand-lime font-semibold">
                      本月免費團課剩餘 3 / {plan.tier === "BLACK_VIP" ? 8 : 4} 堂
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={cancelMonthlySubscription}
                    >
                      取消模擬訂閱
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant={plan.isRecommended ? "primary" : "accent"}
                    fullWidth
                    onClick={() => subscribeMonthlyPlan(plan.id)}
                  >
                    一鍵啟用模擬訂閱（立領 +{plan.monthlyBonusTokens} 幣）
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. 課程包與單堂精選（支援代幣購買並自動寫入訂單流水） */}
      <section className="space-y-3">
        <SectionHeader
          title="課程包與單堂精選"
          subtitle="以雲集幣直接購買並自動計算 15%–30% 平台與教練拆帳"
          className="mb-1"
        />

        {/* Format Filter: 全部 / 課程包 / 單堂精選 */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-bg-secondary border border-border-subtle p-1">
          {[
            { id: "ALL" as const, label: "全部課程" },
            { id: "PACK" as const, label: "超值課程包" },
            { id: "SINGLE" as const, label: "單堂精選" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatFilter(f.id)}
              className={`rounded-xl py-1.5 text-xs font-bold transition-all ${
                formatFilter === f.id
                  ? "bg-brand-lime text-text-inverse shadow-glow-lime"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 6 Categories Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setCategory("ALL")}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
              category === "ALL"
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-text-secondary border-border-subtle"
            }`}
          >
            全部分類
          </button>
          {COURSE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                category === cat
                  ? "bg-brand-orange-dim text-brand-orange border-brand-orange/45"
                  : "bg-bg-secondary text-text-secondary border-border-subtle"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredCourses.map((course) => {
            const isEnrolled = enrolledCourseIds.includes(course.id);
            const finalPrice = Math.round(course.tokenPrice * (1 - discountRate));
            const split = calculateRevenueSplit(
              finalPrice,
              course.platformCommissionRate
            );

            return (
              <Card key={course.id} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant={course.accentTone}>{course.category}</Badge>
                    <Badge variant="outline">
                      {course.isBundlePack ? "課程包" : "單堂"}
                    </Badge>
                    {course.badgeText && (
                      <Badge variant="default">{course.badgeText}</Badge>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {course.rating.toFixed(1)}
                  </span>
                </div>

                <div>
                  <h3 className="text-[15px] font-bold text-text-primary leading-snug">
                    {course.title}
                  </h3>
                  <p className="text-xs text-text-secondary mt-1">
                    {course.coachName} • {course.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-text-muted">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {course.lessonsCount} 堂
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.studentsCount} 人
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] text-text-secondary">
                    <Sparkles className="h-3 w-3 text-brand-lime" />
                    教練實得 {split.coachNetTokens} 幣（抽成{" "}
                    {Math.round(split.platformFeeRate * 100)}%）
                  </span>
                </div>

                <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 font-display text-base font-extrabold text-brand-lime">
                        <Coins className="h-4 w-4" />
                        {formatTokens(finalPrice)} 幣
                      </span>
                      {discountRate > 0 && (
                        <>
                          <span className="font-display text-xs text-text-muted line-through">
                            {formatTokens(course.tokenPrice)}
                          </span>
                          <Badge variant="lime">{discountLabel}</Badge>
                        </>
                      )}
                    </div>
                    <p className="text-[10px] text-text-muted">
                      參考定價 {formatCurrencyTWD(course.twdOriginalPrice)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={isEnrolled ? "secondary" : "primary"}
                    className="shrink-0"
                    onClick={() => purchaseCourse(course.id)}
                  >
                    {isEnrolled ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-lime" />
                        已購買
                      </>
                    ) : (
                      "代幣購買"
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}

          {filteredCourses.length === 0 && (
            <Card className="text-center py-8 space-y-2.5">
              <p className="text-sm font-bold text-text-primary">
                此篩選條件目前尚無對應課程
              </p>
              <p className="text-xs text-text-muted">
                試著切換「全部課程」或重設運動分類，探索更多精選課表！
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFormatFilter("ALL");
                  setCategory("ALL");
                }}
              >
                顯示全部精選課程
              </Button>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
