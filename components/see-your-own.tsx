"use client";

import { useState } from "react";
import { UserForm } from "@/components/user-form";
import type { Locale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";

const PANEL_ID = "see-your-own";

/**
 * 共有リンクから人のツリーを見に来た人に、自分のツリーも作ってもらう入り口。
 * ステージ（下端が雪の地面の下端と一致する要素）の中に置く
 */
export function SeeYourOwn({ locale }: { locale: Locale }) {
  const messages = MESSAGES[locale];
  const { parts, joiner } = messages.intro;
  /** 入力欄は開いたときに作り、autoFocus で入力欄に移る */
  const [open, setOpen] = useState(false);

  return (
    <>
      {/*
        広い画面では雪の地面の上の真ん中に置く。
        スマホでは地面が低く、プレゼントに重なるので、木の上の空いた空（上の案内の下）に置く
      */}
      <div className="pointer-events-none absolute inset-x-0 top-12 z-10 flex justify-center px-4 sm:top-auto sm:bottom-0 sm:pb-[calc(var(--px)*2)]">
        <button
          type="button"
          popoverTarget={PANEL_ID}
          className="pointer-events-auto rounded-md border-2 border-gold bg-night-accent px-4 py-2 text-sm text-gold shadow-lg shadow-night/60 hover:bg-gold hover:text-night"
        >
          {messages.seeYourOwn}
        </button>
      </div>
      <section
        id={PANEL_ID}
        popover="auto"
        aria-label={messages.seeYourOwn}
        onToggle={(event) => setOpen(event.newState === "open")}
        className="m-auto w-96 max-w-[calc(100vw-2rem)] rounded-md border-2 border-snow-dark bg-night-accent p-5 text-snow shadow-lg shadow-night/60 backdrop:bg-night/60"
      >
        <p className="mb-4 text-center text-sm text-snow-particle/90">
          {/* 狭い幅では区切りで折り返す */}
          <span className="inline-block">{parts[0]}</span>
          {joiner}
          <span className="inline-block">{parts[1]}</span>
        </p>
        {open && <UserForm locale={locale} />}
      </section>
    </>
  );
}
