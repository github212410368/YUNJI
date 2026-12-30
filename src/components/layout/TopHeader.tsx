"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Zap } from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { formatTokens } from "@/lib/utils";

export function TopHeader() {
  const pathname = usePathname();
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);

  // 首頁、日程表、社群、個人頁保持完全純淨，不顯示任何充值／代幣加值元素
  const showBalancePill =
    appRoleMode === "USER" &&
    (pathname?.startsWith("/store") || pathname?.startsWith("/coaches"));

  return (
    <header className="shrink-0 z-30 py-3 px-5 flex items-center justify-between gap-3 bg-bg-glass backdrop-blur-xl border-b border-border-subtle">
      {/* Ultra-Clean Brand Mark (No VIP badge next to logo) */}
      <Link
        href={appRoleMode === "COACH" ? "/coach" : "/home"}
        className="flex items-center gap-2 min-w-0 group focus-visible:outline-none"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-[#FF5500] transition-transform duration-150 group-active:scale-95">
          <Zap className="h-4 w-4 fill-current stroke-[2.2]" />
        </div>
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap">
            雲集
          </span>
          <span className="font-display text-xs font-bold tracking-widest text-[#FF5500]">
            YUNJI
          </span>
        </div>
      </Link>

      {/* Right slot: Clean balance only on Store/Coaches, or Coach Mode tag */}
      {appRoleMode === "COACH" ? (
        <Link
          href="/profile"
          className="inline-flex items-center rounded-full bg-[#FF5500]/12 border border-[#FF5500]/30 px-3 py-1 text-xs font-bold text-[#FF5500] shrink-0"
        >
          教練模式
        </Link>
      ) : showBalancePill ? (
        <button
          type="button"
          onClick={() => setWalletModalOpen(true)}
          aria-label="查看雲集幣餘額與交易明細"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] px-3 py-1.5 border border-border-subtle hover:border-[#111111]/30 active:scale-95 transition-all shrink-0"
        >
          <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
          <span className="font-display text-xs font-bold text-[#111111] tabular-nums">
            {formatTokens(tokenBalance)} 幣
          </span>
        </button>
      ) : (
        <span aria-hidden="true" className="w-8" />
      )}
    </header>
  );
}
