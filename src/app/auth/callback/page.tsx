"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useYunjiStore } from "@/store/useYunjiStore";

function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrateAuth = useYunjiStore((s) => s.hydrateAuth);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        if (active) setErrorMsg("尚未連接雲端驗證服務。");
        return;
      }

      const errorParam =
        searchParams.get("error_description") || searchParams.get("error");
      if (errorParam) {
        if (active) setErrorMsg(`第三方登入未完成：${errorParam}`);
        return;
      }

      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      const code = searchParams.get("code");

      try {
        if (tokenHash && type === "magiclink") {
          const { error } = await sb.auth.verifyOtp({
            token_hash: tokenHash,
            type: "magiclink",
          });
          if (error) {
            if (active) setErrorMsg(`LINE 登入憑證驗證失敗：${error.message}`);
            return;
          }
        } else if (code) {
          const { error } = await sb.auth.exchangeCodeForSession(code);
          if (error) {
            if (active) setErrorMsg(`第三方登入驗證失敗：${error.message}`);
            return;
          }
        } else {
          // Implicit hash flow (#access_token=...) is automatically parsed by detectSessionInUrl
          await sb.auth.getSession();
        }

        const { data } = await sb.auth.getSession();
        if (!data.session?.user) {
          if (active) setErrorMsg("未能取得登入狀態，請返回登入頁重試。");
          return;
        }

        hydrateAuth();
        window.setTimeout(() => {
          if (active) {
            router.replace("/home");
          }
        }, 400);
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "驗證過程發生未知錯誤。"
          );
        }
      }
    };

    void completeAuth();
    return () => {
      active = false;
    };
  }, [searchParams, hydrateAuth, router]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-12 bg-white text-center">
      {errorMsg ? (
        <div className="w-full max-w-xs space-y-5">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#FEF2F2] flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-[#DC2626]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#111111]">認證未完成</h1>
            <p className="text-xs text-[#6E6E73] leading-relaxed">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="w-full py-3 rounded-full bg-[#111111] text-white text-xs font-bold"
          >
            返回登入頁
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <Loader2 className="h-7 w-7 animate-spin text-[#FF5500] mx-auto" />
          <div className="space-y-1">
            <h1 className="text-base font-bold text-[#111111]">
              正在完成帳號認證
            </h1>
            <p className="text-xs text-[#6E6E73]">
              同步您的雲集個人檔案與課表中，請稍候...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-full flex flex-col items-center justify-center bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-[#FF5500]" />
        </div>
      }
    >
      <AuthCallbackInner />
    </Suspense>
  );
}
