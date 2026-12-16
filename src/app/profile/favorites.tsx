"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { MenuCard } from "../menu/menu-card";
import { EmptyArt } from "../components/empty-art";
import { useTranslations } from "next-intl";
import { ButtonLink } from "../components/button-link";
import { useCatalog } from "@/shared/use-catalog";
import { useSavedDishIds } from "../menu/use-saved-dish";

export function Favorites() {
  const { menu } = useCatalog();
  const saved = useSavedDishIds();
  const t = useTranslations("Application.profile");
  const checkout = useTranslations("Application.checkout");
  if (saved === null) return <LoadingSkeleton />;
  if (!saved.length) return <div className="list-empty">
    <EmptyArt name="favorites" />
    <p>{t("detail.favorites")}</p>
    <ButtonLink href="/menu">{checkout("menu")}</ButtonLink>
  </div>;
  return <ul>{menu.filter(item => saved.includes(item.id)).map(item =>
    <li key={item.id}><MenuCard item={item} /></li>)}</ul>;
}
