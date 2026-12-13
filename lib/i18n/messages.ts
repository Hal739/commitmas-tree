import type { ContributionsError } from "@/lib/github";
import type { Locale } from "@/lib/i18n/locale";

export type Messages = {
  intlLocale: string;
  description: string;
  intro: { parts: [string, string]; joiner: string };
  loading: string;
  changeLanguage: string;
  /** トークンの設定ミスなど、開発者向けの詳細はサーバーのログに出す */
  errors: Record<ContributionsError, string>;
  form: {
    label: string;
    placeholder: string;
    submit: string;
    empty: string;
  };
  tree: {
    headingAfterName: (year: number) => string;
    back: string;
    replay: string;
    save: string;
    hint: string;
    canvasLabel: (login: string) => string;
  };
  presents: {
    contributions: string;
    activeDays: string;
    bestMonth: string;
    longestStreak: string;
    contributionCount: (formatted: string, count: number) => string;
    dayCount: (formatted: string, count: number) => string;
    none: string;
    toggle: (number: number, title: string, open: boolean) => string;
  };
};

const ja: Messages = {
  intlLocale: "ja-JP",
  description: "今年の GitHub での活動が、ドット絵のクリスマスツリーになります。",
  intro: { parts: ["今年の GitHub での活動が、", "クリスマスツリーになります"], joiner: "" },
  loading: "読み込み中…",
  changeLanguage: "言語を切り替える",
  errors: {
    INVALID_USERNAME: "ユーザー名の形式が正しくありません。",
    NOT_FOUND: "そのユーザーは見つかりませんでした。",
    MISSING_TOKEN: "いまツリーを表示できません。時間をおいて試してください。",
    BAD_TOKEN: "いまツリーを表示できません。時間をおいて試してください。",
    RATE_LIMITED: "アクセスが集中しています。しばらくしてから試してください。",
    UNKNOWN: "取得に失敗しました。しばらくしてから試してください。",
  },
  form: {
    label: "GitHub ユーザー名",
    placeholder: "GitHub ユーザー名",
    submit: "ツリーにする",
    empty: "ユーザー名を入れてください",
  },
  tree: {
    headingAfterName: (year) => ` の${year}年のツリー`,
    back: "戻る",
    replay: "別の形で作り直す",
    save: "PNG で保存",
    hint: "木の下のプレゼントを押すと、開けて中身を見られます",
    canvasLabel: (login) => `${login} さんのクリスマスツリー`,
  },
  presents: {
    contributions: "コントリビューション",
    activeDays: "活動した日",
    bestMonth: "最も活動した月",
    longestStreak: "最長連続",
    contributionCount: (formatted) => `${formatted} 件`,
    dayCount: (formatted) => `${formatted} 日`,
    none: "なし",
    toggle: (number, title, open) => `プレゼント ${number}「${title}」を${open ? "閉じる" : "開ける"}`,
  },
};

const en: Messages = {
  intlLocale: "en-US",
  description: "Your GitHub activity this year, grown into a pixel-art Christmas tree.",
  intro: { parts: ["Turn this year's GitHub activity", "into a Christmas tree"], joiner: " " },
  loading: "Loading…",
  changeLanguage: "Change language",
  errors: {
    INVALID_USERNAME: "That doesn't look like a GitHub username.",
    NOT_FOUND: "We couldn't find that user.",
    MISSING_TOKEN: "The tree can't be shown right now. Please try again later.",
    BAD_TOKEN: "The tree can't be shown right now. Please try again later.",
    RATE_LIMITED: "Lots of people are here right now. Please try again in a little while.",
    UNKNOWN: "Something went wrong. Please try again in a little while.",
  },
  form: {
    label: "GitHub username",
    placeholder: "GitHub username",
    submit: "Grow my tree",
    empty: "Please enter a username",
  },
  tree: {
    headingAfterName: (year) => `'s ${year} tree`,
    back: "Back",
    replay: "Regrow in a new shape",
    save: "Save as PNG",
    hint: "Tap the presents under the tree to open them",
    canvasLabel: (login) => `${login}'s Christmas tree`,
  },
  presents: {
    contributions: "Contributions",
    activeDays: "Active days",
    bestMonth: "Best month",
    longestStreak: "Longest streak",
    contributionCount: (formatted) => formatted,
    dayCount: (formatted, count) => `${formatted} ${count === 1 ? "day" : "days"}`,
    none: "None",
    toggle: (number, title, open) => `${open ? "Close" : "Open"} present ${number}: ${title}`,
  },
};

export const MESSAGES: Record<Locale, Messages> = { ja, en };
