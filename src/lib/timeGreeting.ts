export type DayPeriod = "MORNING" | "AFTERNOON" | "EVENING" | "LATE_NIGHT";
export type ThemePreference = "auto" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface TimeGreetingContext {
  period: DayPeriod;
  greeting: string; // 早安 | 下午好 | 晚上好 | 夜深了
  periodBadge: string;
  motivationalCopy: string;
  autoTheme: ResolvedTheme;
  hour: number;
}

/**
 * 依使用者本地時間自動判斷時段問候、情境文案與晝夜色調：
 * - 05:00–11:59：早安（日間純白，05:00–05:59 維持深色護眼或 06:00 起切純白）
 * - 12:00–17:59：下午好（日間純白）
 * - 18:00–22:59：晚上好（夜間深色）
 * - 23:00–04:59：夜深了（夜間深色）
 */
export function getTimeGreetingContext(date = new Date()): TimeGreetingContext {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    return {
      period: "MORNING",
      greeting: "早安",
      periodBadge: "晨間喚醒",
      motivationalCopy:
        "準備好一早起來喚醒今天的精神了嗎？先喝杯溫開水，啟動今天的代謝節奏！",
      autoTheme: hour >= 6 ? "light" : "dark",
      hour,
    };
  }

  if (hour >= 12 && hour < 18) {
    return {
      period: "AFTERNOON",
      greeting: "下午好",
      periodBadge: "午後充能",
      motivationalCopy:
        "午後容易想打瞌睡？抽空 20 分鐘動一動瞬間充飽電，順便檢視今日飲食進度吧！",
      autoTheme: "light",
      hour,
    };
  }

  if (hour >= 18 && hour < 23) {
    return {
      period: "EVENING",
      greeting: "晚上好",
      periodBadge: "夜間燃脂",
      motivationalCopy:
        "辛苦忙碌了一整天！晚上流一場痛快的汗，順便把今天的熱量紀錄收尾吧！",
      autoTheme: "dark",
      hour,
    };
  }

  return {
    period: "LATE_NIGHT",
    greeting: "夜深了",
    periodBadge: "深夜修復",
    motivationalCopy:
      "優質睡眠也是增肌減脂的關鍵！做個 5 分鐘伸展放鬆，好好充電迎接明天！",
    autoTheme: "dark",
    hour,
  };
}

export function resolveActiveTheme(
  preference: ThemePreference,
  date = new Date()
): ResolvedTheme {
  if (preference === "light") return "light";
  if (preference === "dark") return "dark";
  return getTimeGreetingContext(date).autoTheme;
}
