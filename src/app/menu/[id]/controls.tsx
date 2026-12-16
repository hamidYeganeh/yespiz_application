"use client";

import type { Dispatch, SetStateAction } from "react";
import Image from "next/image";
import { RotateCcw } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { RollingCounter } from "../../components/rolling-counter";

export const extras = [
  { key: "mozzarella", art: "mozzarella-cinematic", grams: 30, cents: 150 },
  { key: "salami", art: "pepperoni-cinematic", grams: 20, cents: 200 },
  { key: "tomatoSauce", art: "tomatoSauce", grams: 20, cents: 60 },
] as const;

export const emptyPortions = () => extras.map(() => 0);

export function ToppingControls({ portions, setPortions }: {
  portions: number[];
  setPortions: Dispatch<SetStateAction<number[]>>;
}) {
  const format = useFormatter();
  const t = useTranslations("Application.menu");
  const money = (cents: number) => format.number(cents / 100, { style: "currency", currency: "EUR" });
  return <>
    <div className="pantry-label">
      <h2>{t("extraToppings")}</h2>
      <button disabled={!portions.some(Boolean)} onClick={() => setPortions(emptyPortions())}><RotateCcw size={14} /> {t("resetExtras")}</button>
    </div>
    {extras.map((extra, i) => {
      const value = portions[i];
      const title = t(extra.key);
      return <div className="pantry-row" key={extra.key} data-added={value > 0 || undefined}>
        <Image src={`/menu/ingredients/${extra.art}.webp`} alt="" width={54} height={54} />
        <div><h3>{title}</h3>
          <p>{extra.grams * (value || 1)} g · +{money(extra.cents * (value || 1))}{!value && ` ${t("each")}`}</p>
        </div>
        <RollingCounter start={value} value={value} max={3} label={title}
          lessLabel={`${t("decrease")} · ${title}`} moreLabel={`${t("increase")} · ${title}`}
          onChange={next => setPortions(prev => prev.map((v, j) => i === j ? next : v))} />
      </div>;
    })}
  </>;
}
