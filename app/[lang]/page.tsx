import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import { EmptyStage } from "@/components/snowy-ground";
import { TreeScene } from "@/components/tree-scene";
import { UserForm, UserFormSpacer } from "@/components/user-form";
import { getContributions } from "@/lib/github";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { currentYearRange, LOCALE_TIME_ZONE } from "@/lib/time-zone";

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
  const { user } = await searchParams;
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
      locale={locale}
      login={login}
      days={days}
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
