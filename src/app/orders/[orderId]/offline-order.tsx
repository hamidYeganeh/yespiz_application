"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { menu } from "@/shared/base-menu";
import { retiredNames } from "../order-data";
import { sideImage } from "../../payment/sides";
import Image from "next/image";
import { useEffect, useState } from "react";
import { CalendarDays, Check, CircleCheck, CircleX, Copy, CreditCard, MapPin, Star } from "lucide-react";
import { Button } from "@heroui/react";
import { BackIcon } from "@/shared/icons/back-icon";
import { orderNumber } from "../order-href";
import { OrderReviewSheet } from "../review/review-form";
import "./receipt.css";
import { BackLink } from "../../components/back-link";
import { ButtonLink } from "../../components/button-link";
import { useOrder } from "../use-order";
import { OrderTracking } from "./tracking";

export function OfflineOrder() {
  const t = useTranslations("Application");
  const format = useFormatter();
  const reference = useSearchParams().get("ref") || "1";
  const { order, ready, status } = useOrder(reference);
  const [reviewOpen, setReviewOpen] = useState(false);
  if (!ready) return <LoadingSkeleton page layout="checkout" />;
  if (!order) return <main className="order-details list-empty">
    <AnimatedTitle>{t("orderList.unavailable")}</AnimatedTitle>
    <p role="status">{t("orderList.unavailableHelp")}</p>
    <ButtonLink href="/orders/">{t("checkout.viewOrders")}</ButtonLink>
  </main>;
  if (status === "active") return <OrderTracking orderId={reference} order={order} />;

  const date = new Date(order.date);
  const items = [
    ...Object.entries(order.items ?? {}).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => {
      const item = menu.find(entry => entry.id === id);
      return { key: "base-" + id, quantity, name: item ? t(`menu.${item.key}`) : retiredNames[id] ?? id, image: item?.image, options: "" };
    }),
    ...(order.configuredItems ?? []).map(line => ({
      key: line.key,
      name: line.name,
      quantity: line.quantity,
      image: menu.find(entry => entry.id === line.id)?.image ?? sideImage(line.id),
      options: [line.size, ...(line.toppings ?? []).map(name => "+" + name),
        ...(line.removed ?? []).map(name => "−" + name)].filter(Boolean).join(" · "),
    })),
  ];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const completed = status === "completed";
  const StatusIcon = completed ? CircleCheck : CircleX;
  return <main className="order-details">
    <header>
      <BackLink href={`/orders/?tab=${status}`} parents={["/orders"]} aria-label={t("profile.back")}><BackIcon /></BackLink>
      <AnimatedTitle>{t("orderList.details")}</AnimatedTitle>
      <TrackingCode key={reference} reference={reference} />
    </header>
    <section className="receipt-hero" data-status={status} aria-label={t("orderList.summary")}>
      <span role="status"><StatusIcon size={16} aria-hidden />{t(`orderList.${status}`)}</span>
      <small>{t("orderList.orderTotal")}</small>
      <strong>{format.number(order.total, { style: "currency", currency: "EUR" })}</strong>
      <Image src={items[0]?.image ?? "/orders/pizza.webp"} alt="" width={300} height={300} loading="eager" />
    </section>
    <dl className="receipt-facts">
      {Number.isFinite(date.getTime()) && <div>
        <dt><CalendarDays size={19} aria-hidden />{t("checkout.paymentDate")}</dt>
        <dd><time dateTime={order.date}>{format.dateTime(date, { dateStyle: "medium", timeStyle: "short" })}</time></dd>
      </div>}
      {order.address && <div>
        <dt><MapPin size={19} aria-hidden />{t("orderList.delivery")}</dt>
        <dd>{order.address}</dd>
      </div>}
      {order.paymentMethod && <div>
        <dt><CreditCard size={19} aria-hidden />{t("checkout.payment")}</dt>
        <dd>{order.paymentMethod}</dd>
      </div>}
    </dl>
    {count > 0 && <section className="receipt-items">
      <h2>{t("orderList.summary")} <span>{t("orderList.items", { count })}</span></h2>
      <ul>{items.map(line => <li key={line.key}>
        <Image src={line.image ?? "/orders/pizza.webp"} width={48} height={48} alt="" />
        <div>{line.name}{line.options && <small>{line.options}</small>}</div>
        <b>× {line.quantity}</b>
      </li>)}</ul>
    </section>}
    {completed && <footer>
      <Button fullWidth aria-haspopup="dialog" onPress={() => setReviewOpen(true)}>
        <Star size={19} aria-hidden />{t("orderList.review")}
      </Button>
    </footer>}
    {reviewOpen && completed && <OrderReviewSheet key={reference} reference={reference} onClose={() => setReviewOpen(false)} />}
  </main>;
}

function TrackingCode({ reference }: { reference: string }) {
  const t = useTranslations("Application");
  const [result, setResult] = useState<"copied" | "manual" | null>(null);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = window.setTimeout(() => setResult(null), 2000);
    return () => window.clearTimeout(timer);
  }, [result]);
  return <>
    <button className="receipt-code" type="button" title={reference}
      aria-label={t("orderList.copyReference") + " " + reference} onClick={async () => {
        try {
          await navigator.clipboard.writeText(reference);
          setResult("copied");
        } catch { setResult("manual"); }
      }}>
      <span aria-live="polite">{result === "copied" ? t("offerTicket.copied") : "#" + orderNumber(reference)}</span>
      {result === "copied" ? <Check size={16} /> : <Copy size={16} />}
    </button>
    {result === "manual" && <p className="receipt-reference" role="status">{t("settings.copyManually")} {reference}</p>}
  </>;
}
