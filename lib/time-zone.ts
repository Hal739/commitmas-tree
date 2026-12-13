import type { Locale } from "@/lib/i18n/locale";

/** 「今年」をどこの時間で区切るか */
export const LOCALE_TIME_ZONE: Record<Locale, string> = {
  ja: "Asia/Tokyo",
  en: "UTC",
};

/** from から to まで（YYYY-MM-DD、両端を含む）の、year 年の日 */
export type YearRange = { year: number; from: string; to: string };

/** そのタイムゾーンでの、今年の元日から今日まで */
export function currentYearRange(timeZone: string, now = new Date()): YearRange {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const year = get("year");
  return { year: Number(year), from: `${year}-01-01`, to: `${year}-${get("month")}-${get("day")}` };
}
