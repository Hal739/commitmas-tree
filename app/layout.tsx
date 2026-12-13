import type { Metadata } from "next";
import { DotGothic16 } from "next/font/google";
import { SkyVisitors } from "@/components/sky-visitors";
import "./globals.css";

/** ドット絵のツリーに合わせたドットフォント（太さは 400 のみ） */
const dotGothic = DotGothic16({
  weight: "400",
  variable: "--font-dotgothic",
  // 日本語の文字は必要な範囲だけ読み込まれるので、先読みはラテン文字だけにする
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Commitmas Tree",
  description: "今年の GitHub での活動が、ドット絵のクリスマスツリーになります。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${dotGothic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SkyVisitors />
        {children}
      </body>
    </html>
  );
}
