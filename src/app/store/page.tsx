"use client";

import React, { useMemo, useState } from "react";
import { ReceiptText } from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { formatCurrencyTWD, formatTokens } from "@/lib/utils";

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

  const [showAllCourses, setShowAllCourses] = useState(false);

  const isSubActive = user.subscription.status === "ACTIVE";
  const featuredPlan = useMemo(
    () =>
      subscriptionPlans.find((p) => p.isRecommended) || subscriptionPlans[0],
    [subscriptionPlans]
  );

  const displayedCourses = useMemo(
    () => (showAllCourses ? courses : courses.slice(0, 4)),
    [courses, showAllCourses]
  );

  const handleToggleVip = () => {
    if (isSubActive) {
      cancelMonthlySubscription();
    } else if (featuredPlan) {
      subscribeMonthlyPlan(featuredPlan.id);
    }
  };

  return (
    <div className="space-y-5 pb-4">
      {/* Header (Exact Template) */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
            商城與雲集錢包
          </h1>
          <p className="text-xs text-[#6E6E73] mt-0.5">
            FIFO 效期點數優先扣除 • 續課享降抽成回饋
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWalletModalOpen(true)}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F6F6F7] px-3 py-1.5 text-xs font-bold text-[#111111]"
        >
          <ReceiptText className="h-3.5 w-3.5 text-[#FF5500]" />
          <span>明細</span>
        </button>
      </div>

      {/* Keep-Style Black-Gold VIP Card (Exact Template) */}
      <section
        className="keep-dark-card rounded-3xl p-5 text-white space-y-3"
        style={{
          background: "linear-gradient(135deg, #161618 0%, #2C2623 100%)",
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-[#F5C563]">
            YUNJI VIP 會員方案
          </span>
          <span className="text-xs font-bold text-[#F5C563]">
            {featuredPlan
              ? `月付 ${formatCurrencyTWD(featuredPlan.priceTwd)}`
              : "首月體驗"}
          </span>
        </div>

        <p className="text-xs text-white/80 leading-relaxed">
          • 全站教練課享 <strong>85 折</strong>（實體／線上／OMO 適用）
          <br />• Gemini AI 拍照辨識與菜單規劃無限次 • 每月加贈雲集幣與免費團課
        </p>

        <button
          type="button"
          onClick={handleToggleVip}
          className="w-full py-2.5 rounded-full bg-[#F5C563] text-[#111111] text-xs font-bold hover:opacity-95 active:scale-[0.99] transition-all"
        >
          {isSubActive
            ? `VIP 生效中（${user.subscription.planName}・點此取消）`
            : "立即開通 VIP 會員"}
        </button>
      </section>

      {/* Tiered Token Top-Up 2x2 Grid (Exact Template) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#111111]">階梯雲集幣儲值</h2>
          <span className="text-xs font-bold text-[#6E6E73] tabular-nums">
            餘額 {formatTokens(tokenBalance)} 幣
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {tokenPacks.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => topUpTokenPack(pack.id)}
              className={`rounded-2xl bg-[#F6F6F7] p-3.5 text-left space-y-1 border active:scale-[0.98] transition-all ${
                pack.isPopular ? "border-[#FF5500]" : "border-transparent"
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-xs">
                <span className="font-bold text-[#111111] tabular-nums">
                  {formatTokens(pack.baseTokens)} 幣
                </span>
                <span className="text-[#FF5500] font-bold">
                  {pack.tag || (pack.isPopular ? "最熱銷" : `送${pack.bonusPercent}%`)}
                </span>
              </div>
              <p className="text-xs font-bold text-[#FF5500] tabular-nums">
                + 送 {formatTokens(pack.bonusTokens)} 贈點
              </p>
              <p className="text-xs text-[#6E6E73] pt-1 tabular-nums">
                {formatCurrencyTWD(pack.priceTwd)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Course Packs & Renewal Anti-Bypass Packages (Exact Template Clean Rows) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#111111]">
            精選課程包與續課優惠
          </h2>
          {courses.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllCourses((v) => !v)}
              className="text-xs font-semibold text-[#6E6E73]"
            >
              {showAllCourses ? "收合" : `全部 (${courses.length})`}
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {displayedCourses.map((course) => {
            const owned = enrolledCourseIds.includes(course.id);
            const finalTokens = isSubActive
              ? Math.round(course.tokenPrice * 0.85)
              : course.tokenPrice;

            return (
              <div
                key={course.id}
                className="rounded-2xl bg-[#F6F6F7] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111111] truncate">
                    {course.title}
                  </p>
                  <p className="text-xs text-[#6E6E73] mt-0.5 truncate">
                    {course.coachName} • {course.lessonsCount} 堂 •{" "}
                    <strong className="text-[#111111] tabular-nums">
                      {formatTokens(finalTokens)} 幣
                    </strong>
                    {isSubActive ? " (VIP 85折)" : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={owned}
                  onClick={() => purchaseCourse(course.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    owned
                      ? "bg-white text-[#6E6E73]"
                      : "bg-[#111111] text-white active:scale-95"
                  }`}
                >
                  {owned ? "已擁有" : "購買"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
