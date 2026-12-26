"use client";

import React from "react";
import Link from "next/link";
import { Coins, Plus, Zap } from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { formatTokens } from "@/lib/utils";

export function TopHeader() {
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);

  return (
    <header className="shrink-0 z-30 py-3 px-4 flex items-center justify-between gap-3 bg-bg-glass backdrop-blur-xl border-b border-border-subtle">
      {/* Minimalist Brand Mark */}
      <Link
        href={appRoleMode === "COACH" ? "/coach" : "/home"}
        className="flex items-center gap-2 min-w-0 group focus-visible:outline-none"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-[#FF5500] transition-transform duration-150 group-active:scale-95">
          <Zap className="h-4 w-4 fill-current stroke-[2.2]" />
        </div>
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-base font-extrabold tracking-tight text-[#111111] whitespace-nowrap">
            雲集
          </span>
          <span className="font-display text-[11px] font-bold tracking-wider text-[#FF5500]">
            YUNJI
          </span>
        </div>
      </Link>

      {/* Right: Clean Token Balance Pill (User Mode) or Coach Tag */}
      {appRoleMode === "USER" ? (
        <button
          type="button"
          onClick={() => setWalletModalOpen(true)}
          aria-label="查看 YJ 代幣餘額與錢包"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] pl-2.5 pr-1.5 py-1 border border-border-subtle hover:border-[#111111]/30 active:scale-95 transition-all shrink-0"
        >
          <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
          <span className="font-display text-xs font-extrabold text-[#111111] tabular-nums">
            {formatTokens(tokenBalance)}
          </span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#111111] text-white">
            <Plus className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        </button>
      ) : (
        <Link
          href="/profile"
          className="inline-flex items-center rounded-full bg-[#FF5500]/12 border border-[#FF5500]/30 px-2.5 py-1 text-[11px] font-bold text-[#FF5500] shrink-0"
        >
          教練模式
        </Link>
      )}
    </header>
  );
}
