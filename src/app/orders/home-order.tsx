"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { sideImage } from "../payment/sides";
import { menu } from "@/shared/base-menu";
import { Icon } from "@/shared/icons/icon";
import { useOrders } from "./use-order";
import { orderHref, orderNumber } from "./order-href";

const OrderLink = motion.create(Link);

export function HomeOrder() {
  const t = useTranslations("Application");
  const reduce = useReducedMotion();
  const { orders } = useOrders();
  // Untimed examples only start when their tracking screen is opened.
  const order = orders.find(item => item.running && item.journey !== "scheduled")
    ?? orders.find(item => item.running);
  const dish = order && menu.find(item => (order.items?.[item.id] ?? 0) > 0 ||
    order.configuredItems?.[0]?.id === item.id);

  return <AnimatePresence mode="wait">
    {order && <OrderLink key={order.reference} className="home-order-card"
      href={orderHref(order.reference)} transitionTypes={["slide"]}
      initial={{ opacity: 0, y: reduce ? 0 : 28, scale: reduce ? 1 : .97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduce ? 0 : .42, ease: [.2, .8, .22, 1] }}
      exit={{ opacity: 0, y: reduce ? 0 : 16, pointerEvents: "none", transition: { duration: reduce ? 0 : .22 } }}>
      <Image className="home-order-photo" src={dish?.image ?? sideImage(order.configuredItems?.[0]?.id) ?? "/orders/pizza.webp"} alt="" width={80} height={80} />
      <span className="home-order-copy">
        <small>{t("home.activeOrder", { reference: orderNumber(order.reference) })}</small>
        <strong aria-live="polite"><span key={order.journey}>{t(`order.${order.journey}`)}</span></strong>
      </span>
      <span className="home-order-action">{t("home.trackOrder")} <Icon name="chevron-right" /></span>
    </OrderLink>}
  </AnimatePresence>;
}
