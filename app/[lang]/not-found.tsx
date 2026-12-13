import Link from "next/link";
import { EmptyStage } from "@/components/snowy-ground";
import { getMessages } from "@/lib/i18n/server";

export default async function NotFound() {
  const { notFound: messages } = await getMessages();
  return (
    <main className="flex min-h-dvh flex-col">
      <EmptyStage>
        <p aria-hidden className="text-6xl text-snow-particle/40">
          404
        </p>
        <h1 className="text-gold">{messages.title}</h1>
        <Link
          href="/"
          className="mt-2 rounded-md border-2 border-gold bg-night-accent px-4 py-2 text-base text-gold hover:bg-gold hover:text-night"
        >
          {messages.back}
        </Link>
      </EmptyStage>
    </main>
  );
}
