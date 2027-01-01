"use client";

import { create } from "zustand";
import {
  calculateRevenueSplit,
  SEED_AUTH_ACCOUNTS,
  SEED_CHALLENGES,
  SEED_COACH_APPLICATION,
  SEED_COACH_CLIENT_SCHEDULES,
  SEED_COACHES,
  SEED_COMMUNITY_POSTS,
  SEED_COURSES,
  SEED_NEARBY_LEARNERS,
  SEED_ORDERS,
  SEED_SESSIONS,
  SEED_SUBSCRIPTION_PLANS,
  SEED_TODAY_HABIT_LOG,
  SEED_TOKEN_PACKS,
  SEED_USER,
  SEED_WALLET_TRANSACTIONS,
} from "@/data/mockSeed";
import {
  SEED_SCHEDULE_PLANNER,
  SEED_XIAOHONGSHU_NOTES,
} from "@/data/taiwanEvents";
import {
  buildWeeklyCarbSchedule,
  countWeeklyCarbModes,
  getCarbModeTargets,
  getDayKeyFromDate,
  type DayKey,
} from "@/lib/taiwanHolidays";
import { isAdminEmail } from "@/lib/admin";
import { getDistrictById, mapCoordsToNearestDistrict } from "@/lib/geo";
import {
  resolveActiveTheme,
  type ThemePreference,
} from "@/lib/timeGreeting";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  mapCoachProfileToRow,
} from "@/lib/supabase";
import {
  addNoteCommentInSupabase,
  loadCommunityNotesFromSupabase,
  loadScheduleFromSupabase,
  loadTodayHabitFromSupabase,
  publishCommunityNoteToSupabase,
  syncScheduleToSupabase,
  syncTodayHabitToSupabase,
  toggleNoteLikeInSupabase,
} from "@/lib/supabaseCloudSync";
import type {
  AppRoleMode,
  AuthAccount,
  BodyMeasurements,
  BodyMetrics,
  CarbCycleMode,
  Challenge,
  ClientBookingStatus,
  CoachApplication,
  CoachApplicationStatus,
  CoachClientScheduleItem,
  CoachProfile,
  CoachTier,
  CommunityPost,
  CommunityPostType,
  Course,
  CourseCategory,
  CourseFormat,
  FitnessGoal,
  HabitLog,
  MealCalorieEntry,
  NearbyLearnerProfile,
  OmoMode,
  Order,
  PeriodPhase,
  SchedulePlannerState,
  Session,
  SubscriptionPlan,
  TokenTopUpPack,
  User,
  WalletTransaction,
  XiaohongshuNote,
} from "@/types/yunji";

const LS_ACCOUNTS_KEY = "yunji_auth_accounts_v1";
const LS_SESSION_KEY = "yunji_current_session_email_v1";
const LS_ROLE_KEY = "yunji_app_role_mode_v1";
const LS_REAL_COACHES_KEY = "yunji_real_coaches_v1";
const LS_REAL_LEARNERS_KEY = "yunji_real_learners_v1";
const LS_THEME_PREF_KEY = "yunji_theme_preference_v1";
const LS_SCHEDULE_KEY = "yunji_schedule_planner_v1";
const LS_NOTES_KEY = "yunji_community_notes_v1";

function goalToDefaultCategories(goal: FitnessGoal): CourseCategory[] {
  if (goal === "減脂") return ["有氧運動 HIIT", "健身 Fitness"];
  if (goal === "增肌") return ["健身 Fitness", "功能性訓練 FT"];
  if (goal === "復健") return ["普拉提斯 Pilates", "瑜珈 Yoga"];
  if (goal === "塑形舞蹈") return ["舞蹈 Dance", "普拉提斯 Pilates"];
  return ["瑜珈 Yoga", "功能性訓練 FT"];
}

function tierToLabels(tier: CoachTier): {
  tierLabel: CoachProfile["tierLabel"];
  tierBadgeEn: CoachProfile["tierBadgeEn"];
  commissionRate: number;
} {
  if (tier === "REHAB_SPECIALIST") {
    return {
      tierLabel: "復健治療師",
      tierBadgeEn: "Rehab Specialist",
      commissionRate: 0.15,
    };
  }
  if (tier === "PRO_BODY_MENTOR") {
    return {
      tierLabel: "達人體格教練",
      tierBadgeEn: "Pro Body Mentor",
      commissionRate: 0.25,
    };
  }
  return {
    tierLabel: "專業教練",
    tierBadgeEn: "Elite Coach",
    commissionRate: 0.2,
  };
}

async function syncDirectoryToServer(
  payload:
    | { type: "COACH"; coach: CoachProfile }
    | { type: "LEARNER"; learner: NearbyLearnerProfile }
) {
  if (typeof window === "undefined") return;
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const sb = getSupabaseBrowserClient();
    if (sb) {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
    await fetch("/api/directory", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking best-effort server sync
  }
}

async function syncProfileFieldsToSupabase(
  patch: Record<string, unknown>
) {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user?.id;
    if (!uid) return;
    await sb
      .from("profiles")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", uid);
  } catch {
    // Non-blocking cloud profile update
  }
}

function buildInitialsFromName(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "YJ";
  if (/[\u4e00-\u9fa5]/.test(cleaned)) {
    return cleaned.slice(-2);
  }
  const parts = cleaned.split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0] || parts[0][1] || "")).toUpperCase();
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: "lime" | "orange" | "info";
}

export interface CreateCommunityPostInput {
  postType: CommunityPostType;
  category?: CourseCategory;
  content: string;
  locationTag?: string;
  workoutSummary?: string;
  imageUrl?: string;
  tags?: string[];
  mealSnapshot?: CommunityPost["mealSnapshot"];
}

export interface SubmitCoachApplicationInput {
  targetTier: CoachTier;
  selectedCategories: CourseCategory[];
  specialtyMuscleGroups: string[];
  transformationPhotoUrl?: string;
  transformationStory: string;
  bodyFatChangeSummary?: string;
  certificationSummary: string;
  demoVideoUrl?: string;
}

function nowTimeLabel(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `今天 ${hh}:${mm}`;
}

interface YunjiStoreState {
  // 0. Auth & Global App Mode (User vs Coach)
  authHydrated: boolean;
  registeredAccounts: AuthAccount[];
  currentAccount: AuthAccount | null;
  appRoleMode: AppRoleMode;
  coachClientSchedules: CoachClientScheduleItem[];
  coachManagedCourseIds: string[];
  nearbyLearners: NearbyLearnerProfile[];
  isDetectingGps: boolean;
  cloudStorageStatus: "supabase" | "local";

  // 1. User & Wallet
  user: User;
  /** 與 user.tokenBalance 保持同步，便於標頭等元件直接訂閱 */
  tokenBalance: number;

  // 2. Coaches
  coaches: CoachProfile[];
  savedCoachIds: string[];

  // 3. Courses & Sessions
  courses: Course[];
  sessions: Session[];
  enrolledCourseIds: string[];
  bookedSessionIds: string[];

  // 4. Store Catalog, Orders & Transactions
  tokenPacks: TokenTopUpPack[];
  subscriptionPlans: SubscriptionPlan[];
  orders: Order[];
  transactions: WalletTransaction[];

  // 5. Habit Logs, Schedule Planner & Xiaohongshu Community Notes
  todayHabit: HabitLog;
  schedulePlanner: SchedulePlannerState;
  posts: CommunityPost[];
  likedPostIds: string[];
  communityNotes: XiaohongshuNote[];
  likedNoteIds: string[];
  savedNoteIds: string[];
  waitlistedSessionIds: string[];

  // 6. Challenges & Coach Promotion Application
  challenges: Challenge[];
  joinedChallengeIds: string[];
  coachApplication: CoachApplication;

  // UI Overlay State
  isWalletModalOpen: boolean;
  isFoodScannerOpen: boolean;
  themePreference: ThemePreference;
  toast: ToastMessage | null;

  // --- Auth & Role Mode Actions ---
  hydrateAuth: () => void;
  refreshCloudDirectory: () => Promise<void>;
  loginWithAccount: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; roleMode?: AppRoleMode }>;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    defaultRole: AppRoleMode;
    primaryGoal: FitnessGoal;
    districtId?: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    roleMode?: AppRoleMode;
    needsEmailVerification?: boolean;
    alreadyRegistered?: boolean;
    email?: string;
  }>;
  sendLoginEmailOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendSignupOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithOAuthProvider: (
    provider: "google" | "facebook"
  ) => Promise<{ ok: boolean; error?: string }>;
  verifyEmailOtp: (input: {
    email: string;
    token: string;
    type: "signup" | "email";
  }) => Promise<{ ok: boolean; error?: string; roleMode?: AppRoleMode }>;
  logout: () => void;
  setAppRoleMode: (mode: AppRoleMode) => void;
  setUserDistrict: (districtId: string) => void;
  detectUserDistrictByGps: () => void;
  publishMyCoachProfile: (input: {
    title: string;
    tier: CoachTier;
    categories: CourseCategory[];
    hourlyTokens: number;
    districtId: string;
    bio: string;
    credentialsText?: string;
    isOnlineNow: boolean;
  }) => void;
  sendTrialInviteToLearner: (learnerId: string) => void;
  updateClientBookingStatus: (
    bookingId: string,
    status: ClientBookingStatus
  ) => void;
  createCoachCourse: (input: {
    title: string;
    subtitle: string;
    category: CourseCategory;
    format: CourseFormat;
    mode: OmoMode;
    durationMin: number;
    tokenPrice: number;
    lessonsCount: number;
  }) => void;

  // --- UI Actions ---
  setWalletModalOpen: (open: boolean) => void;
  setFoodScannerOpen: (open: boolean) => void;
  setThemePreference: (pref: ThemePreference) => void;
  cycleThemePreference: () => void;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
  clearToast: () => void;

  // --- User & Habit Actions ---
  updateFitnessGoal: (goal: FitnessGoal) => void;
  updateBodyMetrics: (metrics: Partial<BodyMetrics>) => void;
  updateNutritionGoals: (goals: {
    dailyCalorieGoal?: number;
    dailyProteinGoalG?: number;
  }) => void;
  updateDailyWaterGoal: (goalMl: number) => void;
  addWaterIntake: (amountMl: number, label?: string) => void;
  logMealCalorie: (meal: Omit<MealCalorieEntry, "id" | "loggedAt">) => void;
  claimDailyCheckIn: () => void;

  // --- Wallet, Subscription & Store Actions ---
  topUpTokenPack: (packId: string) => void;
  subscribeMonthlyPlan: (planId: string) => void;
  cancelMonthlySubscription: () => void;
  purchaseCourse: (courseId: string) => boolean;

  // --- Coach & Session Booking Actions ---
  toggleSaveCoach: (coachId: string) => void;
  bookSession: (sessionId: string) => {
    ok: boolean;
    sessionId?: string;
    reason?: "ALREADY_BOOKED" | "FULL" | "INSUFFICIENT_BALANCE" | "NOT_FOUND";
  };
  cancelSession: (sessionId: string) => void;
  bookCoachOneOnOne: (
    coachId: string,
    slotLabel?: string
  ) => {
    ok: boolean;
    sessionId?: string;
    reason?: "INSUFFICIENT_BALANCE" | "NOT_FOUND";
  };
  completeSessionWithReview: (payload: {
    sessionId: string;
    rating: number;
    tags: string[];
    comment?: string;
    durationMin?: number;
  }) => void;

  // --- Community & Challenge Actions ---
  createCommunityPost: (input: CreateCommunityPostInput) => void;
  addPostComment: (postId: string, content: string) => void;
  toggleLikePost: (postId: string) => void;
  joinChallenge: (challengeId: string) => void;
  logChallengeProgress: (challengeId: string, delta: number) => void;

  // --- Coach Promotion Application Actions ---
  submitCoachApplication: (input: SubmitCoachApplicationInput) => void;
  advanceApplicationStatus: (
    status: CoachApplicationStatus,
    reviewerNote?: string
  ) => void;

  // --- Full Schedule Planner & Lightweight Health (HR / Steps) ---
  setScheduleDayKey: (dayKey: string) => void;
  setCarbCycleMode: (mode: CarbCycleMode) => void;
  setWeeklyCarbCounts: (highDays: number, lowDays: number) => void;
  setDayCarbOverride: (dayKey: DayKey, mode: CarbCycleMode) => void;
  updateHealthSnapshot: (input: {
    heartRateBpm?: number;
    dailySteps?: number;
  }) => void;
  updateScheduleBody: (input: {
    sleepHours?: number;
    sleepQuality?: SchedulePlannerState["sleepQuality"];
    weightKg?: number;
    heightCm?: number;
    bodyFatPercent?: number;
    measurements?: Partial<BodyMeasurements>;
  }) => void;
  updatePeriodTracker: (input: {
    periodEnabled?: boolean;
    periodPhase?: PeriodPhase;
    periodNote?: string;
  }) => void;
  addScheduleWorkout: (input: {
    dayKey: string;
    time: string;
    title: string;
    detail?: string;
  }) => void;
  toggleScheduleWorkout: (id: string) => void;
  removeScheduleWorkout: (id: string) => void;

  // --- Xiaohongshu-Style Community Notes & OMO Waitlist ---
  createCommunityNote: (input: {
    title: string;
    body: string;
    tags: string[];
    imageUrl?: string;
    coverBadge?: string;
  }) => void;
  toggleLikeNote: (noteId: string) => void;
  toggleSaveNote: (noteId: string) => void;
  addNoteComment: (noteId: string, content: string) => void;
  joinSessionWaitlist: (sessionId: string, label?: string) => void;
}

export const useYunjiStore = create<YunjiStoreState>((set, get) => ({
  authHydrated: false,
  registeredAccounts: SEED_AUTH_ACCOUNTS,
  currentAccount: null,
  appRoleMode: "USER",
  coachClientSchedules: SEED_COACH_CLIENT_SCHEDULES,
  coachManagedCourseIds: ["crs_01", "crs_02", "crs_03", "crs_07"],
  nearbyLearners: SEED_NEARBY_LEARNERS,
  isDetectingGps: false,
  cloudStorageStatus: isSupabaseConfigured() ? "supabase" : "local",

  user: SEED_USER,
  tokenBalance: SEED_USER.tokenBalance,

  coaches: SEED_COACHES,
  savedCoachIds: ["coach_elite_01", "coach_rehab_01"],

  courses: SEED_COURSES,
  sessions: SEED_SESSIONS,
  enrolledCourseIds: ["crs_07"],
  bookedSessionIds: ["ses_01"],

  tokenPacks: SEED_TOKEN_PACKS,
  subscriptionPlans: SEED_SUBSCRIPTION_PLANS,
  orders: SEED_ORDERS,
  transactions: SEED_WALLET_TRANSACTIONS,

  todayHabit: SEED_TODAY_HABIT_LOG,
  schedulePlanner: SEED_SCHEDULE_PLANNER,
  posts: SEED_COMMUNITY_POSTS,
  likedPostIds: ["post_03"],
  communityNotes: SEED_XIAOHONGSHU_NOTES,
  likedNoteIds: [],
  savedNoteIds: [],
  waitlistedSessionIds: [],

  challenges: SEED_CHALLENGES,
  joinedChallengeIds: ["chg_01"],
  coachApplication: SEED_COACH_APPLICATION,

  isWalletModalOpen: false,
  isFoodScannerOpen: false,
  themePreference: "auto",
  toast: null,

  // ==========================================================================
  // 0. Auth, Registration, Logout & Global User/Coach Role Mode
  // ==========================================================================
  hydrateAuth: () => {
    if (typeof window === "undefined") {
      set({ authHydrated: true });
      return;
    }

    try {
      const rawAccounts = window.localStorage.getItem(LS_ACCOUNTS_KEY);
      let accounts: AuthAccount[] = SEED_AUTH_ACCOUNTS;
      if (rawAccounts) {
        const parsed = JSON.parse(rawAccounts) as AuthAccount[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure seed demo accounts always exist alongside user-registered ones
          const merged = [...SEED_AUTH_ACCOUNTS];
          for (const acc of parsed) {
            if (
              !merged.some(
                (s) => s.email.toLowerCase() === acc.email.toLowerCase()
              )
            ) {
              merged.push(acc);
            }
          }
          accounts = merged;
        }
      }

      const savedEmail = window.localStorage.getItem(LS_SESSION_KEY);
      const savedRole = window.localStorage.getItem(
        LS_ROLE_KEY
      ) as AppRoleMode | null;
      const savedTheme = window.localStorage.getItem(
        LS_THEME_PREF_KEY
      ) as ThemePreference | null;
      if (
        savedTheme === "auto" ||
        savedTheme === "light" ||
        savedTheme === "dark"
      ) {
        set({ themePreference: savedTheme });
      }

      try {
        const todayKey = getDayKeyFromDate(new Date());
        const rawSchedule = window.localStorage.getItem(LS_SCHEDULE_KEY);
        if (rawSchedule) {
          const parsedSchedule = JSON.parse(
            rawSchedule
          ) as Partial<SchedulePlannerState>;
          set((s) => {
            const mergedPlan = {
              ...s.schedulePlanner.weeklyCarbPlan,
              ...(parsedSchedule.weeklyCarbPlan || {}),
            };
            const counts = countWeeklyCarbModes(mergedPlan);
            const todayCarb = mergedPlan[todayKey] || "中碳日";
            return {
              schedulePlanner: {
                ...s.schedulePlanner,
                ...parsedSchedule,
                selectedDayKey: todayKey,
                weeklyCarbPlan: mergedPlan,
                weeklyHighCarbDays: counts.high,
                weeklyLowCarbDays: counts.low,
                carbCycle: todayCarb,
                measurements: {
                  ...s.schedulePlanner.measurements,
                  ...(parsedSchedule.measurements || {}),
                },
              },
            };
          });
        } else {
          set((s) => {
            const todayCarb = s.schedulePlanner.weeklyCarbPlan[todayKey] || "中碳日";
            return {
              schedulePlanner: {
                ...s.schedulePlanner,
                selectedDayKey: todayKey,
                carbCycle: todayCarb,
              },
            };
          });
        }
        const rawNotes = window.localStorage.getItem(LS_NOTES_KEY);
        if (rawNotes) {
          const parsedNotes = JSON.parse(rawNotes) as XiaohongshuNote[];
          if (Array.isArray(parsedNotes) && parsedNotes.length > 0) {
            set({ communityNotes: parsedNotes });
          }
        }
      } catch {
        // Ignore malformed persisted schedule/notes
      }

      // Load real user-registered coaches & learners from localStorage
      let mergedCoaches: CoachProfile[] = [...SEED_COACHES];
      const rawRealCoaches = window.localStorage.getItem(LS_REAL_COACHES_KEY);
      if (rawRealCoaches) {
        const parsedCoaches = JSON.parse(rawRealCoaches) as CoachProfile[];
        if (Array.isArray(parsedCoaches)) {
          for (const rc of parsedCoaches) {
            if (!mergedCoaches.some((c) => c.id === rc.id)) {
              mergedCoaches = [rc, ...mergedCoaches];
            }
          }
        }
      }

      let mergedLearners: NearbyLearnerProfile[] = [...SEED_NEARBY_LEARNERS];
      const rawRealLearners = window.localStorage.getItem(LS_REAL_LEARNERS_KEY);
      if (rawRealLearners) {
        const parsedLearners = JSON.parse(
          rawRealLearners
        ) as NearbyLearnerProfile[];
        if (Array.isArray(parsedLearners)) {
          for (const rl of parsedLearners) {
            if (!mergedLearners.some((l) => l.id === rl.id)) {
              mergedLearners = [rl, ...mergedLearners];
            }
          }
        }
      }

      const found = savedEmail
        ? accounts.find(
            (a) => a.email.toLowerCase() === savedEmail.toLowerCase()
          ) || null
        : null;

      if (found) {
        const resolvedRole: AppRoleMode =
          savedRole === "USER" || savedRole === "COACH"
            ? savedRole
            : found.defaultRole;
        const resolvedDistrict = getDistrictById(
          found.districtId || SEED_USER.districtId
        );

        set((state) => ({
          authHydrated: true,
          registeredAccounts: accounts,
          currentAccount: found,
          appRoleMode: resolvedRole,
          coaches: mergedCoaches,
          nearbyLearners: mergedLearners,
          user: {
            ...state.user,
            id: found.id,
            name: found.name,
            email: found.email,
            handle: `@${found.email.split("@")[0]}`,
            avatarInitials: buildInitialsFromName(found.name),
            primaryGoal: found.primaryGoal,
            districtId: resolvedDistrict.id,
            districtLabel: resolvedDistrict.label,
            isAdmin: Boolean(found.isAdmin) || isAdminEmail(found.email),
            isVerifiedCoach:
              Boolean(found.isVerifiedCoach) || isAdminEmail(found.email),
          },
        }));
      } else {
        set({
          authHydrated: true,
          registeredAccounts: accounts,
          currentAccount: null,
          coaches: mergedCoaches,
          nearbyLearners: mergedLearners,
        });
      }

      // Fetch real cloud-registered coaches & learners from Supabase PostgreSQL via /api/directory
      void get().refreshCloudDirectory();

      // Fetch real cloud Xiaohongshu community notes from Supabase (A phone posts -> B phone sees!)
      void loadCommunityNotesFromSupabase().then((cloud) => {
        if (!cloud) return;
        set((state) => {
          const mergedMap = new Map<string, XiaohongshuNote>();
          for (const cn of cloud.notes) mergedMap.set(cn.id, cn);
          for (const sn of SEED_XIAOHONGSHU_NOTES) {
            if (!mergedMap.has(sn.id)) mergedMap.set(sn.id, sn);
          }
          return {
            communityNotes: Array.from(mergedMap.values()),
            likedNoteIds: Array.from(
              new Set([...state.likedNoteIds, ...cloud.likedNoteIds])
            ),
          };
        });
      });

      // Also check active Supabase Auth session & listen for email confirmation link redirects!
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const hydrateSupabaseAuthUser = async (
          authUser: {
            id: string;
            email?: string;
            user_metadata?: Record<string, unknown>;
          },
          fromAuthEvent = false
        ) => {
          const { data: profileRow } = await sb
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle();

          const meta = (authUser.user_metadata || {}) as Record<string, string>;
          const resolvedEmail = profileRow?.email || authUser.email || "";
          const resolvedRole: AppRoleMode =
            savedRole === "USER" || savedRole === "COACH"
              ? savedRole
              : profileRow?.default_role === "COACH" ||
                  meta.default_role === "COACH"
                ? "COACH"
                : "USER";
          const resolvedDistrict = getDistrictById(
            profileRow?.district_id || meta.district_id || "ntpc_tamsui"
          );
          const resolvedName =
            profileRow?.name ||
            meta.name ||
            resolvedEmail.split("@")[0] ||
            "會員";

          const resolvedIsAdmin =
            Boolean(profileRow?.is_admin) || isAdminEmail(resolvedEmail);
          const resolvedIsVerifiedCoach =
            Boolean(profileRow?.is_verified_coach) || resolvedIsAdmin;

          const cloudAccount: AuthAccount = {
            id: authUser.id,
            name: resolvedName,
            email: resolvedEmail,
            password: "",
            defaultRole:
              profileRow?.default_role === "COACH" ||
              meta.default_role === "COACH"
                ? "COACH"
                : "USER",
            primaryGoal:
              (profileRow?.primary_goal as FitnessGoal) ||
              (meta.primary_goal as FitnessGoal) ||
              "減脂",
            districtId: resolvedDistrict.id,
            districtLabel: resolvedDistrict.label,
            isAdmin: resolvedIsAdmin,
            isVerifiedCoach: resolvedIsVerifiedCoach,
            createdAt: String(
              profileRow?.created_at || new Date().toISOString()
            ).slice(0, 10),
          };

          if (typeof window !== "undefined" && resolvedEmail) {
            window.localStorage.setItem(LS_SESSION_KEY, resolvedEmail);
            window.localStorage.setItem(LS_ROLE_KEY, resolvedRole);
          }

          // Also fetch latest cloud coach application status
          const { data: appRow } = await sb
            .from("coach_applications")
            .select("*")
            .eq("auth_user_id", authUser.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          set((state) => ({
            authHydrated: true,
            cloudStorageStatus: "supabase",
            currentAccount: cloudAccount,
            appRoleMode: resolvedRole,
            tokenBalance:
              typeof profileRow?.token_balance === "number"
                ? profileRow.token_balance
                : state.tokenBalance,
            coachApplication: appRow
              ? {
                  ...state.coachApplication,
                  id: appRow.id,
                  applicantName: appRow.applicant_name || cloudAccount.name,
                  status:
                    appRow.status === "APPROVED"
                      ? "APPROVED"
                      : appRow.status === "REJECTED"
                        ? "REJECTED"
                        : "UNDER_REVIEW",
                  reviewerNote:
                    appRow.reviewer_note ||
                    (appRow.status === "PENDING"
                      ? "已送出至雲集管理後台，等待管理員（yunji.gym@gmail.com）審核開通。"
                      : state.coachApplication.reviewerNote),
                  submittedAt: String(appRow.created_at || "").slice(0, 10),
                  updatedAt: String(appRow.updated_at || "").slice(0, 10),
                }
              : state.coachApplication,
            user: {
              ...state.user,
              id: authUser.id,
              name: cloudAccount.name,
              email: cloudAccount.email,
              handle:
                profileRow?.handle || `@${cloudAccount.email.split("@")[0]}`,
              avatarInitials:
                profileRow?.avatar_initials ||
                buildInitialsFromName(cloudAccount.name),
              primaryGoal: cloudAccount.primaryGoal,
              districtId: resolvedDistrict.id,
              districtLabel: resolvedDistrict.label,
              isAdmin: resolvedIsAdmin,
              isVerifiedCoach: resolvedIsVerifiedCoach,
              tokenBalance:
                typeof profileRow?.token_balance === "number"
                  ? profileRow.token_balance
                  : state.user.tokenBalance,
              dailyCalorieGoal:
                Number(profileRow?.daily_calorie_goal) ||
                state.user.dailyCalorieGoal,
              dailyProteinGoalG:
                Number(profileRow?.daily_protein_goal_g) ||
                state.user.dailyProteinGoalG,
              dailyWaterGoalMl:
                Number(profileRow?.daily_water_goal_ml) ||
                state.user.dailyWaterGoalMl,
            },
          }));

          if (fromAuthEvent) {
            get().showToast(`信箱認證成功！歡迎回來，${resolvedName}`, "lime");
          }

          // Hydrate user's personal cloud schedule & today's habits from Supabase
          const [cloudSchedule, cloudHabit] = await Promise.all([
            loadScheduleFromSupabase(),
            loadTodayHabitFromSupabase(),
          ]);
          const todayKey = getDayKeyFromDate(new Date());
          set((state) => {
            const nextSchedule = cloudSchedule
              ? {
                  ...state.schedulePlanner,
                  ...cloudSchedule,
                  selectedDayKey: todayKey,
                  weeklyCarbPlan: {
                    ...state.schedulePlanner.weeklyCarbPlan,
                    ...(cloudSchedule.weeklyCarbPlan || {}),
                  },
                  measurements: {
                    ...state.schedulePlanner.measurements,
                    ...(cloudSchedule.measurements || {}),
                  },
                }
              : state.schedulePlanner;
            const todayCarb =
              nextSchedule.weeklyCarbPlan[todayKey] || nextSchedule.carbCycle;
            return {
              schedulePlanner: {
                ...nextSchedule,
                carbCycle: todayCarb,
              },
              todayHabit: cloudHabit
                ? {
                    ...state.todayHabit,
                    ...cloudHabit,
                  }
                : state.todayHabit,
            };
          });
        };

        void sb.auth.getSession().then(async ({ data }) => {
          const authUser = data.session?.user;
          if (!authUser) return;
          await hydrateSupabaseAuthUser(authUser, false);
        });

        // Listen for email confirmation link / magic link callback completing on the page
        sb.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" && session?.user) {
            const curr = get().currentAccount;
            if (!curr || curr.id !== session.user.id) {
              void hydrateSupabaseAuthUser(session.user, true);
            }
          }
        });
      }
    } catch {
      set({ authHydrated: true });
    }
  },

  refreshCloudDirectory: async () => {
    if (typeof window === "undefined") return;
    try {
      const res = await fetch("/api/directory", { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        storage?: string;
        coaches?: CoachProfile[];
        learners?: NearbyLearnerProfile[];
      };
      if (!json?.ok) return;

      set((state) => {
        const coachMap = new Map<string, CoachProfile>();
        // Cloud real registered coaches appear first
        for (const rc of json.coaches || []) {
          coachMap.set(rc.id, { ...rc, isRealRegistered: true });
        }
        // Keep local real coaches & seed coaches without duplicates
        for (const existing of state.coaches) {
          if (!coachMap.has(existing.id)) {
            coachMap.set(existing.id, existing);
          }
        }

        const learnerMap = new Map<string, NearbyLearnerProfile>();
        for (const rl of json.learners || []) {
          learnerMap.set(rl.id, { ...rl, isRealRegistered: true });
        }
        for (const existing of state.nearbyLearners) {
          if (!learnerMap.has(existing.id)) {
            learnerMap.set(existing.id, existing);
          }
        }

        return {
          cloudStorageStatus:
            json.storage === "supabase" ? "supabase" : state.cloudStorageStatus,
          coaches: Array.from(coachMap.values()),
          nearbyLearners: Array.from(learnerMap.values()),
        };
      });
    } catch {
      // Keep current list on transient network errors
    }
  },

  loginWithAccount: async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const state = get();

    // 1) Instant demo account sign-in (works offline & avoids demo rate limits)
    const demoAccount = SEED_AUTH_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === normalizedEmail
    );
    if (demoAccount) {
      if (demoAccount.password !== password) {
        return { ok: false, error: "密碼不正確，請重新確認後再試。" };
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SESSION_KEY, demoAccount.email);
        window.localStorage.setItem(LS_ROLE_KEY, demoAccount.defaultRole);
      }
      const dist = getDistrictById(
        demoAccount.districtId || SEED_USER.districtId
      );
      set({
        currentAccount: demoAccount,
        appRoleMode: demoAccount.defaultRole,
        user: {
          ...state.user,
          id: demoAccount.id,
          name: demoAccount.name,
          email: demoAccount.email,
          handle: `@${demoAccount.email.split("@")[0]}`,
          avatarInitials: buildInitialsFromName(demoAccount.name),
          primaryGoal: demoAccount.primaryGoal,
          districtId: dist.id,
          districtLabel: dist.label,
          isAdmin: Boolean(demoAccount.isAdmin),
          isVerifiedCoach: Boolean(demoAccount.isVerifiedCoach),
        },
      });
      void get().refreshCloudDirectory();
      get().showToast(
        `歡迎回來，${demoAccount.name}！（${demoAccount.defaultRole === "COACH" ? "教練模式" : "用戶模式"}）`,
        "lime"
      );
      return { ok: true, roleMode: demoAccount.defaultRole };
    }

    // 2) Real Supabase Auth sign-in (works across all phones & browsers!)
    const sb = getSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (!error && data.user) {
        const authUser = data.user;
        const { data: profileRow } = await sb
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle();

        const meta = (authUser.user_metadata || {}) as Record<string, string>;
        const resolvedRole: AppRoleMode =
          profileRow?.default_role === "COACH" || meta.default_role === "COACH"
            ? "COACH"
            : "USER";
        const resolvedName =
          profileRow?.name || meta.name || normalizedEmail.split("@")[0];
        const resolvedGoal =
          (profileRow?.primary_goal as FitnessGoal) ||
          (meta.primary_goal as FitnessGoal) ||
          "減脂";
        const resolvedDistrict = getDistrictById(
          profileRow?.district_id || meta.district_id || "ntpc_tamsui"
        );

        const resolvedIsAdmin =
          Boolean(profileRow?.is_admin) || isAdminEmail(normalizedEmail);
        const resolvedIsVerifiedCoach =
          Boolean(profileRow?.is_verified_coach) || resolvedIsAdmin;

        const cloudAccount: AuthAccount = {
          id: authUser.id,
          name: resolvedName,
          email: normalizedEmail,
          password: "",
          defaultRole: resolvedRole,
          primaryGoal: resolvedGoal,
          districtId: resolvedDistrict.id,
          districtLabel: resolvedDistrict.label,
          isAdmin: resolvedIsAdmin,
          isVerifiedCoach: resolvedIsVerifiedCoach,
          createdAt: new Date().toISOString().slice(0, 10),
        };

        const { data: appRow } = await sb
          .from("coach_applications")
          .select("*")
          .eq("auth_user_id", authUser.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (typeof window !== "undefined") {
          window.localStorage.setItem(LS_SESSION_KEY, normalizedEmail);
          window.localStorage.setItem(LS_ROLE_KEY, resolvedRole);
        }

        set({
          cloudStorageStatus: "supabase",
          currentAccount: cloudAccount,
          appRoleMode: resolvedRole,
          tokenBalance:
            typeof profileRow?.token_balance === "number"
              ? profileRow.token_balance
              : state.tokenBalance,
          coachApplication: appRow
            ? {
                ...state.coachApplication,
                id: appRow.id,
                applicantName: appRow.applicant_name || resolvedName,
                status:
                  appRow.status === "APPROVED"
                    ? "APPROVED"
                    : appRow.status === "REJECTED"
                      ? "REJECTED"
                      : "UNDER_REVIEW",
                reviewerNote:
                  appRow.reviewer_note || state.coachApplication.reviewerNote,
                submittedAt: String(appRow.created_at || "").slice(0, 10),
                updatedAt: String(appRow.updated_at || "").slice(0, 10),
              }
            : state.coachApplication,
          user: {
            ...state.user,
            id: authUser.id,
            name: resolvedName,
            email: normalizedEmail,
            handle:
              profileRow?.handle || `@${normalizedEmail.split("@")[0]}`,
            avatarInitials:
              profileRow?.avatar_initials ||
              buildInitialsFromName(resolvedName),
            primaryGoal: resolvedGoal,
            districtId: resolvedDistrict.id,
            districtLabel: resolvedDistrict.label,
            isAdmin: resolvedIsAdmin,
            isVerifiedCoach: resolvedIsVerifiedCoach,
            tokenBalance:
              typeof profileRow?.token_balance === "number"
                ? profileRow.token_balance
                : state.user.tokenBalance,
          },
        });

        void get().refreshCloudDirectory();
        void Promise.all([
          loadScheduleFromSupabase(),
          loadTodayHabitFromSupabase(),
          loadCommunityNotesFromSupabase(),
        ]).then(([cloudSchedule, cloudHabit, cloudNotes]) => {
          const todayKey = getDayKeyFromDate(new Date());
          set((curr) => {
            const nextSchedule = cloudSchedule
              ? {
                  ...curr.schedulePlanner,
                  ...cloudSchedule,
                  selectedDayKey: todayKey,
                  weeklyCarbPlan: {
                    ...curr.schedulePlanner.weeklyCarbPlan,
                    ...(cloudSchedule.weeklyCarbPlan || {}),
                  },
                  measurements: {
                    ...curr.schedulePlanner.measurements,
                    ...(cloudSchedule.measurements || {}),
                  },
                }
              : curr.schedulePlanner;
            const todayCarb =
              nextSchedule.weeklyCarbPlan[todayKey] || nextSchedule.carbCycle;
            const mergedNotes = cloudNotes
              ? (() => {
                  const map = new Map<string, XiaohongshuNote>();
                  for (const n of cloudNotes.notes) map.set(n.id, n);
                  for (const sn of SEED_XIAOHONGSHU_NOTES) {
                    if (!map.has(sn.id)) map.set(sn.id, sn);
                  }
                  return Array.from(map.values());
                })()
              : curr.communityNotes;
            return {
              schedulePlanner: { ...nextSchedule, carbCycle: todayCarb },
              todayHabit: cloudHabit
                ? { ...curr.todayHabit, ...cloudHabit }
                : curr.todayHabit,
              communityNotes: mergedNotes,
              likedNoteIds: cloudNotes
                ? Array.from(
                    new Set([...curr.likedNoteIds, ...cloudNotes.likedNoteIds])
                  )
                : curr.likedNoteIds,
            };
          });
        });
        get().showToast(
          `歡迎回來，${resolvedName}！（已同步雲端帳號）`,
          "lime"
        );
        return { ok: true, roleMode: resolvedRole };
      }

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("email not confirmed")) {
          return {
            ok: false,
            error:
              "此帳號尚未完成信箱認證，請先開啟您的信箱點擊「Confirm email address」認證連結後再登入。",
          };
        }
        return {
          ok: false,
          error: "帳號或密碼不正確，若你是新用戶請點擊下方「立即註冊」建立帳號。",
        };
      }
    }

    // 3) Local fallback (only when Supabase is not configured)
    const account = state.registeredAccounts.find(
      (a) => a.email.toLowerCase() === normalizedEmail
    );

    if (!account) {
      return {
        ok: false,
        error: "找不到此帳號，若你是新用戶請點擊下方「建立新帳號」完成註冊。",
      };
    }

    if (account.password !== password) {
      return {
        ok: false,
        error: "密碼不正確，請重新確認後再試。",
      };
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_SESSION_KEY, account.email);
      window.localStorage.setItem(LS_ROLE_KEY, account.defaultRole);
    }

    set({
      currentAccount: account,
      appRoleMode: account.defaultRole,
      user: {
        ...state.user,
        id: account.id,
        name: account.name,
        email: account.email,
        handle: `@${account.email.split("@")[0]}`,
        avatarInitials: buildInitialsFromName(account.name),
        primaryGoal: account.primaryGoal,
      },
    });

    get().showToast(
      `歡迎回來，${account.name}！（${account.defaultRole === "COACH" ? "教練模式" : "用戶模式"}）`,
      "lime"
    );
    return { ok: true, roleMode: account.defaultRole };
  },

  registerAccount: async ({
    name,
    email,
    password,
    defaultRole,
    primaryGoal,
    districtId,
  }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const state = get();

    if (!cleanName) {
      return { ok: false, error: "請輸入你的姓名或暱稱。" };
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "請輸入有效的 Email 帳號。" };
    }
    if (password.length < 6) {
      return { ok: false, error: "密碼長度至少需要 6 個字元。" };
    }

    const resolvedDistrict = getDistrictById(
      districtId || state.user.districtId || "ntpc_tamsui"
    );
    const initials = buildInitialsFromName(cleanName);

    let resolvedUserId = `usr_${Date.now()}`;
    let syncedToSupabase = false;
    let needsEmailConfirm = false;

    // 1) Real Supabase Cloud Sign-Up (with server-side duplicate email guard + identities check!)
    const sb = getSupabaseBrowserClient();
    const redirectUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : undefined;
    if (sb) {
      // 1a) Server-side pre-check so duplicate emails are rejected before hitting Supabase signUp / email quota
      try {
        const checkRes = await fetch("/api/auth/check-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail }),
        });
        if (checkRes.ok) {
          const checkJson = (await checkRes.json()) as {
            ok?: boolean;
            exists?: boolean;
          };
          if (checkJson.exists) {
            return {
              ok: false,
              alreadyRegistered: true,
              email: cleanEmail,
              error:
                "此 Email 已經註冊過了，同一組信箱不可重複註冊，請直接返回登入。",
            };
          }
        }
      } catch {
        // Continue to Supabase signUp check below if pre-check fails transiently
      }

      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            name: cleanName,
            avatar_initials: initials,
            default_role: defaultRole,
            primary_goal: primaryGoal,
            district_id: resolvedDistrict.id,
            district_label: resolvedDistrict.label,
          },
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("already registered") || lower.includes("already exists")) {
          return {
            ok: false,
            alreadyRegistered: true,
            email: cleanEmail,
            error:
              "此 Email 已經註冊過了，同一組信箱不可重複註冊，請直接返回登入。",
          };
        }
        if (lower.includes("invalid") && lower.includes("email")) {
          return {
            ok: false,
            error: "請輸入格式正確的真實 Email 信箱。",
          };
        }
        if (lower.includes("rate limit")) {
          return {
            ok: false,
            error: "註冊請求過於頻繁，請稍候 1 分鐘再試或直接登入既有帳號。",
          };
        }
        return {
          ok: false,
          error: `雲端註冊失敗：${error.message}`,
        };
      }

      // 1b) Supabase User Enumeration Protection: when Confirm Email is ON, duplicate signUp returns error=null with identities=[]
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          ok: false,
          alreadyRegistered: true,
          email: cleanEmail,
          error:
            "此 Email 已經註冊過了，同一組信箱不可重複註冊，請直接返回登入。",
        };
      }

      if (data.user) {
        resolvedUserId = data.user.id;
        syncedToSupabase = true;
        needsEmailConfirm = !data.session;
      }
    } else {
      const exists = state.registeredAccounts.some(
        (a) => a.email.toLowerCase() === cleanEmail
      );
      if (exists) {
        return {
          ok: false,
          alreadyRegistered: true,
          email: cleanEmail,
          error:
            "此 Email 已經註冊過了，同一組信箱不可重複註冊，請直接返回登入。",
        };
      }
    }

    const regIsAdmin = isAdminEmail(cleanEmail);
    const regIsVerifiedCoach = regIsAdmin;

    const newAccount: AuthAccount = {
      id: resolvedUserId,
      name: cleanName,
      email: cleanEmail,
      password,
      defaultRole,
      primaryGoal,
      districtId: resolvedDistrict.id,
      districtLabel: resolvedDistrict.label,
      coachTier: defaultRole === "COACH" ? "ELITE_COACH" : undefined,
      isAdmin: regIsAdmin,
      isVerifiedCoach: regIsVerifiedCoach,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const nextAccounts = [
      ...state.registeredAccounts.filter(
        (a) => a.email.toLowerCase() !== cleanEmail
      ),
      newAccount,
    ];
    const nextCoaches = state.coaches;
    let nextLearners = state.nearbyLearners;
    let nextCoachApplication = state.coachApplication;

    // 註冊選擇「我是教練」（非管理員）-> 送出待管理員審核申請，核准後才自動上架與解鎖教練後台
    if (defaultRole === "COACH" && !regIsAdmin) {
      const today = new Date().toISOString().slice(0, 10);
      nextCoachApplication = {
        ...state.coachApplication,
        id: `app_${Date.now()}`,
        userId: resolvedUserId,
        applicantName: cleanName,
        targetTier: "ELITE_COACH",
        selectedCategories: goalToDefaultCategories(primaryGoal),
        specialtyMuscleGroups: [primaryGoal],
        status: "UNDER_REVIEW",
        reviewerNote:
          "你的教練資格申請已送交雲集管理後台，審核通過後將自動開通「老師工作台」並上架至找教練名單。",
        submittedAt: today,
        updatedAt: today,
      };
    } else if (!regIsAdmin) {
      // 真實註冊成為學員 -> 同步出現在同區域教練的「附近學員雷達」（僅顯示行政區，保護隱私）
      const realLearner: NearbyLearnerProfile = {
        id: `learner_real_${newAccount.id}`,
        name: cleanName,
        avatarInitials: initials,
        primaryGoal,
        preferredCategories: goalToDefaultCategories(primaryGoal),
        districtId: resolvedDistrict.id,
        districtLabel: resolvedDistrict.label,
        activeStatusLabel: `剛加入雲集・目標${primaryGoal}`,
        isRealRegistered: true,
      };
      nextLearners = [
        realLearner,
        ...state.nearbyLearners.filter((l) => l.id !== realLearner.id),
      ];
      if (typeof window !== "undefined") {
        const realOnly = nextLearners.filter((l) => l.isRealRegistered);
        window.localStorage.setItem(
          LS_REAL_LEARNERS_KEY,
          JSON.stringify(realOnly)
        );
      }
      if (!syncedToSupabase) {
        void syncDirectoryToServer({ type: "LEARNER", learner: realLearner });
      }
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_ACCOUNTS_KEY, JSON.stringify(nextAccounts));
      if (!needsEmailConfirm) {
        window.localStorage.setItem(LS_SESSION_KEY, newAccount.email);
        window.localStorage.setItem(LS_ROLE_KEY, defaultRole);
      }
    }

    // 若 Supabase 開啟信箱驗證（尚未取得 session），停留在信箱認證連結引導頁，點擊認證連結後即可正式登入！
    if (syncedToSupabase && needsEmailConfirm) {
      set({
        cloudStorageStatus: "supabase",
        registeredAccounts: nextAccounts,
        coaches: nextCoaches,
        nearbyLearners: nextLearners,
        coachApplication: nextCoachApplication,
      });
      get().showToast(
        `認證連結已寄送至 ${cleanEmail}，請至信箱點擊連結完成開通`,
        "lime"
      );
      return {
        ok: true,
        roleMode: defaultRole,
        needsEmailVerification: true,
        email: cleanEmail,
      };
    }

    set({
      cloudStorageStatus: syncedToSupabase ? "supabase" : state.cloudStorageStatus,
      registeredAccounts: nextAccounts,
      currentAccount: newAccount,
      appRoleMode: defaultRole,
      coaches: nextCoaches,
      nearbyLearners: nextLearners,
      coachApplication: nextCoachApplication,
      user: {
        ...state.user,
        id: newAccount.id,
        name: cleanName,
        email: cleanEmail,
        handle: `@${cleanEmail.split("@")[0]}`,
        avatarInitials: initials,
        primaryGoal,
        districtId: resolvedDistrict.id,
        districtLabel: resolvedDistrict.label,
        isAdmin: regIsAdmin,
        isVerifiedCoach: regIsVerifiedCoach,
      },
    });

    // Pull latest cloud directory so every device sees consistent DB records
    void get().refreshCloudDirectory();

    const cloudSuffix = syncedToSupabase
      ? "（已即時寫入 Supabase 雲端資料庫）"
      : "";

    get().showToast(
      regIsAdmin
        ? `歡迎最高管理員！已自動開通「營運後台 /admin」與教練權限${cloudSuffix}`
        : defaultRole === "COACH"
          ? `註冊成功！你的教練申請已送交管理員審核（${resolvedDistrict.label}）${cloudSuffix}`
          : `註冊成功！歡迎加入雲集 YUNJI（所在區域：${resolvedDistrict.label}）${cloudSuffix}`,
      "lime"
    );
    return { ok: true, roleMode: defaultRole, needsEmailVerification: false };
  },

  sendLoginEmailOtp: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "請輸入有效的 Email 信箱。" };
    }
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return { ok: false, error: "尚未連接雲端驗證服務。" };
    }
    const redirectUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : undefined;
    const { error } = await sb.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: redirectUrl,
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("rate limit")) {
        return {
          ok: false,
          error: "寄信頻率過高（每小時有寄信上限），請稍後再試或改用密碼登入。",
        };
      }
      if (msg.includes("signups not allowed") || msg.includes("not found")) {
        return {
          ok: false,
          error: "找不到此 Email 帳號，請先點擊下方「立即註冊」建立帳號。",
        };
      }
      return { ok: false, error: `寄送認證連結失敗：${error.message}` };
    }
    get().showToast(`已寄送登入認證連結至 ${cleanEmail}，請至信箱點擊登入`, "lime");
    return { ok: true };
  },

  resendSignupOtp: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return { ok: false, error: "尚未連接雲端驗證服務。" };
    }
    const redirectUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : undefined;
    const { error } = await sb.auth.resend({
      type: "signup",
      email: cleanEmail,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("rate limit")) {
        return {
          ok: false,
          error: "重新寄送過於頻繁，請稍候 1 分鐘再試。",
        };
      }
      return { ok: false, error: `重寄認證信失敗：${error.message}` };
    }
    get().showToast(`已重新寄送認證連結至 ${cleanEmail}`, "lime");
    return { ok: true };
  },

  loginWithOAuthProvider: async (provider) => {
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return { ok: false, error: "尚未連接雲端驗證服務。" };
    }
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    });
    if (error) {
      const lower = error.message.toLowerCase();
      const label = provider === "google" ? "Google" : "Facebook";
      if (lower.includes("not enabled") || lower.includes("unsupported provider")) {
        return {
          ok: false,
          error: `${label} 登入尚待管理員於 Supabase 後台填入 App Key 啟用，您可先使用 LINE 或信箱登入。`,
        };
      }
      return { ok: false, error: `${label} 登入啟動失敗：${error.message}` };
    }
    return { ok: true };
  },

  verifyEmailOtp: async ({ email, token, type }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, "");
    if (cleanToken.length < 6) {
      return { ok: false, error: "請輸入信箱收到的 6 位數驗證碼。" };
    }
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return { ok: false, error: "尚未連接雲端驗證服務。" };
    }

    const { data, error } = await sb.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: "驗證碼錯誤或已過期，請確認信箱中最新的 6 位數驗證碼後再試。",
      };
    }

    const authUser = data.user;
    const { data: profileRow } = await sb
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    const meta = (authUser.user_metadata || {}) as Record<string, string>;
    const resolvedRole: AppRoleMode =
      profileRow?.default_role === "COACH" || meta.default_role === "COACH"
        ? "COACH"
        : "USER";
    const resolvedName =
      profileRow?.name || meta.name || cleanEmail.split("@")[0];
    const resolvedGoal =
      (profileRow?.primary_goal as FitnessGoal) ||
      (meta.primary_goal as FitnessGoal) ||
      "減脂";
    const resolvedDistrict = getDistrictById(
      profileRow?.district_id || meta.district_id || "ntpc_tamsui"
    );
    const resolvedIsAdmin =
      Boolean(profileRow?.is_admin) || isAdminEmail(cleanEmail);
    const resolvedIsVerifiedCoach =
      Boolean(profileRow?.is_verified_coach) || resolvedIsAdmin;

    const verifiedAccount: AuthAccount = {
      id: authUser.id,
      name: resolvedName,
      email: cleanEmail,
      password: "",
      defaultRole: resolvedRole,
      primaryGoal: resolvedGoal,
      districtId: resolvedDistrict.id,
      districtLabel: resolvedDistrict.label,
      isAdmin: resolvedIsAdmin,
      isVerifiedCoach: resolvedIsVerifiedCoach,
      createdAt: String(
        profileRow?.created_at || new Date().toISOString()
      ).slice(0, 10),
    };

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_SESSION_KEY, cleanEmail);
      window.localStorage.setItem(LS_ROLE_KEY, resolvedRole);
    }

    set((state) => ({
      cloudStorageStatus: "supabase",
      currentAccount: verifiedAccount,
      appRoleMode: resolvedRole,
      tokenBalance:
        typeof profileRow?.token_balance === "number"
          ? profileRow.token_balance
          : state.tokenBalance,
      user: {
        ...state.user,
        id: authUser.id,
        name: resolvedName,
        email: cleanEmail,
        handle: profileRow?.handle || `@${cleanEmail.split("@")[0]}`,
        avatarInitials:
          profileRow?.avatar_initials || buildInitialsFromName(resolvedName),
        primaryGoal: resolvedGoal,
        districtId: resolvedDistrict.id,
        districtLabel: resolvedDistrict.label,
        isAdmin: resolvedIsAdmin,
        isVerifiedCoach: resolvedIsVerifiedCoach,
      },
    }));

    void get().refreshCloudDirectory();
    get().showToast(`信箱驗證成功！歡迎加入雲集，${resolvedName}`, "lime");
    return { ok: true, roleMode: resolvedRole };
  },

  logout: () => {
    const sb = getSupabaseBrowserClient();
    if (sb) {
      void sb.auth.signOut();
    }
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LS_SESSION_KEY);
      window.localStorage.removeItem(LS_ROLE_KEY);
    }
    set({
      currentAccount: null,
      appRoleMode: "USER",
      isWalletModalOpen: false,
      isFoodScannerOpen: false,
    });
    get().showToast("已安全登出帳號", "info");
  },

  setAppRoleMode: (mode) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_ROLE_KEY, mode);
    }
    set({ appRoleMode: mode });
    get().showToast(
      mode === "COACH"
        ? "已切換為「教練模式」：檢視附近學員、客戶排程與負責課程"
        : "已切換為「用戶模式」：探索首頁與 AI 記熱量",
      "lime"
    );
  },

  setUserDistrict: (districtId) => {
    const dist = getDistrictById(districtId);
    const state = get();
    const myCoachId = `coach_real_${state.user.id}`;
    const nextCoaches = state.coaches.map((c) =>
      c.id === myCoachId
        ? {
            ...c,
            districtId: dist.id,
            districtLabel: dist.label,
            location: `${dist.label} / 線上視訊`,
          }
        : c
    );
    set({
      user: {
        ...state.user,
        districtId: dist.id,
        districtLabel: dist.label,
      },
      coaches: nextCoaches,
    });
    void syncProfileFieldsToSupabase({
      district_id: dist.id,
      district_label: dist.label,
    });
    const myCoach = nextCoaches.find((c) => c.id === myCoachId);
    if (myCoach) {
      void syncDirectoryToServer({ type: "COACH", coach: myCoach });
    }
    get().showToast(`已更新所在區域為「${dist.label}」（僅顯示區域，保護精準隱私）`, "lime");
  },

  detectUserDistrictByGps: () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      get().showToast("此裝置不支援 GPS，已使用手動行政區篩選", "info");
      return;
    }

    set({ isDetectingGps: true });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = mapCoordsToNearestDistrict(
          position.coords.latitude,
          position.coords.longitude
        );
        set({ isDetectingGps: false });
        get().setUserDistrict(nearest.id);
      },
      () => {
        set({ isDetectingGps: false });
        get().showToast(
          "未取得 GPS 權限，你可直接從下方下拉選單選擇所在行政區（如新北市淡水區）",
          "orange"
        );
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  },

  publishMyCoachProfile: (input) => {
    const state = get();
    const dist = getDistrictById(input.districtId);
    const tierMeta = tierToLabels(input.tier);
    const myCoachId = `coach_real_${state.user.id}`;

    const credentials = input.credentialsText
      ? input.credentialsText
          .split(/[,，、]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : ["真人註冊進駐", "雲集認證教練"];

    const profile: CoachProfile = {
      id: myCoachId,
      name: state.user.name,
      englishName: state.user.handle.replace(/^@/, ""),
      tier: input.tier,
      tierLabel: tierMeta.tierLabel,
      tierBadgeEn: tierMeta.tierBadgeEn,
      title: input.title.trim() || `${tierMeta.tierLabel}・${input.categories[0]}`,
      avatarInitials: state.user.avatarInitials,
      avatarGradient: "from-[#FF5500] to-[#FF7A33]",
      categories:
        input.categories.length > 0 ? input.categories : ["健身 Fitness"],
      credentials,
      specialties: [state.user.primaryGoal, "區域實體", "線上 1對1"],
      highlightAchievement: `${dist.label} 真人教練上架・歡迎預約體驗！`,
      rating: 5.0,
      reviewCount: 1,
      completedSessions: 0,
      hourlyTokens: Math.max(80, Math.round(input.hourlyTokens)),
      platformCommissionRate: tierMeta.commissionRate,
      mode: "HYBRID",
      location: `${dist.label} / 線上視訊`,
      districtId: dist.id,
      districtLabel: dist.label,
      isHotCoach: true,
      isRealRegistered: true,
      isOnlineNow: input.isOnlineNow,
      isCertified: true,
      nextAvailableSlot: input.isOnlineNow ? "立即即時連線" : "今天 20:00",
      bio:
        input.bio.trim() ||
        `你好，我是 ${state.user.name}，服務於 ${dist.label} 與線上視訊指導！`,
    };

    const exists = state.coaches.some((c) => c.id === myCoachId);
    const nextCoaches = exists
      ? state.coaches.map((c) => (c.id === myCoachId ? profile : c))
      : [profile, ...state.coaches];

    if (typeof window !== "undefined") {
      const realOnly = nextCoaches.filter((c) => c.isRealRegistered);
      window.localStorage.setItem(
        LS_REAL_COACHES_KEY,
        JSON.stringify(realOnly)
      );
    }
    void syncDirectoryToServer({ type: "COACH", coach: profile });
    void syncProfileFieldsToSupabase({
      district_id: dist.id,
      district_label: dist.label,
      default_role: "COACH",
    });

    // Direct browser Supabase upsert when authenticated (guaranteed instant DB update)
    const sb = getSupabaseBrowserClient();
    if (sb) {
      void sb.auth.getSession().then(({ data }) => {
        const uid = data.session?.user?.id;
        if (!uid) return;
        void sb
          .from("coach_directory")
          .upsert(mapCoachProfileToRow(profile, uid), { onConflict: "id" });
      });
    }

    set({
      coaches: nextCoaches,
      user: {
        ...state.user,
        districtId: dist.id,
        districtLabel: dist.label,
      },
    });
    get().showToast(
      `已上架你的真實教練檔案至「找教練」名單（區域：${dist.label}）！`,
      "lime"
    );
  },

  sendTrialInviteToLearner: (learnerId) => {
    const state = get();
    const target = state.nearbyLearners.find((l) => l.id === learnerId);
    if (!target) return;

    set({
      nearbyLearners: state.nearbyLearners.map((l) =>
        l.id === learnerId ? { ...l, invitedByCoach: true } : l
      ),
    });
    get().showToast(
      `已向 ${target.districtLabel} 的「${target.name}」發送 1對1 試課邀請！`,
      "lime"
    );
  },

  updateClientBookingStatus: (bookingId, status) => {
    set((state) => ({
      coachClientSchedules: state.coachClientSchedules.map((item) =>
        item.id === bookingId ? { ...item, status } : item
      ),
    }));
    const labelMap: Record<ClientBookingStatus, string> = {
      CONFIRMED: "已確認接受此客戶預約",
      PENDING: "已設為待確認",
      COMPLETED: "已標記此堂課完成並計入收益",
      CANCELLED: "已取消此筆預約排程",
    };
    get().showToast(labelMap[status], status === "CANCELLED" ? "orange" : "lime");
  },

  createCoachCourse: (input) => {
    const state = get();
    const newCourse: Course = {
      id: `crs_coach_${Date.now()}`,
      title: input.title.trim(),
      subtitle: input.subtitle.trim() || "教練專屬客製化訓練內容",
      coachId: state.user.id,
      coachName: state.user.name,
      coachTier: state.currentAccount?.coachTier || "ELITE_COACH",
      category: input.category,
      format: input.format,
      mode: input.mode,
      level: "中階進階",
      durationMin: input.durationMin,
      estimatedCalories: Math.round(input.durationMin * 8.5),
      lessonsCount: input.lessonsCount,
      tokenPrice: input.tokenPrice,
      twdOriginalPrice: input.tokenPrice * 5,
      platformCommissionRate: 0.2,
      rating: 5.0,
      studentsCount: 0,
      badgeText: "新上架",
      accentTone: "orange",
      isBundlePack: input.lessonsCount > 1,
    };

    set({
      courses: [newCourse, ...state.courses],
      coachManagedCourseIds: [newCourse.id, ...state.coachManagedCourseIds],
    });
    get().showToast(`已新增負責課程「${newCourse.title}」並同步上架！`, "lime");
  },

  // ==========================================================================
  // UI Controls
  // ==========================================================================
  setWalletModalOpen: (open) => set({ isWalletModalOpen: open }),
  setFoodScannerOpen: (open) => set({ isFoodScannerOpen: open }),

  setThemePreference: (pref) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LS_THEME_PREF_KEY, pref);
    }
    set({ themePreference: pref });
    const resolved = resolveActiveTheme(pref);
    const label =
      pref === "auto"
        ? `已切換為「隨時間自動切換」（目前${resolved === "dark" ? "夜間深色" : "日間純白"}）`
        : pref === "dark"
          ? "已切換為「夜間極致深色模式」"
          : "已切換為「日間純白極簡模式」";
    get().showToast(label, "info");
  },

  cycleThemePreference: () => {
    const current = get().themePreference;
    const next: ThemePreference =
      current === "auto" ? "light" : current === "light" ? "dark" : "auto";
    get().setThemePreference(next);
  },

  showToast: (text, tone = "lime") => {
    const id = Date.now();
    set({ toast: { id, text, tone } });
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        if (get().toast?.id === id) {
          set({ toast: null });
        }
      }, 3000);
    }
  },

  clearToast: () => set({ toast: null }),

  // ==========================================================================
  // 1 & 5. User Profile & Habit Tracking
  // ==========================================================================
  updateFitnessGoal: (goal) => {
    set((state) => ({
      user: {
        ...state.user,
        primaryGoal: goal,
      },
    }));
    get().showToast(`已更新主要健身目標為「${goal}」`, "lime");
  },

  updateBodyMetrics: (metrics) => {
    set((state) => ({
      user: {
        ...state.user,
        bodyMetrics: {
          ...state.user.bodyMetrics,
          ...metrics,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      },
    }));
    get().showToast("身體數據檔案已更新", "info");
  },

  updateNutritionGoals: ({ dailyCalorieGoal, dailyProteinGoalG }) => {
    set((state) => ({
      user: {
        ...state.user,
        dailyCalorieGoal:
          dailyCalorieGoal !== undefined
            ? Math.max(1000, Math.min(5000, Math.round(dailyCalorieGoal)))
            : state.user.dailyCalorieGoal,
        dailyProteinGoalG:
          dailyProteinGoalG !== undefined
            ? Math.max(40, Math.min(350, Math.round(dailyProteinGoalG)))
            : state.user.dailyProteinGoalG,
      },
    }));
    get().showToast("每日熱量與蛋白質目標已更新", "lime");
  },

  updateDailyWaterGoal: (goalMl) => {
    const clamped = Math.max(1000, Math.min(5000, goalMl));
    set((state) => ({
      user: { ...state.user, dailyWaterGoalMl: clamped },
      todayHabit: { ...state.todayHabit, waterGoalMl: clamped },
    }));
    get().showToast(`每日喝水目標已調整為 ${clamped} ml`, "info");
  },

  addWaterIntake: (amountMl, label = "即時補水") => {
    const state = get();
    const nextWater = state.todayHabit.waterIntakeMl + amountMl;
    const hitGoalFirstTime =
      !state.todayHabit.waterGoalRewardClaimed &&
      nextWater >= state.todayHabit.waterGoalMl;

    const rewardTokens = hitGoalFirstTime ? 30 : 0;
    const nextBalance = state.tokenBalance + rewardTokens;
    const timeStr = new Date().toTimeString().slice(0, 5);

    const newEntry = {
      id: `wt_${Date.now()}`,
      amountMl,
      time: timeStr,
      label,
    };

    const nextTransactions = hitGoalFirstTime
      ? [
          {
            id: `tx_${Date.now()}`,
            userId: state.user.id,
            title: `達成今日喝水 ${state.todayHabit.waterGoalMl}ml 目標獎勵`,
            amount: rewardTokens,
            balanceAfter: nextBalance,
            timestamp: "剛剛",
            category: "HABIT_REWARD" as const,
          },
          ...state.transactions,
        ]
      : state.transactions;

    set({
      tokenBalance: nextBalance,
      user: {
        ...state.user,
        tokenBalance: nextBalance,
        xp: hitGoalFirstTime
          ? Math.min(state.user.nextLevelXp, state.user.xp + 60)
          : state.user.xp,
      },
      todayHabit: {
        ...state.todayHabit,
        waterIntakeMl: nextWater,
        waterGoalRewardClaimed:
          state.todayHabit.waterGoalRewardClaimed || hitGoalFirstTime,
        waterEntries: [newEntry, ...state.todayHabit.waterEntries],
      },
      transactions: nextTransactions,
    });

    if (hitGoalFirstTime) {
      get().showToast(
        `💧 今日喝水達標 ${state.todayHabit.waterGoalMl}ml！獲得 +${rewardTokens} 雲集幣`,
        "lime"
      );
    } else {
      get().showToast(
        `已記錄補水 +${amountMl}ml（今日累計 ${nextWater} / ${state.todayHabit.waterGoalMl}ml）`,
        "info"
      );
    }
    void syncTodayHabitToSupabase(get().todayHabit);
  },

  logMealCalorie: (meal) => {
    const entry: MealCalorieEntry = {
      ...meal,
      id: `meal_${Date.now()}`,
      loggedAt: new Date().toTimeString().slice(0, 5),
    };
    set((state) => ({
      todayHabit: {
        ...state.todayHabit,
        mealLogs: [entry, ...state.todayHabit.mealLogs],
      },
    }));
    void syncTodayHabitToSupabase(get().todayHabit);
    get().showToast(
      `已記錄「${meal.mealName}」(${meal.calories} kcal)`,
      "lime"
    );
  },

  claimDailyCheckIn: () => {
    const state = get();
    if (state.todayHabit.checkedIn) {
      state.showToast("今日已完成打卡，明天繼續保持連勝！", "info");
      return;
    }
    const reward = 50;
    const nextBalance = state.tokenBalance + reward;
    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      title: "每日雲集 App 簽到獎勵",
      amount: reward,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "CHECKIN_REWARD",
    };

    set({
      tokenBalance: nextBalance,
      user: {
        ...state.user,
        tokenBalance: nextBalance,
        streakDays: state.user.streakDays + 1,
        xp: Math.min(state.user.nextLevelXp, state.user.xp + 120),
      },
      todayHabit: {
        ...state.todayHabit,
        checkedIn: true,
      },
      transactions: [newTx, ...state.transactions],
    });
    get().showToast(
      `簽到成功！獲得 +${reward} 雲集幣與連續打卡 +1 天`,
      "lime"
    );
  },

  // ==========================================================================
  // 4. Wallet Top-up, Monthly Subscription & Course Purchase (w/ 15%-30% Split)
  // ==========================================================================
  topUpTokenPack: (packId) => {
    const state = get();
    const pack = state.tokenPacks.find((p) => p.id === packId);
    if (!pack) return;

    const nextBalance = state.tokenBalance + pack.totalTokens;
    const orderId = `ord_${Date.now()}`;
    const timestamp = nowTimeLabel();

    const newOrder: Order = {
      id: orderId,
      userId: state.user.id,
      itemType: "TOKEN_TOPUP",
      itemId: pack.id,
      itemTitle: `${pack.name}（${pack.baseTokens} + 贈 ${pack.bonusTokens} 雲集幣）`,
      tokensPaid: 0,
      twdPaid: pack.priceTwd,
      status: "PAID",
      createdAt: timestamp,
    };

    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      orderId,
      title: `階梯儲值：${pack.name}（含加贈 ${pack.bonusTokens} 幣）`,
      amount: pack.totalTokens,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "TOPUP",
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      orders: [newOrder, ...state.orders],
      transactions: [newTx, ...state.transactions],
    });
    get().showToast(
      `儲值成功！入帳 +${pack.totalTokens.toLocaleString("zh-TW")} 雲集幣（含贈 ${pack.bonusTokens} 幣）`,
      "lime"
    );
  },

  subscribeMonthlyPlan: (planId) => {
    const state = get();
    const plan = state.subscriptionPlans.find((p) => p.id === planId);
    if (!plan) return;

    if (
      state.user.subscription.tier === plan.tier &&
      state.user.subscription.status === "ACTIVE"
    ) {
      state.showToast(`你目前已是「${plan.name}」有效會員`, "info");
      return;
    }

    const nextBalance = state.tokenBalance + plan.monthlyBonusTokens;
    const orderId = `ord_${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    const newOrder: Order = {
      id: orderId,
      userId: state.user.id,
      itemType: "SUBSCRIPTION",
      itemId: plan.id,
      itemTitle: `月訂閱方案：${plan.name}`,
      tokensPaid: 0,
      twdPaid: plan.priceTwd,
      status: "PAID",
      createdAt: nowTimeLabel(),
    };

    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      orderId,
      title: `訂閱回饋：${plan.name}`,
      amount: plan.monthlyBonusTokens,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "SUBSCRIPTION",
    };

    set({
      tokenBalance: nextBalance,
      user: {
        ...state.user,
        tokenBalance: nextBalance,
        subscription: {
          tier: plan.tier,
          planName: plan.name,
          status: "ACTIVE",
          monthlyPriceTwd: plan.priceTwd,
          monthlyBonusTokens: plan.monthlyBonusTokens,
          startedAt: today,
          renewsAt: "2027-01-12",
          autoRenew: true,
        },
      },
      orders: [newOrder, ...state.orders],
      transactions: [newTx, ...state.transactions],
    });
    get().showToast(
      `已啟用「${plan.name}」，立即回饋 +${plan.monthlyBonusTokens} 雲集幣！`,
      "lime"
    );
  },

  cancelMonthlySubscription: () => {
    const state = get();
    if (state.user.subscription.status !== "ACTIVE") {
      state.showToast("目前尚未啟用月訂閱方案", "info");
      return;
    }

    set({
      user: {
        ...state.user,
        subscription: {
          ...state.user.subscription,
          status: "CANCELLED",
          autoRenew: false,
        },
      },
    });
    get().showToast(
      `已取消「${state.user.subscription.planName}」模擬訂閱（可隨時重新啟用）`,
      "orange"
    );
  },

  purchaseCourse: (courseId) => {
    const state = get();
    const course = state.courses.find((c) => c.id === courseId);
    if (!course) return false;

    if (state.enrolledCourseIds.includes(course.id)) {
      state.showToast("你已擁有此課程，可直接前往我的中心上課", "info");
      return false;
    }

    // Apply monthly subscription 9折 (or plan discount) when ACTIVE
    const activePlan =
      state.user.subscription.status === "ACTIVE"
        ? state.subscriptionPlans.find(
            (p) => p.tier === state.user.subscription.tier
          )
        : null;
    const discountRate = activePlan ? activePlan.courseDiscountPercent / 100 : 0;
    const finalTokenPrice = Math.round(course.tokenPrice * (1 - discountRate));

    if (state.tokenBalance < finalTokenPrice) {
      state.showToast("雲集幣餘額不足，請先透過上方階梯儲值包加值", "orange");
      return false;
    }

    const revenueSplit = calculateRevenueSplit(
      finalTokenPrice,
      course.platformCommissionRate
    );
    const nextBalance = state.tokenBalance - finalTokenPrice;
    const orderId = `ord_${Date.now()}`;

    const newOrder: Order = {
      id: orderId,
      userId: state.user.id,
      itemType: course.isBundlePack ? "COURSE_PACK" : "SINGLE_SESSION",
      itemId: course.id,
      itemTitle:
        discountRate > 0
          ? `${course.title}（訂閱 ${Math.round((1 - discountRate) * 100)} 折）`
          : course.title,
      coachId: course.coachId,
      coachName: course.coachName,
      tokensPaid: finalTokenPrice,
      twdPaid: 0,
      revenueSplit,
      status: "PAID",
      createdAt: nowTimeLabel(),
    };

    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      orderId,
      title: `購買課程：${course.title}`,
      amount: -finalTokenPrice,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "COURSE_PURCHASE",
      coachName: course.coachName,
      revenueSplit,
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      enrolledCourseIds: [...state.enrolledCourseIds, course.id],
      courses: state.courses.map((c) =>
        c.id === course.id ? { ...c, studentsCount: c.studentsCount + 1 } : c
      ),
      orders: [newOrder, ...state.orders],
      transactions: [newTx, ...state.transactions],
    });

    get().showToast(
      `購買成功！扣 ${finalTokenPrice} 幣（教練實得 ${revenueSplit.coachNetTokens} 幣／平台 ${Math.round(revenueSplit.platformFeeRate * 100)}%）`,
      "lime"
    );
    return true;
  },

  // ==========================================================================
  // 2 & 3. Coach Bookmark & Session Booking
  // ==========================================================================
  toggleSaveCoach: (coachId) => {
    const exists = get().savedCoachIds.includes(coachId);
    set((state) => ({
      savedCoachIds: exists
        ? state.savedCoachIds.filter((id) => id !== coachId)
        : [...state.savedCoachIds, coachId],
    }));
    get().showToast(exists ? "已取消收藏教練" : "已加入我的收藏教練", "info");
  },

  bookSession: (sessionId) => {
    const state = get();
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) return { ok: false, reason: "NOT_FOUND" as const };

    if (state.bookedSessionIds.includes(session.id)) {
      state.showToast("你已預約此時段，可直接點擊進入視訊教室", "info");
      return {
        ok: false,
        sessionId: session.id,
        reason: "ALREADY_BOOKED" as const,
      };
    }
    if (session.enrolledCount >= session.maxParticipants) {
      state.showToast("此時段名額已滿，請選擇其他場次", "orange");
      return { ok: false, reason: "FULL" as const };
    }
    if (state.tokenBalance < session.tokenPrice) {
      state.showToast("雲集幣餘額不足，請前往商城儲值", "orange");
      return { ok: false, reason: "INSUFFICIENT_BALANCE" as const };
    }

    const revenueSplit = calculateRevenueSplit(
      session.tokenPrice,
      session.platformCommissionRate
    );
    const nextBalance = state.tokenBalance - session.tokenPrice;
    const orderId = `ord_${Date.now()}`;

    const newOrder: Order = {
      id: orderId,
      userId: state.user.id,
      itemType: "SINGLE_SESSION",
      itemId: session.id,
      itemTitle: `${session.courseTitle}（${session.scheduledDate} ${session.startTime}）`,
      coachId: session.coachId,
      coachName: session.coachName,
      tokensPaid: session.tokenPrice,
      twdPaid: 0,
      revenueSplit,
      status: "PAID",
      createdAt: nowTimeLabel(),
    };

    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      orderId,
      title: `預約排程：${session.courseTitle}`,
      amount: -session.tokenPrice,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "SESSION_BOOKING",
      coachName: session.coachName,
      revenueSplit,
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      bookedSessionIds: [...state.bookedSessionIds, session.id],
      sessions: state.sessions.map((s) =>
        s.id === session.id ? { ...s, enrolledCount: s.enrolledCount + 1 } : s
      ),
      orders: [newOrder, ...state.orders],
      transactions: [newTx, ...state.transactions],
    });

    get().showToast(
      `預約成功！扣 ${session.tokenPrice} 幣（平台 ${Math.round(revenueSplit.platformFeeRate * 100)}%／教練實得 ${revenueSplit.coachNetTokens} 幣）`,
      "lime"
    );
    return { ok: true, sessionId: session.id };
  },

  cancelSession: (sessionId) => {
    const state = get();
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session || !state.bookedSessionIds.includes(sessionId)) return;

    const nextBalance = state.tokenBalance + session.tokenPrice;
    const refundTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      title: `取消預約退還：${session.courseTitle}`,
      amount: session.tokenPrice,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "REFUND",
      coachName: session.coachName,
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      bookedSessionIds: state.bookedSessionIds.filter((id) => id !== sessionId),
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, enrolledCount: Math.max(0, s.enrolledCount - 1) }
          : s
      ),
      transactions: [refundTx, ...state.transactions],
    });
    get().showToast(`已取消預約並退還 +${session.tokenPrice} 雲集幣`, "info");
  },

  bookCoachOneOnOne: (coachId, slotLabel) => {
    const state = get();
    const coach = state.coaches.find((c) => c.id === coachId);
    if (!coach) return { ok: false, reason: "NOT_FOUND" as const };

    if (state.tokenBalance < coach.hourlyTokens) {
      state.showToast(
        `預約「${coach.name}」需 ${coach.hourlyTokens} 雲集幣，餘額不足請前往商城儲值`,
        "orange"
      );
      return { ok: false, reason: "INSUFFICIENT_BALANCE" as const };
    }

    const chosenSlot = slotLabel || coach.nextAvailableSlot;
    const revenueSplit = calculateRevenueSplit(
      coach.hourlyTokens,
      coach.platformCommissionRate
    );
    const nextBalance = state.tokenBalance - coach.hourlyTokens;
    const orderId = `ord_${Date.now()}`;
    const newSessionId = `ses_1v1_${Date.now()}`;

    const newSession: Session = {
      id: newSessionId,
      courseId: `direct_${coach.id}`,
      courseTitle: `${coach.name} 1對1 專屬視訊指導`,
      coachId: coach.id,
      coachName: `${coach.name} ${coach.englishName}`,
      category: coach.categories[0],
      format: "ONE_ON_ONE",
      mode: coach.mode,
      tokenPrice: coach.hourlyTokens,
      platformCommissionRate: coach.platformCommissionRate,
      scheduledDate: "2026-12-12",
      startTime: chosenSlot.replace(/[^\d:]/g, "") || "19:30",
      endTime: "20:20",
      maxParticipants: 1,
      enrolledCount: 1,
      videoStatus: "LIVE",
      meetingRoomCode: `YJ-1V1-${String(Date.now()).slice(-4)}`,
      locationLabel: coach.location,
    };

    const newOrder: Order = {
      id: orderId,
      userId: state.user.id,
      itemType: "SINGLE_SESSION",
      itemId: newSessionId,
      itemTitle: `1對1 教練預約：${coach.name}（${chosenSlot}）`,
      coachId: coach.id,
      coachName: coach.name,
      tokensPaid: coach.hourlyTokens,
      twdPaid: 0,
      revenueSplit,
      status: "PAID",
      createdAt: nowTimeLabel(),
    };

    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      orderId,
      title: `1對1 教練預約：${coach.name}`,
      amount: -coach.hourlyTokens,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "SESSION_BOOKING",
      coachName: coach.name,
      revenueSplit,
    };

    const newClientScheduleItem: CoachClientScheduleItem = {
      id: `cbs_${Date.now()}`,
      sessionId: newSessionId,
      clientName: state.user.name,
      clientAvatarInitials: state.user.avatarInitials,
      clientGoal: state.user.primaryGoal,
      courseTitle: newSession.courseTitle,
      category: newSession.category,
      format: "ONE_ON_ONE",
      scheduledDate: "今天 12/26",
      startTime: newSession.startTime,
      endTime: newSession.endTime,
      locationLabel: newSession.locationLabel,
      meetingRoomCode: newSession.meetingRoomCode,
      tokenPrice: coach.hourlyTokens,
      coachNetTokens: revenueSplit.coachNetTokens,
      status: "CONFIRMED",
      clientNote: `由用戶模式即時預約（目標：${state.user.primaryGoal}）`,
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      sessions: [newSession, ...state.sessions],
      bookedSessionIds: [...state.bookedSessionIds, newSessionId],
      coachClientSchedules: [
        newClientScheduleItem,
        ...state.coachClientSchedules,
      ],
      orders: [newOrder, ...state.orders],
      transactions: [newTx, ...state.transactions],
    });

    get().showToast(
      `已預約「${coach.name}」${chosenSlot}！扣 ${coach.hourlyTokens} 幣（平台 ${Math.round(revenueSplit.platformFeeRate * 100)}%／教練實得 ${revenueSplit.coachNetTokens} 幣）`,
      "lime"
    );
    return { ok: true, sessionId: newSessionId };
  },

  completeSessionWithReview: ({ sessionId, rating, durationMin = 30 }) => {
    const state = get();
    const session = state.sessions.find((s) => s.id === sessionId);
    const reward = 40;
    const nextBalance = state.tokenBalance + reward;
    const burned = Math.round(durationMin * 11);

    const rewardTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      title: `完課評分獎勵：${session?.courseTitle || "雲集視訊課"}`,
      amount: reward,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "CHECKIN_REWARD",
    };

    set({
      tokenBalance: nextBalance,
      user: {
        ...state.user,
        tokenBalance: nextBalance,
        weeklyWorkoutsCompleted: state.user.weeklyWorkoutsCompleted + 1,
        caloriesBurnedWeek: state.user.caloriesBurnedWeek + burned,
        totalMinutesWeek: state.user.totalMinutesWeek + durationMin,
        xp: Math.min(state.user.nextLevelXp, state.user.xp + 150),
      },
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, videoStatus: "COMPLETED" } : s
      ),
      coaches: session
        ? state.coaches.map((c) =>
            c.id === session.coachId
              ? {
                  ...c,
                  reviewCount: c.reviewCount + 1,
                  completedSessions: c.completedSessions + 1,
                }
              : c
          )
        : state.coaches,
      transactions: [rewardTx, ...state.transactions],
    });

    get().showToast(
      `感謝給予 ${rating} 星評價！完課獎勵 +${reward} 雲集幣已入帳`,
      "lime"
    );
  },

  // ==========================================================================
  // 5 & 6. Community Posts & Challenges
  // ==========================================================================
  createCommunityPost: (input) => {
    const state = get();
    const reward = 20;
    const nextBalance = state.tokenBalance + reward;

    const newPost: CommunityPost = {
      id: `post_${Date.now()}`,
      postType: input.postType,
      category: input.category || "健身 Fitness",
      authorId: state.user.id,
      authorName: state.user.name,
      authorBadge: `Lv.${state.user.level} ${state.user.primaryGoal}中`,
      avatarInitials: state.user.avatarInitials,
      avatarGradient: "from-[#c8ff00] to-[#22d3ee]",
      timeAgo: "剛剛",
      locationTag: input.locationTag || state.user.preferredGym,
      content: input.content,
      workoutSummary:
        input.workoutSummary ||
        `今日喝水 ${state.todayHabit.waterIntakeMl}ml • 運動 ${state.todayHabit.workoutMinutes} 分鐘`,
      imageUrl: input.imageUrl,
      mealSnapshot: input.mealSnapshot,
      tags: input.tags || ["雲集打卡", state.user.primaryGoal],
      likes: 1,
      comments: 0,
      commentsList: [],
    };

    const rewardTx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      userId: state.user.id,
      title: "社群發文打卡獎勵",
      amount: reward,
      balanceAfter: nextBalance,
      timestamp: "剛剛",
      category: "CHECKIN_REWARD",
    };

    set({
      tokenBalance: nextBalance,
      user: { ...state.user, tokenBalance: nextBalance },
      posts: [newPost, ...state.posts],
      likedPostIds: [...state.likedPostIds, newPost.id],
      transactions: [rewardTx, ...state.transactions],
    });
    get().showToast(`打卡動態已發布！獲得 +${reward} 雲集幣`, "lime");
  },

  addPostComment: (postId, content) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const state = get();
    const newComment = {
      id: `cmt_${Date.now()}`,
      authorName: state.user.name,
      avatarInitials: state.user.avatarInitials,
      content: trimmed,
      timeAgo: "剛剛",
    };

    set({
      posts: state.posts.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: post.comments + 1,
              commentsList: [...post.commentsList, newComment],
            }
          : post
      ),
    });
    get().showToast("留言已送出！", "info");
  },

  toggleLikePost: (postId) => {
    const exists = get().likedPostIds.includes(postId);
    set((state) => ({
      likedPostIds: exists
        ? state.likedPostIds.filter((id) => id !== postId)
        : [...state.likedPostIds, postId],
      posts: state.posts.map((post) =>
        post.id === postId
          ? { ...post, likes: post.likes + (exists ? -1 : 1) }
          : post
      ),
    }));
  },

  joinChallenge: (challengeId) => {
    const state = get();
    const challenge = state.challenges.find((c) => c.id === challengeId);
    if (!challenge) return;

    if (state.joinedChallengeIds.includes(challenge.id)) {
      state.showToast("你已參加此挑戰，持續累積運動數據衝刺前 10 名！", "info");
      return;
    }

    set({
      joinedChallengeIds: [...state.joinedChallengeIds, challenge.id],
      challenges: state.challenges.map((c) =>
        c.id === challenge.id ? { ...c, participants: c.participants + 1 } : c
      ),
    });
    get().showToast(`已成功報名「${challenge.title}」！`, "orange");
  },

  logChallengeProgress: (challengeId, delta) => {
    set((state) => ({
      challenges: state.challenges.map((chg) => {
        if (chg.id !== challengeId) return chg;
        const nextVal = Math.min(chg.targetValue, chg.userCurrentValue + delta);
        const nextPct = Math.round((nextVal / chg.targetValue) * 100);
        const updatedBoard = chg.leaderboard
          .map((entry) =>
            entry.isCurrentUser
              ? { ...entry, score: entry.score + delta }
              : entry
          )
          .sort((a, b) => b.score - a.score)
          .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

        return {
          ...chg,
          userCurrentValue: nextVal,
          userProgressPercent: nextPct,
          leaderboard: updatedBoard,
        };
      }),
    }));
    get().showToast(`挑戰進度已同步 +${delta}，排行榜即時更新！`, "lime");
  },

  // ==========================================================================
  // 6. Coach Promotion Application（挑戰成為教練）
  // ==========================================================================
  submitCoachApplication: (input) => {
    const state = get();
    const today = new Date().toISOString().slice(0, 10);

    set({
      coachApplication: {
        ...state.coachApplication,
        targetTier: input.targetTier,
        selectedCategories: input.selectedCategories,
        specialtyMuscleGroups: input.specialtyMuscleGroups,
        transformationPhotoUrl:
          input.transformationPhotoUrl ||
          state.coachApplication.transformationPhotoUrl,
        transformationStory: input.transformationStory,
        bodyFatChangeSummary:
          input.bodyFatChangeSummary ||
          state.coachApplication.bodyFatChangeSummary,
        certificationSummary: input.certificationSummary,
        demoVideoUrl: input.demoVideoUrl,
        status: "UNDER_REVIEW",
        milestones: state.coachApplication.milestones.map((m) => ({
          ...m,
          completed: true,
          detail: m.id === "ms_03" ? "已上傳體態成果照與專長肌群" : m.detail,
        })),
        reviewerNote: "申請已送出至雲集管理後台，審核通過後將自動開通教練工作台與公開名單。",
        submittedAt: today,
        updatedAt: today,
      },
    });

    // Sync real application into Supabase public.coach_applications (visible in /admin!)
    if (typeof window !== "undefined") {
      const sb = getSupabaseBrowserClient();
      void (async () => {
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (sb) {
            const { data } = await sb.auth.getSession();
            if (data.session?.access_token) {
              headers.Authorization = `Bearer ${data.session.access_token}`;
            }
          }
          await fetch("/api/coach-applications", {
            method: "POST",
            headers,
            body: JSON.stringify({
              applicantName: state.user.name,
              applicantEmail: state.user.email,
              districtId: state.user.districtId,
              targetTier: input.targetTier,
              selectedCategories: input.selectedCategories,
              specialtyMuscleGroups: input.specialtyMuscleGroups,
              transformationStory: input.transformationStory,
              bodyFatChangeSummary: input.bodyFatChangeSummary,
              certificationSummary: input.certificationSummary,
              hourlyTokens: 280,
            }),
          });
        } catch {
          // Non-blocking cloud sync
        }
      })();
    }
    get().showToast(
      "已提交「達人體格教練」申請，個人中心已更新為「審核中」狀態！",
      "lime"
    );
  },

  advanceApplicationStatus: (status, reviewerNote) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => ({
      coachApplication: {
        ...state.coachApplication,
        status,
        reviewerNote: reviewerNote ?? state.coachApplication.reviewerNote,
        updatedAt: today,
      },
    }));
    get().showToast(`教練申請審核狀態已更新為「${status}」`, "info");
  },

  // ==========================================================================
  // 7. Full Schedule Planner & Lightweight Health (HR / Steps)
  // ==========================================================================
  setScheduleDayKey: (dayKey) => {
    set((state) => {
      const next = { ...state.schedulePlanner, selectedDayKey: dayKey };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return { schedulePlanner: next };
    });
  },

  setCarbCycleMode: (mode) => {
    const todayKey = getDayKeyFromDate(new Date());
    const state = get();
    const targetDay = (state.schedulePlanner.selectedDayKey as DayKey) || todayKey;
    state.setDayCarbOverride(targetDay, mode);
  },

  setWeeklyCarbCounts: (highDays, lowDays) => {
    const nextPlan = buildWeeklyCarbSchedule(highDays, lowDays);
    const counts = countWeeklyCarbModes(nextPlan);
    const todayKey = getDayKeyFromDate(new Date());
    const todayMode = nextPlan[todayKey];
    const todayTargets = getCarbModeTargets(todayMode);

    set((state) => {
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        weeklyCarbPlan: nextPlan,
        weeklyHighCarbDays: counts.high,
        weeklyLowCarbDays: counts.low,
        carbCycle: todayMode,
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return {
        schedulePlanner: next,
        user: {
          ...state.user,
          dailyCalorieGoal: todayTargets.caloriesGoal,
        },
      };
    });
    get().showToast(
      `本週碳循環已更新：${counts.high}高 / ${counts.medium}中 / ${counts.low}低（今日為${todayMode}）`,
      "lime"
    );
    void syncScheduleToSupabase(get().schedulePlanner);
    void syncProfileFieldsToSupabase({
      daily_calorie_goal: todayTargets.caloriesGoal,
    });
  },

  setDayCarbOverride: (dayKey, mode) => {
    const todayKey = getDayKeyFromDate(new Date());
    set((state) => {
      const nextPlan = {
        ...state.schedulePlanner.weeklyCarbPlan,
        [dayKey]: mode,
      };
      const counts = countWeeklyCarbModes(nextPlan);
      const todayMode = nextPlan[todayKey];
      const todayTargets = getCarbModeTargets(todayMode);
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        weeklyCarbPlan: nextPlan,
        weeklyHighCarbDays: counts.high,
        weeklyLowCarbDays: counts.low,
        carbCycle: todayMode,
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return {
        schedulePlanner: next,
        user: {
          ...state.user,
          dailyCalorieGoal: todayTargets.caloriesGoal,
        },
      };
    });
    get().showToast(`${dayKey}已調整為「${mode}」`, "lime");
    void syncScheduleToSupabase(get().schedulePlanner);
  },

  updateHealthSnapshot: ({ heartRateBpm, dailySteps }) => {
    set((state) => ({
      todayHabit: {
        ...state.todayHabit,
        heartRateBpm: heartRateBpm ?? state.todayHabit.heartRateBpm,
        dailySteps: dailySteps ?? state.todayHabit.dailySteps,
      },
    }));
    void syncTodayHabitToSupabase(get().todayHabit);
    get().showToast("已更新今日心率與步數紀錄", "lime");
  },

  updateScheduleBody: (input) => {
    set((state) => {
      const nextSchedule: SchedulePlannerState = {
        ...state.schedulePlanner,
        sleepHours: input.sleepHours ?? state.schedulePlanner.sleepHours,
        sleepQuality: input.sleepQuality ?? state.schedulePlanner.sleepQuality,
        measurements: {
          ...state.schedulePlanner.measurements,
          ...(input.measurements || {}),
        },
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          LS_SCHEDULE_KEY,
          JSON.stringify(nextSchedule)
        );
      }
      return {
        schedulePlanner: nextSchedule,
        todayHabit: {
          ...state.todayHabit,
          sleepHours: input.sleepHours ?? state.todayHabit.sleepHours,
        },
        user: {
          ...state.user,
          bodyMetrics: {
            ...state.user.bodyMetrics,
            heightCm: input.heightCm ?? state.user.bodyMetrics.heightCm,
            weightKg: input.weightKg ?? state.user.bodyMetrics.weightKg,
            bodyFatPercent:
              input.bodyFatPercent ?? state.user.bodyMetrics.bodyFatPercent,
            updatedAt: new Date().toISOString().slice(0, 10),
          },
        },
      };
    });
    get().showToast("已儲存睡眠、體重與身高圍度紀錄", "lime");
    void syncScheduleToSupabase(get().schedulePlanner);
    void syncTodayHabitToSupabase(get().todayHabit);
    const bm = get().user.bodyMetrics;
    void syncProfileFieldsToSupabase({
      height_cm: bm.heightCm,
      weight_kg: bm.weightKg,
      body_fat_percent: bm.bodyFatPercent,
    });
  },

  updatePeriodTracker: (input) => {
    set((state) => {
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        periodEnabled:
          input.periodEnabled ?? state.schedulePlanner.periodEnabled,
        periodPhase: input.periodPhase ?? state.schedulePlanner.periodPhase,
        periodNote: input.periodNote ?? state.schedulePlanner.periodNote,
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return { schedulePlanner: next };
    });
    void syncScheduleToSupabase(get().schedulePlanner);
    get().showToast("已更新生理週期紀錄", "info");
  },

  addScheduleWorkout: ({ dayKey, time, title, detail }) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    set((state) => {
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        workouts: [
          {
            id: `sw_${Date.now()}`,
            dayKey,
            time: time || "今日",
            title: trimmed,
            detail: detail?.trim() || "自主訓練紀錄",
            done: false,
          },
          ...state.schedulePlanner.workouts,
        ],
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return { schedulePlanner: next };
    });
    void syncScheduleToSupabase(get().schedulePlanner);
    get().showToast("已新增訓練項目至日程表", "lime");
  },

  toggleScheduleWorkout: (id) => {
    set((state) => {
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        workouts: state.schedulePlanner.workouts.map((w) =>
          w.id === id ? { ...w, done: !w.done } : w
        ),
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return { schedulePlanner: next };
    });
    void syncScheduleToSupabase(get().schedulePlanner);
  },

  removeScheduleWorkout: (id) => {
    set((state) => {
      const next: SchedulePlannerState = {
        ...state.schedulePlanner,
        workouts: state.schedulePlanner.workouts.filter((w) => w.id !== id),
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_SCHEDULE_KEY, JSON.stringify(next));
      }
      return { schedulePlanner: next };
    });
    void syncScheduleToSupabase(get().schedulePlanner);
  },

  // ==========================================================================
  // 8. Xiaohongshu-Style Community Notes & OMO Waitlist
  // ==========================================================================
  createCommunityNote: ({ title, body, tags, imageUrl, coverBadge }) => {
    const state = get();
    const cleanTags = tags
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`));
    const newNote: XiaohongshuNote = {
      id: `note_${Date.now()}`,
      authorName: state.user.name,
      avatarInitials: state.user.avatarInitials,
      title: title.trim(),
      body: body.trim(),
      tags: cleanTags.length > 0 ? cleanTags : ["#雲集筆記"],
      imageUrl,
      coverGradient: "from-[#18181B] via-[#3F3F46] to-[#FF5500]",
      coverBadge: coverBadge || "最新筆記",
      aspectClass: imageUrl ? "h-48" : "h-40",
      likes: 1,
      commentsList: [],
      createdAt: "剛剛",
    };
    const nextNotes = [newNote, ...state.communityNotes];
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LS_NOTES_KEY, JSON.stringify(nextNotes));
      } catch {
        // Ignore storage quota errors for large base64 images
      }
    }
    set({
      communityNotes: nextNotes,
      likedNoteIds: [...state.likedNoteIds, newNote.id],
    });
    void publishCommunityNoteToSupabase(newNote);
    get().showToast("筆記已成功發布到社群（已同步雲端）！", "lime");
  },

  toggleLikeNote: (noteId) => {
    const wasLiked = get().likedNoteIds.includes(noteId);
    set((state) => {
      const liked = state.likedNoteIds.includes(noteId);
      const nextNotes = state.communityNotes.map((n) =>
        n.id === noteId
          ? { ...n, likes: Math.max(0, n.likes + (liked ? -1 : 1)) }
          : n
      );
      return {
        communityNotes: nextNotes,
        likedNoteIds: liked
          ? state.likedNoteIds.filter((id) => id !== noteId)
          : [...state.likedNoteIds, noteId],
      };
    });
    void toggleNoteLikeInSupabase(noteId, !wasLiked);
  },

  toggleSaveNote: (noteId) => {
    const isSaved = get().savedNoteIds.includes(noteId);
    set((state) => ({
      savedNoteIds: isSaved
        ? state.savedNoteIds.filter((id) => id !== noteId)
        : [...state.savedNoteIds, noteId],
    }));
    get().showToast(isSaved ? "已取消收藏筆記" : "已收藏至我的筆記", "info");
  },

  addNoteComment: (noteId, content) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const user = get().user;
    set((state) => ({
      communityNotes: state.communityNotes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              commentsList: [
                ...n.commentsList,
                {
                  id: `nc_${Date.now()}`,
                  authorName: user.name,
                  avatarInitials: user.avatarInitials,
                  content: trimmed,
                  timeAgo: "剛剛",
                },
              ],
            }
          : n
      ),
    }));
    void addNoteCommentInSupabase(
      noteId,
      user.name,
      user.avatarInitials,
      trimmed
    );
    get().showToast("留言已送出", "lime");
  },

  joinSessionWaitlist: (sessionId, label) => {
    if (get().waitlistedSessionIds.includes(sessionId)) {
      get().showToast("你已在候補佇列中，釋出名額將第一時間通知", "info");
      return;
    }
    set((state) => ({
      waitlistedSessionIds: [...state.waitlistedSessionIds, sessionId],
    }));
    get().showToast(
      `已加入「${label || "課程"}」額滿自動候補佇列`,
      "orange"
    );
  },
}));

/**
 * 即時計算今日熱量與三大營養素（蛋白質 / 碳水 / 脂肪）加總 Selector
 */
export interface TodayNutritionTotals {
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  calorieGoal: number;
  remainingCalories: number;
  caloriePercent: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
}

export function selectTodayNutritionTotals(
  state: Pick<YunjiStoreState, "todayHabit" | "user">
): TodayNutritionTotals {
  const meals = state.todayHabit.mealLogs;
  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const totalProteinG = meals.reduce((sum, m) => sum + m.proteinG, 0);
  const totalCarbsG = meals.reduce((sum, m) => sum + m.carbsG, 0);
  const totalFatG = meals.reduce((sum, m) => sum + m.fatG, 0);

  const calorieGoal = state.user.dailyCalorieGoal;
  const proteinGoalG = state.user.dailyProteinGoalG;
  // 以蛋白質 4 kcal/g、脂肪佔總熱量 25%（9 kcal/g）、其餘為碳水（4 kcal/g）推算三大營養素目標
  const fatGoalG = Math.round((calorieGoal * 0.25) / 9);
  const remainingKcalForCarbs = Math.max(
    200,
    calorieGoal - proteinGoalG * 4 - fatGoalG * 9
  );
  const carbsGoalG = Math.round(remainingKcalForCarbs / 4);

  return {
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    calorieGoal,
    remainingCalories: calorieGoal - totalCalories,
    caloriePercent: Math.min(
      100,
      Math.round((totalCalories / Math.max(1, calorieGoal)) * 100)
    ),
    proteinGoalG,
    carbsGoalG,
    fatGoalG,
  };
}
