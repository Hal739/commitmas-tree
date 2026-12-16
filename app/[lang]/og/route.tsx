import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getContributions } from "@/lib/github";
import { isLocale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";
import { parseShape, treeSeed } from "@/lib/share";
import { currentYearRange, LOCALE_TIME_ZONE } from "@/lib/time-zone";
import { generateTree, TRANSPARENT, TREE_SIZE, type TreePixels } from "@/lib/tree/generate";
import { PALETTE } from "@/lib/tree/palette";
import { computeStats } from "@/lib/tree/stats";

/** カードの大きさ（X の大きい画像のカードの比率） */
const WIDTH = 1200;
const HEIGHT = 630;
/** ツリーの 1 ドットを何 px で描くか。64 ドット × 9 = 576px で、縦に収まる */
const DOT = 9;
const TREE_PX = TREE_SIZE * DOT;
/** ツリーを囲む枠の太さ。空の色の境目で絵の端が途切れて見えないようにする */
const FRAME = 6;
/** ツリーの上下の余白 */
const MARGIN = (HEIGHT - TREE_PX - FRAME * 2) / 2;
/** DotGothic16 は 16px の倍数で描くとドットがそろう */
const FONT_UNIT = 16;
/** 長い表示名は、カードからはみ出ないように切る */
const MAX_NAME_LENGTH = 20;

/** サイトと同じドットフォント。日本語の表示名も描けるように、全体を読み込む */
const dotGothic = await readFile(join(process.cwd(), "assets/fonts/DotGothic16-Regular.ttf"));

/** シェアしたときのカードの画像。ページの generateMetadata から、この URL を指す */
export async function GET(request: NextRequest, { params }: RouteContext<"/[lang]/og">) {
  const { lang } = await params;
  if (!isLocale(lang)) return new Response(null, { status: 404 });
  const query = request.nextUrl.searchParams;
  const user = query.get("user");
  if (!user) return new Response(null, { status: 404 });

  const result = await getContributions(user, currentYearRange(LOCALE_TIME_ZONE[lang]));
  // 見つからないときなどは画像を返さず、カードは文字だけになる
  if (!result.ok) return new Response(null, { status: 404 });

  const { year, login, name, weeks } = result.data;
  const stats = computeStats(weeks.flat());
  // 画面で育ちきった木や、PNG で保存した木と同じ絵にする
  const pixels = generateTree({ seed: treeSeed(login, parseShape(query.get("shape"))), stats });

  const { intlLocale, presents } = MESSAGES[lang];
  const number = (value: number) => value.toLocaleString(intlLocale);
  const rows = [
    [
      presents.contributions,
      presents.contributionCount(number(stats.totalContributions), stats.totalContributions),
    ],
    [presents.activeDays, presents.dayCount(number(stats.activeDays), stats.activeDays)],
    [presents.longestStreak, presents.dayCount(number(stats.longestStreak), stats.longestStreak)],
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          backgroundColor: PALETTE.background.sky,
          color: PALETTE.background.snow,
          fontFamily: "DotGothic16",
          fontSize: FONT_UNIT * 2,
        }}
      >
        <TreeImage pixels={pixels} />
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            padding: `0 ${MARGIN * 2}px`,
          }}
        >
          {/* 「〜の年のツリー」は言語で語順が変わり、長い名前だと途中で折り返すので、年と名前を別の行にする */}
          <div style={{ color: PALETTE.background.snowDark }}>{`Commitmas Tree ${year}`}</div>
          <div
            style={{
              marginTop: FONT_UNIT,
              fontSize: FONT_UNIT * 3,
              color: PALETTE.ornament.gold,
            }}
          >
            {truncate(name ?? login)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: FONT_UNIT * 3 }}>
            {rows.map(([label, value]) => (
              <div
                key={label}
                style={{ display: "flex", justifyContent: "space-between", marginTop: FONT_UNIT }}
              >
                <span style={{ color: PALETTE.background.groundShadow }}>{label}</span>
                <span>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [{ name: "DotGothic16", data: dotGothic, weight: 400, style: "normal" }],
      // 活動の取得結果と同じくらいの間だけ使い回し、毎回描き直さないようにする
      headers: { "cache-control": "public, max-age=3600" },
    },
  );
}

/** ツリーのドット絵を、同じ色が横に続くところをまとめた長方形の SVG で描く */
function TreeImage({ pixels }: { pixels: TreePixels }) {
  const rects = [];
  for (let y = 0; y < TREE_SIZE; y++) {
    let x = 0;
    while (x < TREE_SIZE) {
      const color = pixels[y * TREE_SIZE + x];
      let end = x + 1;
      while (end < TREE_SIZE && pixels[y * TREE_SIZE + end] === color) end++;
      if (color !== TRANSPARENT) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={color} />);
      }
      x = end;
    }
  }
  return (
    <div
      style={{
        display: "flex",
        marginLeft: MARGIN,
        flexShrink: 0,
        border: `${FRAME}px solid ${PALETTE.background.snowDark}`,
      }}
    >
      <svg
        width={TREE_PX}
        height={TREE_PX}
        viewBox={`0 0 ${TREE_SIZE} ${TREE_SIZE}`}
        shapeRendering="crispEdges"
      >
        {rects}
      </svg>
    </div>
  );
}

function truncate(text: string) {
  const chars = [...text];
  return chars.length > MAX_NAME_LENGTH ? `${chars.slice(0, MAX_NAME_LENGTH - 1).join("")}…` : text;
}
