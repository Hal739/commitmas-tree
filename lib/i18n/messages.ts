import type { ContributionsError } from "@/lib/github";
import type { Locale } from "@/lib/i18n/locale";

export type Messages = {
  intlLocale: string;
  description: string;
  intro: { parts: [string, string]; joiner: string };
  loading: string;
  notFound: { title: string; back: string };
  changeLanguage: string;
  /** 共有リンクから人のツリーを見に来た人への、自分のツリーを作る入り口 */
  seeYourOwn: string;
  help: {
    button: string;
    growthTitle: string;
    /** [木のどこが, 活動の何で決まるか] */
    growth: [string, string][];
    growthNote: string;
    privacyTitle: string;
    privacy: string[];
    disclaimer: string;
  };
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
    share: string;
    hint: string;
    canvasLabel: (login: string) => string;
  };
  share: {
    /** X に投稿する文章（リンクとハッシュタグは後ろに付く） */
    text: (year: number) => string;
    /** カードの画像の代替テキスト */
    imageAlt: (name: string, year: number) => string;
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
  notFound: {
    title: "ページが見つかりません",
    back: "ホーム画面に戻る",
  },
  changeLanguage: "言語を切り替える",
  seeYourOwn: "自分のツリーを見る",
  help: {
    button: "木の育ち方とデータの扱い",
    growthTitle: "木の育ち方",
    growth: [
      ["背の高さ", "活動した日数"],
      ["葉の茂り方", "コントリビューションの数"],
      ["葉の明るさ", "1 日あたりの活動量"],
      ["飾りの多さ", "最長の連続日数"],
    ],
    growthNote:
      "非公開リポジトリでの活動は、GitHub のプロフィールで非公開の活動を表示する設定（Private contributions）にしているときだけ数えられます。",
    privacyTitle: "データの扱い",
    privacy: [
      "入力したユーザー名は、GitHub で公開されている活動を取得するためだけに使います。",
      "取得した結果は、表示を速くするためにサーバーに最長 1 日保存します。",
      "ユーザー名は URL に入るため、ホスティング先のアクセスログに残ることがあります。",
      "cookie は選んだ言語を覚えるためだけに使います。アクセス解析や広告は使っていません。",
    ],
    disclaimer:
      "このサイトは個人開発の非公式なもので、GitHub との提携関係はなく、GitHub が承認したものでもありません。",
  },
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
    share: "X でシェア",
    hint: "木の下のプレゼントを押すと、開けて中身を見られます",
    canvasLabel: (login) => `${login} さんのクリスマスツリー`,
  },
  share: {
    text: (year) => `${year}年の GitHub での活動が、クリスマスツリーになりました🎄`,
    imageAlt: (name, year) => `${name} さんの${year}年のクリスマスツリー`,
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
  notFound: {
    title: "Page not found",
    back: "Back to home",
  },
  changeLanguage: "Change language",
  seeYourOwn: "See your own tree",
  help: {
    button: "How trees grow & your data",
    growthTitle: "How the tree grows",
    growth: [
      ["Height", "Days with activity"],
      ["Fullness", "Total contributions"],
      ["Brightness", "Activity per active day"],
      ["Decorations", "Longest streak"],
    ],
    growthNote:
      "Activity in private repositories only counts if \"Private contributions\" is turned on in your GitHub profile settings.",
    privacyTitle: "Your data",
    privacy: [
      "The username you enter is only used to fetch public activity from GitHub.",
      "Results are kept on the server for up to a day to load faster.",
      "The username is part of the URL, so it may appear in the hosting provider's access logs.",
      "The only cookie remembers your language. There's no analytics or advertising.",
    ],
    disclaimer: "This is an independent project and is not affiliated with or endorsed by GitHub.",
  },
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
    share: "Share on X",
    hint: "Tap the presents under the tree to open them",
    canvasLabel: (login) => `${login}'s Christmas tree`,
  },
  share: {
    text: (year) => `My ${year} GitHub activity grew into a Christmas tree 🎄`,
    imageAlt: (name, year) => `${name}'s ${year} Christmas tree`,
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
