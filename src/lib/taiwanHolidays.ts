import type { CarbCycleMode, WeeklyCarbSchedule } from "@/types/yunji";

export type DayKey = "週一" | "週二" | "週三" | "週四" | "週五" | "週六" | "週日";

export const WEEK_DAY_KEYS: DayKey[] = [
  "週一",
  "週二",
  "週三",
  "週四",
  "週五",
  "週六",
  "週日",
];

export interface HolidayInfo {
  name: string;
  shortLabel: string;
  isFeastDay?: boolean;
  fitnessTip: string;
}

export interface CalendarDaySlot {
  dayKey: DayKey;
  dateIso: string; // YYYY-MM-DD
  monthDayLabel: string; // e.g. "1/1"
  fullDateLabel: string; // e.g. "2027/01/01 (週五)"
  isToday: boolean;
  holiday: HolidayInfo | null;
}

// 固定公曆節日（MM-DD）
const FIXED_HOLIDAYS: Record<string, HolidayInfo> = {
  "01-01": {
    name: "元旦",
    shortLabel: "元旦",
    isFeastDay: true,
    fitnessTip: "新年第一天！安排一場輕快啟動訓練，開啟年度體態目標。",
  },
  "02-14": {
    name: "西洋情人節",
    shortLabel: "情人節",
    isFeastDay: true,
    fitnessTip: "約會大餐日！可將今天排為高碳日，開心享用也維持訓練節奏。",
  },
  "02-28": {
    name: "和平紀念日",
    shortLabel: "228",
    fitnessTip: "連假好時光，適合安排戶外慢跑、健行或與教練上一堂 OMO 課。",
  },
  "03-14": {
    name: "白色情人節",
    shortLabel: "白情",
    isFeastDay: true,
    fitnessTip: "聚餐前先補足蛋白質與蔬菜，飯後散步 20 分鐘更無負擔。",
  },
  "04-04": {
    name: "兒童節",
    shortLabel: "兒童節",
    fitnessTip: "連假適合全家一起到公園快走或做輕鬆伸展。",
  },
  "04-05": {
    name: "清明節",
    shortLabel: "清明節",
    isFeastDay: true,
    fitnessTip: "潤餅捲餡料多元，可用 AI 拍照快速估算熱量與蛋白質。",
  },
  "05-01": {
    name: "勞動節",
    shortLabel: "勞動節",
    fitnessTip: "辛苦了！趁放假好好睡滿 8 小時，安排一場高品質肌力訓練。",
  },
  "08-08": {
    name: "父親節",
    shortLabel: "父親節",
    isFeastDay: true,
    fitnessTip: "家族聚餐日建議排成高碳日，餐前多喝水、優先攝取優質蛋白。",
  },
  "10-10": {
    name: "國慶日",
    shortLabel: "國慶",
    fitnessTip: "國慶假期適合安排戶外跑步或參加台灣公開路跑賽事！",
  },
  "10-31": {
    name: "萬聖節",
    shortLabel: "萬聖節",
    isFeastDay: true,
    fitnessTip: "派對點心熱量較高，白天可先安排高消耗 HIIT 預留熱量扣打。",
  },
  "12-21": {
    name: "冬至",
    shortLabel: "冬至",
    isFeastDay: true,
    fitnessTip: "湯圓屬精緻碳水，建議搭配高碳日食用並控制份量在 2–4 顆。",
  },
  "12-24": {
    name: "平安夜",
    shortLabel: "平安夜",
    isFeastDay: true,
    fitnessTip: "聖誕大餐前夕，可將平安夜或聖誕節設為本週高碳日！",
  },
  "12-25": {
    name: "聖誕節",
    shortLabel: "聖誕節",
    isFeastDay: true,
    fitnessTip: "聖誕快樂！聚餐日建議排為高碳日，搭配練腿或大肌群更有效利用碳水。",
  },
  "12-31": {
    name: "跨年夜",
    shortLabel: "跨年",
    isFeastDay: true,
    fitnessTip: "跨年熬夜與聚餐多，記得多補水並用 AI 拍照輕鬆紀錄熱量。",
  },
};

// 農曆與浮動節日（2026–2028 真實日期對照）
const DATED_HOLIDAYS: Record<string, HolidayInfo> = {
  // 2026
  "2026-02-16": { name: "農曆除夕", shortLabel: "除夕", isFeastDay: true, fitnessTip: "圍爐年菜豐富，建議設為高碳日並多夾清蒸魚與蔬菜！" },
  "2026-02-17": { name: "農曆春節", shortLabel: "春節", isFeastDay: true, fitnessTip: "新年快樂！走春散步達 8,000 步輕鬆平衡年節大餐。" },
  "2026-03-03": { name: "元宵節", shortLabel: "元宵", isFeastDay: true, fitnessTip: "吃元宵賞燈，飯後散步 30 分鐘助消化。" },
  "2026-05-10": { name: "母親節", shortLabel: "母親節", isFeastDay: true, fitnessTip: "母親節聚餐開心享用，隔天切回低碳日即可輕鬆平衡！" },
  "2026-06-19": { name: "端午節", shortLabel: "端午節", isFeastDay: true, fitnessTip: "一顆肉粽約 500–650 kcal，建議排為高碳日並搭配青菜與蛋白質。" },
  "2026-08-19": { name: "七夕情人節", shortLabel: "七夕", isFeastDay: true, fitnessTip: "浪漫約會大餐日，白天先安排一場高燃脂訓練更安心！" },
  "2026-09-25": { name: "中秋節", shortLabel: "中秋節", isFeastDay: true, fitnessTip: "烤肉優先挑雞胸、海鮮、瘦肉片，月餅切半分享更無負擔。" },
  "2026-11-26": { name: "感恩節", shortLabel: "感恩節", isFeastDay: true, fitnessTip: "火雞胸是極佳低脂高蛋白，大餐日也能吃得很精準！" },

  // 2027
  "2027-02-05": { name: "農曆除夕", shortLabel: "除夕", isFeastDay: true, fitnessTip: "圍爐年菜豐富，建議將今天排為高碳日，先吃蔬菜與蛋白質！" },
  "2027-02-06": { name: "農曆春節", shortLabel: "春節", isFeastDay: true, fitnessTip: "新年快樂！走春多走路累積步數，輕鬆度過年假。" },
  "2027-02-07": { name: "大年初二", shortLabel: "初二", isFeastDay: true, fitnessTip: "回娘家聚餐多，記得補充水分並用 AI 拍照掌握熱量。" },
  "2027-02-20": { name: "元宵節", shortLabel: "元宵", isFeastDay: true, fitnessTip: "品嚐元宵搭配高碳日，賞燈散步兼顧日常步數！" },
  "2027-05-09": { name: "母親節", shortLabel: "母親節", isFeastDay: true, fitnessTip: "母親節聚餐日建議設為高碳日，開心慶祝無罪惡感。" },
  "2027-06-09": { name: "端午節", shortLabel: "端午節", isFeastDay: true, fitnessTip: "粽子屬於高碳高油餐點，建議搭配高碳日並多補蔬菜。" },
  "2027-08-08": { name: "父親節・七夕", shortLabel: "父/七夕", isFeastDay: true, fitnessTip: "雙節慶聚餐日！先補水與蛋白質，開心享受節日美食。" },
  "2027-09-15": { name: "中秋節", shortLabel: "中秋節", isFeastDay: true, fitnessTip: "烤肉以海鮮瘦肉為主、月餅與親友分食，隔天切低碳日平衡。" },
  "2027-11-25": { name: "感恩節", shortLabel: "感恩節", isFeastDay: true, fitnessTip: "聚餐大吃日可安排大肌群重訓，把多餘碳水轉為肌糖原！" },

  // 2028
  "2028-01-25": { name: "農曆除夕", shortLabel: "除夕", isFeastDay: true, fitnessTip: "圍爐聚餐日，建議排成高碳日輕鬆享受年菜。" },
  "2028-01-26": { name: "農曆春節", shortLabel: "春節", isFeastDay: true, fitnessTip: "新年快樂！走春散步維持每日活動量。" },
  "2028-05-14": { name: "母親節", shortLabel: "母親節", isFeastDay: true, fitnessTip: "母親節聚餐日，開心慶祝、隔日回歸低碳節奏。" },
  "2028-05-28": { name: "端午節", shortLabel: "端午節", isFeastDay: true, fitnessTip: "享用肉粽建議搭配高碳日與足量青菜。" },
  "2028-10-03": { name: "中秋節", shortLabel: "中秋節", isFeastDay: true, fitnessTip: "烤肉優先挑優質蛋白質，輕鬆控制熱量。" },
};

export function toDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getDayKeyFromDate(d: Date): DayKey {
  const jsDay = d.getDay(); // 0=Sun, 1=Mon...
  if (jsDay === 0) return "週日";
  return WEEK_DAY_KEYS[jsDay - 1];
}

export function getHolidayForDate(d: Date): HolidayInfo | null {
  const iso = toDateIso(d);
  if (DATED_HOLIDAYS[iso]) return DATED_HOLIDAYS[iso];
  const mmdd = iso.slice(5);
  return FIXED_HOLIDAYS[mmdd] || null;
}

/**
 * 取得以週一為起點的 7 天日曆陣列（支援 weekOffset：0=本週、-1=上週、+1=下週）
 */
export function getWeekCalendarSlots(
  weekOffset = 0,
  referenceDate: Date = new Date()
): CalendarDaySlot[] {
  const todayIso = toDateIso(referenceDate);
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const jsDay = base.getDay(); // 0 Sun..6 Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday + weekOffset * 7);

  return WEEK_DAY_KEYS.map((dayKey, idx) => {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + idx);
    const dateIso = toDateIso(cur);
    const m = cur.getMonth() + 1;
    const day = cur.getDate();
    return {
      dayKey,
      dateIso,
      monthDayLabel: `${m}/${day}`,
      fullDateLabel: `${cur.getFullYear()}/${String(m).padStart(2, "0")}/${String(day).padStart(2, "0")} (${dayKey})`,
      isToday: dateIso === todayIso,
      holiday: getHolidayForDate(cur),
    };
  });
}

/**
 * 根據「每週高碳天數」與「每週低碳天數」，自動平均分配一週 7 天的碳循環排程
 * （高碳日優先分散在練腿／練背／週末，低碳日均勻交錯，剩餘天數為中碳日）
 */
export function buildWeeklyCarbSchedule(
  highDays: number,
  lowDays: number
): WeeklyCarbSchedule {
  const safeHigh = Math.max(0, Math.min(7, Math.round(highDays)));
  const safeLow = Math.max(0, Math.min(7 - safeHigh, Math.round(lowDays)));

  const result: WeeklyCarbSchedule = {
    週一: "中碳日",
    週二: "中碳日",
    週三: "中碳日",
    週四: "中碳日",
    週五: "中碳日",
    週六: "中碳日",
    週日: "中碳日",
  };

  // 高碳日優先順序：週三、週六、週一、週五、週二、週四、週日（平均分散訓練高峰）
  const highPriority: DayKey[] = [
    "週三",
    "週六",
    "週一",
    "週五",
    "週二",
    "週四",
    "週日",
  ];
  // 低碳日優先順序：週日、週四、週二、週五、週一、週六、週三（錯開高碳日）
  const lowPriority: DayKey[] = [
    "週日",
    "週四",
    "週二",
    "週五",
    "週一",
    "週六",
    "週三",
  ];

  const assignedHigh = new Set<DayKey>();
  for (let i = 0; i < safeHigh; i++) {
    const dk = highPriority[i];
    result[dk] = "高碳日";
    assignedHigh.add(dk);
  }

  let lowCount = 0;
  for (const dk of lowPriority) {
    if (lowCount >= safeLow) break;
    if (!assignedHigh.has(dk)) {
      result[dk] = "低碳日";
      lowCount++;
    }
  }

  return result;
}

export function getCarbModeTargets(mode: CarbCycleMode): {
  caloriesGoal: number;
  carbsLabel: string;
  shortLabel: string;
  desc: string;
} {
  if (mode === "高碳日") {
    return {
      caloriesGoal: 2150,
      carbsLabel: "約 240g 碳水",
      shortLabel: "高碳",
      desc: "適合大肌群重訓、高強度課表或節日聚餐日",
    };
  }
  if (mode === "低碳日") {
    return {
      caloriesGoal: 1550,
      carbsLabel: "約 90g 碳水",
      shortLabel: "低碳",
      desc: "適合休息恢復日或低強度有氧，加速脂肪燃燒",
    };
  }
  return {
    caloriesGoal: 1850,
    carbsLabel: "約 175g 碳水",
    shortLabel: "中碳",
    desc: "常規肌力與日常訓練平衡配比",
  };
}

export function countWeeklyCarbModes(plan: WeeklyCarbSchedule): {
  high: number;
  medium: number;
  low: number;
} {
  let high = 0;
  let medium = 0;
  let low = 0;
  for (const dk of WEEK_DAY_KEYS) {
    if (plan[dk] === "高碳日") high++;
    else if (plan[dk] === "低碳日") low++;
    else medium++;
  }
  return { high, medium, low };
}
