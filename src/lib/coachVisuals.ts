import type { CoachProfile } from "@/types/yunji";

/**
 * 依據教練層級與主修項目對應高質感專屬形象照（全部存於 /public/coaches/，符合 CSP 'self'）
 */
export function getCoachCoverImage(coach: CoachProfile): {
  src: string;
  alt: string;
  objectPosition: string;
} {
  if (coach.tier === "REHAB_SPECIALIST") {
    const primary = coach.categories[0] || "";
    if (primary === "瑜珈 Yoga" || primary === "舞蹈 Dance") {
      return {
        src: "/coaches/yoga.jpg",
        alt: `${coach.name} 動作評估與伸展指導`,
        objectPosition: "center 20%",
      };
    }
    if (primary === "功能性訓練 FT" || primary === "健身 Fitness") {
      return {
        src: "/coaches/rehab.jpg",
        alt: `${coach.name} 運動傷害預防與姿勢評估`,
        objectPosition: "center 22%",
      };
    }
    return {
      src: "/coaches/pilates.jpg",
      alt: `${coach.name} 姿勢評估與核心動作優化`,
      objectPosition: "center 20%",
    };
  }

  const primary = coach.categories[0] || "健身 Fitness";
  if (primary === "瑜珈 Yoga") {
    return {
      src: "/coaches/yoga.jpg",
      alt: `${coach.name} 瑜珈教練`,
      objectPosition: "center 22%",
    };
  }
  if (primary === "普拉提斯 Pilates") {
    return {
      src: "/coaches/pilates.jpg",
      alt: `${coach.name} 普拉提斯教練`,
      objectPosition: "center 20%",
    };
  }
  if (primary === "舞蹈 Dance") {
    return {
      src: "/coaches/dance.jpg",
      alt: `${coach.name} 舞蹈塑形教練`,
      objectPosition: "center 18%",
    };
  }
  if (primary === "有氧運動 HIIT" || primary === "功能性訓練 FT") {
    return {
      src: "/coaches/hiit.jpg",
      alt: `${coach.name} 有氧與功能性訓練教練`,
      objectPosition: "center 20%",
    };
  }

  return {
    src: "/coaches/fitness.jpg",
    alt: `${coach.name} 專業健身教練`,
    objectPosition: "center 20%",
  };
}
