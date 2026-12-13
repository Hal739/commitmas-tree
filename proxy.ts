import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, LOCALES, negotiateLocale } from "@/lib/i18n/locale";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LOCALES.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) {
    return;
  }
  const url = request.nextUrl.clone();
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale =
    chosen && isLocale(chosen) ? chosen : negotiateLocale(request.headers.get("accept-language"));
  url.pathname = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Next.js の内部のパスと、拡張子のあるファイル（アイコンや public の画像）は除く
  matcher: ["/((?!_next|__next|.*\\.).*)"],
};
