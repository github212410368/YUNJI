import type { CoachProfile, CourseCategory, FitnessGoal } from "@/types/yunji";

export interface RecommendedCoachResult {
  coach: CoachProfile;
  matchScore: number;
  matchReason: string;
}

const GOAL_PREFERENCES: Record<
  FitnessGoal,
  {
    categories: CourseCategory[];
    preferredTiers: CoachProfile["tier"][];
    reasonLabel: string;
  }
> = {
  減脂: {
    categories: ["有氧運動 HIIT", "健身 Fitness", "舞蹈 Dance"],
    preferredTiers: ["ELITE_COACH", "PRO_BODY_MENTOR"],
    reasonLabel: "高燃脂週期契合",
  },
  增肌: {
    categories: ["健身 Fitness", "功能性訓練 FT"],
    preferredTiers: ["ELITE_COACH", "PRO_BODY_MENTOR"],
    reasonLabel: "肌肥大與力量首選",
  },
  復健: {
    categories: ["普拉提斯 Pilates", "瑜珈 Yoga", "功能性訓練 FT"],
    preferredTiers: ["REHAB_SPECIALIST"],
    reasonLabel: "物理治療安全復健",
  },
  健康維護: {
    categories: ["瑜珈 Yoga", "普拉提斯 Pilates", "功能性訓練 FT"],
    preferredTiers: ["REHAB_SPECIALIST", "ELITE_COACH"],
    reasonLabel: "體態舒緩與長效維持",
  },
  塑形舞蹈: {
    categories: ["舞蹈 Dance", "普拉提斯 Pilates", "瑜珈 Yoga"],
    preferredTiers: ["PRO_BODY_MENTOR", "ELITE_COACH"],
    reasonLabel: "線條雕塑與節奏律動",
  },
};

export function getRecommendedCoachesForGoal(
  coaches: CoachProfile[],
  goal: FitnessGoal,
  limit = 4
): RecommendedCoachResult[] {
  const pref = GOAL_PREFERENCES[goal];

  const scored = coaches.map((coach) => {
    let score = 72;

    // Category match bonus
    const matchedCats = coach.categories.filter((c) =>
      pref.categories.includes(c)
    );
    score += matchedCats.length * 10;

    // Tier priority bonus
    const tierIdx = pref.preferredTiers.indexOf(coach.tier);
    if (tierIdx === 0) score += 10;
    else if (tierIdx === 1) score += 6;

    // Online availability & rating bonus
    if (coach.isOnlineNow) score += 3;
    score += Math.round((coach.rating - 4.5) * 6);

    const clampedScore = Math.min(99, Math.max(76, score));

    return {
      coach,
      matchScore: clampedScore,
      matchReason:
        matchedCats.length > 0
          ? `${pref.reasonLabel}・${matchedCats[0].split(" ")[0]}`
          : pref.reasonLabel,
    };
  });

  return scored
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}
