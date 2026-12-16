import type { Locale } from "@/lib/i18n/locale";

/** 投稿に付けるハッシュタグ（# は付けない） */
const SHARE_HASHTAG = "CommitmasTree";

/** 作り直した回数（形の番号）の上限。URL に入るので桁数を抑える */
const MAX_SHAPE = 9999;

/** URL の shape の値を形の番号にする。なければ、または読めなければ最初の形（0） */
export function parseShape(value: string | string[] | null | undefined): number {
  if (typeof value !== "string" || !/^\d{1,4}$/.test(value)) return 0;
  return Math.min(Number(value), MAX_SHAPE);
}

/**
 * 木の個性を決めるシード。最初の形はユーザー名だけから決め、
 * 作り直した形は番号を足して、同じ活動データから別の形に育てる
 */
export function treeSeed(login: string, shape: number) {
  return shape === 0 ? login : `${login}#${shape}`;
}

/** ユーザーと形を表すクエリ（?user=…&shape=…）。最初の形では shape を省く */
function treeQuery(login: string, shape: number) {
  const query = new URLSearchParams({ user: login });
  if (shape > 0) query.set("shape", String(shape));
  return query.toString();
}

/** 共有リンクに付ける目印（?from=share）。付いていれば、人のツリーを見に来た人として扱う */
const SHARED_FROM = "share";

export function isSharedVisit(from: string | string[] | undefined) {
  return from === SHARED_FROM;
}

/** 共有リンクのパス。シェアした人と同じ言語で開くように、言語を入れる */
export function sharedTreePath(locale: Locale, login: string, shape: number) {
  return `/${locale}?${treeQuery(login, shape)}&from=${SHARED_FROM}`;
}

/** シェアしたときのカードに出す画像のパス */
export function treeImagePath(locale: Locale, login: string, shape: number) {
  return `/${locale}/og?${treeQuery(login, shape)}`;
}

/** X の投稿画面を、文章とリンクを入れた状態で開く URL */
export function xIntentUrl({ text, url }: { text: string; url: string }) {
  const query = new URLSearchParams({ text, url, hashtags: SHARE_HASHTAG });
  return `https://x.com/intent/post?${query}`;
}
