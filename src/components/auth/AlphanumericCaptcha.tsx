"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";

// 排除容易混淆字元 (0/O/1/I/L)
const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCaptchaCode(length = 5): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * CAPTCHA_CHARS.length);
    out += CAPTCHA_CHARS[idx];
  }
  return out;
}

interface AlphanumericCaptchaProps {
  code: string;
  value: string;
  onChange: (next: string) => void;
  onRefresh: () => void;
  label?: string;
}

export function AlphanumericCaptcha({
  code,
  value,
  onChange,
  onRefresh,
  label = "圖形驗證碼（英數混合）",
}: AlphanumericCaptchaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCaptcha = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clean light-gray background
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#F6F6F7";
    ctx.fillRect(0, 0, width, height);

    // Subtle interference lines
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255,85,0,0.28)" : "rgba(17,17,17,0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.stroke();
    }

    // Subtle noise dots
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(255,85,0,0.35)" : "rgba(110,110,115,0.35)";
      ctx.beginPath();
      ctx.arc(
        Math.random() * width,
        Math.random() * height,
        1.1,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Draw each character with slight rotation & vertical offset
    const step = width / (code.length + 0.8);
    const palette = ["#111111", "#27272A", "#FF5500", "#18181B", "#3F3F46"];

    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      ctx.save();
      const x = step * (i + 0.85);
      const y = height / 2 + (Math.random() * 6 - 3);
      const angle = (Math.random() * 28 - 14) * (Math.PI / 180);
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = "700 21px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = palette[i % palette.length];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }, [code]);

  useEffect(() => {
    drawCaptcha();
  }, [drawCaptcha]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#111111]">{label}</label>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6E6E73] hover:text-[#111111]"
        >
          <RefreshCw className="h-3 w-3" />
          換一張
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <input
          type="text"
          inputMode="text"
          autoComplete="off"
          maxLength={6}
          required
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="輸入右側英數"
          className="flex-1 h-11 rounded-2xl bg-[#F6F6F7] px-3.5 text-sm font-bold tracking-widest text-[#111111] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
        />
        <button
          type="button"
          onClick={onRefresh}
          title="點擊更換圖形驗證碼"
          className="shrink-0 rounded-2xl overflow-hidden border border-border-subtle active:scale-95 transition-transform"
        >
          <canvas
            ref={canvasRef}
            width={118}
            height={44}
            className="block w-[118px] h-[44px]"
          />
        </button>
      </div>
    </div>
  );
}
