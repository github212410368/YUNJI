"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { isAdminEmail, SUPER_ADMIN_EMAIL } from "@/lib/admin";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { COURSE_CATEGORIES } from "@/data/mockSeed";
import { useYunjiStore } from "@/store/useYunjiStore";
import { Badge, Button, Card } from "@/components/ui";
import { TaiwanRegionSelector } from "@/components/ui/TaiwanRegionSelector";
import { formatTokens } from "@/lib/utils";
import type {
  AdminBookingSummary,
  AdminMemberSummary,
  CloudCoachApplication,
  CoachProfile,
  CoachTier,
  CourseCategory,
} from "@/types/yunji";

type AdminTab = "APPLICATIONS" | "COACHES" | "TEACHERS" | "MEMBERS";

const TIER_LABEL: Record<CoachTier, string> = {
  ELITE_COACH: "專業教練 Elite",
  PRO_BODY_MENTOR: "達人體格教練",
  REHAB_SPECIALIST: "復健治療師",
};

export default function AdminConsolePage() {
  const router = useRouter();
  const user = useYunjiStore((s) => s.user);
  const currentAccount = useYunjiStore((s) => s.currentAccount);
  const localSchedules = useYunjiStore((s) => s.coachClientSchedules);
  const refreshCloudDirectory = useYunjiStore((s) => s.refreshCloudDirectory);
  const logout = useYunjiStore((s) => s.logout);
  const showToast = useYunjiStore((s) => s.showToast);

  const isSuperAdmin =
    Boolean(user.isAdmin) ||
    isAdminEmail(user.email) ||
    isAdminEmail(currentAccount?.email);

  const [activeTab, setActiveTab] = useState<AdminTab>("APPLICATIONS");
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [applications, setApplications] = useState<CloudCoachApplication[]>([]);
  const [cloudCoaches, setCloudCoaches] = useState<CoachProfile[]>([]);
  const [members, setMembers] = useState<AdminMemberSummary[]>([]);
  const [bookings, setBookings] = useState<AdminBookingSummary[]>([]);

  // Application Review Notes & Busy States
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Manual Create Coach Form
  const [showCreateCoach, setShowCreateCoach] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEnName, setNewEnName] = useState("");
  const [newTier, setNewTier] = useState<CoachTier>("ELITE_COACH");
  const [newTitle, setNewTitle] = useState("");
  const [newDistrictId, setNewDistrictId] = useState("ntpc_tamsui");
  const [newHourlyTokens, setNewHourlyTokens] = useState("300");
  const [newCategories, setNewCategories] = useState<CourseCategory[]>([
    "健身 Fitness",
    "有氧運動 HIIT",
  ]);
  const [newCredentials, setNewCredentials] = useState("NASM-CPT、官方合作教練");
  const [newBio, setNewBio] = useState("");
  const [newIsHot, setNewIsHot] = useState(true);
  const [newIsStar, setNewIsStar] = useState(false);
  const [creatingCoach, setCreatingCoach] = useState(false);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session?.access_token || null;
  }, []);

  const loadAdminOverview = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setAuthNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setAuthNotice(
          `目前瀏覽器尚未取得 ${SUPER_ADMIN_EMAIL} 的 Supabase 雲端驗證 Session（若剛剛才註冊，請先至信箱點擊驗證連結並重新登入，或在 Supabase Auth 關閉 Confirm email）。`
        );
        setLoading(false);
        return;
      }

      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        applications?: CloudCoachApplication[];
        coaches?: CoachProfile[];
        members?: AdminMemberSummary[];
        bookings?: AdminBookingSummary[];
      };

      if (!res.ok || !json.ok) {
        setAuthNotice(json.message || json.error || "無法載入管理後台資料。");
        setLoading(false);
        return;
      }

      setApplications(json.applications || []);
      setCloudCoaches(json.coaches || []);
      setMembers(json.members || []);
      setBookings(json.bookings || []);
    } catch {
      setAuthNotice("連線至後台 API 時發生錯誤，請點擊重新整理再試。");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, getAccessToken]);

  useEffect(() => {
    void loadAdminOverview();
  }, [loadAdminOverview]);

  const pendingAppsCount = useMemo(
    () => applications.filter((a) => a.status === "PENDING").length,
    [applications]
  );

  const platformFeeTotal = useMemo(() => {
    const cloudSum = bookings.reduce(
      (sum, b) => sum + (Number(b.platform_fee_tokens) || 0),
      0
    );
    const demoScheduleSum = localSchedules
      .filter((s) => s.status !== "CANCELLED")
      .reduce((sum, s) => sum + Math.max(0, s.tokenPrice - s.coachNetTokens), 0);
    return cloudSum + demoScheduleSum;
  }, [bookings, localSchedules]);

  const handleReviewApplication = async (
    applicationId: string,
    decision: "APPROVED" | "REJECTED"
  ) => {
    const token = await getAccessToken();
    if (!token) {
      showToast("請先完成管理員雲端登入驗證", "orange");
      return;
    }
    setBusyId(applicationId);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "REVIEW_APPLICATION",
          applicationId,
          decision,
          reviewerNote: reviewNotes[applicationId] || "",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast(`審核操作失敗：${json.error || "未知錯誤"}`, "orange");
        return;
      }

      showToast(
        decision === "APPROVED"
          ? "已核准！已為該教練開通老師工作台並即時上架至找教練名單"
          : "已退回該筆申請並儲存審核備註",
        decision === "APPROVED" ? "lime" : "info"
      );
      await Promise.all([loadAdminOverview(), refreshCloudDirectory()]);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCoachFlag = async (
    coach: CoachProfile,
    field: "isHotCoach" | "isStarCoach" | "isOnlineNow" | "isPublished"
  ) => {
    const token = await getAccessToken();
    if (!token) {
      showToast("請先完成管理員雲端登入驗證", "orange");
      return;
    }
    const currentVal =
      field === "isPublished" ? coach.isPublished !== false : Boolean(coach[field]);
    const nextVal = !currentVal;

    setBusyId(`${coach.id}_${field}`);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "UPDATE_COACH",
          coachId: coach.id,
          patch: { [field]: nextVal },
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast(`更新失敗：${json.error || "未知錯誤"}`, "orange");
        return;
      }

      setCloudCoaches((prev) =>
        prev.map((c) => (c.id === coach.id ? { ...c, [field]: nextVal } : c))
      );
      void refreshCloudDirectory();
      showToast(`已更新「${coach.name}」的公開設定`, "lime");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creatingCoach) return;
    const token = await getAccessToken();
    if (!token) {
      showToast("請先完成管理員雲端登入驗證", "orange");
      return;
    }
    setCreatingCoach(true);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "CREATE_COACH",
          coach: {
            name: newName.trim(),
            englishName: newEnName.trim() || "Coach",
            tier: newTier,
            title: newTitle.trim(),
            districtId: newDistrictId,
            categories:
              newCategories.length > 0 ? newCategories : ["健身 Fitness"],
            credentialsText: newCredentials,
            hourlyTokens: Number(newHourlyTokens) || 300,
            bio: newBio.trim(),
            isHotCoach: newIsHot,
            isStarCoach: newIsStar,
            isOnlineNow: true,
          },
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast(`新增教練失敗：${json.error || "未知錯誤"}`, "orange");
        return;
      }

      showToast(`已成功新增「${newName.trim()}」並即時上架至找教練名單！`, "lime");
      setNewName("");
      setNewEnName("");
      setNewTitle("");
      setNewBio("");
      setShowCreateCoach(false);
      await Promise.all([loadAdminOverview(), refreshCloudDirectory()]);
    } finally {
      setCreatingCoach(false);
    }
  };

  const toggleNewCategory = (cat: CourseCategory) => {
    setNewCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  // ==================== Non-Admin Guard ====================
  if (!isSuperAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <Card padding="lg" className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#111111] text-[#FF5500]">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-[#111111]">
              營運管理後台權限受限
            </h1>
            <p className="text-xs text-text-secondary leading-relaxed">
              此頁面僅限最高管理員帳號（
              <span className="font-bold text-[#111111]">
                {SUPER_ADMIN_EMAIL}
              </span>
              ）登入存取。你目前登入的帳號為{" "}
              <span className="font-mono text-[#111111]">{user.email}</span>。
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button
              variant="outline"
              fullWidth
              onClick={() => router.replace("/home")}
            >
              返回探索首頁
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                logout();
                router.replace("/login");
              }}
            >
              切換管理員帳號登入
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Top Executive Admin Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#111111] text-white p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF5500] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                雲集 YUNJI 營運總控後台
              </h1>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#FF5500]">
                Super Admin
              </span>
            </div>
            <p className="text-[11px] text-white/70 truncate">
              管理員：{user.email}・所有異動即時同步 Supabase 雲端資料庫
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadAdminOverview()}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            重新整理
          </Button>
          <Link href="/home">
            <Button size="sm" variant="accent">
              <ArrowLeft className="h-3.5 w-3.5" />
              返回 App
            </Button>
          </Link>
        </div>
      </div>

      {/* Auth Notice if session needs email verification */}
      {authNotice && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] p-3.5 text-xs text-[#9A3412]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#EA580C]" />
          <div className="space-y-1">
            <p className="font-bold">雲端授權提示</p>
            <p className="leading-relaxed">{authNotice}</p>
          </div>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="md" className="space-y-1">
          <span className="text-[11px] font-semibold text-text-muted">
            待審核轉教練申請
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-extrabold text-[#FF5500]">
              {pendingAppsCount}
            </span>
            <Badge variant={pendingAppsCount > 0 ? "orange" : "default"}>
              共 {applications.length} 筆
            </Badge>
          </div>
        </Card>

        <Card padding="md" className="space-y-1">
          <span className="text-[11px] font-semibold text-text-muted">
            雲端進駐教練
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-extrabold text-[#111111]">
              {cloudCoaches.length}
            </span>
            <Badge variant="success">
              上架 {cloudCoaches.filter((c) => c.isPublished !== false).length}
            </Badge>
          </div>
        </Card>

        <Card padding="md" className="space-y-1">
          <span className="text-[11px] font-semibold text-text-muted">
            雲端註冊會員
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-extrabold text-[#111111]">
              {members.length}
            </span>
            <Badge variant="default">
              認證教練 {members.filter((m) => m.is_verified_coach).length}
            </Badge>
          </div>
        </Card>

        <Card padding="md" className="space-y-1">
          <span className="text-[11px] font-semibold text-text-muted">
            平台預估服務費（15%–30%）
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-extrabold text-[#111111]">
              {formatTokens(platformFeeTotal)}
            </span>
            <span className="text-[11px] font-bold text-text-muted">雲集幣</span>
          </div>
        </Card>
      </div>

      {/* 4 Main Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl bg-[#F5F6F8] border border-border-subtle p-1.5">
        {[
          {
            id: "APPLICATIONS" as const,
            label: `審核中心 (${pendingAppsCount})`,
            icon: ClipboardCheck,
          },
          {
            id: "COACHES" as const,
            label: `教練總管 (${cloudCoaches.length})`,
            icon: BadgeCheck,
          },
          {
            id: "TEACHERS" as const,
            label: "老師後台總覽",
            icon: Briefcase,
          },
          {
            id: "MEMBERS" as const,
            label: `會員資料 (${members.length})`,
            icon: Users,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition-all ${
                active
                  ? "bg-[#111111] text-white shadow-xs"
                  : "text-text-secondary hover:text-[#111111]"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${active ? "text-[#FF5500]" : ""}`}
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card className="py-12 flex flex-col items-center justify-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-[#FF5500]" />
          <p className="text-xs font-semibold text-text-muted">
            正在從 Supabase 同步最新營運資料…
          </p>
        </Card>
      ) : activeTab === "APPLICATIONS" ? (
        /* ==================== TAB 1: 審核中心 ==================== */
        <section className="space-y-3">
          {applications.length === 0 ? (
            <Card className="py-10 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-[#10B981] mx-auto" />
              <p className="text-sm font-bold text-[#111111]">
                目前沒有待審核的轉教練申請
              </p>
              <p className="text-xs text-text-muted">
                當新用戶註冊選「我是教練」或在社群提交「挑戰成為教練」時，申請單會自動出現在這裡。
              </p>
            </Card>
          ) : (
            applications.map((app) => {
              const isPending = app.status === "PENDING";
              const isBusy = busyId === app.id;
              return (
                <Card key={app.id} padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-[#111111]">
                          {app.applicant_name}
                        </h3>
                        <Badge
                          variant={
                            app.status === "APPROVED"
                              ? "success"
                              : app.status === "REJECTED"
                                ? "danger"
                                : "orange"
                          }
                        >
                          {app.status === "APPROVED"
                            ? "已核准上架"
                            : app.status === "REJECTED"
                              ? "已退回補件"
                              : "待審核"}
                        </Badge>
                        <Badge variant="default">
                          {TIER_LABEL[app.target_tier] || app.target_tier}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-text-muted">
                        {app.applicant_email} ・{" "}
                        <span className="font-semibold text-[#111111]">
                          {app.district_label}
                        </span>{" "}
                        ・ 定價 {app.hourly_tokens} 幣/堂 ・ 送件{" "}
                        {String(app.created_at).slice(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F5F6F8] p-3 space-y-1.5 text-xs">
                    <p className="font-bold text-[#111111]">
                      證照／背景：{app.certification_summary || "尚未填寫"}
                    </p>
                    <p className="text-text-secondary leading-relaxed">
                      自我介紹／經歷：{app.transformation_story || "無"}
                    </p>
                    {Array.isArray(app.selected_categories) &&
                      app.selected_categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {app.selected_categories.map((c) => (
                            <span
                              key={c}
                              className="rounded-md bg-white border border-border-subtle px-2 py-0.5 text-[10px] font-semibold text-[#111111]"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>

                  {isPending ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={reviewNotes[app.id] || ""}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({
                            ...prev,
                            [app.id]: e.target.value,
                          }))
                        }
                        placeholder="填寫審核備註（選填，例如：證照已核對通過／請補上 CPR 證書）"
                        className="w-full h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="accent"
                          isLoading={isBusy}
                          onClick={() =>
                            void handleReviewApplication(app.id, "APPROVED")
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          核准並上架教練
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            void handleReviewApplication(app.id, "REJECTED")
                          }
                        >
                          <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                          退回補件
                        </Button>
                      </div>
                    </div>
                  ) : (
                    app.reviewer_note && (
                      <p className="text-[11px] text-text-muted border-t border-border-subtle pt-2">
                        審核紀錄：{app.reviewer_note}（審核人：
                        {app.reviewed_by_email || SUPER_ADMIN_EMAIL}）
                      </p>
                    )
                  )}
                </Card>
              );
            })
          )}
        </section>
      ) : activeTab === "COACHES" ? (
        /* ==================== TAB 2: 教練總管（手動新增 + 上下架/熱門/明星） ==================== */
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111111]">
                雲端正式教練名單管理
              </h2>
              <p className="text-[11px] text-text-muted">
                手動新增合作教練，或一鍵設定「熱門教練 🔥」「明星教練 ⭐」與上下架
              </p>
            </div>
            <Button
              size="sm"
              variant="accent"
              onClick={() => setShowCreateCoach((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" />
              {showCreateCoach ? "收合表單" : "手動新增教練"}
            </Button>
          </div>

          {showCreateCoach && (
            <Card variant="highlight-orange" padding="md">
              <form onSubmit={handleCreateCoach} className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#111111]">
                  新增官方合作／駐站教練（寫入 Supabase 即時上架）
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="教練姓名（必填，例如：陳冠宇）"
                    className="h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                  />
                  <input
                    type="text"
                    value={newEnName}
                    onChange={(e) => setNewEnName(e.target.value)}
                    placeholder="英文稱呼（例如：Ken）"
                    className="h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                  />
                  <select
                    value={newTier}
                    onChange={(e) => setNewTier(e.target.value as CoachTier)}
                    aria-label="教練層級"
                    className="h-9 rounded-xl bg-white border border-border-subtle px-2.5 text-xs text-[#111111]"
                  >
                    <option value="ELITE_COACH">專業教練 Elite（抽成 20%）</option>
                    <option value="PRO_BODY_MENTOR">達人體格教練（抽成 25%）</option>
                    <option value="REHAB_SPECIALIST">復健治療師（抽成 15%）</option>
                  </select>
                  <input
                    type="number"
                    min={80}
                    step={10}
                    value={newHourlyTokens}
                    onChange={(e) => setNewHourlyTokens(e.target.value)}
                    placeholder="單堂定價（雲集幣）"
                    className="h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                  />
                </div>

                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="職稱標語（例如：IFBB 健體冠軍・增肌減脂專家）"
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                />

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[#111111]">
                    服務縣市與鄉鎮市區（全台灣 22 縣市 / 368 區）
                  </span>
                  <TaiwanRegionSelector
                    idPrefix="admin-new-coach-region"
                    size="sm"
                    value={newDistrictId}
                    onChange={setNewDistrictId}
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[#111111]">
                    專長課程分類
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COURSE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleNewCategory(cat)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                          newCategories.includes(cat)
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-text-secondary border-border-subtle"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={newCredentials}
                  onChange={(e) => setNewCredentials(e.target.value)}
                  placeholder="認證標籤（以頓號分隔，例如：ACE-CPT、物理治療師執照）"
                  className="w-full h-9 rounded-xl bg-white border border-border-subtle px-3 text-xs text-[#111111]"
                />

                <textarea
                  rows={2}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="教練簡介（顯示於教練詳情抽屜）"
                  className="w-full rounded-xl bg-white border border-border-subtle p-2.5 text-xs text-[#111111]"
                />

                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#111111]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIsHot}
                      onChange={(e) => setNewIsHot(e.target.checked)}
                    />
                    <Flame className="h-3.5 w-3.5 text-[#FF5500]" />
                    設為熱門教練
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIsStar}
                      onChange={(e) => setNewIsStar(e.target.checked)}
                    />
                    <Star className="h-3.5 w-3.5 text-[#F59E0B]" />
                    設為明星教練
                  </label>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  isLoading={creatingCoach}
                >
                  確認新增並立即上架至「找教練」
                </Button>
              </form>
            </Card>
          )}

          {cloudCoaches.length === 0 ? (
            <Card className="py-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#111111]">
                目前雲端資料庫尚無自建教練
              </p>
              <p className="text-xs text-text-muted">
                點擊右上角「手動新增教練」或在「審核中心」核准一位申請人，教練名單就會立即顯示於此。
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {cloudCoaches.map((coach) => {
                const published = coach.isPublished !== false;
                return (
                  <Card
                    key={coach.id}
                    padding="md"
                    className={`space-y-3 ${!published ? "opacity-65 bg-[#F9FAFB]" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-extrabold text-[#111111]">
                            {coach.name}
                          </h3>
                          <Badge variant="default">{coach.tierLabel}</Badge>
                          {!published && <Badge variant="danger">已下架</Badge>}
                        </div>
                        <p className="text-[11px] text-text-muted mt-0.5 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#FF5500]" />
                          {coach.districtLabel}・{coach.hourlyTokens} 幣/堂（抽成{" "}
                          {Math.round(coach.platformCommissionRate * 100)}%）
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === `${coach.id}_isHotCoach`}
                        onClick={() =>
                          void handleToggleCoachFlag(coach, "isHotCoach")
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-all ${
                          coach.isHotCoach
                            ? "bg-[#FF5500] text-white border-[#FF5500]"
                            : "bg-white text-text-secondary border-border-subtle"
                        }`}
                      >
                        <Flame className="h-3 w-3" />
                        熱門教練
                      </button>

                      <button
                        type="button"
                        disabled={busyId === `${coach.id}_isStarCoach`}
                        onClick={() =>
                          void handleToggleCoachFlag(coach, "isStarCoach")
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-all ${
                          coach.isStarCoach
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-text-secondary border-border-subtle"
                        }`}
                      >
                        <Star className="h-3 w-3 text-[#F59E0B]" />
                        明星教練
                      </button>

                      <button
                        type="button"
                        disabled={busyId === `${coach.id}_isPublished`}
                        onClick={() =>
                          void handleToggleCoachFlag(coach, "isPublished")
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-all ${
                          published
                            ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]"
                            : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                        }`}
                      >
                        {published ? (
                          <>
                            <Eye className="h-3 w-3" />
                            公開上架中
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            已暫停下架
                          </>
                        )}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === "TEACHERS" ? (
        /* ==================== TAB 3: 老師後台總覽 ==================== */
        <section className="space-y-4">
          <Card variant="elevated" padding="md" className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#111111]">
                全站老師排程與抽成拆帳總覽
              </h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                身為管理員，你也可以隨時切換進入「老師工作台」體驗教練端操作
              </p>
            </div>
            <Link href="/coach">
              <Button size="sm" variant="primary">
                <Briefcase className="h-3.5 w-3.5" />
                切換檢視老師工作台
              </Button>
            </Link>
          </Card>

          <div className="space-y-2.5">
            {localSchedules.map((sch) => {
              const fee = Math.max(0, sch.tokenPrice - sch.coachNetTokens);
              return (
                <Card key={sch.id} padding="md" className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#111111]">
                      {sch.courseTitle}
                    </span>
                    <Badge
                      variant={
                        sch.status === "CONFIRMED"
                          ? "lime"
                          : sch.status === "PENDING"
                            ? "orange"
                            : "success"
                      }
                    >
                      {sch.scheduledDate} {sch.startTime}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-secondary">
                    <span>
                      學員：{sch.clientName}（目標：{sch.clientGoal}）
                    </span>
                    <span className="inline-flex items-center gap-2 font-mono">
                      <span>總額 {sch.tokenPrice}</span>
                      <span className="text-[#FF5500] font-bold">
                        平台抽成 +{fee}
                      </span>
                      <span className="text-[#047857] font-bold">
                        老師實得 {sch.coachNetTokens}
                      </span>
                    </span>
                  </div>
                </Card>
              );
            })}

            {bookings.map((bk) => (
              <Card key={bk.id} padding="md" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111111]">
                    [雲端訂單] {bk.course_title}（教練：{bk.coach_name}）
                  </span>
                  <Badge variant="success">{bk.slot_label}</Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-secondary">
                  <span>狀態：{bk.status}</span>
                  <span className="inline-flex items-center gap-2 font-mono">
                    <Coins className="h-3 w-3 text-[#FF5500]" />
                    <span>總額 {bk.token_price}</span>
                    <span className="text-[#FF5500] font-bold">
                      平台 +{bk.platform_fee_tokens}
                    </span>
                    <span className="text-[#047857] font-bold">
                      教練 {bk.coach_net_tokens}
                    </span>
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : (
        /* ==================== TAB 4: 會員資料 ==================== */
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111111]">
                Supabase 註冊會員總表（{members.length} 位）
              </h2>
              <p className="text-[11px] text-text-muted">
                即時讀取 `public.profiles`，僅最高管理員可見
              </p>
            </div>
            <a
              href="https://supabase.com/dashboard/project/uxjboobfsjiordidnuos/editor"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-[#F5F6F8] border border-border-subtle px-3 py-1.5 text-[11px] font-bold text-[#111111] hover:border-[#111111]"
            >
              開啟 Supabase 原始資料表
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {members.map((m) => (
              <Card key={m.id} padding="sm" className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#111111] truncate">
                      {m.name}{" "}
                      <span className="font-normal text-text-muted">
                        ({m.email})
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {m.is_admin && <Badge variant="orange">管理員</Badge>}
                    {m.is_verified_coach ? (
                      <Badge variant="success">認證教練</Badge>
                    ) : (
                      <Badge variant="default">一般學員</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-text-muted">
                  <span>
                    {m.district_label} ・ 目標：{m.primary_goal}
                  </span>
                  <span className="font-display font-bold text-[#111111]">
                    {formatTokens(m.token_balance)} 幣
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
