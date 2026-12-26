"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  BookOpen,
  Clock,
  Coins,
  MapPin,
  Plus,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import { useYunjiStore } from "@/store/useYunjiStore";
import { COURSE_CATEGORIES, calculateRevenueSplit } from "@/data/mockSeed";
import { TAIWAN_DISTRICTS } from "@/lib/geo";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { formatTokens } from "@/lib/utils";
import type {
  CoachTier,
  CourseCategory,
  CourseFormat,
  OmoMode,
} from "@/types/yunji";

export default function CoachCoursesPage() {
  const user = useYunjiStore((s) => s.user);
  const coaches = useYunjiStore((s) => s.coaches);
  const courses = useYunjiStore((s) => s.courses);
  const coachManagedCourseIds = useYunjiStore((s) => s.coachManagedCourseIds);
  const createCoachCourse = useYunjiStore((s) => s.createCoachCourse);
  const publishMyCoachProfile = useYunjiStore((s) => s.publishMyCoachProfile);

  const myCoachListing = useMemo(
    () => coaches.find((c) => c.id === `coach_real_${user.id}`),
    [coaches, user.id]
  );

  // Publish / Edit Real Coach Profile Form
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [coachTitle, setCoachTitle] = useState(
    myCoachListing?.title || `雲集認證教練・專精${user.primaryGoal}`
  );
  const [coachTier, setCoachTier] = useState<CoachTier>(
    myCoachListing?.tier || "ELITE_COACH"
  );
  const [coachDistrictId, setCoachDistrictId] = useState(
    myCoachListing?.districtId || user.districtId
  );
  const [coachCategories, setCoachCategories] = useState<CourseCategory[]>(
    myCoachListing?.categories || ["健身 Fitness", "有氧運動 HIIT"]
  );
  const [coachHourlyTokens, setCoachHourlyTokens] = useState(
    String(myCoachListing?.hourlyTokens || 280)
  );
  const [coachCredentials, setCoachCredentials] = useState(
    myCoachListing?.credentials.join("、") || "NASM-CPT、真人註冊進駐"
  );
  const [coachBio, setCoachBio] = useState(
    myCoachListing?.bio ||
      `你好，我是 ${user.name}，開放區域實體與線上 1對1 視訊指導！`
  );
  const [coachOnlineNow, setCoachOnlineNow] = useState(
    myCoachListing?.isOnlineNow ?? true
  );

  // Inline New Course Form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<CourseCategory>("健身 Fitness");
  const [format, setFormat] = useState<CourseFormat>("ONE_ON_ONE");
  const [mode, setMode] = useState<OmoMode>("ONLINE");
  const [durationMin, setDurationMin] = useState("50");
  const [tokenPrice, setTokenPrice] = useState("300");
  const [lessonsCount, setLessonsCount] = useState("1");

  const managedCourses = useMemo(
    () => courses.filter((c) => coachManagedCourseIds.includes(c.id)),
    [courses, coachManagedCourseIds]
  );

  const toggleCoachCategory = (cat: CourseCategory) => {
    setCoachCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handlePublishCoachProfile = (e: React.FormEvent) => {
    e.preventDefault();
    publishMyCoachProfile({
      title: coachTitle,
      tier: coachTier,
      categories:
        coachCategories.length > 0 ? coachCategories : ["健身 Fitness"],
      hourlyTokens: Number(coachHourlyTokens) || 280,
      districtId: coachDistrictId,
      bio: coachBio,
      credentialsText: coachCredentials,
      isOnlineNow: coachOnlineNow,
    });
    setShowProfileEditor(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createCoachCourse({
      title,
      subtitle,
      category,
      format,
      mode,
      durationMin: Math.max(15, Number(durationMin) || 50),
      tokenPrice: Math.max(50, Number(tokenPrice) || 300),
      lessonsCount: Math.max(1, Number(lessonsCount) || 1),
    });
    setTitle("");
    setSubtitle("");
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Real Coach Directory Publishing Card */}
      <Card variant="highlight-orange" padding="md" className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-[#FF5500]" />
              <h2 className="text-sm font-extrabold text-[#111111]">
                我的公開教練檔案（真人進駐）
              </h2>
            </div>
            <p className="text-[11px] text-text-secondary">
              {myCoachListing
                ? `已上架至「找教練」名單（${myCoachListing.districtLabel}・${myCoachListing.hourlyTokens} 幣/堂）`
                : "將你的真人資料公開上架，讓附近區域學員在「找教練」搜得到你！"}
            </p>
          </div>
          <Badge variant={myCoachListing ? "success" : "orange"}>
            {myCoachListing ? "已公開上架" : "未上架"}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={myCoachListing ? "outline" : "accent"}
            className="flex-1"
            onClick={() => setShowProfileEditor((prev) => !prev)}
          >
            {showProfileEditor
              ? "收合檔案表單"
              : myCoachListing
              ? "編輯公開檔案"
              : "一鍵公開上架我的教練檔案"}
          </Button>
          {myCoachListing && (
            <Link href="/coaches">
              <Button size="sm" variant="primary">
                去名單檢視
              </Button>
            </Link>
          )}
        </div>

        {showProfileEditor && (
          <form
            onSubmit={handlePublishCoachProfile}
            className="pt-3 border-t border-[#FF5500]/20 space-y-2.5"
          >
            <input
              type="text"
              required
              value={coachTitle}
              onChange={(e) => setCoachTitle(e.target.value)}
              placeholder="教練頭銜（例如：資深增肌減脂教練）"
              className="w-full h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={coachTier}
                onChange={(e) => setCoachTier(e.target.value as CoachTier)}
                aria-label="選擇教練層級"
                className="h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs text-[#111111]"
              >
                <option value="ELITE_COACH">專業教練 Elite</option>
                <option value="PRO_BODY_MENTOR">達人體格教練</option>
                <option value="REHAB_SPECIALIST">復健治療師</option>
              </select>

              <select
                value={coachDistrictId}
                onChange={(e) => setCoachDistrictId(e.target.value)}
                aria-label="服務行政區"
                className="h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs text-[#111111]"
              >
                {TAIWAN_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COURSE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCoachCategory(cat)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border ${
                    coachCategories.includes(cat)
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-text-secondary border-border-subtle"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={coachHourlyTokens}
                onChange={(e) => setCoachHourlyTokens(e.target.value)}
                placeholder="1對1 售價（雲集幣）"
                className="h-9 rounded-xl bg-white border border-border-subtle px-3 font-display text-xs font-bold text-[#111111]"
              />
              <input
                type="text"
                value={coachCredentials}
                onChange={(e) => setCoachCredentials(e.target.value)}
                placeholder="證照標籤（頓號分隔）"
                className="h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
              />
            </div>

            <textarea
              rows={2}
              value={coachBio}
              onChange={(e) => setCoachBio(e.target.value)}
              placeholder="自我介紹與教學特色..."
              className="w-full rounded-xl bg-white border border-border-subtle p-2.5 text-xs text-[#111111] resize-none"
            />

            <label className="flex items-center gap-2 text-xs text-[#111111] font-semibold">
              <input
                type="checkbox"
                checked={coachOnlineNow}
                onChange={(e) => setCoachOnlineNow(e.target.checked)}
                className="rounded"
              />
              開放「目前可即時連線」狀態
            </label>

            <Button type="submit" size="md" variant="primary" fullWidth>
              <MapPin className="h-3.5 w-3.5 text-[#FF5500]" />
              儲存並立即公開至「找教練」名單
            </Button>
          </form>
        )}
      </Card>

      {/* Managed Courses Section */}
      <SectionHeader
        title={`我負責的課程 (${managedCourses.length})`}
        subtitle="管理你的 1對1 指導、多人小班與系統課表定價"
        action={
          <Button
            size="sm"
            variant={showCreateForm ? "secondary" : "primary"}
            onClick={() => setShowCreateForm((prev) => !prev)}
          >
            {showCreateForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                收合
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                新增課程
              </>
            )}
          </Button>
        }
      />

      {/* Inline New Course Creator */}
      {showCreateForm && (
        <Card variant="elevated" padding="md">
          <form onSubmit={handleCreate} className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#111111]">
              上架新負責課程
            </h3>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="課程名稱（例如：上班族肩頸修復 1對1 指導）"
              className="w-full h-10 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="一句話亮點說明（選填）"
              className="w-full h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />

            <div className="flex flex-wrap gap-1.5">
              {COURSE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border ${
                    category === cat
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-text-secondary border-border-subtle"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as CourseFormat)}
                aria-label="課程類型"
                className="h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs text-[#111111]"
              >
                <option value="ONE_ON_ONE">1對1 專屬指導</option>
                <option value="SMALL_GROUP">多人小班直播</option>
                <option value="SELF_PACED_PACK">系統課程包</option>
              </select>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as OmoMode)}
                aria-label="授課模式"
                className="h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs text-[#111111]"
              >
                <option value="ONLINE">全線上視訊</option>
                <option value="HYBRID">OMO 線上＋實體</option>
                <option value="OFFLINE">合作場館實體</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-text-muted block mb-1">
                  售價（雲集幣）
                </label>
                <input
                  type="number"
                  value={tokenPrice}
                  onChange={(e) => setTokenPrice(e.target.value)}
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 font-display text-xs font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-1">
                  每堂分鐘
                </label>
                <input
                  type="number"
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 font-display text-xs font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="text-[10px] text-text-muted block mb-1">
                  總堂數
                </label>
                <input
                  type="number"
                  value={lessonsCount}
                  onChange={(e) => setLessonsCount(e.target.value)}
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-2.5 font-display text-xs font-bold text-[#111111]"
                />
              </div>
            </div>

            <Button type="submit" size="md" variant="primary" fullWidth>
              確認上架至負責課程與商城
            </Button>
          </form>
        </Card>
      )}

      {/* Managed Course List */}
      <div className="space-y-3">
        {managedCourses.map((course) => {
          const split = calculateRevenueSplit(
            course.tokenPrice,
            course.platformCommissionRate
          );
          return (
            <Card key={course.id} padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="lime">{course.category}</Badge>
                  <Badge variant="outline">
                    {course.format === "ONE_ON_ONE"
                      ? "1對1 指導"
                      : course.format === "SMALL_GROUP"
                      ? "多人小班"
                      : "系統課程包"}
                  </Badge>
                </div>
                <Badge variant="success" dot>
                  上架中
                </Badge>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#111111]">
                  {course.title}
                </h3>
                <p className="text-xs text-text-secondary mt-1">
                  {course.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  {course.lessonsCount} 堂
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {course.durationMin} 分鐘
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {course.studentsCount} 位學員
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#FF5500] font-display font-bold">
                  <Star className="h-3 w-3 fill-current" />
                  {course.rating.toFixed(1)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-display font-extrabold text-[#111111]">
                  <Coins className="h-3.5 w-3.5 text-[#FF5500]" />
                  定價 {formatTokens(course.tokenPrice)} 幣
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52525B]">
                  <Sparkles className="h-3 w-3 text-[#FF5500]" />
                  每單實得{" "}
                  <strong className="text-[#111111] font-display">
                    {split.coachNetTokens} 幣
                  </strong>
                  （抽成 {Math.round(split.platformFeeRate * 100)}%）
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
