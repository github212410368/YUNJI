"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Flame,
  HeartPulse,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Radio,
  ScanLine,
  Sparkles,
  Star,
  UserRound,
  Video,
  VideoOff,
  Wifi,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { Badge, Button } from "@/components/ui";

interface PostureCue {
  id: number;
  tone: "lime" | "orange" | "cyan";
  speaker: "AI 智能矯正" | "教練即時提示";
  text: string;
  score: number;
}

const POSTURE_CUES: PostureCue[] = [
  {
    id: 1,
    tone: "lime",
    speaker: "AI 智能矯正",
    text: "核心收緊得非常棒！脊椎維持完美中立位，節奏穩定。",
    score: 95,
  },
  {
    id: 2,
    tone: "orange",
    speaker: "教練即時提示",
    text: "注意左膝微向內扣 — 下蹲時想像把雙腳掌微微向外旋開地面！",
    score: 88,
  },
  {
    id: 3,
    tone: "cyan",
    speaker: "AI 智能矯正",
    text: "離心下放放慢至 2 秒，臀大肌與腿後側張力提升 18%。",
    score: 93,
  },
  {
    id: 4,
    tone: "lime",
    speaker: "教練即時提示",
    text: "最後 30 秒衝刺！吐氣發力站起，肩膀放鬆不要聳肩！",
    score: 97,
  },
];

const FEEDBACK_TAGS = [
  "口令清晰易懂",
  "動作矯正超精準",
  "強度節奏剛剛好",
  "氛圍很有動力",
];

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function VideoSessionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const sessions = useYunjiStore((s) => s.sessions);
  const coaches = useYunjiStore((s) => s.coaches);
  const user = useYunjiStore((s) => s.user);
  const completeSessionWithReview = useYunjiStore(
    (s) => s.completeSessionWithReview
  );
  const showToast = useYunjiStore((s) => s.showToast);

  const session = useMemo(() => {
    return (
      sessions.find((s) => s.id === params?.id) ||
      sessions[0]
    );
  }, [sessions, params?.id]);

  const coach = useMemo(() => {
    return (
      coaches.find((c) => c.id === session?.coachId) || coaches[0]
    );
  }, [coaches, session]);

  // Interactive video room states
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [aiOverlayOn, setAiOverlayOn] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [remainingSeconds, setRemainingSeconds] = useState(29 * 60 + 48);
  const [cueIndex, setCueIndex] = useState(0);
  const [heartRate, setHeartRate] = useState(146);

  // End-of-session rating modal states
  const [showEndModal, setShowEndModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "口令清晰易懂",
    "動作矯正超精準",
  ]);
  const [comment, setComment] = useState("");

  // Live countdown ticker
  useEffect(() => {
    if (!timerRunning || showEndModal) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, showEndModal]);

  // Cycle posture correction subtitles & subtle live heart-rate variation
  useEffect(() => {
    if (!timerRunning || showEndModal) return;
    const id = window.setInterval(() => {
      setCueIndex((prev) => (prev + 1) % POSTURE_CUES.length);
      setHeartRate((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2;
        return Math.min(168, Math.max(132, prev + delta));
      });
    }, 5500);
    return () => window.clearInterval(id);
  }, [timerRunning, showEndModal]);

  const activeCue = POSTURE_CUES[cueIndex];

  const toggleFeedbackTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmitReview = () => {
    completeSessionWithReview({
      sessionId: session.id,
      rating,
      tags: selectedTags,
      comment: comment.trim() || undefined,
      durationMin: 30,
    });
    router.push("/home");
  };

  return (
    <div
      style={
        {
          "--color-bg-primary": "#09090b",
          "--color-bg-secondary": "#141418",
          "--color-bg-elevated": "#1f1f25",
          "--color-text-primary": "#ffffff",
          "--color-text-secondary": "#a1a1aa",
          "--color-text-muted": "#71717a",
          "--color-text-inverse": "#ffffff",
          "--color-brand-lime": "#ff5500",
          "--color-brand-lime-dim": "rgba(255, 85, 0, 0.16)",
          "--color-brand-cyan": "#e4e4e7",
          "--color-border-subtle": "rgba(255, 255, 255, 0.12)",
          "--color-border-strong": "rgba(255, 255, 255, 0.22)",
        } as React.CSSProperties
      }
      className="relative flex-1 flex flex-col bg-[#09090b] text-white overflow-hidden select-none"
    >
      {/* ===================================================================== */}
      {/* 主畫面教練視角佔位區（Full-Bleed Simulated Live Coach Studio View）    */}
      {/* ===================================================================== */}
      <div className="relative flex-1 flex flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,_rgba(200,255,0,0.12),_rgba(14,19,29,0.96)_48%,_#05070b_100%)]">
        {/* Subtle studio perspective grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />

        {/* Top Live HUD Bar */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2 bg-gradient-to-b from-black/80 via-black/45 to-transparent">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="返回上一頁"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-text-primary hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Badge variant="danger" dot>
                  <Radio className="h-2.5 w-2.5" />
                  LIVE
                </Badge>
                <span className="font-display text-[10px] text-text-secondary">
                  {session.meetingRoomCode}
                </span>
              </div>
              <p className="text-xs font-bold text-text-primary truncate mt-0.5">
                {session.courseTitle}
              </p>
            </div>
          </div>

          {/* Interactive Countdown Timer Pill */}
          <button
            type="button"
            onClick={() => setTimerRunning((prev) => !prev)}
            title="點擊暫停／繼續倒數計時"
            className="flex items-center gap-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-brand-lime/40 px-2.5 py-1.5 shrink-0 hover:border-brand-lime"
          >
            {timerRunning ? (
              <Pause className="h-3 w-3 text-brand-lime" />
            ) : (
              <Play className="h-3 w-3 text-brand-orange fill-current" />
            )}
            <span className="font-display text-sm font-extrabold text-brand-lime tabular-nums">
              {formatCountdown(remainingSeconds)}
            </span>
          </button>
        </header>

        {/* Live Telemetry Strip (Heart Rate, AI Score, Connection) */}
        <div className="relative z-20 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] font-display font-bold text-rose-400">
              <HeartPulse className="h-3.5 w-3.5 animate-pulse" />
              {heartRate} BPM
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-brand-lime/30 px-2.5 py-1 text-[11px] font-display font-bold text-brand-lime">
              <Activity className="h-3.5 w-3.5" />
              AI 評分 {activeCue.score}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-2 py-1 text-[10px] text-emerald-400 font-display">
            <Wifi className="h-3 w-3" />
            HD 24ms
          </span>
        </div>

        {/* Center Coach Camera Stage Placeholder */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          {/* AI Posture Tracking Reticle Overlay */}
          {aiOverlayOn && (
            <div className="pointer-events-none absolute inset-x-10 inset-y-6 rounded-3xl border border-dashed border-brand-lime/30">
              <span className="absolute -top-2.5 left-3 rounded-md bg-bg-primary/90 px-1.5 py-0.5 font-display text-[9px] font-bold tracking-wider text-brand-lime border border-brand-lime/30">
                AI POSE TRACKING ACTIVE
              </span>
              {/* Corner Reticles */}
              <span className="absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-brand-lime rounded-tl-xl" />
              <span className="absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 border-brand-lime rounded-tr-xl" />
              <span className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-brand-lime rounded-bl-xl" />
              <span className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-brand-lime rounded-br-xl" />
            </div>
          )}

          {/* Simulated Coach Live Feed Centerpiece */}
          <div className="relative mb-3">
            <div className="absolute -inset-4 rounded-full bg-brand-lime/15 blur-2xl animate-pulse-slow" />
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${coach.avatarGradient} font-display text-2xl font-extrabold text-text-inverse shadow-2xl ring-2 ring-brand-lime/50`}
            >
              {coach.avatarInitials}
            </div>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-bg-primary/95 border border-brand-lime/40 px-2.5 py-0.5 text-[10px] font-bold text-brand-lime">
              主畫面・教練視角
            </span>
          </div>

          <h2 className="text-base font-extrabold text-text-primary mt-2">
            {coach.name} {coach.englishName}
          </h2>
          <p className="text-[11px] text-text-secondary mt-0.5">
            {coach.tierLabel} • {session.format === "ONE_ON_ONE" ? "1對1 即時視訊指導" : `多人小班 (${session.enrolledCount}/${session.maxParticipants})`}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] text-text-muted">
            <Flame className="h-3 w-3 text-brand-orange" />
            第 3 / 4 組 • 高腳杯深蹲與核心抗旋轉
          </p>
        </div>

        {/* Bottom Overlay Area: Posture Correction Subtitles + PiP Learner Camera */}
        <div className="relative z-20 px-3.5 pb-3.5 flex items-end gap-2.5">
          {/* 動作矯正即時提示字幕區 */}
          <button
            type="button"
            onClick={() =>
              setCueIndex((prev) => (prev + 1) % POSTURE_CUES.length)
            }
            title="點擊切換下一則動作矯正提示"
            className={`flex-1 rounded-2xl backdrop-blur-xl p-3 text-left border transition-all active:scale-[0.99] ${
              activeCue.tone === "lime"
                ? "bg-[#121c0b]/90 border-brand-lime/45"
                : activeCue.tone === "orange"
                ? "bg-[#261409]/90 border-brand-orange/50"
                : "bg-[#0a1d26]/90 border-cyan-400/45"
            }`}
          >
            <div className="flex items-center justify-between gap-1 mb-1">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wide ${
                  activeCue.tone === "lime"
                    ? "text-brand-lime"
                    : activeCue.tone === "orange"
                    ? "text-brand-orange"
                    : "text-brand-cyan"
                }`}
              >
                {activeCue.tone === "orange" ? (
                  <AlertTriangle className="h-3 w-3" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {activeCue.speaker}
              </span>
              <span className="text-[9px] text-text-muted">點擊切換提示</span>
            </div>
            <p className="text-xs font-semibold text-text-primary leading-relaxed">
              {activeCue.text}
            </p>
          </button>

          {/* 右下角學員鏡頭預覽（PiP Window） */}
          <div className="relative h-32 w-24 shrink-0 rounded-2xl overflow-hidden border border-white/20 bg-bg-secondary shadow-2xl flex flex-col items-center justify-center">
            {camOn ? (
              <>
                <div className="absolute inset-0 bg-gradient-to-br from-[#1b2434] via-[#111622] to-[#0a0e16]" />
                {aiOverlayOn && (
                  <div className="pointer-events-none absolute inset-2 rounded-xl border border-brand-cyan/40" />
                )}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-lime-dim border border-brand-lime/40 text-brand-lime font-bold text-xs">
                    {user.avatarInitials}
                  </div>
                  <span className="mt-1.5 text-[10px] font-semibold text-text-primary">
                    學員鏡頭
                  </span>
                </div>
                <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  ON
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-text-muted px-2 text-center">
                <VideoOff className="h-5 w-5 text-rose-400 mb-1" />
                <span className="text-[10px] font-semibold">鏡頭已關閉</span>
              </div>
            )}

            {!micOn && (
              <span
                title="麥克風已靜音"
                className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/90 text-white"
              >
                <MicOff className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 底部視訊互動控制列（麥克風、鏡頭、AI 追蹤、結束課程）                   */}
      {/* ===================================================================== */}
      <footer className="shrink-0 bg-bg-secondary/95 backdrop-blur-2xl border-t border-border-subtle px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-4 gap-2.5 items-center">
          {/* 麥克風開關 */}
          <button
            type="button"
            onClick={() => {
              const next = !micOn;
              setMicOn(next);
              showToast(next ? "麥克風已開啟" : "麥克風已靜音", "info");
            }}
            aria-label={micOn ? "關閉麥克風" : "開啟麥克風"}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 border transition-all active:scale-95 ${
              micOn
                ? "bg-bg-elevated border-border-subtle text-text-primary"
                : "bg-rose-500/20 border-rose-500/45 text-rose-400"
            }`}
          >
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            <span className="text-[10px] font-semibold">
              {micOn ? "麥克風開" : "已靜音"}
            </span>
          </button>

          {/* 鏡頭開關 */}
          <button
            type="button"
            onClick={() => {
              const next = !camOn;
              setCamOn(next);
              showToast(next ? "學員鏡頭已開啟" : "學員鏡頭已關閉", "info");
            }}
            aria-label={camOn ? "關閉鏡頭" : "開啟鏡頭"}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 border transition-all active:scale-95 ${
              camOn
                ? "bg-bg-elevated border-border-subtle text-text-primary"
                : "bg-rose-500/20 border-rose-500/45 text-rose-400"
            }`}
          >
            {camOn ? (
              <Video className="h-5 w-5" />
            ) : (
              <VideoOff className="h-5 w-5" />
            )}
            <span className="text-[10px] font-semibold">
              {camOn ? "鏡頭開啟" : "鏡頭關閉"}
            </span>
          </button>

          {/* AI 骨架線開關 */}
          <button
            type="button"
            onClick={() => setAiOverlayOn((prev) => !prev)}
            aria-label="切換 AI 動作輔助線"
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 border transition-all active:scale-95 ${
              aiOverlayOn
                ? "bg-brand-lime-dim border-brand-lime/45 text-brand-lime"
                : "bg-bg-elevated border-border-subtle text-text-muted"
            }`}
          >
            <ScanLine className="h-5 w-5" />
            <span className="text-[10px] font-semibold">
              AI 矯正{aiOverlayOn ? "開" : "關"}
            </span>
          </button>

          {/* 結束課程並彈出評分視窗 */}
          <button
            type="button"
            onClick={() => setShowEndModal(true)}
            aria-label="結束課程"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 bg-rose-600 text-white border border-rose-400/40 shadow-[0_0_20px_-4px_rgba(244,63,94,0.65)] hover:brightness-110 active:scale-95 transition-all"
          >
            <PhoneOff className="h-5 w-5" />
            <span className="text-[10px] font-bold">結束課程</span>
          </button>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* 結束課程評分彈窗（Session Completion & Rating Modal）                   */}
      {/* ===================================================================== */}
      {showEndModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-[360px] rounded-3xl bg-bg-secondary border border-border-strong p-5 shadow-2xl space-y-4">
            <div className="text-center space-y-1.5">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-lime-dim text-brand-lime">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h3 className="text-lg font-extrabold text-text-primary">
                恭喜完成今日視訊訓練！
              </h3>
              <p className="text-xs text-text-secondary">
                {session.courseTitle} • {coach.name}
              </p>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-bg-primary/80 border border-border-subtle p-2.5 text-center">
                <span className="font-display text-sm font-extrabold text-brand-lime block">
                  94 分
                </span>
                <span className="text-[10px] text-text-muted">AI 姿勢均分</span>
              </div>
              <div className="rounded-xl bg-bg-primary/80 border border-border-subtle p-2.5 text-center">
                <span className="font-display text-sm font-extrabold text-brand-orange block">
                  330 kcal
                </span>
                <span className="text-[10px] text-text-muted">估算燃脂</span>
              </div>
              <div className="rounded-xl bg-bg-primary/80 border border-border-subtle p-2.5 text-center">
                <span className="inline-flex items-center justify-center gap-0.5 font-display text-sm font-extrabold text-amber-400">
                  <Coins className="h-3.5 w-3.5" />
                  +40
                </span>
                <span className="text-[10px] text-text-muted block">
                  完課獎勵幣
                </span>
              </div>
            </div>

            {/* Star Rating */}
            <div className="space-y-2 text-center">
              <p className="text-xs font-semibold text-text-secondary">
                為 {coach.name} 教練的指導評分
              </p>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    aria-label={`給予 ${starVal} 顆星`}
                    onClick={() => setRating(starVal)}
                    className="p-1 transition-transform active:scale-90"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        starVal <= rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-white/20"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Praise Tags */}
            <div className="flex flex-wrap justify-center gap-1.5">
              {FEEDBACK_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleFeedbackTag(tag)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                      active
                        ? "bg-brand-lime-dim text-brand-lime border-brand-lime/50"
                        : "bg-bg-primary/60 text-text-muted border-border-subtle"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {/* Optional Comment */}
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="留下給教練的訓練回饋（選填）..."
              className="w-full rounded-xl bg-bg-primary border border-border-subtle p-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-lime/60 resize-none"
            />

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button
                size="md"
                variant="secondary"
                onClick={() => setShowEndModal(false)}
                className="shrink-0"
              >
                繼續上課
              </Button>
              <Button
                size="md"
                variant="primary"
                fullWidth
                onClick={handleSubmitReview}
              >
                <UserRound className="h-4 w-4" />
                提交評分並領 +40 幣
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
