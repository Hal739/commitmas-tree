"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { TIME_ZONE_COOKIE } from "@/lib/time-zone";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** サーバーは Accept-Language からタイムゾーンを知れないので、cookie で渡す */
export function TimeZoneSync() {
  const router = useRouter();

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!timeZone) return;
    const current = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(`${TIME_ZONE_COOKIE}=`))
      ?.slice(TIME_ZONE_COOKIE.length + 1);
    if (current === timeZone) return;
    document.cookie = `${TIME_ZONE_COOKIE}=${timeZone}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
    router.refresh();
  }, [router]);

  return null;
}
