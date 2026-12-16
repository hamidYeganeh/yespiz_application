import {
  Banana, Bean, Candy, Cheese, Droplet, Drumstick, Fish, Flame, Ham, Leaf,
  Nut, Salad, Shrimp, Sprout, Wheat, type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { MenuItem } from "@/shared/base-menu";

type Ingredient = MenuItem["ingredients"][number];
const icons: Record<Ingredient, LucideIcon> = {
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

export function DishDetails({ item }: { item: MenuItem }) {
  const t = useTranslations("Application.menu");
  return <section className="dish-details">
    <p>{t(`${item.key}Intro`)}</p>
    <h2>{t("ingredients")} <span>{item.ingredients.length}</span></h2>
    <ul>
      {item.ingredients.map(key => {
        const Icon = icons[key];
        return <li key={key}><Icon aria-hidden="true" size={18} />{t(key)}</li>;
      })}
    </ul>
  </section>;
}
