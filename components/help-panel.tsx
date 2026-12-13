import { CORNER_PANEL_CLASS, ICON_BUTTON_CLASS, ICON_CLASS, PixelIcon } from "@/components/pixel-icon";
import type { Messages } from "@/lib/i18n/messages";

const PANEL_ID = "help-panel";

/** 木の育ち方とデータの扱い。開閉はブラウザの popover に任せる */
export function HelpPanel({ messages }: { messages: Messages["help"] }) {
  return (
    <>
      <button
        type="button"
        popoverTarget={PANEL_ID}
        aria-label={messages.button}
        title={messages.button}
        className={ICON_BUTTON_CLASS}
      >
        <PixelIcon name="help" className={ICON_CLASS} />
      </button>
      <section
        id={PANEL_ID}
        popover="auto"
        aria-label={messages.button}
        className={`${CORNER_PANEL_CLASS} max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto px-4 py-3`}
      >
        <h2 className="text-gold">{messages.growthTitle}</h2>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {messages.growth.map(([part, source]) => (
            <div key={part} className="contents">
              <dt className="text-snow-particle/70">{part}</dt>
              <dd>{source}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-snow-particle/70">{messages.growthNote}</p>

        <h2 className="mt-4 text-gold">{messages.privacyTitle}</h2>
        <ul className="mt-2 list-['・'] space-y-1 pl-4 text-xs text-snow-particle/90">
          {messages.privacy.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <p className="mt-4 border-t border-snow-dark pt-3 text-xs text-snow-particle/60">
          {messages.disclaimer}
        </p>
      </section>
    </>
  );
}
