"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ICON_BUTTON_CLASS, ICON_CLASS, PixelIcon } from "@/components/pixel-icon";
import { PresentLayer, type BestMonth } from "@/components/present-layer";
import { SnowyGround } from "@/components/snowy-ground";
import type { Locale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";
import {
  generateTree,
  layoutPresents,
  measureTree,
  renderTree,
  TRANSPARENT,
  TREE_SIZE,
  type TreeImage,
  type TreePixels,
} from "@/lib/tree/generate";
import { computeStatsTimeline } from "@/lib/tree/stats";

/** PNG 書き出しのサイズ（px） */
const EXPORT_SIZE = 512;
/** 今年の分を育てきるまでの時間（ms） */
const GROWTH_DURATION = 5000;
/** 1 ドットを何 px で表示するか（整数倍にしてドットをそろえる） */
const MIN_SCALE = 2;
const MAX_SCALE = 16;
/** 木の上と左右に空けるすき間（ドット）。開けたプレゼントの蓋や、上の操作ボタンとの間 */
const FIT_MARGIN = 2;
/** 木がどれだけ小さくても、この高さ（ドット）は入る倍率にとどめる。ほぼ活動のない木が巨大にならないように */
const MIN_FIT_HEIGHT = 48;
/** きらめきを 1 コマ進める間隔（ms）。ドット絵らしく、なめらかにせずコマ送りにする */
const TWINKLE_INTERVAL = 120;

type Day = { date: string; count: number };

/** 画面下の雪の地面に、成長するツリーを立たせる */
export function TreeScene({
  locale,
  login,
  days,
  heading,
}: {
  locale: Locale;
  login: string;
  days: readonly Day[];
  /** 上の帯の真ん中に出す見出し */
  heading: ReactNode;
}) {
  const messages = MESSAGES[locale].tree;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const timeline = useMemo(() => computeStatsTimeline(days), [days]);
  const lastIndex = timeline.length - 1;

  /** 何日目まで育ったか（0 〜 days.length） */
  const [dayIndex, setDayIndex] = useState(0);
  /** 増やすと、別の形のツリーを最初から育て直す */
  const [playCount, setPlayCount] = useState(0);
  // 最初はユーザー名だけから形を決め、共有リンクを開いた人にも同じツリーを見せる。
  // 作り直すたびにシードを変えて、同じ活動データから別の形に育てる
  const seed = playCount === 0 ? login : `${login}#${playCount}`;
  const [scale, setScale] = useState(4);
  /** 開いているプレゼントと、ポインターが乗っているプレゼントの番号 */
  const [openPresent, setOpenPresent] = useState<number | null>(null);
  const [hoveredPresent, setHoveredPresent] = useState<number | null>(null);
  /** 一度でもプレゼントを開けたら、開け方の案内を消す */
  const [hintDone, setHintDone] = useState(false);
  const changeOpenPresent = useCallback((index: number | null) => {
    setOpenPresent(index);
    if (index !== null) setHintDone(true);
  }, []);

  const stats = timeline[dayIndex];
  const presents = useMemo(() => layoutPresents({ seed, stats }), [seed, stats]);
  const bestMonth = useMemo(() => findBestMonth(days.slice(0, dayIndex)), [days, dayIndex]);

  const image = useMemo(
    () =>
      renderTree({
        seed,
        stats,
        background: false,
        openPresent,
        liftedPresent: hoveredPresent,
      }),
    [seed, stats, openPresent, hoveredPresent],
  );

  // 木が変わったらすぐ描き直し、それとは別にきらめきのコマを進める
  const imageRef = useRef(image);
  const tickRef = useRef(0);
  useEffect(() => {
    imageRef.current = image;
    const context = canvasRef.current?.getContext("2d");
    if (context) drawTwinkling(context, image, tickRef.current);
  }, [image]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      tickRef.current++;
      const context = canvasRef.current?.getContext("2d");
      if (context) drawTwinkling(context, imageRef.current, tickRef.current);
    }, TWINKLE_INTERVAL);
    return () => window.clearInterval(id);
  }, []);

  // この人の木が育ちきったときの大きさが、空いている場所いっぱいに収まる整数倍で表示する。
  // 育つ途中も倍率は変えないので、小さい木から大きくなっていく
  const extent = useMemo(
    () => measureTree(generateTree({ seed, stats: timeline[lastIndex], background: false })),
    [seed, timeline, lastIndex],
  );
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fitHeight = Math.max(TREE_SIZE - extent.top, MIN_FIT_HEIGHT) + FIT_MARGIN;
    const fitWidth = (extent.halfWidth + FIT_MARGIN) * 2;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const fit = Math.floor(Math.min(width / fitWidth, height / fitHeight));
      setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, fit)));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [extent]);

  // 1 日ずつ時間を進めて木を育てる
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frameId = 0;
    let start: number | null = null;

    const step = (now: number) => {
      start ??= now;
      const progress = reduceMotion ? 1 : Math.min(1, (now - start) / GROWTH_DURATION);
      setDayIndex(Math.round(progress * lastIndex));
      if (progress < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [lastIndex, playCount]);


  const downloadPng = () => {
    // アニメーションの途中でも、育ちきった木を背景つきで保存する
    const finished = generateTree({ seed, stats: timeline[lastIndex] });
    const source = document.createElement("canvas");
    source.width = TREE_SIZE;
    source.height = TREE_SIZE;
    const sourceContext = source.getContext("2d");

    const canvas = document.createElement("canvas");
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const context = canvas.getContext("2d");
    if (!sourceContext || !context) return;

    drawPixels(sourceContext, finished);
    // 拡大してもドットがぼやけないように補間を切る
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, EXPORT_SIZE, EXPORT_SIZE);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `commitmas-tree-${login}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* 上の帯: 左に戻る、真ん中に見出し、右に操作。広い画面でもボタンが隅に離れないよう幅を抑える */}
      <header className="mx-auto grid w-full max-w-4xl grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3 px-4 pt-4">
        {/* 共有リンクから来た人も迷わないよう、ブラウザの「戻る」ではなく入力画面（/）へ移る */}
        <Link
          href="/"
          aria-label={messages.back}
          title={messages.back}
          className={`${ICON_BUTTON_CLASS} justify-self-start`}
        >
          <PixelIcon name="back" className={ICON_CLASS} />
        </Link>
        <h1 className="text-center text-sm">{heading}</h1>
        <div className="flex gap-2 justify-self-end">
          <button
            type="button"
            aria-label={messages.replay}
            title={messages.replay}
            onClick={() => {
              setOpenPresent(null);
              setPlayCount((count) => count + 1);
            }}
            className={ICON_BUTTON_CLASS}
          >
            <PixelIcon name="replay" className={ICON_CLASS} />
          </button>
          <button
            type="button"
            aria-label={messages.save}
            title={messages.save}
            onClick={downloadPng}
            className={ICON_BUTTON_CLASS}
          >
            <PixelIcon name="download" className={ICON_CLASS} />
          </button>
        </div>
      </header>

      <div
        ref={stageRef}
        className="relative min-h-36 flex-1 overflow-x-clip"
        style={{ "--px": `${scale}px` } as CSSProperties}
      >
        <SnowyGround />
        {/* 開け方の案内。位置を固定し、消えても木の大きさが変わらないようにする */}
        {!hintDone && (
          <p className="pointer-events-none absolute inset-x-0 top-2 px-6 text-center text-xs text-snow-particle/60">
            {messages.hint}
          </p>
        )}
        <canvas
          ref={canvasRef}
          width={TREE_SIZE}
          height={TREE_SIZE}
          role="img"
          aria-label={messages.canvasLabel(login)}
          // 上の透明な部分は上の文字に重なってもよいので、クリックを邪魔しないようにする
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2"
          style={{
            width: `calc(var(--px) * ${TREE_SIZE})`,
            height: `calc(var(--px) * ${TREE_SIZE})`,
            imageRendering: "pixelated",
          }}
        />
        <PresentLayer
          locale={locale}
          boxes={presents}
          stats={stats}
          bestMonth={bestMonth}
          openIndex={openPresent}
          onOpenChange={changeOpenPresent}
          onHoverChange={setHoveredPresent}
        />
      </div>
    </div>
  );
}

/** コントリビューションの合計が一番多かった月。同じなら早い月にする */
function findBestMonth(days: readonly Day[]): BestMonth {
  const totals = new Map<string, number>();
  for (const { date, count } of days) {
    const month = date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + count);
  }
  let best: BestMonth = null;
  let bestTotal = 0;
  for (const [month, total] of totals) {
    if (total > bestTotal) {
      best = month;
      bestTotal = total;
    }
  }
  return best;
}

/** 木の絵に、いまのコマのきらめきを重ねて描く */
function drawTwinkling(context: CanvasRenderingContext2D, image: TreeImage, tick: number) {
  const pixels = [...image.pixels];
  for (const { x, y, phase, frames } of image.twinkles) {
    const color = frames[(tick + phase) % frames.length];
    if (color) pixels[y * TREE_SIZE + x] = color;
  }
  drawPixels(context, pixels);
}

function drawPixels(context: CanvasRenderingContext2D, pixels: TreePixels) {
  const image = context.createImageData(TREE_SIZE, TREE_SIZE);
  pixels.forEach((color, i) => {
    if (color === TRANSPARENT) return; // createImageData は透明で初期化される
    image.data[i * 4] = parseInt(color.slice(1, 3), 16);
    image.data[i * 4 + 1] = parseInt(color.slice(3, 5), 16);
    image.data[i * 4 + 2] = parseInt(color.slice(5, 7), 16);
    image.data[i * 4 + 3] = 255;
  });
  context.putImageData(image, 0, 0);
}
