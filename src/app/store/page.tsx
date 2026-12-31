"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  ReceiptText,
  Star,
  Wallet,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { getCategoryCoverImage } from "@/lib/coachVisuals";
import { Badge, Button, Card } from "@/components/ui";
import { formatCurrencyTWD, formatTokens } from "@/lib/utils";
import type { CourseCategory } from "@/types/yunji";

type StoreTab = "TOPUP" | "SUBSCRIPTION" | "COURSES";
type CategoryFilter = "ALL" | CourseCategory;
type ProductFormatFilter = "ALL" | "PACK" | "SINGLE";

export default function StorePage() {
  const user = useYunjiStore((s) => s.user);
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const courses = useYunjiStore((s) => s.courses);
  const tokenPacks = useYunjiStore((s) => s.tokenPacks);
  const subscriptionPlans = useYunjiStore((s) => s.subscriptionPlans);
  const enrolledCourseIds = useYunjiStore((s) => s.enrolledCourseIds);

  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const topUpTokenPack = useYunjiStore((s) => s.topUpTokenPack);
  const subscribeMonthlyPlan = useYunjiStore((s) => s.subscribeMonthlyPlan);
  const cancelMonthlySubscription = useYunjiStore(
    (s) => s.cancelMonthlySubscription
  );
  const purchaseCourse = useYunjiStore((s) => s.purchaseCourse);

  const [activeTab, setActiveTab] = useState<StoreTab>("TOPUP");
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
    <div className="space-y-4">
      {/* 1. Slim Wallet Summary Bar */}
      <Card variant="elevated" padding="md" className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500]">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-text-muted">可用雲集幣餘額</p>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-extrabold text-[#111111] tabular-nums">
                {formatTokens(tokenBalance)}
              </span>
              <span className="text-[11px] font-bold text-text-muted">YJ</span>
              {isSubActive && discountLabel && (
                <Badge variant="orange">{discountLabel}</Badge>
              )}
            </div>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setWalletModalOpen(true)}
          className="shrink-0"
        >
          <ReceiptText className="h-3.5 w-3.5 text-[#FF5500]" />
          明細
        </Button>
      </Card>

      {/* 2. Clean 3-Tab Switcher: 代幣儲值 | 月訂閱 | 精選課程 */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1">
        {[
          { id: "TOPUP" as const, label: "代幣儲值" },
          { id: "SUBSCRIPTION" as const, label: "月訂閱" },
          { id: "COURSES" as const, label: "精選課程" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl py-2 text-xs font-bold transition-all ${
              activeTab === tab.id
                ? "bg-[#111111] text-white"
                : "text-text-secondary hover:text-[#111111]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: 代幣階梯儲值 ==================== */}
      {activeTab === "TOPUP" && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#111111]">
              買越多送越多
            </h2>
            <Badge variant="orange">
              <Gift className="h-3 w-3" />
              最高贈 1,000 幣
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {tokenPacks.map((pack) => (
              <Card
                key={pack.id}
                variant={pack.isPopular ? "highlight-orange" : "default"}
                padding="sm"
                className="flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#111111]">
                      儲值 {formatTokens(pack.baseTokens)}
                    </span>
                    <Badge variant={pack.isPopular ? "orange" : "default"}>
                      +{formatTokens(pack.bonusTokens)}
                    </Badge>
                  </div>
                  <p className="font-display text-xl font-extrabold text-[#111111] tabular-nums">
                    {formatTokens(pack.totalTokens)}
                    <span className="text-[10px] font-normal text-text-muted ml-1">
                      幣
                    </span>
                  </p>
                </div>

                <Button
                  size="sm"
                  variant={pack.isPopular ? "accent" : "primary"}
                  fullWidth
                  onClick={() => topUpTokenPack(pack.id)}
                >
                  {formatCurrencyTWD(pack.priceTwd)}
                </Button>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* ==================== TAB 2: 月訂閱方案 ==================== */}
      {activeTab === "SUBSCRIPTION" && (
        <section className="space-y-3">
          {subscriptionPlans.map((plan) => {
            const isThisPlanActive =
              isSubActive && user.subscription.tier === plan.tier;

            return (
              <Card
                key={plan.id}
                variant={isThisPlanActive ? "highlight-orange" : "default"}
                padding="md"
                className="space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Crown className="h-4 w-4 text-[#FF5500]" />
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        {plan.name}
                      </h3>
                      {isThisPlanActive && <Badge variant="success">使用中</Badge>}
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      購課 {100 - plan.courseDiscountPercent} 折・月贈 +
                      {plan.monthlyBonusTokens} 幣・免費{" "}
                      {plan.tier === "BLACK_VIP" ? 8 : 4} 堂團課
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-display text-base font-extrabold text-[#111111]">
                      {formatCurrencyTWD(plan.priceTwd)}
                    </span>
                    <span className="block text-[10px] text-text-muted">/月</span>
                  </div>
                </div>

                <ul className="space-y-1">
                  {plan.features.slice(0, 3).map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-1.5 text-xs text-text-secondary"
                    >
                      <Check className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {isThisPlanActive ? (
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth
                    onClick={cancelMonthlySubscription}
                  >
                    取消月訂閱
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={plan.isRecommended ? "accent" : "primary"}
                    fullWidth
                    onClick={() => subscribeMonthlyPlan(plan.id)}
                  >
                    立即訂閱（立領 +{plan.monthlyBonusTokens} 幣）
                  </Button>
                )}
              </Card>
            );
          })}
        </section>
      )}

      {/* ==================== TAB 3: 精選課程（下拉篩選 ＋ 大圖卡片） ==================== */}
      {activeTab === "COURSES" && (
        <section className="space-y-3">
          {/* Clean 2-Column Labeled Dropdowns */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label
                htmlFor="store-format"
                className="text-[10px] font-bold text-text-muted pl-0.5 block"
              >
                課程類型
              </label>
              <select
                id="store-format"
                value={formatFilter}
                onChange={(e) =>
                  setFormatFilter(e.target.value as ProductFormatFilter)
                }
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                <option value="ALL">全部類型</option>
                <option value="PACK">超值課程包</option>
                <option value="SINGLE">單堂精選</option>
              </select>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="store-category"
                className="text-[10px] font-bold text-text-muted pl-0.5 block"
              >
                運動項目
              </label>
              <select
                id="store-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryFilter)}
                className="w-full h-9 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111]"
              >
                <option value="ALL">全部項目</option>
                {COURSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredCourses.map((course) => {
              const isEnrolled = enrolledCourseIds.includes(course.id);
              const finalPrice = Math.round(
                course.tokenPrice * (1 - discountRate)
              );

              return (
                <Card
                  key={course.id}
                  padding="none"
                  className="overflow-hidden"
                >
                  <div className="relative h-32 w-full bg-[#181E2C]">
                    <Image
                      src={getCategoryCoverImage(course.category)}
                      alt={course.title}
                      fill
                      sizes="(max-width: 480px) 100vw, 420px"
                      className="object-cover object-center"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {course.isBundlePack ? "超值課程包" : "單堂精選"}・
                      {course.lessonsCount} 堂
                    </span>
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 backdrop-blur-md px-2 py-0.5 font-display text-[11px] font-bold text-white">
                      <Star className="h-2.5 w-2.5 text-[#FF5500] fill-current" />
                      {course.rating.toFixed(1)}
                    </span>
                    <div className="absolute bottom-2.5 inset-x-3 text-white">
                      <h3 className="text-sm font-extrabold text-white line-clamp-1">
                        {course.title}
                      </h3>
                      <p className="text-[11px] text-white/80 truncate">
                        {course.coachName}・{course.category}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-display text-base font-extrabold text-[#111111]">
                          <Coins className="h-4 w-4 text-[#FF5500]" />
                          {formatTokens(finalPrice)} 幣
                        </span>
                        {discountRate > 0 && (
                          <span className="font-display text-xs text-text-muted line-through">
                            {formatTokens(course.tokenPrice)}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
                        <BookOpen className="h-3 w-3" />
                        {course.studentsCount} 人已加入
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant={isEnrolled ? "secondary" : "accent"}
                      onClick={() => purchaseCourse(course.id)}
                    >
                      {isEnrolled ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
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
          </div>
        </section>
      )}
    </div>
  );
}
