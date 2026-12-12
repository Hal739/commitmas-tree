"use client";

import { useEffect, useRef, useState } from "react";
import { PALETTE } from "@/lib/tree/palette";

/** ドット絵の色の記号 */
const COLORS: Record<string, string> = {
  R: PALETTE.present.red,
  W: PALETTE.ornament.white,
  G: PALETTE.ornament.gold,
  S: "#E8B796", // サンタの顔
  K: PALETTE.background.sky, // サンタの目
  B: PALETTE.wood.base,
  D: PALETTE.wood.shadow,
  A: PALETTE.wood.highlight,
  L: PALETTE.wood.branch,
  N: PALETTE.ornament.red, // 先頭のトナカイの鼻
  w: PALETTE.background.snowParticle,
  d: PALETTE.background.snowDark,
};

const REINDEER = [
  "........A.A",
  "........AA.",
  "........BBB",
  "........BB#",
  ".BBBBBBBB..",
  "BBBBBBBBB..",
  ".BBBBBBBB..",
  ".D......D..",
  "D........D.",
];

const SLEIGH = [
  "WRR..........",
  ".RRRR........",
  "..WWWW.......",
  "..SSKS.......",
  "..WWWWR......",
  "R.WWWRRR...G.",
  "RRRRRRRRRRRG.",
  "RGRRRRRRRRG..",
  ".GGGGGGGGGGGG",
];

/** そり・手綱・トナカイ 2 頭を横に並べる（右向き） */
const SANTA = SLEIGH.map((row, y) => {
  const rein = y === 5 ? "L" : ".";
  return (
    row +
    rein.repeat(3) +
    REINDEER[y].replace("#", "B") +
    rein +
    REINDEER[y].replace("#", "N")
  );
});

/** 左下へ流れる流れ星（先頭が左下） */
const SHOOTING_STAR = [
  "..........dd",
  ".......www..",
  "....www.....",
  "..WW........",
  "WW..........",
];

/** 流れ星が来る間隔（ms） */
const STAR_INTERVAL = [6_000, 14_000] as const;
/** サンタが来る間隔（ms）。最初だけ早めに来る */
const SANTA_FIRST = 8_000;
const SANTA_INTERVAL = [35_000, 60_000] as const;
/** サンタが画面を横切る時間（ms） */
const SANTA_DURATION = 16_000;
/** 流れ星が流れる時間（ms） */
const STAR_DURATION = 900;

type Visitor =
  | { id: number; kind: "star"; dot: number; left: number; top: number }
  | { id: number; kind: "santa"; dot: number; top: number; toLeft: boolean };

const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

/** 夜空をときどき流れ星とサンタが横切る。木や文字より奥、降る雪より手前に描く */
export function SkyVisitors() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let nextId = 0;
    const timers: number[] = [];
    // 狭い画面ではドットを小さくする
    const dotSize = () => (window.innerWidth < 640 ? 3 : 4);
    const add = (visitor: Visitor) => setVisitors((list) => [...list, visitor]);

    const scheduleStar = () => {
      timers.push(
        window.setTimeout(() => {
          add({
            id: nextId++,
            kind: "star",
            dot: dotSize(),
            left: 30 + Math.random() * 65,
            top: 3 + Math.random() * 30,
          });
          scheduleStar();
        }, between(STAR_INTERVAL)),
      );
    };
    const scheduleSanta = (delay: number) => {
      timers.push(
        window.setTimeout(() => {
          add({
            id: nextId++,
            kind: "santa",
            dot: dotSize(),
            top: 6 + Math.random() * 22,
            toLeft: Math.random() < 0.5,
          });
          scheduleSanta(between(SANTA_INTERVAL));
        }, delay),
      );
    };

    scheduleStar();
    scheduleSanta(SANTA_FIRST);
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const remove = (id: number) => setVisitors((list) => list.filter((visitor) => visitor.id !== id));

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-1 overflow-hidden">
      {visitors.map((visitor) =>
        visitor.kind === "star" ? (
          <ShootingStar key={visitor.id} {...visitor} onDone={() => remove(visitor.id)} />
        ) : (
          <Santa key={visitor.id} {...visitor} onDone={() => remove(visitor.id)} />
        ),
      )}
    </div>
  );
}

function ShootingStar({
  dot,
  left,
  top,
  onDone,
}: {
  dot: number;
  left: number;
  top: number;
  onDone: () => void;
}) {
  const ref = useAnimation(
    () => {
      // 絵の傾き（横 2 : 縦 1）に沿って左下へ流す
      const dx = -dot * 60;
      const dy = dot * 30;
      return [
        [
          { transform: "translate(0, 0)", opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { opacity: 1, offset: 0.7 },
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
        ],
        { duration: STAR_DURATION, easing: "ease-in" },
      ];
    },
    onDone,
  );
  return (
    <div ref={ref} className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
      <PixelSprite rows={SHOOTING_STAR} dot={dot} />
    </div>
  );
}

function Santa({
  dot,
  top,
  toLeft,
  onDone,
}: {
  dot: number;
  top: number;
  toLeft: boolean;
  onDone: () => void;
}) {
  const width = SANTA[0].length * dot;
  const ref = useAnimation(
    () => {
      // 画面の外から外へ横切りながら、1 ドットずつ上下に揺れる
      const steps = 16;
      const frames = Array.from({ length: steps + 1 }, (_, i) => {
        const progress = i / steps;
        const x = toLeft
          ? `calc(${(1 - progress) * 100}vw + ${(-progress) * width}px)`
          : `calc(${progress * 100}vw + ${(progress - 1) * width}px)`;
        const y = i % 2 === 0 ? 0 : -dot;
        return { transform: `translate(${x}, ${y}px)`, offset: progress };
      });
      return [frames, { duration: SANTA_DURATION, easing: "linear" }];
    },
    onDone,
  );
  return (
    <div ref={ref} className="absolute left-0" style={{ top: `${top}%` }}>
      {/* 右向きの絵を、左へ飛ぶときは左右反転する */}
      <div style={toLeft ? { transform: "scaleX(-1)" } : undefined}>
        <PixelSprite rows={SANTA} dot={dot} />
      </div>
    </div>
  );
}

/** 要素がマウントされたらアニメーションを 1 回再生し、終わったら onDone を呼ぶ */
function useAnimation(
  build: () => [Keyframe[], KeyframeAnimationOptions],
  onDone: () => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  const buildRef = useRef(build);
  const doneRef = useRef(onDone);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const [keyframes, options] = buildRef.current();
    const animation = element.animate(keyframes, { ...options, fill: "forwards" });
    animation.onfinish = () => doneRef.current();
    return () => animation.cancel();
  }, []);
  return ref;
}

/** 文字の並び（記号は COLORS）をドット絵の SVG にする */
function PixelSprite({ rows, dot }: { rows: readonly string[]; dot: number }) {
  const width = rows[0].length;
  return (
    <svg
      width={width * dot}
      height={rows.length * dot}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      className="block"
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) =>
          COLORS[cell] ? (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[cell]} />
          ) : null,
        ),
      )}
    </svg>
  );
}
