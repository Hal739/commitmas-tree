import { Suspense, type ReactNode } from "react";
import { EmptyStage } from "@/components/snowy-ground";
import { TreeScene } from "@/components/tree-scene";
import { UserForm } from "@/components/user-form";
import { getContributions, type ContributionsError } from "@/lib/github";

/** 利用者に見せるエラー文。トークンの設定ミスなど、開発者向けの詳細はサーバーのログに出す */
const ERROR_MESSAGES: Record<ContributionsError, string> = {
  INVALID_USERNAME: "ユーザー名の形式が正しくありません。",
  NOT_FOUND: "そのユーザーは見つかりませんでした。",
  MISSING_TOKEN: "いまツリーを表示できません。時間をおいて試してください。",
  BAD_TOKEN: "いまツリーを表示できません。時間をおいて試してください。",
  RATE_LIMITED: "アクセスが集中しています。しばらくしてから試してください。",
  UNKNOWN: "取得に失敗しました。しばらくしてから試してください。",
};

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="flex min-h-dvh flex-col">
      <Suspense
        fallback={
          <EmptyStage>
            <Notice>読み込み中…</Notice>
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
  searchParams: PageProps<"/">["searchParams"];
}) {
  const { user } = await searchParams;
  if (typeof user !== "string" || user.trim() === "") {
    return (
      <EmptyStage>
        <Notice>
          {/* 狭い画面では「、」のあとで折り返す */}
          <span className="inline-block">今年の GitHub での活動が、</span>
          <span className="inline-block">クリスマスツリーになります</span>
        </Notice>
        <UserForm />
      </EmptyStage>
    );
  }

  const result = await getContributions(user);
  if (!result.ok) {
    return (
      <EmptyStage>
        <Notice alert>{ERROR_MESSAGES[result.error]}</Notice>
        <UserForm defaultValue={user} />
      </EmptyStage>
    );
  }

  const { year, login, name, weeks } = result.data;
  const days = weeks.flat().map(({ date, count }) => ({ date, count }));

  return (
    <TreeScene
      login={login}
      days={days}
      heading={
        <>
          <span className="text-gold">{name ?? login}</span> の{year}年のツリー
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
