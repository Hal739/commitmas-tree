"use client";

import Form from "next/form";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";

const FORM_CLASS = "flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:items-start";
const FIELD_BOX_CLASS = "rounded-md border-2 px-3 py-2 text-base";
const BUTTON_BOX_CLASS = "rounded-md border-2 px-4 py-2 text-base whitespace-nowrap";

/** フォームと同じ大きさの空き。読み込み中も、文の位置を入力画面とそろえる */
export function UserFormSpacer() {
  return (
    <div aria-hidden className={`invisible ${FORM_CLASS}`}>
      <div className={`flex-1 ${FIELD_BOX_CLASS}`}>&nbsp;</div>
      <div className={BUTTON_BOX_CLASS}>&nbsp;</div>
    </div>
  );
}

/** 吹き出しのしっぽ（# が塗るドット）。上の入力欄を指す */
const TAIL = ["..#..", ".###.", "#####"];

/** GitHub ユーザー名を入れて、?user=名前 のページへ移る */
export function UserForm({ locale, defaultValue }: { locale: Locale; defaultValue?: string }) {
  const messages = MESSAGES[locale].form;
  // ブラウザ標準の「このフィールドを入力してください」は画面の雰囲気に合わないので、自前で出す
  const [empty, setEmpty] = useState(false);

  function showEmpty(input: HTMLInputElement) {
    setEmpty(true);
    input.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // 空白だけの名前もサーバーでは空として扱うので、送る前に止める
    const input = event.currentTarget.elements.namedItem("user") as HTMLInputElement;
    if (input.value.trim() === "") {
      event.preventDefault();
      showEmpty(input);
    }
  }

  return (
    <Form
      action="/"
      onSubmit={handleSubmit}
      className={FORM_CLASS}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <label htmlFor="user" className="sr-only">
          {messages.label}
        </label>
        <input
          id="user"
          name="user"
          defaultValue={defaultValue}
          placeholder={messages.placeholder}
          required
          maxLength={39}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
          aria-invalid={empty || undefined}
          aria-describedby={empty ? "user-empty" : undefined}
          onInvalid={(event) => {
            event.preventDefault();
            showEmpty(event.currentTarget);
          }}
          onChange={() => setEmpty(false)}
          className={`min-w-0 ${FIELD_BOX_CLASS} bg-night text-snow placeholder:text-snow-dark focus:outline-none ${
            empty ? "border-ornament-red" : "border-snow-dark focus:border-gold"
          }`}
        />
        {empty && (
          <div id="user-empty" role="alert" className="mt-1 flex flex-col items-start">
            <svg
              aria-hidden
              viewBox={`0 0 ${TAIL[0].length} ${TAIL.length}`}
              shapeRendering="crispEdges"
              className="ml-4 h-1.5 w-2.5 fill-ornament-red"
            >
              {TAIL.flatMap((row, y) =>
                [...row].map((cell, x) =>
                  cell === "#" ? (
                    <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
                  ) : null,
                ),
              )}
            </svg>
            <p className="rounded-md border-2 border-ornament-red bg-night-accent px-3 py-1.5 text-sm text-ornament-red">
              {messages.empty}
            </p>
          </div>
        )}
      </div>
      <button
        type="submit"
        className={`${BUTTON_BOX_CLASS} border-gold bg-night-accent text-gold hover:bg-gold hover:text-night`}
      >
        {messages.submit}
      </button>
    </Form>
  );
}
