/**
 * 雲集 YUNJI APP — 核心領域 TypeScript 型別定義
 * 涵蓋六大核心資料模型（預留 Supabase / Prisma Schema 對應結構）：
 * 1. User（用戶與健康檔案）
 * 2. CoachProfile（三層級教練檔案 × 六大課程分類）
 * 3. Course & Session（課程與視訊排程）
 * 4. Order & WalletTransaction（商城訂單、階梯儲值與 15%–30% 自動拆帳流水）
 * 5. HabitLog & CommunityPost（喝水與卡路里習慣追蹤、社群貼文）
 * 6. Challenge & CoachApplication（挑戰賽、前 10 名排行榜與教練晉升申請）
 */

// ============================================================================
// 共用列舉與基礎型別
// ============================================================================

export type OmoMode = "ONLINE" | "OFFLINE" | "HYBRID";

export type FitnessGoal =
  | "減脂"
  | "增肌"
  | "復健"
  | "健康維護"
  | "塑形舞蹈";

export type CourseCategory =
  | "瑜珈 Yoga"
  | "普拉提斯 Pilates"
  | "舞蹈 Dance"
  | "有氧運動 HIIT"
  | "功能性訓練 FT"
  | "健身 Fitness";

export type CoachTier =
  | "ELITE_COACH"       // 專業教練（Elite Coach）
  | "PRO_BODY_MENTOR"   // 達人體格教練（Pro Body Mentor）
  | "REHAB_SPECIALIST"; // 復健治療師（Rehab Specialist）

export type SubscriptionTier = "FREE" | "MONTHLY_PLUS" | "MONTHLY_PRO" | "BLACK_VIP";

export type SubscriptionStatus = "ACTIVE" | "TRIAL" | "EXPIRED" | "CANCELLED";

// ============================================================================
// 1. User（用戶與健康檔案）
// ============================================================================

export interface BodyMetrics {
  heightCm: number;
  weightKg: number;
  bodyFatPercent: number;
  targetWeightKg: number;
  targetBodyFatPercent: number;
  updatedAt: string;
}

export interface UserSubscription {
  tier: SubscriptionTier;
  planName: string;
  status: SubscriptionStatus;
  monthlyPriceTwd: number;
  monthlyBonusTokens: number;
  startedAt: string;
  renewsAt: string;
  autoRenew: boolean;
}

export interface User {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarInitials: string;
  primaryGoal: FitnessGoal;
  secondaryGoals: FitnessGoal[];
  bodyMetrics: BodyMetrics;
  /** 雲集幣餘額（預設 1,200 雲集幣） */
  tokenBalance: number;
  subscription: UserSubscription;
  level: number;
  xp: number;
  nextLevelXp: number;
  streakDays: number;
  /** 每日喝水目標（預設 2,000 ml） */
  dailyWaterGoalMl: number;
  /** 每日熱量攝取目標（kcal，依身高/體重/目標自動估算，可於 /profile 修改） */
  dailyCalorieGoal: number;
  /** 每日蛋白質攝取目標（g，可於 /profile 修改） */
  dailyProteinGoalG: number;
  /** 用戶目前所在之模糊行政區 ID（隱私保護：僅存區域不存精準座標） */
  districtId: string;
  districtLabel: string;
  /** 是否為平台最高管理員（yunji.gym@gmail.com） */
  isAdmin?: boolean;
  /** 是否已通過平台審核成為認證教練（開通教練後台權限） */
  isVerifiedCoach?: boolean;
  weeklyWorkoutsCompleted: number;
  weeklyWorkoutsGoal: number;
  caloriesBurnedWeek: number;
  totalMinutesWeek: number;
  preferredGym: string;
}

// ============================================================================
// 2. CoachProfile（教練檔案）
// ============================================================================

export interface CoachProfile {
  id: string;
  name: string;
  englishName: string;
  tier: CoachTier;
  tierLabel: "專業教練" | "達人體格教練" | "復健治療師";
  tierBadgeEn: "Elite Coach" | "Pro Body Mentor" | "Rehab Specialist";
  title: string;
  avatarInitials: string;
  avatarGradient: string;
  /** 主修與涵蓋之六大課程分類 */
  categories: CourseCategory[];
  /** 認證 / 執照 / 晉升徽章標籤 */
  credentials: string[];
  /** 細部專長標籤（含銀髮／傷後復健、體態雕塑等） */
  specialties: string[];
  /** 體態成果或臨床案例亮點 */
  highlightAchievement: string;
  /** 挑戰晉升徽章（主要用於 Pro Body Mentor） */
  promotionBadge?: string;
  /** 物理治療師執照字號（主要用於 Rehab Specialist） */
  rehabLicenseCode?: string;
  rating: number;
  reviewCount: number;
  completedSessions: number;
  hourlyTokens: number;
  /** 該教練所屬平台抽成比率（0.15 ~ 0.30） */
  platformCommissionRate: number;
  mode: OmoMode;
  location: string;
  /** 模糊行政區 ID（用於附近區域配對，不暴露實際地址與精準座標） */
  districtId: string;
  districtLabel: string;
  /** 明星教練標籤 */
  isStarCoach?: boolean;
  /** 熱門教練標籤 */
  isHotCoach?: boolean;
  /** 是否為真實註冊用戶建立之教練檔案（區別於系統示範資料） */
  isRealRegistered?: boolean;
  isOnlineNow: boolean;
  isCertified: boolean;
  /** 管理員上下架控制（預設 true） */
  isPublished?: boolean;
  nextAvailableSlot: string;
  bio: string;
}

// ============================================================================
// 3. Course & Session（課程與視訊排程）
// ============================================================================

export type CourseFormat = "ONE_ON_ONE" | "SMALL_GROUP" | "SELF_PACED_PACK";

export type SessionVideoStatus =
  | "UPCOMING"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  coachId: string;
  coachName: string;
  coachTier: CoachTier;
  category: CourseCategory;
  format: CourseFormat;
  mode: OmoMode;
  level: "新手友善" | "中階進階" | "高強度" | "復健專屬";
  durationMin: number;
  estimatedCalories: number;
  lessonsCount: number;
  /** 單堂或套組代幣售價（雲集幣） */
  tokenPrice: number;
  twdOriginalPrice: number;
  /** 平台抽成比率（0.15 ~ 0.30） */
  platformCommissionRate: number;
  rating: number;
  studentsCount: number;
  badgeText?: string;
  accentTone: "lime" | "orange" | "cyan";
  isAiGuided?: boolean;
  /** 是否為多堂課程包 */
  isBundlePack?: boolean;
}

export interface Session {
  id: string;
  courseId: string;
  courseTitle: string;
  coachId: string;
  coachName: string;
  category: CourseCategory;
  format: "ONE_ON_ONE" | "SMALL_GROUP";
  mode: OmoMode;
  tokenPrice: number;
  platformCommissionRate: number;
  scheduledDate: string; // e.g. "2026-12-12"
  startTime: string;     // e.g. "19:30"
  endTime: string;       // e.g. "20:20"
  maxParticipants: number;
  enrolledCount: number;
  videoStatus: SessionVideoStatus;
  meetingRoomCode: string;
  locationLabel: string;
}

// ============================================================================
// 4. Order & WalletTransaction（商城訂單、階梯儲值與自動拆帳流水）
// ============================================================================

/** 自動拆帳結構（平台抽成 15%–30% + 教練實得） */
export interface RevenueSplit {
  grossTokens: number;
  /** 平台抽成比例（限制於 0.15 ~ 0.30 之間） */
  platformFeeRate: number;
  platformFeeTokens: number;
  coachNetTokens: number;
}

export interface TokenTopUpPack {
  id: string;
  name: string;
  baseTokens: number;
  bonusTokens: number;
  totalTokens: number;
  priceTwd: number;
  bonusPercent: number;
  tag?: string;
  isPopular?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  tagline: string;
  priceTwd: number;
  monthlyBonusTokens: number;
  courseDiscountPercent: number;
  features: string[];
  accentTone: "lime" | "orange" | "cyan";
  isRecommended?: boolean;
}

export type OrderItemType =
  | "TOKEN_TOPUP"
  | "SUBSCRIPTION"
  | "SINGLE_SESSION"
  | "COURSE_PACK";

export type OrderStatus = "PAID" | "PENDING" | "REFUNDED" | "CANCELLED";

export interface Order {
  id: string;
  userId: string;
  itemType: OrderItemType;
  itemId: string;
  itemTitle: string;
  coachId?: string;
  coachName?: string;
  /** 以雲集幣支付的金額（儲值/月訂閱現金購買時為 0） */
  tokensPaid: number;
  /** 現金支付新台幣金額（代幣兌換時為 0） */
  twdPaid: number;
  /** 涉及教練課程或預約時，自動計算之 15%–30% 平台抽成與教練實得 */
  revenueSplit?: RevenueSplit;
  status: OrderStatus;
  createdAt: string;
}

export type TransactionCategory =
  | "TOPUP"
  | "SUBSCRIPTION"
  | "SESSION_BOOKING"
  | "COURSE_PURCHASE"
  | "CHECKIN_REWARD"
  | "HABIT_REWARD"
  | "CHALLENGE_REWARD"
  | "REFUND";

export interface WalletTransaction {
  id: string;
  userId: string;
  orderId?: string;
  title: string;
  /** 正數為入帳，負數為扣款 */
  amount: number;
  balanceAfter: number;
  timestamp: string;
  category: TransactionCategory;
  coachName?: string;
  /** 若為課程/預約扣款，附帶平台抽成與教練實得拆帳明細 */
  revenueSplit?: RevenueSplit;
}

// ============================================================================
// 5. HabitLog & CommunityPost（習慣追蹤與社群貼文）
// ============================================================================

export interface WaterIntakeEntry {
  id: string;
  amountMl: number;
  time: string;
  label: string;
}

export type MealPeriod = "breakfast" | "lunch" | "dinner" | "snack";

export interface FoodItemAnalysis {
  id: string;
  name: string;
  portionText: string;
  baseCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  multiplier: number;
  included: boolean;
}

export interface MealVisionResult {
  mealTitle: string;
  mealType: MealPeriod;
  items: FoodItemAnalysis[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  confidenceScore: number;
  aiCoachTip: string;
}

export interface MealCalorieEntry {
  id: string;
  mealName: string;
  mealType: "早餐" | "午餐" | "晚餐" | "運動補給";
  mealPeriod?: MealPeriod;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  photoGradient: string;
  photoEmoji: string;
  imageUrl?: string;
  items?: FoodItemAnalysis[];
  confidenceScore?: number;
  aiCoachTip?: string;
  loggedAt: string;
}

export interface HabitLog {
  date: string;
  waterIntakeMl: number;
  waterGoalMl: number;
  waterGoalRewardClaimed: boolean;
  waterEntries: WaterIntakeEntry[];
  mealLogs: MealCalorieEntry[];
  workoutMinutes: number;
  caloriesBurned: number;
  sleepHours: number;
  heartRateBpm?: number;
  dailySteps?: number;
  checkedIn: boolean;
}

export type CarbCycleMode = "高碳日" | "中碳日" | "低碳日";
export type PeriodPhase = "經期中" | "濾泡期" | "排卵期" | "黃體期";

export type WeeklyCarbSchedule = Record<
  "週一" | "週二" | "週三" | "週四" | "週五" | "週六" | "週日",
  CarbCycleMode
>;

export interface BodyMeasurements {
  waistCm: number;
  hipCm: number;
  chestCm: number;
  armCm: number;
}

export interface ScheduleWorkoutEntry {
  id: string;
  dayKey: string; // "週一".."週日"
  time: string;
  title: string;
  detail: string;
  done: boolean;
}

export interface SchedulePlannerState {
  selectedDayKey: string;
  /** 舊版相容欄位：永遠與今日所屬週碳循環同步 */
  carbCycle: CarbCycleMode;
  /** 每週一次設定的碳循環排程（週一～週日） */
  weeklyCarbPlan: WeeklyCarbSchedule;
  /** 本週高碳日天數 */
  weeklyHighCarbDays: number;
  /** 本週低碳日天數 */
  weeklyLowCarbDays: number;
  sleepHours: number;
  sleepQuality: "極佳" | "良好" | "普通" | "偏累";
  measurements: BodyMeasurements;
  periodEnabled: boolean;
  periodPhase: PeriodPhase;
  periodNote: string;
  workouts: ScheduleWorkoutEntry[];
}

export interface TaiwanSportEvent {
  id: string;
  title: string;
  type: string;
  dateLocation: string;
  url: string;
  ctaLabel: string;
}

export interface XiaohongshuNote {
  id: string;
  authorName: string;
  avatarInitials: string;
  title: string;
  body: string;
  tags: string[];
  imageUrl?: string;
  coverGradient: string;
  coverBadge: string;
  aspectClass?: string;
  likes: number;
  commentsList: PostComment[];
  createdAt: string;
}

export type CommunityPostType = "MEAL_PHOTO" | "WORKOUT_LOG" | "COACH_TIP";

export interface PostComment {
  id: string;
  authorName: string;
  avatarInitials: string;
  content: string;
  timeAgo: string;
}

export interface CommunityPost {
  id: string;
  postType: CommunityPostType;
  category: CourseCategory;
  authorId: string;
  authorName: string;
  authorBadge: string;
  avatarInitials: string;
  avatarGradient: string;
  timeAgo: string;
  locationTag: string;
  content: string;
  workoutSummary: string;
  /** 本地或雲端上傳之打卡圖片 URL（Data URL / Object URL） */
  imageUrl?: string;
  /** 拍照記錄卡路里欄位（用於 MEAL_PHOTO 貼文） */
  mealSnapshot?: {
    dishName: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    aiConfidence: number;
    visualGradient: string;
  };
  tags: string[];
  likes: number;
  comments: number;
  commentsList: PostComment[];
  isCoachVerified?: boolean;
}

// ============================================================================
// 6. Challenge & CoachApplication（挑戰賽、排行榜與教練晉升申請）
// ============================================================================

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  avatarInitials: string;
  avatarGradient: string;
  score: number;
  unitLabel: string;
  streakDays: number;
  badge?: string;
  isCurrentUser?: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: CourseCategory;
  tag: "OMO 聯動" | "線上打卡" | "體態晉升賽";
  participants: number;
  rewardTokens: number;
  entryFeeTokens: number;
  daysLeft: number;
  startDate: string;
  endDate: string;
  userProgressPercent: number;
  userCurrentValue: number;
  targetValue: number;
  unitLabel: string;
  tone: "lime" | "orange";
  /** 前 10 名排行榜數據 */
  leaderboard: LeaderboardEntry[];
}

export type CoachApplicationStatus =
  | "NOT_STARTED"
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "INTERVIEW_SCHEDULED"
  | "APPROVED"
  | "REJECTED";

export interface ApplicationMilestone {
  id: string;
  label: string;
  completed: boolean;
  detail: string;
}

export type AppRoleMode = "USER" | "COACH";

export interface AuthAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  defaultRole: AppRoleMode;
  primaryGoal: FitnessGoal;
  districtId?: string;
  districtLabel?: string;
  coachTier?: CoachTier;
  isAdmin?: boolean;
  isVerifiedCoach?: boolean;
  createdAt: string;
}

export interface CloudCoachApplication {
  id: string;
  auth_user_id: string | null;
  applicant_name: string;
  applicant_email: string;
  target_tier: CoachTier;
  district_id: string;
  district_label: string;
  selected_categories: CourseCategory[];
  specialty_muscle_groups: string[];
  certification_summary: string;
  transformation_story: string;
  body_fat_change_summary: string | null;
  hourly_tokens: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewer_note: string | null;
  reviewed_at: string | null;
  reviewed_by_email: string | null;
  created_at: string;
}

export interface AdminMemberSummary {
  id: string;
  email: string;
  name: string;
  handle: string;
  default_role: string;
  primary_goal: string;
  district_id: string;
  district_label: string;
  token_balance: number;
  is_verified_coach: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface AdminBookingSummary {
  id: string;
  auth_user_id: string;
  coach_id: string;
  coach_name: string;
  course_title: string;
  slot_label: string;
  token_price: number;
  platform_fee_rate: number;
  platform_fee_tokens: number;
  coach_net_tokens: number;
  status: string;
  created_at: string;
}

/** 教練端「附近學員雷達」資料模型（僅含行政區與目標，絕不暴露精準定位） */
export interface NearbyLearnerProfile {
  id: string;
  name: string;
  avatarInitials: string;
  primaryGoal: FitnessGoal;
  preferredCategories: CourseCategory[];
  districtId: string;
  districtLabel: string;
  activeStatusLabel: string;
  isRealRegistered?: boolean;
  invitedByCoach?: boolean;
}

export type ClientBookingStatus = "CONFIRMED" | "PENDING" | "COMPLETED" | "CANCELLED";

export interface CoachClientScheduleItem {
  id: string;
  sessionId: string;
  clientName: string;
  clientAvatarInitials: string;
  clientGoal: FitnessGoal;
  courseTitle: string;
  category: CourseCategory;
  format: "ONE_ON_ONE" | "SMALL_GROUP";
  scheduledDate: string;
  startTime: string;
  endTime: string;
  locationLabel: string;
  meetingRoomCode: string;
  tokenPrice: number;
  coachNetTokens: number;
  status: ClientBookingStatus;
  clientNote?: string;
}

export interface CoachApplication {
  id: string;
  userId: string;
  applicantName: string;
  targetTier: CoachTier;
  selectedCategories: CourseCategory[];
  /** 申請填寫之專長肌群（如核心腹肌、臀腿雕塑、胸背增肌等） */
  specialtyMuscleGroups: string[];
  /** 上傳之體態成果照預覽 URL */
  transformationPhotoUrl?: string;
  status: CoachApplicationStatus;
  transformationStory: string;
  bodyFatChangeSummary: string;
  certificationSummary: string;
  demoVideoUrl?: string;
  milestones: ApplicationMilestone[];
  reviewerNote?: string;
  submittedAt?: string;
  updatedAt: string;
}
