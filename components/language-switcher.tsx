"use client";

import { CORNER_PANEL_CLASS, ICON_BUTTON_CLASS, ICON_CLASS, PixelIcon } from "@/components/pixel-icon";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/locale";
import { MESSAGES } from "@/lib/i18n/messages";

const MENU_ID = "language-menu";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function chooseLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
  // 言語ごとに root layout が違うので、クライアントでの画面遷移ではなく読み込み直す
  window.location.reload();
}

/** 言語の切り替え。メニューの開閉と外側を押して閉じるのはブラウザの popover に任せる */
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const label = MESSAGES[locale].changeLanguage;

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        aria-label={label}
        title={label}
        className={ICON_BUTTON_CLASS}
      >
        <PixelIcon name="language" className={ICON_CLASS} />
      </button>
      <ul
        id={MENU_ID}
        popover="auto"
        aria-label={label}
        className={`${CORNER_PANEL_CLASS} p-1`}
      >
        {LOCALES.map((option) => (
          <li key={option}>
            <button
              type="button"
              lang={option}
              aria-current={option === locale || undefined}
              // 今の言語を選んだときは、メニューを閉じるだけにする
              popoverTarget={option === locale ? MENU_ID : undefined}
              popoverTargetAction="hide"
              onClick={option === locale ? undefined : () => chooseLocale(option)}
              className={`block w-full rounded px-3 py-1.5 text-left hover:bg-night ${
                option === locale ? "text-gold" : ""
              }`}
            >
              {LOCALE_NAMES[option]}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
