import type { ReactNode } from "react";
import { GROUND_DEPTH, SKY_GRADIENT_TOP, skyColor, TREE_SIZE } from "@/lib/tree/generate";
import { PALETTE } from "@/lib/tree/palette";
import { noise2d } from "@/lib/tree/random";

/** 横に繰り返すタイルの幅と高さ（ドット） */
const TILE_WIDTH = 64;
const TILE_HEIGHT = 16 + GROUND_DEPTH;
/** 空のグラデーションの高さ（ドット）。ツリーの画像と同じ行から始める */
const SKY_HEIGHT = TREE_SIZE - SKY_GRADIENT_TOP;
/** 雪の地面の最上段。ツリーの地面と同じ深さにして、木の根元をそろえる */
const GROUND_Y = TILE_HEIGHT - GROUND_DEPTH;

/** 雪山と積雪をドット絵の SVG にする。空は描かず透明にする */
function buildTile(): string {
  const rects: string[] = [];
  const dot = (x: number, y: number, color: string) =>
    rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);

  for (let x = 0; x < TILE_WIDTH; x++) {
    // 繰り返しの継ぎ目が合うよう、タイル幅で一周する波で山を作る
    const angle = (x / TILE_WIDTH) * Math.PI * 2;
    const hillTop = Math.round(
      GROUND_Y - 4 + 1.5 * Math.sin(angle + 1) + 1.5 * Math.sin(angle * 3 + 2),
    );

    for (let y = 0; y < TILE_HEIGHT; y++) {
      if (y >= GROUND_Y) {
        const shadow = y > GROUND_Y + 2 && noise2d(1, x, y) < 0.05;
        dot(x, y, shadow ? PALETTE.background.groundShadow : PALETTE.background.snow);
      } else if (y === GROUND_Y - 1 && noise2d(2, Math.floor(x / 3), 0) < 0.4) {
        dot(x, y, PALETTE.background.snow); // 積雪の盛り上がり
      } else if (y >= hillTop) {
        dot(x, y, PALETTE.background.snowDark);
      }
    }
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TILE_WIDTH} ${TILE_HEIGHT}" ` +
    `shape-rendering="crispEdges">${rects.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** 空のグラデーション（幅 1 ドット）。1 行ずつ色が変わる、ツリーの画像と同じ空 */
function buildSky(): string {
  const rects = Array.from(
    { length: SKY_HEIGHT },
    (_, y) =>
      `<rect x="0" y="${y}" width="1" height="1" fill="${skyColor(SKY_GRADIENT_TOP + y)}"/>`,
  );
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 ${SKY_HEIGHT}" ` +
    `preserveAspectRatio="none" shape-rendering="crispEdges">${rects.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const TILE = buildTile();
const SKY = buildSky();

/**
 * 画面の一番下に敷く雪の地面。親要素の下端に貼り付く。
 * 1 ドットの大きさは CSS 変数 --px（ツリーと同じ拡大率）に合わせる。
 */
export function SnowyGround() {
  return (
    <>
      {/* 地平線の空。降る雪（z-index: -1）より後ろに置き、雪が手前に見えるようにする */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-2"
        style={{
          height: `calc(var(--px, 6px) * ${SKY_HEIGHT})`,
          backgroundImage: SKY,
          backgroundSize: "100% 100%",
          imageRendering: "pixelated",
        }}
      />
      <SnowTile />
    </>
  );
}

function SnowTile() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0"
      style={{
        height: `calc(var(--px, 6px) * ${TILE_HEIGHT})`,
        backgroundImage: TILE,
        backgroundSize: `calc(var(--px, 6px) * ${TILE_WIDTH}) calc(var(--px, 6px) * ${TILE_HEIGHT})`,
        backgroundPosition: "center bottom",
        backgroundRepeat: "repeat-x",
        imageRendering: "pixelated",
      }}
    />
  );
}

/** ツリーのない状態の地面（入力待ち・読み込み中・エラー時など）。中身は画面の中央に置く */
export function EmptyStage({ children }: { children?: ReactNode }) {
  return (
    <div className="relative flex min-h-36 flex-1 flex-col items-center justify-center gap-4 px-6 pb-24">
      <SnowyGround />
      {children}
    </div>
  );
}
