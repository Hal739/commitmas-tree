import "server-only";
import { cacheLife } from "next/cache";
import type { YearRange } from "@/lib/time-zone";

export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

export type ContributionDay = {
  date: string; // YYYY-MM-DD
  count: number;
  level: ContributionLevel;
};

export type Contributions = {
  year: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  total: number;
  /** 日曜始まりの週ごとの配列（GitHub の草と同じ並び） */
  weeks: ContributionDay[][];
};

export type ContributionsError =
  | "INVALID_USERNAME"
  | "NOT_FOUND"
  | "MISSING_TOKEN"
  | "BAD_TOKEN"
  | "RATE_LIMITED"
  | "UNKNOWN";

export type ContributionsResult =
  | { ok: true; data: Contributions }
  | { ok: false; error: ContributionsError };

// GitHub のユーザー名: 英数字とハイフン、39 文字まで、先頭・末尾・連続ハイフン不可
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** GitHub の応答を待つ上限（ms）。これを過ぎたら諦めてエラーにする */
const REQUEST_TIMEOUT_MS = 8000;

const QUERY = `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      avatarUrl
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

type GraphQLResponse = {
  data?: {
    user: {
      login: string;
      name: string | null;
      avatarUrl: string;
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: {
            contributionDays: {
              date: string;
              contributionCount: number;
              contributionLevel: ContributionLevel;
            }[];
          }[];
        };
      };
    } | null;
  };
  errors?: { type?: string; message: string }[];
};

/**
 * ユーザー名から range の期間のコントリビューションを取得する。
 * トークンはサーバー側の環境変数 GITHUB_TOKEN から読むので、利用者はユーザー名を入れるだけでよい。
 */
export async function getContributions(
  username: string,
  range: YearRange,
): Promise<ContributionsResult> {
  const login = username.trim();
  if (!USERNAME_PATTERN.test(login)) {
    return { ok: false, error: "INVALID_USERNAME" };
  }
  // GitHub のユーザー名は大文字小文字を区別しないので、キャッシュキーをそろえる
  return fetchContributions(login.toLowerCase(), range);
}

async function fetchContributions(login: string, range: YearRange): Promise<ContributionsResult> {
  "use cache";

  const result = await requestContributions(login, range);
  // 成功結果は長めに、失敗（レート制限など一時的なもの）は短くキャッシュする。
  // 成功時の保存期間（最長 1 日）はヘルプのデータの扱いにも書いているので、変えたら文言も直す
  if (result.ok) {
    cacheLife("hours");
  } else {
    cacheLife("seconds");
  }
  return result;
}

async function requestContributions(
  login: string,
  { year, from, to }: YearRange,
): Promise<ContributionsResult> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error(
      "GITHUB_TOKEN が設定されていません。開発中は .env.local、公開先では環境変数に設定してください。",
    );
    return { ok: false, error: "MISSING_TOKEN" };
  }

  let res: Response;
  try {
    res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "commitmas-tree",
      },
      body: JSON.stringify({
        query: QUERY,
        // GitHub は時刻と時差を見ず、日付の部分だけで範囲を決める
        variables: { login, from: `${from}T00:00:00Z`, to: `${to}T00:00:00Z` },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (e) {
    // 時間切れ（TimeoutError）やネットワークの失敗
    console.error("GitHub API request failed", e);
    return { ok: false, error: "UNKNOWN" };
  }

  if (res.status === 401) {
    console.error("GITHUB_TOKEN が無効です（期限切れや取り消しの可能性）。トークンを作り直してください。");
    return { ok: false, error: "BAD_TOKEN" };
  }
  if (res.status === 403 || res.status === 429) {
    return { ok: false, error: "RATE_LIMITED" };
  }
  if (!res.ok) {
    console.error("GitHub API error", res.status, await res.text());
    return { ok: false, error: "UNKNOWN" };
  }

  const json = (await res.json()) as GraphQLResponse;
  const types = new Set(json.errors?.map((e) => e.type));
  if (types.has("RATE_LIMITED")) return { ok: false, error: "RATE_LIMITED" };

  const user = json.data?.user;
  if (!user) {
    if (types.size === 0 || types.has("NOT_FOUND")) {
      return { ok: false, error: "NOT_FOUND" };
    }
    console.error("GitHub GraphQL errors", json.errors);
    return { ok: false, error: "UNKNOWN" };
  }

  const calendar = user.contributionsCollection.contributionCalendar;
  return {
    ok: true,
    data: {
      year,
      login: user.login,
      name: user.name,
      avatarUrl: user.avatarUrl,
      total: calendar.totalContributions,
      weeks: calendar.weeks
        .map((week) =>
          week.contributionDays
            // 今年の日だけを残す（週の区切りで前の年の日が混ざらないように）
            .filter((day) => day.date.startsWith(`${year}-`))
            .map((day) => ({
              date: day.date,
              count: day.contributionCount,
              level: day.contributionLevel,
            })),
        )
        .filter((week) => week.length > 0),
    },
  };
}
