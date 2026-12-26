import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CoachProfile,
  CoachTier,
  CourseCategory,
  FitnessGoal,
  NearbyLearnerProfile,
  OmoMode,
} from "@/types/yunji";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_PUBLISHABLE_KEY &&
      !SUPABASE_URL.includes("YOUR_PROJECT_REF")
  );
}

let browserClient: SupabaseClient | null = null;

/**
 * Browser-side Supabase client singleton (uses publishable key only; never service_role).
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return browserClient;
}

/**
 * Server-side Supabase client for Next.js Route Handlers.
 * Passing an authenticated user's JWT ensures RLS policies evaluate as that user.
 */
export function createSupabaseServerClient(
  accessToken?: string
): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: accessToken
      ? {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      : undefined,
  });
}

// ============================================================================
// Typed Row Mappers (snake_case DB <-> camelCase App Types)
// ============================================================================

export interface CoachDirectoryRow {
  id: string;
  auth_user_id: string | null;
  name: string;
  english_name: string;
  tier: string;
  tier_label: string;
  tier_badge_en: string;
  title: string;
  avatar_initials: string;
  avatar_gradient: string;
  categories: unknown;
  credentials: unknown;
  specialties: unknown;
  highlight_achievement: string;
  rating: number | string;
  review_count: number;
  completed_sessions: number;
  hourly_tokens: number;
  platform_commission_rate: number | string;
  mode: string;
  location: string;
  district_id: string;
  district_label: string;
  is_hot_coach: boolean;
  is_star_coach: boolean;
  is_real_registered: boolean;
  is_online_now: boolean;
  is_certified: boolean;
  is_published?: boolean;
  next_available_slot: string;
  bio: string;
}

export interface LearnerDirectoryRow {
  id: string;
  auth_user_id: string | null;
  name: string;
  avatar_initials: string;
  primary_goal: string;
  preferred_categories: unknown;
  district_id: string;
  district_label: string;
  active_status_label: string;
  is_real_registered: boolean;
}

function asStringArray<T extends string = string>(val: unknown): T[] {
  if (Array.isArray(val)) {
    return val.filter((v): v is T => typeof v === "string");
  }
  return [];
}

export function mapCoachRowToProfile(row: CoachDirectoryRow): CoachProfile {
  return {
    id: row.id,
    name: row.name,
    englishName: row.english_name || "Coach",
    tier: (row.tier as CoachTier) || "ELITE_COACH",
    tierLabel:
      (row.tier_label as CoachProfile["tierLabel"]) || "專業教練",
    tierBadgeEn:
      (row.tier_badge_en as CoachProfile["tierBadgeEn"]) || "Elite Coach",
    title: row.title,
    avatarInitials: row.avatar_initials || "YJ",
    avatarGradient: row.avatar_gradient || "from-[#FF5500] to-[#FF7A33]",
    categories: asStringArray<CourseCategory>(row.categories),
    credentials: asStringArray<string>(row.credentials),
    specialties: asStringArray<string>(row.specialties),
    highlightAchievement: row.highlight_achievement || "",
    rating: Number(row.rating) || 5.0,
    reviewCount: Number(row.review_count) || 1,
    completedSessions: Number(row.completed_sessions) || 0,
    hourlyTokens: Number(row.hourly_tokens) || 280,
    platformCommissionRate: Number(row.platform_commission_rate) || 0.2,
    mode: (row.mode as OmoMode) || "HYBRID",
    location: row.location || `${row.district_label} / 線上視訊`,
    districtId: row.district_id || "ntpc_tamsui",
    districtLabel: row.district_label || "新北市淡水區",
    isHotCoach: Boolean(row.is_hot_coach),
    isStarCoach: Boolean(row.is_star_coach),
    isRealRegistered: Boolean(row.is_real_registered),
    isOnlineNow: Boolean(row.is_online_now),
    isCertified: Boolean(row.is_certified),
    isPublished: row.is_published !== false,
    nextAvailableSlot: row.next_available_slot || "今天 20:00",
    bio: row.bio || "",
  };
}

export function mapCoachProfileToRow(
  coach: CoachProfile,
  authUserId: string | null
): CoachDirectoryRow {
  return {
    id: coach.id,
    auth_user_id: authUserId,
    name: coach.name,
    english_name: coach.englishName,
    tier: coach.tier,
    tier_label: coach.tierLabel,
    tier_badge_en: coach.tierBadgeEn,
    title: coach.title,
    avatar_initials: coach.avatarInitials,
    avatar_gradient: coach.avatarGradient,
    categories: coach.categories,
    credentials: coach.credentials,
    specialties: coach.specialties,
    highlight_achievement: coach.highlightAchievement,
    rating: coach.rating,
    review_count: coach.reviewCount,
    completed_sessions: coach.completedSessions,
    hourly_tokens: coach.hourlyTokens,
    platform_commission_rate: coach.platformCommissionRate,
    mode: coach.mode,
    location: coach.location,
    district_id: coach.districtId,
    district_label: coach.districtLabel,
    is_hot_coach: Boolean(coach.isHotCoach),
    is_star_coach: Boolean(coach.isStarCoach),
    is_real_registered: true,
    is_online_now: coach.isOnlineNow,
    is_certified: coach.isCertified,
    is_published: coach.isPublished !== false,
    next_available_slot: coach.nextAvailableSlot,
    bio: coach.bio,
  };
}

export function mapLearnerRowToProfile(
  row: LearnerDirectoryRow
): NearbyLearnerProfile {
  return {
    id: row.id,
    name: row.name,
    avatarInitials: row.avatar_initials || "YJ",
    primaryGoal: (row.primary_goal as FitnessGoal) || "減脂",
    preferredCategories: asStringArray<CourseCategory>(row.preferred_categories),
    districtId: row.district_id || "ntpc_tamsui",
    districtLabel: row.district_label || "新北市淡水區",
    activeStatusLabel: row.active_status_label || "活躍學員",
    isRealRegistered: Boolean(row.is_real_registered),
  };
}

export function mapLearnerProfileToRow(
  learner: NearbyLearnerProfile,
  authUserId: string
): LearnerDirectoryRow {
  return {
    id: learner.id,
    auth_user_id: authUserId,
    name: learner.name,
    avatar_initials: learner.avatarInitials,
    primary_goal: learner.primaryGoal,
    preferred_categories: learner.preferredCategories,
    district_id: learner.districtId,
    district_label: learner.districtLabel,
    active_status_label: learner.activeStatusLabel,
    is_real_registered: true,
  };
}
