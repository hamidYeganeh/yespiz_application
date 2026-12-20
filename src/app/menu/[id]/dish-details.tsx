import {
  Banana, Bean, Candy, Cheese, Droplet, Drumstick, Fish, Flame, Ham, Leaf,
  Nut, Salad, Shrimp, Sprout, Wheat, type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { Ingredient, MenuItem } from "@/shared/base-menu";
import type { Changes } from "@/shared/recipe-rules";

export const ingredientIcons: Record<Ingredient, LucideIcon> = {
  tomatoSauce: Droplet, oil: Droplet, pesto: Leaf, freshBasil: Leaf, oregano: Leaf,
  mozzarella: Cheese, sheep: Cheese, grana: Cheese, buffalo: Cheese, blend: Cheese,
  ricotta: Cheese, burrata: Cheese, gorgonzola: Cheese, parmesan: Cheese,
  garlic: Sprout, onion: Sprout, mushrooms: Sprout, freshMushrooms: Sprout,
  vegetables: Salad, cherry: Salad, spinach: Leaf, artichokes: Salad, rocket: Leaf,
  peppers: Salad, corn: Sprout, olives: Bean, capers: Bean, hotChili: Flame, chili: Flame,
  calabrian: Flame, mortadella: Ham, parmaHam: Ham, neapolitan: Ham, ham: Ham,
  speck: Ham, chicken: Drumstick, tuna: Fish, anchovies: Fish, mixedSeafood: Shrimp,
  pizzaDough: Wheat, nutellaSpread: Candy, banana: Banana, nuts: Nut, pistachios: Nut,
};

export function DishDetails({ item, changes }: { item: MenuItem; changes: Changes }) {
  const t = useTranslations("Application.menu");
  const ingredients = Array.from(new Set([...item.ingredients, ...Object.keys(changes) as Ingredient[]]));
  return <section className="dish-details">
    <p>{t(`${item.key}Intro`)}</p>
    <h2>{t("ingredients")} <span>{ingredients.filter(key => changes[key] !== -2).length}</span></h2>
    <ul>
      {ingredients.map(key => {
        const Icon = ingredientIcons[key];
        const change = changes[key] ?? 0;
        return <li key={key} data-removed={change === -2 || undefined}>
          <Icon aria-hidden="true" size={18} />
          {change === -2 ? <del>{t(key)}</del> : change === -1 ? t("halfIngredient", { name: t(key) })
            : change > 0 ? `${t(key)} +${change}` : t(key)}
        </li>;
      })}
    </ul>
  </section>;
}
