"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { TopHeader } from "./TopHeader";
import { BottomNav } from "./BottomNav";
import { WalletDrawer } from "./WalletDrawer";
import { HabitLogComposerModal } from "@/components/community/HabitLogComposerModal";
import { useYunjiStore } from "@/store/useYunjiStore";
import { resolveActiveTheme } from "@/lib/timeGreeting";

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
  const isAuthCallbackRoute = pathname?.startsWith("/auth/");
  const isPublicLegalRoute = pathname === "/privacy" || pathname === "/terms";
  const isPublicRoute =
    isLoginRoute || isAuthCallbackRoute || isPublicLegalRoute;
  const isImmersiveSession = pathname?.startsWith("/session/");
  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    hydrateAuth();
  }, [hydrateAuth]);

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

    if (!currentAccount && !isPublicRoute) {
      router.replace("/login");
    } else if (currentAccount && isLoginRoute) {
      router.replace(appRoleMode === "COACH" ? "/coach" : "/home");
    }
  }, [authHydrated, currentAccount, isLoginRoute, isPublicRoute, appRoleMode, router]);

  const hideChrome = isPublicRoute || isImmersiveSession || isAdminRoute;

  const isRedirecting =
    (!authHydrated && !isPublicLegalRoute && !isAuthCallbackRoute) ||
    (authHydrated && !currentAccount && !isPublicRoute) ||
    (authHydrated && Boolean(currentAccount) && isLoginRoute);

  return (
    <div className="desktop-stage-bg min-h-[100dvh] w-full flex items-center justify-center sm:py-5 sm:px-6">
      <div
        className={
          isAdminRoute
            ? "w-full max-w-5xl flex items-start justify-center"
            : "w-full flex items-center justify-center"
        }
      >
        {/* Clean Minimalist Mobile Frame (Exact Template Proportions: 392px on desktop, full viewport on mobile) */}
        <div
          className={
            isAdminRoute
              ? "relative flex flex-col w-full min-h-[100dvh] sm:min-h-[calc(100dvh-2.5rem)] bg-white sm:rounded-[28px] sm:border sm:border-black/10 sm:shadow-2xl overflow-hidden"
              : "relative flex flex-col w-full sm:w-[396px] h-[100dvh] sm:h-[min(820px,calc(100dvh-2.5rem))] bg-white sm:rounded-[38px] sm:border sm:border-black/10 sm:shadow-[0_24px_70px_rgba(15,23,42,0.14)] overflow-hidden"
          }
        >
          {!hideChrome && Boolean(currentAccount) && <TopHeader />}

          {/* Main Scrollable Viewport with generous airy spacing */}
          <main
            className={
              isImmersiveSession
                ? "flex-1 flex flex-col overflow-hidden"
                : isPublicRoute
                ? "flex-1 overflow-y-auto overflow-x-hidden no-scrollbar bg-white"
                : "flex-1 overflow-y-auto overflow-x-hidden no-scrollbar px-5 pt-6 pb-8 bg-white"
            }
          >
            {isRedirecting ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 bg-white">
                <span className="text-lg font-bold tracking-tight text-[#111111]">
                  雲集 <span className="text-[#FF5500] text-xs tracking-widest">YUNJI</span>
                </span>
                <p className="text-xs text-text-muted">載入中...</p>
              </div>
            ) : (
              children
            )}
          </main>

          {!hideChrome && Boolean(currentAccount) && <BottomNav />}

          {/* Crisp In-app Toast */}
          {toast && (
            <div className="pointer-events-none absolute bottom-20 inset-x-4 z-50 flex justify-center">
              <div
                className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-xl ${
                  toast.tone === "orange"
                    ? "bg-[#FF5500] text-white"
                    : "bg-[#111111] text-white"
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
