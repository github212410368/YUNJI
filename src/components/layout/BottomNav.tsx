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
      className="shrink-0 z-30 bg-white border-t border-border-subtle px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul
        className={cn(
          "grid gap-0.5",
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
                  "flex flex-col items-center justify-center gap-1 py-1 transition-colors select-none",
                  isActive
                    ? "text-[#111111] font-bold"
                    : "text-[#6E6E73] font-medium hover:text-[#111111]"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5",
                    isActive ? "stroke-[2.3]" : "stroke-[1.8]"
                  )}
                />
                <span className="text-xs leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
