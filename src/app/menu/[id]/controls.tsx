"use client";

import Image from "next/image";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { Ingredient, MenuItem } from "@/shared/base-menu";
import { adjustable, steps, type Changes, type Rule } from "@/shared/recipe-rules";
import { ingredientIcons } from "./dish-details";

const images: Partial<Record<Ingredient, string>> = {
  mozzarella: "mozzarella-cinematic", tomatoSauce: "tomatoSauce", freshBasil: "freshBasil",
  neapolitan: "pepperoni-cinematic", calabrian: "pepperoni-cinematic",
};

export function ToppingControls({ item, rules, changes, onChange }: {
  item: MenuItem;
  rules: Rule[];
  changes: Changes;
  onChange: (changes: Changes) => void;
}) {
  const format = useFormatter();
  const t = useTranslations("Application.menu");
  const money = (cents: number) => format.number(cents / 100, { style: "currency", currency: "EUR" });
  const base = rules.filter(rule => item.ingredients.includes(rule.key) && adjustable(rule));
  const optional = rules.filter(rule => !item.ingredients.includes(rule.key) && rule.max);
  const reset = <button type="button" disabled={!Object.keys(changes).length} onClick={() => onChange({})}>
    <RotateCcw size={14} /> {t("resetExtras")}
  </button>;

  function row(rule: Rule) {
    const { key, cents } = rule;
    const included = item.ingredients.includes(key);
    const choices = steps(rule);
    const value = choices.includes(changes[key] ?? 0) ? changes[key] ?? 0 : 0;
    const index = choices.indexOf(value);
    const title = t(key);
    const Icon = ingredientIcons[key];
    const label = value === -2 ? t("none") : value === -1 ? t("half") :
      value > 0 ? "+" + value : included ? t("regular") : "0";
    function select(next: number) {
      const updated = { ...changes };
      if (next === 0) delete updated[key];
      else updated[key] = next;
      onChange(updated);
    }
    return <div key={key} className="pantry-row recipe-row" data-amount={value < 0 ? "less" : value ? "more" : "base"}>
      {images[key] ? <Image src={`/menu/ingredients/${images[key]}.webp`} alt="" width={50} height={50} />
        : <span className="recipe-icon"><Icon size={22} strokeWidth={1.8} /></span>}
      <div>
        <h3>{title}</h3>
        <p>{value === -2 ? t("removed") : value === -1 ? t("halfPortion") :
          value > 0 ? "+" + money(cents * value) :
          rule.max ? t("portionPrice", { price: money(cents) }) : t("included")}</p>
      </div>
      <div className="recipe-stepper" role="group" aria-label={title}>
        <button type="button" aria-label={t("decrease") + " · " + title} disabled={index === 0}
          onClick={() => select(choices[index - 1])}><Minus size={16}/></button>
        <output aria-label={title} aria-live="polite"><span key={value}>{label}</span></output>
        <button type="button" aria-label={t("increase") + " · " + title} disabled={index === choices.length - 1}
          onClick={() => select(choices[index + 1])}><Plus size={17}/></button>
      </div>
    </div>;
  }
  return <>
    {!!base.length && <>
      <div className="pantry-label"><h2>{t("onPizza")}</h2>{reset}</div>
      {base.map(row)}
    </>}
    {!!optional.length && <>
      <div className="pantry-label"><h2>{t("extraToppings")}</h2>{!base.length && reset}</div>
      {optional.map(row)}
    </>}
  </>;
}
