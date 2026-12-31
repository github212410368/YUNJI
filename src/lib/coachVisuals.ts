import type { CoachProfile, CourseCategory } from "@/types/yunji";

export function getCategoryCoverImage(category: CourseCategory): string {
  if (category === "瑜珈 Yoga") return "/coaches/yoga.jpg";
  if (category === "普拉提斯 Pilates") return "/coaches/pilates.jpg";
  if (category === "舞蹈 Dance") return "/coaches/dance.jpg";
  if (category === "有氧運動 HIIT" || category === "功能性訓練 FT") {
    return "/coaches/hiit.jpg";
  }
  return "/coaches/fitness.jpg";
}

/**
 * 依據教練層級與主修項目對應高質感封面攝影大圖（全部存放於 /public/coaches/，符合 CSP 'self'）
 */
export function getCoachCoverImage(coach: CoachProfile): {
  src: string;
  alt: string;
  categoryLabel: string;
} {
  if (coach.tier === "REHAB_SPECIALIST") {
    return {
      src: "/coaches/rehab.jpg",
      alt: `${coach.name} 物理治療與動作復健教練`,
      categoryLabel: "物理復健",
    };
  }

  const primary = coach.categories[0] || "健身 Fitness";
  if (primary === "瑜珈 Yoga") {
    return {
      src: "/coaches/yoga.jpg",
      alt: `${coach.name} 瑜珈教練`,
      categoryLabel: "瑜珈 Yoga",
    };
  }
  if (primary === "普拉提斯 Pilates") {
    return {
      src: "/coaches/pilates.jpg",
      alt: `${coach.name} 普拉提斯教練`,
      categoryLabel: "普拉提斯 Pilates",
    };
  }
  if (primary === "舞蹈 Dance") {
    return {
      src: "/coaches/dance.jpg",
      alt: `${coach.name} 舞蹈塑形教練`,
      categoryLabel: "舞蹈 Dance",
    };
  }
  if (primary === "有氧運動 HIIT" || primary === "功能性訓練 FT") {
    return {
      src: "/coaches/hiit.jpg",
      alt: `${coach.name} 有氧與功能性訓練教練`,
      categoryLabel: primary,
    };
  }

  return {
    src: "/coaches/fitness.jpg",
    alt: `${coach.name} 專業健身教練`,
    categoryLabel: "健身 Fitness",
  };
}
