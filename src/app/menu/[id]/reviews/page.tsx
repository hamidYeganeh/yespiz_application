import { notFound } from "next/navigation";
import { menu } from "../catalog";
import { ReviewsScreen } from "./reviews-screen";

export default async function Reviews({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dish = menu.find(item => item.id === id);
  if (!dish) notFound();
  return <ReviewsScreen dish={dish} />;
}

export function generateStaticParams() { return menu.map(({ id }) => ({ id })); }
