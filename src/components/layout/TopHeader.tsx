"use client";

import React from "react";
import Link from "next/link";
import { useYunjiStore } from "@/store/useYunjiStore";

/**
 * 依設計規範：學員模式全面移除頂部品牌 Logo 欄，讓各頁面保有原生 App 般的乾淨留白；
 * 僅在教練模式下保留輕量「教練模式」切換指示條。
 */
export function TopHeader() {
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);

  if (appRoleMode !== "COACH") {
    return null;
  }

  return (
    <header className="shrink-0 z-30 px-5 pt-4 pb-2 flex items-center justify-end bg-white">
      <Link
        href="/profile"
        className="inline-flex items-center rounded-full bg-[#FF5500]/12 px-3 py-1 text-xs font-bold text-[#FF5500]"
      >
        教練模式
      </Link>
    </header>
  );
}
