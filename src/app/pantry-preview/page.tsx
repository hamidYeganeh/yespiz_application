import { notFound } from "next/navigation";
import { DishDetail } from "../menu/[id]/dish-detail";
import { menu } from "@/shared/base-menu";

export const metadata = { title: "Yespiz · Pantry", robots: { index: false } };

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <DishDetail item={menu[0]} />;
}
