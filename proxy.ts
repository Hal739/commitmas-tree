import { NextResponse, type NextRequest } from "next/server";
import { negotiateLocale } from "@/lib/i18n/locale";

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = `/${negotiateLocale(request.headers.get("accept-language"))}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: "/",
};
