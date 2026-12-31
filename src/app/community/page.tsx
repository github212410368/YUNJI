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
  Droplets,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Rocket,
  Send,
  Trophy,
  Users,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { Badge, Button, Card, ProgressBar } from "@/components/ui";
import { CoachPromotionModal } from "@/components/community/CoachPromotionModal";
import type { CourseCategory } from "@/types/yunji";

type CommunityTab = "FEED" | "CHALLENGES";
type FeedCategoryFilter = "ALL" | CourseCategory;

export default function CommunityPage() {
  const todayHabit = useYunjiStore((s) => s.todayHabit);
  const challenges = useYunjiStore((s) => s.challenges);
  const posts = useYunjiStore((s) => s.posts);
  const joinedChallengeIds = useYunjiStore((s) => s.joinedChallengeIds);
  const likedPostIds = useYunjiStore((s) => s.likedPostIds);
  const coachApplication = useYunjiStore((s) => s.coachApplication);

  const addWaterIntake = useYunjiStore((s) => s.addWaterIntake);
  const joinChallenge = useYunjiStore((s) => s.joinChallenge);
  const logChallengeProgress = useYunjiStore((s) => s.logChallengeProgress);
  const toggleLikePost = useYunjiStore((s) => s.toggleLikePost);
  const addPostComment = useYunjiStore((s) => s.addPostComment);
  const setFoodScannerOpen = useYunjiStore((s) => s.setFoodScannerOpen);

  const [activeTab, setActiveTab] = useState<CommunityTab>("FEED");
  const [feedCategory, setFeedCategory] = useState<FeedCategoryFilter>("ALL");
  const [expandedBoardId, setExpandedBoardId] = useState<string | null>(null);
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<
    string | null
  >(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(
    {}
  );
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
    <div className="space-y-4">
      {/* 1. Compact Header + Post Button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#111111]">
            社群打卡
          </h1>
          <p className="text-[11px] text-text-muted">
            分享餐點、訓練動態與參加挑戰賽
          </p>
        </div>
        <Button
          size="sm"
          variant="accent"
          onClick={() => setFoodScannerOpen(true)}
        >
          <Camera className="h-3.5 w-3.5" />
          拍照打卡
        </Button>
      </div>

      {/* 2. Slim 1-Line Water Quick Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] border border-border-subtle px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Droplets className="h-4 w-4 text-[#FF5500] shrink-0" />
          <span className="text-xs font-bold text-[#111111] truncate">
            今日喝水 {todayHabit.waterIntakeMl} / {todayHabit.waterGoalMl}ml
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-[10px]"
            onClick={() => addWaterIntake(250, "即時補水")}
          >
            +250
          </Button>
          <Button
            size="sm"
            variant="primary"
            className="h-7 px-2 text-[10px]"
            onClick={() => addWaterIntake(500, "水壺補水")}
          >
            +500
          </Button>
        </div>
      </div>

      {/* 3. Clean 2-Tab Switcher: 動態牆 vs 挑戰賽 */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1">
        <button
          type="button"
          onClick={() => setActiveTab("FEED")}
          className={`rounded-xl py-2 text-xs font-bold transition-all ${
            activeTab === "FEED"
              ? "bg-[#111111] text-white"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          動態牆 ({posts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("CHALLENGES")}
          className={`rounded-xl py-2 text-xs font-bold transition-all ${
            activeTab === "CHALLENGES"
              ? "bg-[#FF5500] text-white"
              : "text-text-secondary hover:text-[#111111]"
          }`}
        >
          挑戰與轉教練 ({challenges.length})
        </button>
      </div>

      {activeTab === "FEED" ? (
        /* ==================== TAB 1: CLEAN FEED ==================== */
        <section className="space-y-3">
          {/* Single Clear Labeled Category Dropdown */}
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="community-category"
              className="text-xs font-bold text-text-muted shrink-0"
            >
              依運動分類瀏覽
            </label>
            <select
              id="community-category"
              value={feedCategory}
              onChange={(e) =>
                setFeedCategory(e.target.value as FeedCategoryFilter)
              }
              className="h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs font-bold text-[#111111] focus:outline-none focus:border-[#FF5500]"
            >
              <option value="ALL">全部動態 ({posts.length})</option>
              {COURSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredPosts.map((post) => {
              const isLiked = likedPostIds.includes(post.id);
              const commentsOpen = expandedCommentsPostId === post.id;

              return (
                <Card key={post.id} padding="md" className="space-y-3">
                  {/* Author Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${post.avatarGradient} font-display text-xs font-extrabold text-white`}
                      >
                        {post.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-bold text-[#111111] truncate">
                            {post.authorName}
                          </span>
                          {post.isCoachVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-text-muted truncate flex items-center gap-1">
                          <span>{post.timeAgo}</span>
                          <span>•</span>
                          <MapPin className="h-2.5 w-2.5" />
                          <span>{post.locationTag}</span>
                        </p>
                      </div>
                    </div>
                    <Badge variant="default">
                      {post.category.split(" ")[0]}
                    </Badge>
                  </div>

                  {/* Post Text */}
                  <p className="text-xs text-[#111111] leading-relaxed">
                    {post.content}
                  </p>

                  {/* Optional Uploaded Photo */}
                  {post.imageUrl && (
                    <div className="relative overflow-hidden rounded-xl border border-border-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.imageUrl}
                        alt={post.mealSnapshot?.dishName || "打卡照片"}
                        className="w-full h-48 object-cover"
                      />
                    </div>
                  )}

                  {/* Compact Meal Nutrition Strip (if meal post) */}
                  {post.mealSnapshot && (
                    <div className="flex items-center justify-between rounded-xl bg-[#F5F6F8] px-3 py-2 text-[11px]">
                      <span className="font-bold text-[#111111] truncate inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-[#FF5500] shrink-0" />
                        {post.mealSnapshot.dishName}
                      </span>
                      <span className="font-display font-extrabold text-[#FF5500] shrink-0 ml-2">
                        {post.mealSnapshot.calories} kcal・P{" "}
                        {post.mealSnapshot.proteinG}g
                      </span>
                    </div>
                  )}

                  {/* Actions: Like & Comment */}
                  <div className="flex items-center gap-4 pt-2 border-t border-border-subtle text-xs">
                    <button
                      type="button"
                      onClick={() => toggleLikePost(post.id)}
                      className={`inline-flex items-center gap-1 font-bold transition-colors ${
                        isLiked
                          ? "text-[#FF5500]"
                          : "text-text-muted hover:text-[#111111]"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                      />
                      {post.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCommentsPostId(commentsOpen ? null : post.id)
                      }
                      className="inline-flex items-center gap-1 font-bold text-text-muted hover:text-[#111111]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {post.comments}
                    </button>
                  </div>

                  {/* Expandable Comments */}
                  {commentsOpen && (
                    <div className="space-y-2 pt-2 border-t border-border-subtle">
                      {post.commentsList.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="rounded-xl bg-[#F5F6F8] px-2.5 py-2 text-xs"
                        >
                          <span className="font-bold text-[#111111]">
                            {cmt.authorName}
                          </span>
                          <span className="text-[10px] text-text-muted ml-1.5">
                            {cmt.timeAgo}
                          </span>
                          <p className="text-text-secondary mt-0.5">
                            {cmt.content}
                          </p>
                        </div>
                      ))}

                      <div className="flex items-center gap-1.5">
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
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSendComment(post.id);
                            }
                          }}
                          placeholder="留下一句鼓勵…"
                          className="flex-1 h-8 rounded-xl bg-[#F5F6F8] border border-border-subtle px-2.5 text-xs text-[#111111]"
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleSendComment(post.id)}
                        >
                          <Send className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      ) : (
        /* ==================== TAB 2: CHALLENGES & COACH PROMOTION ==================== */
        <section className="space-y-3">
          {/* Concise Become-a-Coach Card */}
          <Card variant="highlight-orange" padding="md" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Rocket className="h-4 w-4 text-[#FF5500] shrink-0" />
                <h2 className="text-sm font-extrabold text-[#111111] truncate">
                  挑戰成為「達人體格教練」
                </h2>
              </div>
              <Badge variant={isApplicationReviewing ? "success" : "orange"}>
                {isApplicationReviewing ? "審核中" : "開放申請"}
              </Badge>
            </div>
            <p className="text-xs text-text-secondary">
              用真實體態成果申請晉升，通過審核即可上架接課分潤。
            </p>
            {isApplicationReviewing ? (
              <Link href="/profile" className="block">
                <Button size="sm" variant="secondary" fullWidth>
                  查看審核進度
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <Button
                size="sm"
                variant="accent"
                fullWidth
                onClick={() => setIsPromotionModalOpen(true)}
              >
                填寫晉升申請表
              </Button>
            )}
          </Card>

          {/* Clean Challenge Cards (Leaderboards collapsed by default) */}
          {challenges.map((challenge) => {
            const joined = joinedChallengeIds.includes(challenge.id);
            const showBoard = expandedBoardId === challenge.id;
            const myEntry = challenge.leaderboard.find((r) => r.isCurrentUser);

            return (
              <Card key={challenge.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#111111]">
                      {challenge.title}
                    </h3>
                    <p className="text-[11px] text-text-muted mt-0.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {challenge.participants.toLocaleString("zh-TW")} 人
                      </span>
                      <span>•</span>
                      <span>剩 {challenge.daysLeft} 天</span>
                      {myEntry && (
                        <>
                          <span>•</span>
                          <span className="text-[#FF5500] font-bold">
                            第 {myEntry.rank} 名
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-display text-xs font-extrabold text-[#FF5500] shrink-0">
                    <Coins className="h-3.5 w-3.5" />+{challenge.rewardTokens}
                  </span>
                </div>

                <ProgressBar
                  value={challenge.userProgressPercent}
                  tone={challenge.tone}
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBoardId(showBoard ? null : challenge.id)
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-text-secondary hover:text-[#111111]"
                  >
                    <Trophy className="h-3.5 w-3.5 text-[#FF5500]" />
                    排行榜 Top 10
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
                        variant="outline"
                        onClick={() =>
                          logChallengeProgress(
                            challenge.id,
                            challenge.unitLabel === "積分" ? 350 : 40
                          )
                        }
                      >
                        + 打卡
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={joined ? "secondary" : "accent"}
                      onClick={() => joinChallenge(challenge.id)}
                    >
                      {joined ? "參賽中" : "加入挑戰"}
                    </Button>
                  </div>
                </div>

                {showBoard && (
                  <div className="pt-2 border-t border-border-subtle max-h-48 overflow-y-auto no-scrollbar space-y-1.5">
                    {challenge.leaderboard.map((row) => (
                      <div
                        key={row.userId}
                        className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs ${
                          row.isCurrentUser
                            ? "bg-[#FF5500]/12 border border-[#FF5500]/30 font-bold"
                            : "bg-[#F5F6F8]"
                        }`}
                      >
                        <span className="truncate text-[#111111]">
                          #{row.rank} {row.userName}
                        </span>
                        <span className="font-display font-bold text-[#FF5500] shrink-0 ml-2">
                          {row.score.toLocaleString("zh-TW")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </section>
      )}

      {/* Coach Promotion Modal */}
      <CoachPromotionModal
        isOpen={isPromotionModalOpen}
        onClose={() => setIsPromotionModalOpen(false)}
      />
    </div>
  );
}
