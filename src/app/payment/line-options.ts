import type { useTranslations } from "next-intl";
import { ingredientLabels, type Ingredient } from "@/shared/base-menu";
import type { ConfiguredLine } from "./cart";
import { changeKey, type Changes } from "@/shared/recipe-rules";

type MenuText = ReturnType<typeof useTranslations<"Application.menu">>;

export function recipeLabels(changes: Changes, t: MenuText) {
  return changeKey(changes).map(([key, value]) => {
    const name = Object.hasOwn(ingredientLabels, key) ? t(key as Ingredient) : key;
    if (value === -2) return t("withoutIngredient", { name });
    if (value === -1) return t("halfIngredient", { name });
    return `+${value} × ${name}`;
  });
}

export function lineOptions(
  line: ConfiguredLine,
  t: MenuText,
  addOns?: { id: string; name?: string }[],
) {
  if (line.changes) return [line.size, ...recipeLabels(line.changes, t)].filter(Boolean).join(" · ");
  // Recipe keys survive language changes. Older orders may already contain display names.
  const without = (line.removed ?? []).map(key => {
    const name = Object.hasOwn(ingredientLabels, key) ? t(key as Ingredient) : key;
    return t("withoutIngredient", { name });
  });
  const extras = (line.toppings ?? []).map(id => "+ " + (addOns?.find(option => option.id === id)?.name ?? id));
  return [line.size, ...without, ...extras].filter(Boolean).join(" · ");
}
