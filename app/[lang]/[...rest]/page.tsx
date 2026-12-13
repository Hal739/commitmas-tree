import { notFound } from "next/navigation";

// 必ず 404 にするページなので、すぐに表示できるかの検査からは外す
export const instant = false;

/** どのページにも当たらない URL を、言語つきのレイアウトの中の not-found.tsx で受ける */
export default function CatchAll() {
  notFound();
}
