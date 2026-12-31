"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronDown,
  ChevronUp,
  Coins,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Rocket,
  Send,
  Share2,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SectionHeader,
} from "@/components/ui";
import { HabitTrackerBar } from "@/components/community/HabitTrackerBar";
import { CoachPromotionModal } from "@/components/community/CoachPromotionModal";
import type { CourseCategory } from "@/types/yunji";

type CommunityTab = "ALL" | "FEED" | "CHALLENGES";
type FeedCategoryFilter = "ALL" | CourseCategory;

export default function CommunityPage() {
  const challenges = useYunjiStore((s) => s.challenges);
  const posts = useYunjiStore((s) => s.posts);
  const joinedChallengeIds = useYunjiStore((s) => s.joinedChallengeIds);
  const likedPostIds = useYunjiStore((s) => s.likedPostIds);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const joinChallenge = useYunjiStore((s) => s.joinChallenge);
  const logChallengeProgress = useYunjiStore((s) => s.logChallengeProgress);
  const toggleLikePost = useYunjiStore((s) => s.toggleLikePost);
  const addPostComment = useYunjiStore((s) => s.addPostComment);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);
  const showToast = useYunjiStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<CommunityTab>("ALL");
  const [feedCategory, setFeedCategory] = useState<FeedCategoryFilter>("ALL");
  const [expandedBoardId, setExpandedBoardId] = useState<string | null>("chg_01");
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<
    string | null
  >(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);

  const isApplicationReviewing =
    coachApplication.status === "UNDER_REVIEW" ||
    coachApplication.status === "SUBMITTED" ||
    coachApplication.status === "INTERVIEW_SCHEDULED" ||
    coachApplication.status === "APPROVED";

  const filteredPosts = useMemo(() => {
    if (feedCategory === "ALL") return posts;
    return posts.filter((p) => p.category === feedCategory);
  }, [posts, feedCategory]);

  const handleSendComment = (postId: string) => {
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    addPostComment(postId, text);
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
  };

  return (
    <div className="space-y-5">
      {/* 1. 今日健康工具列（Habit Tracker：視覺化水杯＋拍照記卡路里） */}
      <HabitTrackerBar onOpenComposer={() => setFoodScannerOpen(true)} />

      {/* Sub-navigation Pill Switcher */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-bg-secondary border border-border-subtle p-1">
        {[
          { id: "ALL" as const, label: "全部總覽" },
          { id: "FEED" as const, label: `動態牆 (${posts.length})` },
          { id: "CHALLENGES" as const, label: "挑戰與晉升" },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                active
                  ? "bg-brand-lime text-text-inverse shadow-glow-lime"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. Spotlight：「挑戰成為達人體格教練」＋ 熱門挑戰賽與積分排行榜 */}
      {(activeTab === "ALL" || activeTab === "CHALLENGES") && (
        <section className="space-y-4">
          {/* Spotlight Card: Pro Body Mentor Promotion Funnel */}
          <Card
            variant="highlight-orange"
            padding="md"
            className="relative overflow-hidden space-y-3"
          >
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-orange/25 blur-2xl" />

            <div className="flex items-center justify-between gap-2">
              <Badge variant="orange" dot>
                <Sparkles className="h-3 w-3" />
                SPOTLIGHT 晉升通道
              </Badge>
              <Badge variant={isApplicationReviewing ? "lime" : "outline"}>
                {isApplicationReviewing ? "審核中" : "已達 2/3 門檻"}
              </Badge>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-orange to-amber-400 text-white shadow-glow-orange">
                <Rocket className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-text-primary leading-snug">
                  挑戰成為「達人體格教練 Pro Body Mentor」
                </h2>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                  用真實體態成果啟發學員！完賽挑戰賽前 10 名並上傳成果照，通過審核即可開啟雲集分潤授課。
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {isApplicationReviewing ? (
                <Link href="/profile" className="w-full">
                  <Button size="sm" variant="secondary" fullWidth>
                    審核中・前往個人中心查看進度
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              ) : (
                <>
                  <span className="text-[11px] text-text-muted">
                    目前名次：第 8 名（符合資格）
                  </span>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => setIsPromotionModalOpen(true)}
                  >
                    檢視門檻並申請
                  </Button>
                </>
              )}
            </div>
          </Card>

          {/* Popular Challenges + Top 10 Leaderboard */}
          <div>
            <SectionHeader
              title="熱門挑戰賽與積分排行榜"
              subtitle="即時標示你的名次，衝刺前 10 領取雲集幣"
              action={
                <Badge variant="lime" dot>
                  {challenges.length} 場進行中
                </Badge>
              }
            />

            <div className="space-y-3">
              {challenges.map((challenge) => {
                const joined = joinedChallengeIds.includes(challenge.id);
                const showBoard = expandedBoardId === challenge.id;
                const myEntry = challenge.leaderboard.find(
                  (r) => r.isCurrentUser
                );

                return (
                  <Card
                    key={challenge.id}
                    variant={
                      challenge.tone === "lime"
                        ? "highlight-lime"
                        : "default"
                    }
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={challenge.tone}>{challenge.tag}</Badge>
                        {myEntry && (
                          <Badge variant="cyan">
                            目前第 {myEntry.rank} 名
                          </Badge>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 font-display text-xs font-bold text-brand-lime">
                        <Coins className="h-3.5 w-3.5" />+
                        {challenge.rewardTokens} 幣
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[15px] font-bold text-text-primary">
                        {challenge.title}
                      </h3>
                      <p className="text-xs text-text-secondary mt-1">
                        {challenge.subtitle}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {challenge.participants.toLocaleString("zh-TW")} 人參賽
                        </span>
                        <span>
                          {challenge.userCurrentValue} / {challenge.targetValue}{" "}
                          {challenge.unitLabel}・剩 {challenge.daysLeft} 天
                        </span>
                      </div>
                      <ProgressBar
                        value={challenge.userProgressPercent}
                        tone={challenge.tone}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedBoardId(showBoard ? null : challenge.id)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-brand-lime transition-colors"
                      >
                        <Trophy className="h-3.5 w-3.5 text-amber-400" />
                        積分排行榜 (Top 10)
                        {showBoard ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <div className="flex items-center gap-1.5">
                        {joined && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              logChallengeProgress(
                                challenge.id,
                                challenge.unitLabel === "積分" ? 350 : 40
                              )
                            }
                          >
                            + 打卡衝分
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={
                            joined
                              ? "outline"
                              : challenge.tone === "lime"
                              ? "primary"
                              : "accent"
                          }
                          onClick={() => joinChallenge(challenge.id)}
                        >
                          {joined ? "參賽中" : "加入挑戰"}
                        </Button>
                      </div>
                    </div>

                    {/* Top 10 Leaderboard */}
                    {showBoard && (
                      <div className="pt-2.5 border-t border-border-subtle space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-text-muted mb-1">
                          <span>即時積分 Top 10</span>
                          {myEntry && (
                            <span className="text-brand-lime font-semibold">
                              你的位置：第 {myEntry.rank} 名（
                              {myEntry.score.toLocaleString("zh-TW")}{" "}
                              {myEntry.unitLabel}）
                            </span>
                          )}
                        </div>
                        <div className="max-h-56 overflow-y-auto no-scrollbar space-y-1.5">
                          {challenge.leaderboard.map((row) => (
                            <div
                              key={row.userId}
                              className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs border ${
                                row.isCurrentUser
                                  ? "bg-brand-lime-dim border-brand-lime/50 shadow-glow-lime"
                                  : "bg-bg-primary/60 border-border-subtle"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`font-display w-5 text-center font-extrabold ${
                                    row.rank === 1
                                      ? "text-amber-400"
                                      : row.rank === 2
                                      ? "text-slate-300"
                                      : row.rank === 3
                                      ? "text-amber-600"
                                      : "text-text-muted"
                                  }`}
                                >
                                  {row.rank}
                                </span>
                                <div
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${row.avatarGradient} font-display text-[10px] font-extrabold text-text-inverse`}
                                >
                                  {row.avatarInitials}
                                </div>
                                <span className="font-semibold text-text-primary truncate">
                                  {row.userName}
                                </span>
                                {row.badge && (
                                  <span className="hidden sm:inline-block rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] text-text-secondary">
                                    {row.badge}
                                  </span>
                                )}
                              </div>
                              <span className="font-display font-bold text-brand-lime tabular-nums shrink-0 ml-2">
                                {row.score.toLocaleString("zh-TW")}{" "}
                                {row.unitLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2. 社群動態牆（Feed：分類篩選、打卡照片與卡路里、按讚、留言展開） */}
      {(activeTab === "ALL" || activeTab === "FEED") && (
        <section className="space-y-3">
          <SectionHeader
            title="社群打卡動態牆"
            subtitle="依運動分類瀏覽打卡照片、卡路里紀錄與訓練心得"
            className="mb-1"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFoodScannerOpen(true)}
              >
                <Camera className="h-3.5 w-3.5" />
                發文打卡
              </Button>
            }
          />

          {/* Feed Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setFeedCategory("ALL")}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors ${
                feedCategory === "ALL"
                  ? "bg-brand-lime text-text-inverse border-brand-lime"
                  : "bg-bg-secondary text-text-secondary border-border-subtle"
              }`}
            >
              全部動態 ({posts.length})
            </button>
            {COURSE_CATEGORIES.map((cat) => {
              const active = feedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFeedCategory(cat)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors ${
                    active
                      ? "bg-brand-orange-dim text-brand-orange border-brand-orange/45"
                      : "bg-bg-secondary text-text-secondary border-border-subtle hover:border-border-strong"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Post Cards Stream */}
          <div className="space-y-3">
            {filteredPosts.map((post) => {
              const isLiked = likedPostIds.includes(post.id);
              const commentsOpen = expandedCommentsPostId === post.id;

              return (
                <Card key={post.id} className="space-y-3">
                  {/* Author Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${post.avatarGradient} font-display text-xs font-extrabold text-text-inverse`}
                      >
                        {post.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-text-primary truncate">
                            {post.authorName}
                          </span>
                          {post.isCoachVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-brand-lime shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-text-muted">
                          <span>{post.timeAgo}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <MapPin className="h-2.5 w-2.5" />
                            {post.locationTag}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Badge variant={post.isCoachVerified ? "lime" : "outline"}>
                      {post.category.split(" ")[0]}
                    </Badge>
                  </div>

                  {/* Body Text */}
                  <p className="text-xs text-text-primary leading-relaxed">
                    {post.content}
                  </p>

                  {/* Uploaded Photo Preview (if present) */}
                  {post.imageUrl && (
                    <div className="rounded-2xl overflow-hidden border border-border-strong bg-bg-primary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.imageUrl}
                        alt={`${post.authorName} 的打卡照片`}
                        className="w-full h-44 object-cover"
                      />
                    </div>
                  )}

                  {/* AI Calorie Snapshot */}
                  {post.mealSnapshot && (
                    <div
                      className={`rounded-2xl bg-gradient-to-br ${post.mealSnapshot.visualGradient} border border-border-strong p-3 space-y-2`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-lime">
                          <Camera className="h-3.5 w-3.5" />
                          AI 拍照估算 {post.mealSnapshot.aiConfidence}%
                        </span>
                        <span className="font-display text-sm font-extrabold text-brand-orange">
                          {post.mealSnapshot.calories} kcal
                        </span>
                      </div>
                      <p className="text-xs font-bold text-text-primary">
                        {post.mealSnapshot.dishName}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                        <div className="rounded-lg bg-white border border-border-subtle py-1">
                          <span className="text-text-muted block">蛋白質</span>
                          <span className="font-display font-bold text-[#111111]">
                            {post.mealSnapshot.proteinG}g
                          </span>
                        </div>
                        <div className="rounded-lg bg-white border border-border-subtle py-1">
                          <span className="text-text-muted block">碳水</span>
                          <span className="font-display font-bold text-[#52525B]">
                            {post.mealSnapshot.carbsG}g
                          </span>
                        </div>
                        <div className="rounded-lg bg-white border border-border-subtle py-1">
                          <span className="text-text-muted block">脂肪</span>
                          <span className="font-display font-bold text-[#FF5500]">
                            {post.mealSnapshot.fatG}g
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Workout Summary Pill */}
                  <div className="flex items-center gap-2 rounded-xl bg-bg-primary/80 border border-border-subtle px-3 py-2 text-[11px] text-text-secondary">
                    <Flame className="h-3.5 w-3.5 text-brand-orange shrink-0" />
                    <span className="font-medium">{post.workoutSummary}</span>
                  </div>

                  {/* Like / Expand Comments / Share Bar */}
                  <div className="pt-1 flex items-center justify-between text-xs text-text-secondary">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLikePost(post.id)}
                        className={`inline-flex items-center gap-1.5 transition-colors ${
                          isLiked
                            ? "text-brand-orange font-semibold"
                            : "hover:text-text-primary"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                        />
                        <span className="font-display tabular-nums">
                          {post.likes}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCommentsPostId(
                            commentsOpen ? null : post.id
                          )
                        }
                        className={`inline-flex items-center gap-1.5 transition-colors ${
                          commentsOpen
                            ? "text-brand-lime font-semibold"
                            : "hover:text-text-primary"
                        }`}
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span className="font-display tabular-nums">
                          {post.comments}
                        </span>
                        <span className="text-[11px]">
                          {commentsOpen ? "收合留言" : "留言"}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => showToast("已複製動態分享連結", "lime")}
                      className="inline-flex items-center gap-1 text-text-muted hover:text-text-primary"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span className="text-[11px]">分享</span>
                    </button>
                  </div>

                  {/* Expandable Comments Section */}
                  {commentsOpen && (
                    <div className="pt-2.5 border-t border-border-subtle space-y-2.5">
                      <div className="space-y-2">
                        {post.commentsList.length > 0 ? (
                          post.commentsList.map((cmt) => (
                            <div
                              key={cmt.id}
                              className="flex items-start gap-2 rounded-xl bg-bg-primary/65 px-2.5 py-2"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#111111] font-display text-[10px] font-bold text-white">
                                {cmt.avatarInitials}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-text-primary">
                                    {cmt.authorName}
                                  </span>
                                  <span className="text-[9px] text-text-muted">
                                    {cmt.timeAgo}
                                  </span>
                                </div>
                                <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
                                  {cmt.content}
                                </p>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[11px] text-text-muted text-center py-1">
                            成為第一個留言鼓勵的夥伴吧！
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ""}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSendComment(post.id);
                          }}
                          placeholder="寫下留言為夥伴加油..."
                          className="flex-1 h-8 rounded-xl bg-bg-primary border border-border-subtle px-3 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-lime/60"
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          className="h-8 px-2.5"
                          onClick={() => handleSendComment(post.id)}
                        >
                          <Send className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}

            {filteredPosts.length === 0 && (
              <Card className="text-center py-8 space-y-2">
                <p className="text-sm font-semibold text-text-primary">
                  此分類目前尚無打卡貼文
                </p>
                <p className="text-xs text-text-muted">
                  成為第一位分享「{feedCategory}」訓練心得的先鋒！
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setFoodScannerOpen(true)}
                >
                  立即發布第一篇
                </Button>
              </Card>
            )}
          </div>
        </section>
      )}

      {/* Coach Promotion Modal (Food Scanner Modal is mounted globally in MobileShell) */}
      <CoachPromotionModal
        isOpen={isPromotionModalOpen}
        onClose={() => setIsPromotionModalOpen(false)}
      />
    </div>
  );
}
