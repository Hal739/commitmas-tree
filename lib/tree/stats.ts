/** 木の生成に使う活動の統計 */
export type ActivityStats = {
  /** 1 件以上コントリビューションのあった日数 */
  activeDays: number;
  totalContributions: number;
  /** 活動した日 1 日あたりのコントリビューション数 */
  averagePerActiveDay: number;
  /** 最長の連続活動日数 */
  longestStreak: number;
};

/** 日付順に並んだ日ごとの件数から統計を計算する */
export function computeStats(days: readonly { count: number }[]): ActivityStats {
  const timeline = computeStatsTimeline(days);
  return timeline[timeline.length - 1];
}

/**
 * 1 日ずつ進めたときの統計の移り変わり。
 * timeline[i] は最初の i 日分の統計なので、長さは days.length + 1 になる。
 */
export function computeStatsTimeline(days: readonly { count: number }[]): ActivityStats[] {
  let activeDays = 0;
  let totalContributions = 0;
  let streak = 0;
  let longestStreak = 0;

  const snapshot = (): ActivityStats => ({
    activeDays,
    totalContributions,
    averagePerActiveDay: activeDays > 0 ? totalContributions / activeDays : 0,
    longestStreak,
  });

  const timeline = [snapshot()];
  for (const { count } of days) {
    totalContributions += count;
    if (count > 0) {
      activeDays++;
      streak++;
      longestStreak = Math.max(longestStreak, streak);
    } else {
      streak = 0;
    }
    timeline.push(snapshot());
  }
  return timeline;
}
