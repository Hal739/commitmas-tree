/** ドット絵のアイコン（# が塗るドット）。ツリーと同じく角をぼかさずに描く */
const ICONS = {
  /** 左向きの矢印（戻る） */
  back: [
    ".........",
    "...#.....",
    "..#......",
    ".#.......",
    "#########",
    ".#.......",
    "..#......",
    "...#.....",
    ".........",
  ],
  /** くるっと回る矢印（もう一度） */
  replay: [
    "...###.#.",
    "..#...##.",
    ".#...###.",
    ".#.......",
    ".#.....#.",
    ".#.....#.",
    "..#...#..",
    "...###...",
    ".........",
  ],
  /** 下向きの矢印とトレイ（保存） */
  download: [
    "....#....",
    "....#....",
    "....#....",
    "..#.#.#..",
    "...###...",
    "....#....",
    "#.......#",
    "#.......#",
    "#########",
  ],
  /** トレイから上に出ていく矢印（シェア） */
  share: [
    "....#....",
    "...###...",
    "..#.#.#..",
    "....#....",
    "#...#...#",
    "#.......#",
    "#.......#",
    "#.......#",
    "#########",
  ],
  /** はてな（ヘルプ） */
  help: [
    "..#####..",
    ".##...##.",
    ".##...##.",
    "......##.",
    "....##...",
    "...##....",
    "...##....",
    ".........",
    "...##....",
  ],
  /** 経線と赤道の入った地球（言語） */
  language: [
    "..#####..",
    ".#..#..#.",
    "#..#.#..#",
    "#..#.#..#",
    "#########",
    "#..#.#..#",
    "#..#.#..#",
    ".#..#..#.",
    "..#####..",
  ],
} as const;

export type PixelIconName = keyof typeof ICONS;

/** アイコンだけのボタン。9 ドットのアイコンを 2 倍の 18px で描き、ドットの大きさをそろえる */
export const ICON_BUTTON_CLASS =
  "flex size-9 items-center justify-center rounded-md border border-snow-dark bg-night-accent/80 hover:border-snow-particle/60 hover:bg-night-accent";
export const ICON_CLASS = "size-[18px]";

/** 右下のボタンから開くパネル。ボタンのすぐ上に出す */
export const CORNER_PANEL_CLASS =
  "fixed inset-auto right-4 bottom-15 m-0 rounded-md border-2 border-snow-dark bg-night-accent text-sm text-snow shadow-lg shadow-night/60";

export function PixelIcon({ name, className }: { name: PixelIconName; className?: string }) {
  const rows = ICONS[name];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      className={className}
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null,
        ),
      )}
    </svg>
  );
}
