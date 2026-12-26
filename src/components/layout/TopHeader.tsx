"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coins,
  Moon,
  Plus,
  Share2,
  ShieldCheck,
  Sun,
  SunMoon,
  Zap,
} from "lucide-react";
import { isAdminEmail } from "@/lib/admin";
import { useYunjiStore } from "@/store/useYunjiStore";
import { formatTokens } from "@/lib/utils";
import type { AppRoleMode } from "@/types/yunji";

export function TopHeader() {
  const router = useRouter();
  const user = useYunjiStore((s) => s.user);
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const setAppRoleMode = useYunjiStore((s) => s.setAppRoleMode);
  const setWalletModalOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const themePreference = useYunjiStore((s) => s.themePreference);
  const cycleThemePreference = useYunjiStore((s) => s.cycleThemePreference);
  const showToast = useYunjiStore((s) => s.showToast);

  const isSuperAdmin = Boolean(user.isAdmin) || isAdminEmail(user.email);

  const handleSwitchMode = (nextMode: AppRoleMode) => {
    if (nextMode === appRoleMode) return;
    setAppRoleMode(nextMode);
    router.push(nextMode === "COACH" ? "/coach" : "/home");
  };

  const handleShareApp = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    const shareData = {
      title: "雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練",
      text: "快來試用雲集 YUNJI！支援 AI 拍照算熱量、三層級教練預約與視訊健身課。",
      url: shareUrl,
    };

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast("已複製 App 分享網址，可直接貼到 LINE 分享！", "lime");
      }
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <header className="shrink-0 z-30 py-2.5 px-2.5 sm:px-3.5 flex items-center justify-between gap-1.5 bg-bg-glass backdrop-blur-xl border-b border-border-subtle">
      {/* Minimalist Brand Mark */}
      <Link
        href={appRoleMode === "COACH" ? "/coach" : "/home"}
        className="flex items-center gap-1 min-w-0 group focus-visible:outline-none shrink-0"
      >
        <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-[#FF5500] transition-transform duration-150 group-active:scale-95">
          <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current stroke-[2.2]" />
        </div>
        <span className="text-sm sm:text-[15px] font-extrabold tracking-tight text-[#111111] whitespace-nowrap">
          雲集
        </span>
      </Link>

      {/* Center: Quick User / Coach Mode Switcher */}
      <div
        role="group"
        aria-label="切換用戶或教練模式"
        className="inline-flex items-center rounded-full bg-[#F5F6F8] border border-border-subtle p-0.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => handleSwitchMode("USER")}
          className={`rounded-full px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-bold transition-all ${
            appRoleMode === "USER"
              ? "bg-[#111111] text-white shadow-xs"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          用戶
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode("COACH")}
          className={`rounded-full px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-bold transition-all ${
            appRoleMode === "COACH"
              ? "bg-[#FF5500] text-white shadow-xs"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          我是教練
        </button>
      </div>

      {/* Right: Admin Shortcut (only yunji.gym@gmail.com) + Theme + Share + Token Balance Pill */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {isSuperAdmin && (
          <Link
            href="/admin"
            aria-label="開啟雲集營運管理後台"
            title="營運後台"
            className="inline-flex items-center gap-1 h-7 sm:h-8 rounded-full bg-[#111111] px-2 text-[10.5px] sm:text-[11px] font-bold text-white hover:bg-[#27272A] active:scale-95 transition-all"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#FF5500]" />
            <span>後台</span>
          </Link>
        )}

        <button
          type="button"
          onClick={cycleThemePreference}
          aria-label="切換日間白色／夜間黑色／自動隨時間色調"
          title={
            themePreference === "auto"
              ? "色調：隨時間自動切換（點擊改日間白）"
              : themePreference === "light"
                ? "色調：日間純白（點擊改夜間黑）"
                : "色調：夜間深色（點擊改自動）"
          }
          className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#F5F6F8] border border-border-subtle text-[#52525B] hover:text-[#111111] active:scale-95 transition-all"
        >
          {themePreference === "light" ? (
            <Sun className="h-3.5 w-3.5 text-[#FF5500]" />
          ) : themePreference === "dark" ? (
            <Moon className="h-3.5 w-3.5 text-[#FF5500]" />
          ) : (
            <SunMoon className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleShareApp()}
          aria-label="分享雲集 App 連結"
          title="分享 App"
          className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#F5F6F8] border border-border-subtle text-[#52525B] hover:text-[#111111] active:scale-95 transition-all"
        >
          <Share2 className="h-3.5 w-3.5" />
        </button>

        {appRoleMode === "USER" && (
          <button
            type="button"
            onClick={() => setWalletModalOpen(true)}
            aria-label="查看 YJ 代幣餘額與錢包"
            className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] pl-1.5 pr-1 sm:pl-2 sm:pr-1.5 py-0.5 sm:py-1 border border-border-subtle hover:border-[#111111]/30 active:scale-95 transition-all"
          >
            <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#FF5500]" />
            <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#111111] tabular-nums">
              {formatTokens(tokenBalance)}
            </span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#111111] text-white">
              <Plus className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
