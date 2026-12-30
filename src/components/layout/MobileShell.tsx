"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import { TopHeader } from "./TopHeader";
import { BottomNav } from "./BottomNav";
import { WalletDrawer } from "./WalletDrawer";
import { HabitLogComposerModal } from "@/components/community/HabitLogComposerModal";
import { useYunjiStore } from "@/store/useYunjiStore";
import { resolveActiveTheme } from "@/lib/timeGreeting";
import { Badge } from "@/components/ui";

interface MobileShellProps {
  children: React.ReactNode;
}

export function MobileShell({ children }: MobileShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const authHydrated = useYunjiStore((s) => s.authHydrated);
  const currentAccount = useYunjiStore((s) => s.currentAccount);
  const appRoleMode = useYunjiStore((s) => s.appRoleMode);
  const hydrateAuth = useYunjiStore((s) => s.hydrateAuth);

  const toast = useYunjiStore((s) => s.toast);
  const isFoodScannerOpen = useYunjiStore((s) => s.isFoodScannerOpen);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);
  const themePreference = useYunjiStore((s) => s.themePreference);

  const isLoginRoute = pathname === "/login";
  const isImmersiveSession = pathname?.startsWith("/session/");
  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    hydrateAuth();
  }, [hydrateAuth]);

  // Apply Daytime Light / Nighttime Dark theme class automatically by local time
  useEffect(() => {
    const applyTheme = () => {
      const resolved = resolveActiveTheme(themePreference, new Date());
      document.documentElement.classList.toggle("theme-dark", resolved === "dark");
    };
    applyTheme();
    const timer = window.setInterval(applyTheme, 60_000);
    return () => window.clearInterval(timer);
  }, [themePreference]);

  useEffect(() => {
    if (!authHydrated) return;

    if (!currentAccount && !isLoginRoute) {
      router.replace("/login");
    } else if (currentAccount && isLoginRoute) {
      router.replace(appRoleMode === "COACH" ? "/coach" : "/home");
    }
  }, [authHydrated, currentAccount, isLoginRoute, appRoleMode, router]);

  const hideChrome = isLoginRoute || isImmersiveSession || isAdminRoute;
  // 首頁與社群頁已有專屬主按鈕，避免右下浮動按鈕造成視覺雜亂
  const showFoodFab =
    !hideChrome &&
    !isFoodScannerOpen &&
    Boolean(currentAccount) &&
    appRoleMode === "USER" &&
    pathname !== "/home" &&
    pathname !== "/community" &&
    pathname !== "/schedule";

  const isRedirecting =
    !authHydrated ||
    (!currentAccount && !isLoginRoute) ||
    (Boolean(currentAccount) && isLoginRoute);

  return (
    <div className="desktop-stage-bg min-h-[100dvh] w-full flex items-center justify-center sm:py-5 sm:px-6">
      <div
        className={
          isAdminRoute
            ? "w-full max-w-5xl flex items-start justify-center"
            : "w-full max-w-5xl flex items-center justify-center gap-12"
        }
      >
        {/* Desktop-only Minimalist Preview Context */}
        {!isAdminRoute && (
          <aside className="hidden xl:flex flex-col max-w-xs space-y-5 text-left">
          <Badge variant="orange" size="md" dot className="w-fit">
            純白極簡運動版 • 雙模式 App
          </Badge>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111111] leading-tight">
              雲集 <span className="text-[#FF5500] font-display">YUNJI</span>
            </h1>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
              支援用戶模式與教練模式（我是教練）一鍵切換，整合登入註冊、客戶預約排程、負責課程與 AI 拍照識食。
            </p>
          </div>
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-3 rounded-2xl bg-white border border-border-subtle px-3.5 py-2.5 shadow-card">
              <Smartphone className="h-4 w-4 text-[#111111] shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-[#111111]">完整登入／註冊／登出</p>
                <p className="text-[#71717A]">新用戶需註冊，已有帳號直接登入</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white border border-border-subtle px-3.5 py-2.5 shadow-card">
              <Layers className="h-4 w-4 text-[#FF5500] shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-[#111111]">用戶 ⇄ 教練雙模式</p>
                <p className="text-[#71717A]">一鍵檢視客戶預約排程與負責課程</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white border border-border-subtle px-3.5 py-2.5 shadow-card">
              <ShieldCheck className="h-4 w-4 text-[#111111] shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-[#111111]">Gemini AI 視覺識食</p>
                <p className="text-[#71717A]">自動壓縮辨識台灣飲食與三大營養素</p>
              </div>
            </div>
          </div>
        </aside>
        )}

        {/* Clean White Mobile Device Frame (expands to full responsive console on /admin) */}
        <div
          className={
            isAdminRoute
              ? "relative flex flex-col w-full min-h-[100dvh] sm:min-h-[calc(100dvh-2.5rem)] bg-white sm:rounded-[28px] sm:border sm:border-black/10 sm:shadow-[0_24px_70px_rgba(15,23,42,0.10)] overflow-hidden"
              : "relative flex flex-col w-full sm:w-[420px] h-[100dvh] sm:h-[min(860px,calc(100dvh-2.5rem))] bg-white sm:rounded-[36px] sm:border sm:border-black/10 sm:shadow-[0_24px_70px_rgba(15,23,42,0.12)] overflow-hidden"
          }
        >
          {!hideChrome && Boolean(currentAccount) && <TopHeader />}

          {/* Main Scrollable Viewport */}
          <main
            className={
              isImmersiveSession
                ? "flex-1 flex flex-col overflow-hidden"
                : isLoginRoute
                ? "flex-1 overflow-y-auto overflow-x-hidden no-scrollbar bg-white"
                : "flex-1 overflow-y-auto overflow-x-hidden no-scrollbar px-4 pt-4 pb-16 bg-white"
            }
          >
            {isRedirecting ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 bg-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500] animate-pulse">
                  <Zap className="h-6 w-6 fill-current" />
                </div>
                <p className="text-xs font-semibold text-text-muted">
                  正在載入雲集 YUNJI...
                </p>
              </div>
            ) : (
              children
            )}
          </main>

          {/* Minimalist Floating Quick Shortcut: 拍照記熱量 (User Mode Only) */}
          {showFoodFab && (
            <button
              type="button"
              onClick={() => setFoodScannerOpen(true)}
              aria-label="拍照記熱量"
              className="absolute bottom-[74px] right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-3.5 py-2.5 text-xs font-bold shadow-[0_8px_24px_rgba(17,17,17,0.22)] hover:bg-[#27272A] active:scale-95 transition-all"
            >
              <Camera className="h-3.5 w-3.5 text-[#FF5500]" />
              <span>拍照記熱量</span>
            </button>
          )}

          {!hideChrome && Boolean(currentAccount) && <BottomNav />}

          {/* Crisp In-app Toast Notification */}
          {toast && (
            <div className="pointer-events-none absolute top-[68px] inset-x-4 z-50 flex justify-center">
              <div
                className={`flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold shadow-lg border ${
                  toast.tone === "orange"
                    ? "bg-[#FF5500] text-white border-[#FF5500]"
                    : "bg-[#111111] text-white border-[#111111]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FF5500]" />
                <span>{toast.text}</span>
              </div>
            </div>
          )}

          {/* Wallet Quick Sheet */}
          <WalletDrawer />

          {/* Global AI Food Scanner & Habit Composer Modal */}
          <HabitLogComposerModal
            isOpen={isFoodScannerOpen}
            onClose={() => setFoodScannerOpen(false)}
          />
        </div>
      </div>
    </div>
  );
}
