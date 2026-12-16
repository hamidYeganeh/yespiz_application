"use client";

import { useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { animate } from "motion/react";
import { maxLineQuantity } from "@/lib/basket-limits";
import { RollingCounter } from "../components/rolling-counter";
import { CatalogPreviewContext } from "../components/catalog-preview-context";
import { addBasketItems, basketErrorKey, readBasket, setBasketItemQuantity, subscribeBasket, type BasketAddError } from "../payment/cart";
import { pizzaDropOrigin, playPizzaDrop } from "../payment/pizza-drop";
import "./card-basket-control.css";

export function CardBasketControl({ id, name, image }: {
  id: string;
  name: string;
  image: string;
}) {
  const t = useTranslations("Application.menu");
  const quantity = useSyncExternalStore(subscribeBasket, () => readBasket()[id] ?? 0, () => 0);
  const catalog = useContext(CatalogPreviewContext);
  const [error, setError] = useState<BasketAddError | null>(null);
  const control = useRef<HTMLDivElement>(null);
  const focusOnChange = useRef(false);
  const pressedAdd = useRef<HTMLButtonElement>(null);
  const plus = useRef<SVGSVGElement>(null);
  const animateAddition = useRef(false);

  useLayoutEffect(() => {
    // The first tap replaces the button. Animate the incoming plus after that swap.
    if (animateAddition.current && plus.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void animate(plus.current, { transform: [
        "rotate(-90deg) scale(.6)", "rotate(9deg) scale(1.2)", "rotate(0deg) scale(1)",
      ] }, { duration: .32, ease: "easeOut" });
    }
    animateAddition.current = false;
    if (!focusOnChange.current) return;
    focusOnChange.current = false;
    control.current?.querySelector<HTMLElement>(quantity ? "[role=spinbutton]" : "button")?.focus({ preventScroll: true });
  }, [quantity]);

  return <div ref={control} className="card-basket-control">
    {quantity > 0
      ? <RollingCounter min={0} max={maxLineQuantity} start={quantity} value={quantity} corner={24}
        icons={{
          less: <Minus size={17} strokeWidth={2.5} aria-hidden="true" />,
          more: <Plus ref={plus} size={18} strokeWidth={2.75} aria-hidden="true" />,
        }}
        label={`${t("quantity")} · ${name}`} lessLabel={t("decrease")} moreLabel={t("increase")}
        onChange={next => {
          focusOnChange.current = next === 0 && Boolean(control.current?.contains(document.activeElement));
          const result = setBasketItemQuantity(id, next);
          animateAddition.current = !result && next > quantity;
          setError(result);
          if (result) focusOnChange.current = false;
          else if (next > quantity && control.current) catalog?.confirmAddition(id, pizzaDropOrigin(control.current));
          return !result;
        }} />
      : <button type="button" className="card-basket-add" aria-label={t("addDish", { name })}
        onPointerDown={event => {
          if (event.isPrimary && event.button === 0) pressedAdd.current = event.currentTarget;
        }}
        onPointerCancel={() => { pressedAdd.current = null; }}
        onClick={event => {
          // A touch on the last minus can end on this newly mounted button.
          const activated = event.detail === 0 || pressedAdd.current === event.currentTarget;
          pressedAdd.current = null;
          if (!activated) return;
          const origin = pizzaDropOrigin(event.currentTarget);
          focusOnChange.current = event.detail === 0;
          const result = addBasketItems({ [id]: 1 });
          animateAddition.current = !result;
          setError(result);
          if (result) focusOnChange.current = false;
          else if (catalog) catalog.confirmAddition(id, origin);
          else playPizzaDrop(image, origin);
        }}><Plus aria-hidden="true" size={21} strokeWidth={2.75} /><span className="card-add-label">{t("addToBasket")}</span></button>}
    {error && <p className="card-basket-error" role="alert">{t(basketErrorKey[error], { max: maxLineQuantity })}</p>}
  </div>;
}
