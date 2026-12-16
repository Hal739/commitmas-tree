import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import { EmptyStage } from "@/components/snowy-ground";
import { TreeScene } from "@/components/tree-scene";
import { UserForm, UserFormSpacer } from "@/components/user-form";
import { getContributions } from "@/lib/github";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { isSharedVisit, parseShape, treeImagePath } from "@/lib/share";
import { currentYearRange, LOCALE_TIME_ZONE } from "@/lib/time-zone";

/** シェアしたときのカードの画像の大きさ（og/route.tsx と合わせる） */
const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** ツリーのページでは、シェアしたときにその人のツリーの画像をカードに出す */
export async function generateMetadata({
  searchParams,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { user, shape } = await searchParams;
  if (typeof user !== "string" || user.trim() === "") return {};

  const locale = await getLocale();
  const messages = await getMessages();
  // 取得結果はキャッシュされるので、ページの本体と同じ取得を重ねても GitHub には 1 回しか問い合わせない
  await io();
  const result = await getContributions(user, currentYearRange(LOCALE_TIME_ZONE[locale]));
  if (!result.ok) return {};

  const { year, login, name } = result.data;
  const title = `${name ?? login}${messages.tree.headingAfterName(year)} | Commitmas Tree`;
  return {
    title,
    openGraph: {
      title,
      description: messages.description,
      images: [
        {
          url: treeImagePath(locale, login, parseShape(shape)),
          ...SHARE_IMAGE_SIZE,
          alt: messages.share.imageAlt(name ?? login, year),
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function Home({ searchParams }: PageProps<"/[lang]">) {
  const messages = await getMessages();
  return (
    <main className="flex min-h-dvh flex-col">
      <Suspense
        fallback={
          <EmptyStage>
            <Notice>{messages.loading}</Notice>
            <UserFormSpacer />
          </EmptyStage>
        }
      >
        <Result searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Result({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]">["searchParams"];
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  const { user, shape, from } = await searchParams;
  if (typeof user !== "string" || user.trim() === "") {
    const { parts, joiner } = messages.intro;
    return (
      <EmptyStage>
        <Notice>
          {/* 狭い画面では区切りで折り返す */}
          <span className="inline-block">{parts[0]}</span>
          {joiner}
          <span className="inline-block">{parts[1]}</span>
        </Notice>
        <UserForm locale={locale} />
      </EmptyStage>
    );
  }

  // 今日の日付は、前もって組み立てるときではなくリクエストのたびに読む
  await io();
  const result = await getContributions(user, currentYearRange(LOCALE_TIME_ZONE[locale]));
  if (!result.ok) {
    return (
      <EmptyStage>
        <Notice alert>{messages.errors[result.error]}</Notice>
        <UserForm locale={locale} defaultValue={user} />
      </EmptyStage>
    );
  }

  const { year, login, name, weeks } = result.data;
  const days = weeks.flat().map(({ date, count }) => ({ date, count }));

  return (
    <TreeScene
      // ツリーの画面から別の人のツリーへ移ったときも、最初から育て直す
      key={`${login}#${parseShape(shape)}`}
      locale={locale}
      login={login}
      year={year}
      days={days}
      initialShape={parseShape(shape)}
      shared={isSharedVisit(from)}
      heading={
        <>
          <span className="text-gold">{name ?? login}</span>
          {messages.tree.headingAfterName(year)}
        </>
      }
    />
  );
}

function Notice({ children, alert = false }: { children: ReactNode; alert?: boolean }) {
  return (
    <p
      role={alert ? "alert" : undefined}
      className={`text-center ${alert ? "text-ornament-red" : "text-snow-particle/80"}`}
    >
      {children}
    </p>
  );
}
