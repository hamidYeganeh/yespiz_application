"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { menu, type MenuItem } from "@/shared/base-menu";
import "./pizza-art.css";

type PizzaIngredient = MenuItem["ingredients"][number] | "pepperoni";
const knownIngredients = new Set<string>(menu.flatMap(item => [...item.ingredients]));
const ingredientPhotos: Partial<Record<PizzaIngredient, string>> = {
  tomatoSauce: "/menu/ingredients/tomato-sauce-cinematic.webp",
  mozzarella: "/menu/ingredients/mozzarella-cinematic.webp",
  pepperoni: "/menu/ingredients/pepperoni-cinematic.webp",
  calabrian: "/menu/ingredients/pepperoni-cinematic.webp",
  neapolitan: "/menu/ingredients/pepperoni-cinematic.webp",
  freshBasil: "/menu/ingredients/freshBasil.webp",
  pizzaDough: "/menu/ingredients/pizzaDough.webp",
};

function isKnownIngredient(ingredient: string): ingredient is PizzaIngredient {
  return knownIngredients.has(ingredient);
}

export function ingredientPhoto(ingredient: PizzaIngredient) {
  return ingredientPhotos[ingredient] ?? `/menu/ingredients/${ingredient}.webp`;
}

export function pizzaTone(ingredients: readonly string[]) {
  return ingredients.some(key => ["calabrian","neapolitan","pepperoni"].includes(key)) ? "pepperoni" : "basil";
}

export function PizzaAtmosphere({ image, eager = false }: { image: string; eager?: boolean }) {
  return <span className="pizza-atmosphere" aria-hidden="true">
    <Image src={image} alt="" width={800} height={800} sizes="(max-width: 544px) 100vw, 544px"
      loading={eager ? "eager" : "lazy"} />
  </span>;
}

export function PizzaCardIngredients({ ingredients, captionId }: { ingredients: readonly string[]; captionId?: string }) {
  const t = useTranslations("Application.menu");
  const featured = ingredients.slice(0, 3);
  const photos = [...new Set(featured.filter(isKnownIngredient).filter(key => ingredientPhotos[key]))];
  const details = featured.map(ingredient => isKnownIngredient(ingredient) ? t(ingredient) : ingredient);

  return <>
    <p id={captionId} className="pizza-ingredient-caption">{details.join(" · ")}</p>
    {photos.length > 0 && <div className="pizza-ingredient-collage" aria-hidden="true">
      {photos.map(ingredient => (
        <Image key={ingredient} src={ingredientPhoto(ingredient)} width={160} height={160} alt="" />
      ))}
    </div>}
  </>;
}

export function PizzaIngredients({ ingredients, selected, onToggle }: {
  ingredients: readonly string[];
  selected?: readonly string[];
  onToggle?: (key: PizzaIngredient, origin: DOMRect) => void;
}) {
  const t = useTranslations("Application.menu");

  return <ul className="pizza-ingredient-list" aria-label={t("ingredients")}>
    {ingredients.map(ingredient => {
      const key = isKnownIngredient(ingredient) ? ingredient : null;
      const content = <>
        {key && ingredientPhotos[key] && <span className="pizza-ingredient-photo">
          <Image src={ingredientPhoto(key)} width={48} height={48} alt="" />
        </span>}
        <span>{key ? t(key) : ingredient}</span>
      </>;
      return <li key={ingredient}>
        {onToggle && key && key !== "pizzaDough" && key !== "tomatoSauce"
          ? <button type="button" aria-pressed={selected?.includes(key) ?? false} onClick={event => {
            const origin = event.currentTarget.querySelector("img") ?? event.currentTarget;
            onToggle(key, origin.getBoundingClientRect());
          }}>{content}</button>
          : <div>{content}</div>}
      </li>;
    })}
  </ul>;
}
