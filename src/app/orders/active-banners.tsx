"use client";
import { Button, Card } from "@heroui/react";
import { MapPin, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { useProfileValue } from "../profile/profile-data";
import { sampleOrders, type StoredOrder } from "./order-data";
import { orderHref } from "./order-href";
import Link from "next/link";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("order-cancelled", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("order-cancelled", listener);
  };
}
function Banner({ order }: { order: StoredOrder }) {
  const t = useTranslations("Application"),
    fmt = useFormatter();
  const [open, setOpen] = useState(false);
  const active = useSyncExternalStore(
    subscribe,
    () =>
      localStorage.getItem("yespiz-cancelled-" + order.reference) !== "yes" &&
      localStorage.getItem("yespiz-delivered-" + order.reference) !== "yes",
    () => false,
  );
  if (!active) return null;
  return (
    <Card className="my-3 grid gap-3 rounded-3xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>
            {t("orderList.active")} · #{order.reference}
          </strong>
          <p>
            {t("orderList.items", {
              count: Object.values(order.items ?? {}).reduce(
                (sum, n) => sum + n,
                0,
              ),
            })}{" "}
            · {fmt.number(order.total, { style: "currency", currency: "EUR" })}
          </p>
        </div>
        <Button
          variant="secondary"
          aria-expanded={open}
          onPress={() => setOpen(!open)}
        >
          {open ? <X size={18} /> : <MapPin size={18} />}{" "}
          {t(open ? "checkout.close" : "settings.viewMap")}
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <p>{order.address}</p>
            <Link href={orderHref(order.reference)}>
              {t("orderList.track")}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
export function ActiveOrders() {
  
  return <DemoActiveOrders />;
}


function DemoActiveOrders() {
  const [orders, , ready] = useProfileValue<StoredOrder[]>("orders", []);
  return (
    ready &&
    [...orders, ...sampleOrders]
      .filter((o) => (o.status ?? "active") === "active")
      .map((o) => <Banner key={o.reference} order={o} />)
  );
}
