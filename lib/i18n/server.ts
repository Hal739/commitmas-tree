import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n/locale";
import { MESSAGES, type Messages } from "@/lib/i18n/messages";

export async function getLocale(): Promise<Locale> {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  return locale;
}

export async function getMessages(): Promise<Messages> {
  return MESSAGES[await getLocale()];
}
