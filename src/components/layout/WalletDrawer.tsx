"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, Coins, Sparkles, X } from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { Badge, Button } from "@/components/ui";
import { formatCurrencyTWD, formatTokens } from "@/lib/utils";

export function WalletDrawer() {
  const isOpen = useYunjiStore((s) => s.isWalletModalOpen);
  const setOpen = useYunjiStore((s) => s.setWalletModalOpen);
  const tokenBalance = useYunjiStore((s) => s.tokenBalance);
  const tokenPacks = useYunjiStore((s) => s.tokenPacks);
  const transactions = useYunjiStore((s) => s.transactions);
  const topUpTokenPack = useYunjiStore((s) => s.topUpTokenPack);

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-h-[85%] flex flex-col rounded-t-3xl bg-white border-t border-border-subtle p-5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7] shrink-0" />

        <div className="flex items-center justify-between mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#FF5500]">
              <Coins className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#111111]">
                雲集代幣錢包
              </h3>
              <p className="text-[11px] text-text-muted">
                階梯儲值多買多送・每筆課費透明拆帳（15%–30%）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="關閉錢包"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar space-y-4">
          {/* Clean Charcoal Balance Hero */}
          <div className="rounded-2xl bg-[#111111] text-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/70">當前可用餘額</span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                1 幣 ≈ NT$ 1
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold text-white tabular-nums">
                {formatTokens(tokenBalance)}
              </span>
              <span className="text-xs font-bold tracking-wider text-[#FF5500]">
                雲集幣 (YJ)
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              {tokenPacks.slice(0, 4).map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => topUpTokenPack(pack.id)}
                  className={`rounded-xl p-2.5 text-left border transition-all active:scale-95 ${
                    pack.isPopular
                      ? "bg-[#FF5500] border-[#FF5500] text-white"
                      : "bg-white/10 border-white/15 text-white hover:bg-white/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-xs font-extrabold">
                      +{formatTokens(pack.totalTokens)} 幣
                    </span>
                    <span className="text-[10px] font-bold opacity-90">
                      +{pack.bonusPercent}%
                    </span>
                  </div>
                  <p className="text-[10px] opacity-80 mt-0.5">
                    {formatCurrencyTWD(pack.priceTwd)}（送 {pack.bonusTokens}）
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Transactions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-[#111111]">
                代幣流水與拆帳紀錄
              </p>
              <Badge variant="default">共 {transactions.length} 筆</Badge>
            </div>
            <div className="space-y-2">
              {transactions.length === 0 && (
                <div className="rounded-xl bg-[#F5F6F8] p-4 text-center">
                  <p className="text-xs font-semibold text-[#111111]">
                    尚無任何代幣交易紀錄
                  </p>
                  <p className="text-[10px] text-text-muted mt-0.5">
                    點擊上方階梯儲值包或完成每日打卡即可累積雲集幣
                  </p>
                </div>
              )}
              {transactions.slice(0, 6).map((tx) => {
                const isEarn = tx.amount > 0;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 py-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isEarn
                              ? "bg-[#111111] text-white"
                              : "bg-[#FFF1EB] text-[#FF5500]"
                          }`}
                        >
                          {isEarn ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111111] truncate">
                            {tx.title}
                          </p>
                          <p className="text-[10px] text-text-muted">
                            {tx.timestamp} • 餘額 {formatTokens(tx.balanceAfter)} 幣
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-display text-xs font-extrabold tabular-nums shrink-0 ${
                          isEarn ? "text-[#111111]" : "text-[#FF5500]"
                        }`}
                      >
                        {isEarn ? `+${tx.amount}` : tx.amount} YJ
                      </span>
                    </div>

                    {tx.revenueSplit && (
                      <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1 text-[10px] text-text-muted border border-border-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-2.5 w-2.5 text-[#FF5500]" />
                          平台抽成 {Math.round(tx.revenueSplit.platformFeeRate * 100)}%（
                          {tx.revenueSplit.platformFeeTokens} 幣）
                        </span>
                        <span className="text-[#111111] font-semibold">
                          教練實得 {tx.revenueSplit.coachNetTokens} 幣
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            fullWidth
            onClick={() => setOpen(false)}
          >
            關閉
          </Button>
        </div>
      </div>
    </div>
  );
}
