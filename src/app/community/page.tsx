"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Camera,
  ExternalLink,
  Flame,
  Hash,
  Heart,
  ImagePlus,
  MessageCircle,
  Plus,
  Send,
  Trophy,
  X,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { TAIWAN_PUBLIC_SPORT_EVENTS } from "@/data/taiwanEvents";
import { CoachPromotionModal } from "@/components/community/CoachPromotionModal";
import type { XiaohongshuNote } from "@/types/yunji";

function compressImageToDataUrl(file: File, maxEdge = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function CommunityContent() {
  const searchParams = useSearchParams();
  const communityNotes = useYunjiStore((s) => s.communityNotes);
  const likedNoteIds = useYunjiStore((s) => s.likedNoteIds);
  const savedNoteIds = useYunjiStore((s) => s.savedNoteIds);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const createCommunityNote = useYunjiStore((s) => s.createCommunityNote);
  const toggleLikeNote = useYunjiStore((s) => s.toggleLikeNote);
  const toggleSaveNote = useYunjiStore((s) => s.toggleSaveNote);
  const addNoteComment = useYunjiStore((s) => s.addNoteComment);
  const showToast = useYunjiStore((s) => s.showToast);

  const [selectedTag, setSelectedTag] = useState<string>("全部");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);

  // Composer State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteTagsInput, setNoteTagsInput] = useState("#減脂日記 #碳循環");
  const [noteImageUrl, setNoteImageUrl] = useState<string | undefined>(
    undefined
  );
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    if (searchParams.get("apply") === "1") {
      setIsPromotionModalOpen(true);
    }
  }, [searchParams]);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>([
      "#碳循環",
      "#減脂飲食",
      "#臺北馬拉松",
      "#女生重訓",
      "#達人體格",
    ]);
    for (const n of communityNotes) {
      for (const t of n.tags) tagSet.add(t);
    }
    return ["全部", ...Array.from(tagSet)];
  }, [communityNotes]);

  const filteredNotes = useMemo(() => {
    if (selectedTag === "全部") return communityNotes;
    return communityNotes.filter((n) => n.tags.includes(selectedTag));
  }, [communityNotes, selectedTag]);

  const leftColNotes = useMemo(
    () => filteredNotes.filter((_, idx) => idx % 2 === 0),
    [filteredNotes]
  );
  const rightColNotes = useMemo(
    () => filteredNotes.filter((_, idx) => idx % 2 === 1),
    [filteredNotes]
  );

  const activeNote: XiaohongshuNote | null = useMemo(
    () => communityNotes.find((n) => n.id === selectedNoteId) || null,
    [communityNotes, selectedNoteId]
  );

  const handlePhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 1024);
      setNoteImageUrl(compressed);
    } catch {
      showToast("讀取照片失敗，請改選其他圖片", "orange");
    }
  };

  const handlePublishNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      showToast("請輸入筆記標題", "orange");
      return;
    }
    const tags = noteTagsInput
      .split(/[\s,，]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    createCommunityNote({
      title: noteTitle,
      body: noteBody || "記錄今天的運動與飲食狀態！",
      tags,
      imageUrl: noteImageUrl,
      coverBadge: tags[0]?.replace(/^#/, "") || "運動筆記",
    });
    setNoteTitle("");
    setNoteBody("");
    setNoteTagsInput("#減脂日記 #碳循環");
    setNoteImageUrl(undefined);
    setIsComposerOpen(false);
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !commentText.trim()) return;
    addNoteComment(activeNote.id, commentText);
    setCommentText("");
  };

  const isApplicationReviewing =
    coachApplication.status === "UNDER_REVIEW" ||
    coachApplication.status === "SUBMITTED" ||
    coachApplication.status === "APPROVED";

  const renderNoteCard = (note: XiaohongshuNote) => {
    const liked = likedNoteIds.includes(note.id);
    return (
      <article
        key={note.id}
        role="button"
        tabIndex={0}
        onClick={() => setSelectedNoteId(note.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setSelectedNoteId(note.id);
        }}
        className="rounded-2xl overflow-hidden bg-[#F5F6F8] border border-border-subtle cursor-pointer hover:border-[#111111]/30 transition-all"
      >
        {note.imageUrl ? (
          <div className="relative w-full aspect-[4/5] bg-black/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={note.imageUrl}
              alt={note.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-2.5 left-2.5 rounded-full bg-black/50 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-white">
              {note.coverBadge}
            </span>
          </div>
        ) : (
          <div
            className={`${note.aspectClass || "h-40"} p-3 flex flex-col justify-between bg-gradient-to-br ${note.coverGradient} text-white`}
          >
            <span className="self-start rounded-full bg-black/30 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold">
              {note.coverBadge}
            </span>
            <span className="text-[10px] font-semibold text-white/75">
              {note.createdAt}
            </span>
          </div>
        )}

        <div className="p-3 space-y-2">
          <h3 className="text-xs font-bold text-[#111111] leading-snug line-clamp-2">
            {note.title}
          </h3>

          <div className="flex flex-wrap gap-1">
            {note.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-semibold text-[#FF5500]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] text-text-muted">
            <span className="truncate max-w-[90px]">{note.authorName}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleLikeNote(note.id);
              }}
              className={`inline-flex items-center gap-1 font-bold shrink-0 ${
                liked ? "text-[#FF5500]" : "text-text-muted"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`}
              />
              <span className="tabular-nums">{note.likes}</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header + Xiaohongshu Compose Button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
            運動筆記與賽事
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            台灣公開賽事報名 • 分享你的圖文與 #話題筆記
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsComposerOpen(true)}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#111111] text-white px-4 py-2 text-xs font-bold shadow-sm hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="h-3.5 w-3.5 text-[#FF5500]" />
          發筆記
        </button>
      </div>

      {/* 1. 台灣公開運動賽事報名資訊（真實外部報名連結） */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-[#FF5500]" />
            台灣公開運動賽事報名
          </h2>
          <span className="text-[11px] text-text-muted">左右滑動查看</span>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          {TAIWAN_PUBLIC_SPORT_EVENTS.map((ev) => (
            <a
              key={ev.id}
              href={ev.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-64 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-4 flex flex-col justify-between gap-3 hover:border-[#111111]/35 transition-colors"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#FF5500]">
                  {ev.type}
                </span>
                <p className="text-sm font-bold text-[#111111] leading-snug">
                  {ev.title}
                </p>
                <p className="text-xs text-text-muted leading-relaxed">
                  {ev.dateLocation}
                </p>
              </div>
              <span className="self-start inline-flex items-center gap-1 rounded-full bg-[#111111] text-white px-3 py-1.5 text-[11px] font-bold">
                {ev.ctaLabel}
                <ExternalLink className="h-3 w-3 text-[#FF5500]" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* 2. 達人體格教練體態晉升精簡橫幅 */}
      <button
        type="button"
        onClick={() => setIsPromotionModalOpen(true)}
        className="w-full rounded-2xl bg-[#111111] text-white p-4 flex items-center justify-between gap-3 text-left hover:opacity-95 transition-opacity"
      >
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF5500]">
            <Flame className="h-3.5 w-3.5" />
            達人體格教練晉升計畫
          </span>
          <p className="text-sm font-bold mt-0.5 truncate">
            {isApplicationReviewing
              ? "體態審查申請已送出・查看進度"
              : "體態達標即可申請上架，享 70%–85% 課酬"}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white text-[#111111] px-3 py-1.5 text-xs font-bold">
          {isApplicationReviewing ? "查看" : "挑戰"}
        </span>
      </button>

      {/* 3. 小紅書風格雙欄圖文筆記瀑布流 */}
      <section className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#111111] text-white"
                    : "bg-[#F5F6F8] text-text-secondary hover:text-[#111111]"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 items-start">
          <div className="space-y-3">{leftColNotes.map(renderNoteCard)}</div>
          <div className="space-y-3">{rightColNotes.map(renderNoteCard)}</div>
        </div>
      </section>

      {/* ============ 小紅書筆記詳情 Modal ============ */}
      {activeNote && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedNoteId(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 max-h-[88dvh] overflow-y-auto no-scrollbar border border-border-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] text-white text-xs font-bold">
                  {activeNote.avatarInitials}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#111111]">
                    {activeNote.authorName}
                  </p>
                  <p className="text-[10px] text-text-muted">
                    {activeNote.createdAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNoteId(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeNote.imageUrl ? (
              <div className="rounded-2xl overflow-hidden bg-[#F5F6F8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeNote.imageUrl}
                  alt={activeNote.title}
                  className="w-full max-h-72 object-cover"
                />
              </div>
            ) : (
              <div
                className={`rounded-2xl h-44 p-4 flex flex-col justify-between bg-gradient-to-br ${activeNote.coverGradient} text-white`}
              >
                <span className="self-start rounded-full bg-black/30 px-2.5 py-0.5 text-xs font-bold">
                  {activeNote.coverBadge}
                </span>
                <p className="text-xs text-white/80">雲集圖文筆記</p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-base font-bold text-[#111111] leading-snug">
                {activeNote.title}
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line">
                {activeNote.body}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeNote.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-bold text-[#FF5500]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => toggleLikeNote(activeNote.id)}
                className={`flex-1 py-2.5 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                  likedNoteIds.includes(activeNote.id)
                    ? "border-[#FF5500] text-[#FF5500] bg-[#FF5500]/5"
                    : "border-border-subtle text-[#111111]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    likedNoteIds.includes(activeNote.id) ? "fill-current" : ""
                  }`}
                />
                按讚 ({activeNote.likes})
              </button>
              <button
                type="button"
                onClick={() => toggleSaveNote(activeNote.id)}
                className="flex-1 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${
                    savedNoteIds.includes(activeNote.id)
                      ? "fill-[#FF5500] text-[#FF5500]"
                      : ""
                  }`}
                />
                {savedNoteIds.includes(activeNote.id) ? "已收藏" : "收藏筆記"}
              </button>
            </div>

            {/* Comments */}
            <div className="space-y-2.5 pt-2 border-t border-border-subtle">
              <p className="text-xs font-bold text-[#111111] inline-flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5" />
                留言 ({activeNote.commentsList.length})
              </p>
              {activeNote.commentsList.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-[#F5F6F8] px-3 py-2 text-xs"
                >
                  <div className="flex justify-between">
                    <span className="font-bold text-[#111111]">
                      {c.authorName}
                    </span>
                    <span className="text-[10px] text-text-muted">
                      {c.timeAgo}
                    </span>
                  </div>
                  <p className="text-text-secondary mt-0.5">{c.content}</p>
                </div>
              ))}

              <form onSubmit={handleSendComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="寫下你的留言或提問..."
                  className="flex-1 rounded-full border border-border-subtle bg-[#F5F6F8] px-3.5 py-2 text-xs text-[#111111]"
                />
                <button
                  type="submit"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-white shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============ 小紅書風格發筆記 Modal（照片＋#標籤＋文字） ============ */}
      {isComposerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsComposerOpen(false)}
        >
          <form
            onSubmit={handlePublishNote}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 max-h-[88dvh] overflow-y-auto no-scrollbar border border-border-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111111]">
                發布圖文筆記
              </h3>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelected}
              className="hidden"
            />

            {noteImageUrl ? (
              <div className="relative rounded-2xl overflow-hidden bg-[#F5F6F8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={noteImageUrl}
                  alt="筆記封面預覽"
                  className="w-full h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setNoteImageUrl(undefined)}
                  className="absolute top-2 right-2 rounded-full bg-black/60 text-white p-1.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border border-dashed border-border-strong bg-[#F5F6F8] p-6 flex flex-col items-center justify-center gap-1.5 text-center"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#FF5500] shadow-xs">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-[#111111]">
                  上傳訓練照、餐盒照或賽事照片
                </span>
                <span className="text-[11px] text-text-muted">
                  自動壓縮長邊至 1024px，呈現小紅書雙欄圖文質感
                </span>
              </button>
            )}

            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="輸入筆記標題（例：我的低碳日超商增肌配餐）"
                className="w-full rounded-xl border border-border-subtle bg-[#F5F6F8] px-3.5 py-2.5 font-bold text-[#111111]"
              />
              <textarea
                rows={4}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="分享你的運動紀錄、菜單搭配、碳循環心得或比賽體驗..."
                className="w-full rounded-xl border border-border-subtle bg-[#F5F6F8] px-3.5 py-2.5 text-[#111111]"
              />
              <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-[#F5F6F8] px-3.5 py-2.5">
                <Hash className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                <input
                  type="text"
                  value={noteTagsInput}
                  onChange={(e) => setNoteTagsInput(e.target.value)}
                  placeholder="#減脂飲食 #碳循環 #臺北馬拉松"
                  className="w-full bg-transparent font-bold text-[#FF5500] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Camera className="h-4 w-4 text-[#FF5500]" />
              發布到運動筆記牆
            </button>
          </form>
        </div>
      )}

      {/* 達人體格教練晉升申請表單 Modal */}
      <CoachPromotionModal
        isOpen={isPromotionModalOpen}
        onClose={() => setIsPromotionModalOpen(false)}
      />
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-text-muted">
          載入運動筆記與賽事中...
        </div>
      }
    >
      <CommunityContent />
    </Suspense>
  );
}
