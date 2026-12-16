import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { memo, useState, type ReactNode } from "react";
import { maxLineQuantity } from "@/lib/basket-limits";
import { RollingCounter } from "../components/rolling-counter";
import { basketErrorKey, readConfiguredBasket, saveConfiguredBasket, setBasketItemQuantity } from "./cart";
import type { useBasketContents } from "./basket-bar";
import "./basket-line.css";
import { sideImage } from "./sides";

type Line = ReturnType<typeof useBasketContents>["lines"][number];

export const BasketLine = memo(function BasketLine({ line, editable, children, options, name, image, price = line.price }: {
  line: Line; editable: boolean; children?: ReactNode; options?: string; name?: string; image?: string; price?: number;
}) {
  const t = useTranslations("Application.menu");
  const format = useFormatter();
  const [error, setError] = useState(false);
  const { item, custom, quantity } = line;
  const title = name ?? (item ? t(item.key) : custom?.name);
  const details = options ?? (custom && [custom.size, ...custom.toppings.map(v => "+" + v),
    ...custom.removed.map(v => "−" + v)].filter(Boolean).join(" · "));
  const money = (value: number) => format.number(value, {style: "currency", currency: "EUR"});

  function update(next: number) {
    try {
      if (custom) {
        saveConfiguredBasket(readConfiguredBasket().flatMap(entry =>
          entry.key !== line.key ? [entry] : next ? [{ ...entry, quantity: next }] : []));
      } else if (setBasketItemQuantity(line.key, next)) {
        setError(true);
        return false;
      }
      setError(false);
    } catch {
      setError(true);
      return false;
    }
  }

  return <li className="order-line" data-editable={editable || undefined}>
    <Image src={image ?? item?.image ?? sideImage(custom?.id) ?? "/orders/pizza.webp"} alt="" width={100} height={100} />
    <div className="order-line-copy">
      <strong>{title}</strong>
      {details && <small>{details}</small>}
      {!editable && <small>{quantity} × {money(price)}</small>}
    </div>
    <b>{money(price * quantity)}</b>
    {editable && <div className="order-line-actions">
      <RollingCounter max={maxLineQuantity} start={quantity} value={quantity}
        label={t("quantity")+" · "+title} lessLabel={t("decrease")+" · "+title}
        moreLabel={t("increase")+" · "+title} onChange={update} />
      {children}
    </div>}
    {error && <small role="alert">{t(basketErrorKey.unavailable)}</small>}
  </li>;
});
