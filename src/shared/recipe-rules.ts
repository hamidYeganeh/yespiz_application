import type { Ingredient, MenuItem } from "./base-menu";

export type Rule = { key: Ingredient; remove: boolean; less: boolean; max: number; cents: number };
export type Recipes = Record<string, Rule[]>;
// -2 = none, -1 = half, 0 = as served. Positive values are extra portions.
export type Changes = Partial<Record<Ingredient, number>>;

export const isSalami = (key: Ingredient) => key === "calabrian" || key === "neapolitan";
export const adjustable = (rule: Rule) => rule.less || rule.remove || rule.max > 0;
export function defaultRule(key: Ingredient, included: boolean): Rule {
  const cents = ({ freshBasil: 50, tomatoSauce: 60, mozzarella: 150, neapolitan: 200,
    calabrian: 200, freshMushrooms: 120, mushrooms: 120 } as Partial<Record<Ingredient, number>>)[key] ?? 100;
  const fixed = included && ["pizzaDough", "blend", "oil", "nutellaSpread"].includes(key);
  return { key, remove: included && !fixed, less: included && !fixed, max: fixed ? 0 : 3, cents };
}

export function defaults(item: MenuItem): Rule[] {
  const options = item.ingredients.map(key => defaultRule(key, true));
  if (item.category === "dessert") return options;
  const additions: Ingredient[] = ["mozzarella", "tomatoSauce", "freshBasil"];
  if (!item.ingredients.some(isSalami)) additions.push("neapolitan");
  if (!item.ingredients.includes("mushrooms")) additions.push("freshMushrooms");
  for (const key of additions) {
    if (!item.ingredients.includes(key)) options.push(defaultRule(key, false));
  }
  return options;
}

export function validRules(item: MenuItem, rules: unknown, labels: Record<Ingredient, unknown>): rules is Rule[] {
  if (!Array.isArray(rules) || rules.length > Object.keys(labels).length) return false;
  const seen = new Set<string>();
  for (const rule of rules) {
    if (!rule || typeof rule.key !== "string" || !Object.hasOwn(labels, rule.key) || seen.has(rule.key)) return false;
    seen.add(rule.key);
    if (typeof rule.less !== "boolean" || typeof rule.remove !== "boolean" ||
        !Number.isInteger(rule.max) || rule.max < 0 || rule.max > 3 ||
        !Number.isInteger(rule.cents) || rule.cents < 0 || rule.cents > 9999) return false;
    if (rule.key === "pizzaDough" && adjustable(rule)) return false;
    if (!item.ingredients.includes(rule.key) && (rule.less || rule.remove || !rule.max)) return false;
  }
  return item.ingredients.every(key => seen.has(key));
}

export function steps(rule: Rule) {
  return [...(rule.remove ? [-2] : []), ...(rule.less ? [-1] : []), 0,
    ...Array.from({ length: rule.max }, (_, i) => i + 1)];
}

export function quote(rules: Rule[], changes: Changes) {
  let cents = 0;
  for (const [key, value] of Object.entries(changes)) {
    const rule = rules.find(r => r.key === key);
    if (!rule || !steps(rule).includes(value)) return null;
    cents += Math.max(0, value) * rule.cents;
  }
  return cents;
}

export function changeKey(changes: Changes) {
  return Object.entries(changes).filter(([, value]) => value !== 0).sort(([a],[b]) => a.localeCompare(b));
}
