"use client";

import { useEffect, useId } from "react";
import { TREE_SIZE, type PresentBox } from "@/lib/tree/generate";
import type { ActivityStats } from "@/lib/tree/stats";

/** プレゼントの中身: 見出しと数値 1 つ */
type Gift = { title: string; value: string };

/** コントリビューションの合計が一番多かった月（"2026-04" の形） */
export type BestMonth = string | null;

/** 届いた順に、1 つ目から開けられる */
function buildGifts(stats: ActivityStats, bestMonth: BestMonth): Gift[] {
  const number = (value: number) => value.toLocaleString("ja-JP");
  return [
    { title: "コントリビューション", value: `${number(stats.totalContributions)} 件` },
    { title: "活動した日", value: `${number(stats.activeDays)} 日` },
    { title: "最も活動した月", value: bestMonth ? formatMonth(bestMonth) : "なし" },
    { title: "最長連続", value: `${number(stats.longestStreak)} 日` },
  ];
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${year}年${monthNumber}月`;
}

/** 画面のキャンバスの x（ドット）を、ステージの左端からの CSS の長さにする */
const stageX = (x: number) => `calc(50% + var(--px) * ${x - TREE_SIZE / 2})`;
/** キャンバスの y（ドット）を、ステージの下端からの CSS の長さにする */
const stageBottom = (y: number) => `calc(var(--px) * ${TREE_SIZE - y})`;

/** 当たり判定とカードの目印。この外を押すとプレゼントを閉じる */
const UI_ATTRIBUTE = "data-present-ui";

/**
 * 地面のプレゼントの上に透明なボタンを重ね、開けると中身のカードを出す。
 * ステージ（--px を持ち、下端がキャンバスの下端と一致する要素）の中に置く。
 */
export function PresentLayer({
  boxes,
  stats,
  bestMonth,
  openIndex,
  onOpenChange,
  onHoverChange,
}: {
  boxes: readonly PresentBox[];
  stats: ActivityStats;
  bestMonth: BestMonth;
  openIndex: number | null;
  onOpenChange: (index: number | null) => void;
  onHoverChange: (index: number | null) => void;
}) {
  const id = useId();
  const cardId = `${id}-card`;
  const buttonId = (index: number) => `${id}-present-${index}`;
  const open = openIndex !== null && openIndex < boxes.length ? openIndex : null;

  // 外側を押すか Esc で閉じる
  useEffect(() => {
    if (open === null) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.(`[${UI_ATTRIBUTE}]`)) onOpenChange(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onOpenChange(null);
      document.getElementById(`${id}-present-${open}`)?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange, id]);

  const gifts = buildGifts(stats, bestMonth);

  return (
    <>
      {boxes.map((box, index) => (
        <button
          key={index}
          id={buttonId(index)}
          type="button"
          {...{ [UI_ATTRIBUTE]: "" }}
          aria-label={`プレゼント ${index + 1}「${gifts[index].title}」を${open === index ? "閉じる" : "開ける"}`}
          aria-expanded={open === index}
          aria-controls={open === index ? cardId : undefined}
          onClick={() => onOpenChange(open === index ? null : index)}
          onPointerEnter={() => onHoverChange(index)}
          onPointerLeave={() => onHoverChange(null)}
          onFocus={() => onHoverChange(index)}
          onBlur={() => onHoverChange(null)}
          className="absolute cursor-pointer rounded-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-gold"
          style={{
            // リボンの結び目の行まで含めて押せるようにする
            left: stageX(box.left),
            bottom: stageBottom(box.top + box.height),
            width: `calc(var(--px) * ${box.width})`,
            height: `calc(var(--px) * ${box.height + 1})`,
          }}
        />
      ))}

      {open !== null && (
        <section
          id={cardId}
          {...{ [UI_ATTRIBUTE]: "" }}
          aria-live="polite"
          aria-labelledby={`${cardId}-title`}
          className="absolute z-10 w-52 animate-[present-pop_180ms_ease-out] rounded-md border-2 border-gold bg-night-accent px-4 py-3 shadow-lg shadow-night/60 motion-reduce:animate-none"
          style={{
            // プレゼントの真上に出す。画面の端では内側に寄せる
            left: `clamp(0.5rem, calc(${stageX(boxes[open].left + boxes[open].width / 2)} - 6.5rem), calc(100% - 13.5rem))`,
            bottom: `calc(${stageBottom(boxes[open].top)} + var(--px) * 6 + 0.5rem)`,
          }}
        >
          <h2 id={`${cardId}-title`} className="text-gold">
            {gifts[open].title}
          </h2>
          <p className="mt-1 font-mono text-[2rem] leading-tight whitespace-nowrap">
            {gifts[open].value}
          </p>
        </section>
      )}
    </>
  );
}
