"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  Flame,
  Home,
  ShoppingBag,
  TrendingUp,
  UserRound,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  alsoMatchPrefixes?: string[];
}

const USER_NAV_ITEMS: NavItem[] = [
  {
    href: "/home",
    label: "今日",
    icon: Home,
    alsoMatchPrefixes: ["/schedule", "/ai-advisor"],
  },
  { href: "/coaches", label: "教練", icon: Zap },
  { href: "/community", label: "社群", icon: Flame },
  { href: "/store", label: "商城", icon: ShoppingBag },
  { href: "/profile", label: "我的", icon: UserRound },
];

const COACH_NAV_ITEMS: NavItem[] = [
  { href: "/coach", label: "客戶排程", icon: CalendarClock, exact: true },
  { href: "/coach/courses", label: "負責課程", icon: BookOpen },
  { href: "/coach/earnings", label: "收益拆帳", icon: TrendingUp },
  { href: "/profile", label: "我的", icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const items = appRoleMode === "COACH" ? COACH_NAV_ITEMS : USER_NAV_ITEMS;

  return (
    <nav
      aria-label={appRoleMode === "COACH" ? "教練模式導覽列" : "主導覽列"}
      className="shrink-0 z-30 bg-white/95 backdrop-blur-2xl border-t border-border-subtle px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <ul
        className={cn(
          "grid gap-1",
          appRoleMode === "COACH" ? "grid-cols-4" : "grid-cols-5"
        )}
      >
        {items.map(({ href, label, icon: Icon, exact, alsoMatchPrefixes }) => {
          const isActive = exact
            ? pathname === href
            : pathname === href ||
              pathname?.startsWith(`${href}/`) ||
              Boolean(
                alsoMatchPrefixes?.some(
                  (p) => pathname === p || pathname?.startsWith(`${p}/`)
                )
              );

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-all duration-150 select-none",
                  isActive
                    ? "text-[#111111]"
                    : "text-[#9CA3AF] hover:text-[#52525B]"
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 h-[2.5px] w-6 rounded-full bg-[#FF5500]"
                  />
                )}
                <Icon
                  className={cn(
                    "h-[20px] w-[20px] transition-transform duration-150",
                    isActive ? "stroke-[2.4]" : "stroke-[1.75]"
                  )}
                />
                <span
                  className={cn(
                    "text-[11px] leading-none tracking-wide",
                    isActive ? "font-bold text-[#111111]" : "font-medium"
                  )}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
