import type { Locale } from "@/lib/i18n/locale";

export const TIME_ZONE_COOKIE = "tz";

const FALLBACK_TIME_ZONE: Record<Locale, string> = {
  ja: "Asia/Tokyo",
  en: "UTC",
};

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(candidates: (string | undefined | null)[], locale: Locale): string {
  return candidates.find((value): value is string => !!value && isTimeZone(value)) ??
    FALLBACK_TIME_ZONE[locale];
}

function partsIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "longOffset",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  // UTC は "GMT+00:00" ではなく "GMT" になる
  const offset = get("timeZoneName").replace("GMT", "") || "+00:00";
  return {
    year: Number(get("year")),
    local: `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`,
    offset,
  };
}

/** 日ごとの区切りは GitHub 側で決まり、ここで渡す時差では変わらない。合わせられるのは年の変わり目だけ */
export function yearRange(timeZone: string, now = new Date()) {
  const current = partsIn(now, timeZone);
  const newYear = partsIn(new Date(Date.UTC(current.year, 0, 1)), timeZone);
  return {
    year: current.year,
    from: `${current.year}-01-01T00:00:00${newYear.offset}`,
    to: `${current.local}${current.offset}`,
  };
}
