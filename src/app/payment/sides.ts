import { drinks, type Drink } from "@/shared/base-menu";

export function sideImage(id?: string) {
  if (id === "side-tomato") return "/menu/ingredients/tomatoSauce.webp";
  if (id === "side-lemon") return "/menu/lemon.svg";
  return drinks.find(side => side.id === id)?.image;
}

export function drinkName(item: Drink, de: boolean) {
  const name = de ? item.de : item.en;
  return item.alcoholFree ? name + (de ? " · Alkoholfrei" : " · Alcohol-free") : name;
}

export function drinkLine(item: Drink, de: boolean, quantity: number) {
  return { id: item.id, name: drinkName(item, de), quantity, size: item.size || undefined,
    unitPrice: item.price, toppings: [], removed: [] };
}
