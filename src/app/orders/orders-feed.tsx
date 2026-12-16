"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { Button, Card, Tabs } from "@heroui/react";
import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { Check, ChevronRight, CircleX, House, MapPin, Pizza, RotateCw, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { sideImage } from "../payment/sides";
import { menu } from "../menu/[id]/catalog";
import { addBasketItems, basketErrorKey, type BasketAddError } from "../payment/cart";
import { maxLineQuantity } from "@/lib/basket-limits";
import { useOrders, type TrackedOrder } from "./use-order";
import { orderHref, orderNumber } from "./order-href";
import { retiredNames, type StoredOrder, type OrderStatus } from "./order-data";
import "./orders.css";

const tabs = ["active", "completed", "cancelled"] as const;

function OrderJourney({ order }: { order: TrackedOrder }) {
  const t = useTranslations("Application.order");
  const stage = order.journey;
  return <div className="order-journey" data-stage={stage}>
    <div className="order-journey-label">
      <strong role="status">{t(stage)}</strong>
      <span>#{orderNumber(order.reference)}</span>
    </div>
    <div className="order-route" aria-hidden="true">
      <div className="order-route-track">
        <div className="order-route-fill">
          <span className="order-route-pizza"><Pizza size={17} strokeWidth={2.2} /></span>
        </div>
      </div>
      <House size={17} />
    </div>
  </div>;
}

export function OrdersFeed({ status: tab, onStatusChange, onCancel, onReview }: {
  status: OrderStatus;
  onStatusChange: (status: OrderStatus) => void;
  onCancel: (reference: string) => void;
  onReview: (reference: string) => void;
}) {
  const t = useTranslations("Application");
  const fmt = useFormatter();
  const router = useRouter();
  const { orders, ready } = useOrders();
  const [reorderError, setReorderError] = useState<{ reference: string; error: BasketAddError } | null>(null);
  const visible = orders.filter(order => order.status === tab);
  function reorder(order: StoredOrder) {
    const items = Object.fromEntries(Object.entries(order.items ?? {}).filter(([, quantity]) => quantity > 0));
    const error = addBasketItems(items, order.configuredItems);
    setReorderError(error ? { reference: order.reference, error } : null);
    if (error) return;
    router.push("/payment", { transitionTypes: ["slide"] });
  }
  return (
    <Tabs selectedKey={tab} onSelectionChange={key => onStatusChange(key as OrderStatus)}>
      <SlidingTabList value={tab} label={t("home.orders")} className="orders-tabs"
        items={tabs.map(key => [key, t(`orderList.${key}`)])}>
        <div className="orders-list">
          {!ready && <LoadingSkeleton />}
          {ready && !visible.length && <div className="orders-empty">
            <Image className="order-scooter" src="/empty/order-scooter.webp" width={576} height={384} alt="" />
            <h2>{t(({active:"orderList.emptyActive", completed:"orderList.emptyCompleted", cancelled:"orderList.emptyCancelled"} as const)[tab])}</h2>
            {tab === "active" && <p>{t("orderList.trackingHint")}</p>}
          </div>}
          {(ready) && visible.map(order => {
            const lines = Object.entries(order.items ?? {}).filter(([,qty]) => qty > 0);
            const configured = order.configuredItems ?? [];
            const dish = menu.find(item => item.id === (lines[0]?.[0] ?? configured[0]?.id));
            const count = lines.reduce((sum,[,qty]) => sum + qty, 0) + configured.reduce((sum, item) => sum + item.quantity, 0);
            const date = new Date(order.date);
            const name = dish ? t(`menu.${dish.key}`) : retiredNames[lines[0]?.[0]] ?? configured[0]?.name ?? t("orderList.details");
            const total = fmt.number(order.total, {style:"currency",currency:"EUR",maximumFractionDigits:2,minimumFractionDigits:0});
            const photo = <Image width={120} height={120} src={dish?.image ?? sideImage(configured[0]?.id) ?? "/orders/pizza.webp"} alt="" />;
            const when = Number.isFinite(date.getTime())
              ? fmt.dateTime(date, { day: "numeric", month: "short", year: "numeric" })
              : `#${orderNumber(order.reference)}`;
            return <Card className="orders-card" key={order.reference} data-status={tab}>
              {tab === "active" ? <>
                <Link className="orders-summary" href={orderHref(order.reference)} transitionTypes={["slide"]}>
                  {photo}
                  <div>
                    <h2>{name}</h2>
                    <p>{count ? t("orderList.items",{count}) : when}{order.distance ? " · " + fmt.number(order.distance) + " km" : ""}</p>
                  </div>
                  <div className="order-total">
                    <b>{total}</b>
                    <span><Check size={13} strokeWidth={2.5} aria-hidden="true" />{t("orderList.paid")}</span>
                  </div>
                </Link>
                <OrderJourney order={order} />
                <div className="orders-actions">
                  <button type="button" aria-haspopup="dialog" onClick={() => onCancel(order.reference)}>
                    <CircleX size={15} aria-hidden="true" />{t("orderList.cancel")}
                  </button>
                  <Link className="order-track" href={orderHref(order.reference)} transitionTypes={["slide"]}>
                    <MapPin size={15} aria-hidden="true" />{t("orderList.track")}
                  </Link>
                </div>
              </> : (
                <Link className="order-history-summary" href={orderHref(order.reference)}>
                  {photo}
                  <div>
                    <h2>{name}</h2>
                    <p>{count > 0 && <>{t("orderList.items", {count})} · </>}{when}</p>
                  </div>
                  <b>{total}</b>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              )}
              {tab === "completed" && <div className="order-history-actions">
                <button type="button" aria-haspopup="dialog" onClick={() => onReview(order.reference)}>
                  <Star size={16} aria-hidden="true" />{t("orderList.review")}
                </button>
                {count > 0 && <Button variant="ghost" onPress={() => reorder(order)}>
                  <RotateCw size={16} aria-hidden="true" />{t("orderList.again")}
                </Button>}
              </div>}
              {reorderError?.reference === order.reference && <p role="alert">{t(`menu.${basketErrorKey[reorderError.error]}`, { max: maxLineQuantity })}</p>}
            </Card>;
          })}
        </div>
      </SlidingTabList>
    </Tabs>
  );
}
