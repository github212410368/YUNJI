"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useYunjiStore } from "@/store/useYunjiStore";
import { formatTokens } from "@/lib/utils";

export function TopHeader() {
  const pathname = usePathname();
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);

  // 完全比照範本：首頁／日程表／社群／我的保持零充值純淨，僅在教練／商城顯示極簡代幣餘額
  const showBalancePill =
    appRoleMode === "USER" &&
    (pathname?.startsWith("/store") || pathname?.startsWith("/coaches"));

  return (
    <header className="shrink-0 z-30 px-5 py-3.5 flex items-center justify-between gap-3 bg-bg-glass backdrop-blur-xl border-b border-border-subtle">
      {/* Pure Minimalist Wordmark (Exact Template Match — No noisy icon box or VIP tag) */}
      <Link
        href={appRoleMode === "COACH" ? "/coach" : "/home"}
        className="flex items-baseline gap-1.5 min-w-0 focus-visible:outline-none"
      >
        <span className="text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap">
          雲集
        </span>
        <span className="font-display text-xs font-bold tracking-widest text-[#FF5500]">
          YUNJI
        </span>
      </Link>

      {/* Right slot */}
      {appRoleMode === "COACH" ? (
        <Link
          href="/profile"
          className="inline-flex items-center rounded-full bg-[#FF5500]/12 px-3 py-1 text-xs font-bold text-[#FF5500] shrink-0"
        >
          教練模式
        </Link>
      ) : showBalancePill ? (
        <button
          type="button"
          onClick={() => setWalletModalOpen(true)}
          aria-label="查看雲集幣餘額與交易明細"
          className="inline-flex items-center rounded-full bg-[#F6F6F7] px-3 py-1 text-xs font-bold text-[#111111] tabular-nums hover:opacity-80 active:scale-95 transition-all shrink-0"
        >
          {formatTokens(tokenBalance)} 幣
        </button>
      ) : (
        <span aria-hidden="true" className="w-6" />
      )}
    </header>
  );
}
