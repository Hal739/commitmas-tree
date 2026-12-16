"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SeeYourOwn } from "@/components/see-your-own";
import { ICON_BUTTON_CLASS, ICON_CLASS, PixelIcon } from "@/components/pixel-icon";
import { PresentLayer, type BestMonth } from "@/components/present-layer";
import { SnowyGround } from "@/components/snowy-ground";
import type { Locale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";
import { sharedTreePath, treeSeed, xIntentUrl } from "@/lib/share";
import {
  generateTree,
  layoutPresents,
  renderTree,
  TRANSPARENT,
  TREE_SIZE,
  type TreeImage,
  type TreePixels,
} from "@/lib/tree/generate";
import { computeStatsTimeline, type ActivityStats } from "@/lib/tree/stats";

/** PNG 書き出しのサイズ（px） */
const EXPORT_SIZE = 512;
/** 今年の分を育てきるまでの時間（ms） */
const GROWTH_DURATION = 5000;
/** きらめきを 1 コマ進める間隔（ms）。ドット絵らしく、なめらかにせずコマ送りにする */
const TWINKLE_INTERVAL = 120;

type Day = { date: string; count: number };

/** 画面下の雪の地面に、成長するツリーを立たせる */
export function TreeScene({
  locale,
  login,
  year,
  days,
  initialShape,
  shared,
  heading,
}: {
  locale: Locale;
  login: string;
  year: number;
  days: readonly Day[];
  /** 最初に育てる形の番号（共有リンクの shape） */
  initialShape: number;
  /** 共有リンクから、人のツリーを見に来たか */
  shared: boolean;
  /** 上の帯の真ん中に出す見出し */
  heading: ReactNode;
}) {
  const { tree: messages, share: shareMessages } = MESSAGES[locale];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeline = useMemo(() => computeStatsTimeline(days), [days]);
  const lastIndex = timeline.length - 1;

  // 共有リンクから来た人には、育つ様子より先に、育ちきった木と自分のツリーを作る入り口を見せる
  const startGrown = shared;
  /** 何日目まで育ったか（0 〜 days.length） */
  const [dayIndex, setDayIndex] = useState(startGrown ? lastIndex : 0);
  /** 形の番号。増やすと、別の形のツリーを最初から育て直す */
  const [playCount, setPlayCount] = useState(initialShape);
  // 形の番号は共有リンクにも入れて、リンクを開いた人にも同じ形のツリーを見せる
  const seed = treeSeed(login, playCount);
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

  // 1 日ずつ時間を進めて木を育てる。最初から育ちきった木を見せるときも、作り直したら育つ様子を見せる
  useEffect(() => {
    const instant =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (startGrown && playCount === initialShape);
    let frameId = 0;
    let start: number | null = null;

    const step = (now: number) => {
      start ??= now;
      const progress = instant ? 1 : Math.min(1, (now - start) / GROWTH_DURATION);
      setDayIndex(Math.round(progress * lastIndex));
      if (progress < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [lastIndex, playCount, startGrown, initialShape]);


  const regrow = () => {
    const next = playCount + 1;
    setOpenPresent(null);
    setPlayCount(next);
    // 読み込み直したり、アドレス欄の URL をコピーしたりしても、同じ形が出るようにする
    const url = new URL(window.location.href);
    url.searchParams.set("shape", String(next));
    window.history.replaceState(null, "", url);
  };

  // X の投稿画面を開く URL では画像を渡せないので、投稿に入れたリンクのカード（og/route.tsx の画像）でツリーを見せる
  const shareOnX = () => {
    const url = new URL(sharedTreePath(locale, login, playCount), window.location.origin);
    window.open(
      xIntentUrl({ text: shareMessages.text(year), url: url.href }),
      "_blank",
      "noopener,noreferrer",
    );
  };

  const downloadPng = () => {
    renderTreePng(seed, timeline[lastIndex]).then((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `commitmas-tree-${login}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, () => {});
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
            onClick={regrow}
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
          <button
            type="button"
            aria-label={messages.share}
            title={messages.share}
            onClick={shareOnX}
            className={ICON_BUTTON_CLASS}
          >
            <PixelIcon name="share" className={ICON_CLASS} />
          </button>
        </div>
      </header>

      <div className="relative min-h-36 flex-1 overflow-x-clip">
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
        {/* 人のツリーを見に来た人に出す。作り直したときは、育ちきってから出す */}
        {shared && dayIndex === lastIndex && <SeeYourOwn locale={locale} />}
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

/** アニメーションの途中でも、育ちきった木を背景つきで、ドットを拡大した PNG にする */
function renderTreePng(seed: string, stats: ActivityStats): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const source = document.createElement("canvas");
    source.width = TREE_SIZE;
    source.height = TREE_SIZE;
    const sourceContext = source.getContext("2d");

    const canvas = document.createElement("canvas");
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const context = canvas.getContext("2d");
    if (!sourceContext || !context) {
      reject(new Error("canvas is not available"));
      return;
    }

    drawPixels(sourceContext, generateTree({ seed, stats }));
    // 拡大してもドットがぼやけないように補間を切る
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, EXPORT_SIZE, EXPORT_SIZE);
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("failed to encode PNG"))),
      "image/png",
    );
  });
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
