import type { Metadata } from "next";
import { DotGothic16 } from "next/font/google";
import { HelpPanel } from "@/components/help-panel";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SkyVisitors } from "@/components/sky-visitors";
import { LOCALES } from "@/lib/i18n/locale";
import { getLocale, getMessages } from "@/lib/i18n/server";
import "../globals.css";

/** ドット絵のツリーに合わせたドットフォント（太さは 400 のみ） */
const dotGothic = DotGothic16({
  weight: "400",
  variable: "--font-dotgothic",
  // 日本語の文字は必要な範囲だけ読み込まれるので、先読みはラテン文字だけにする
  subsets: ["latin"],
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const messages = await getMessages();
  return {
    // シェアしたときのカードの画像は絶対 URL が要る。Vercel では未設定でも公開先の URL が使われる
    metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
    title: "Commitmas Tree",
    description: messages.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      className={`${dotGothic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SkyVisitors />
        {children}
        <div className="fixed right-4 bottom-4 z-20 flex gap-2">
          <HelpPanel messages={messages.help} />
          <LanguageSwitcher locale={locale} />
        </div>
      </body>
    </html>
  );
}
