import { notFound } from "next/navigation";
import { menu } from "./catalog";
import { DishDetail } from "./dish-detail";
export default async function MenuPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = menu.find((entry) => entry.id === id);
  if (!item) notFound();
  return <DishDetail key={id} item={item} />;
}

export async function generateStaticParams() { return menu.map(({id}) => ({id})); }
