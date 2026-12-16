"use client";

import { useEffect, useState } from "react";
import { shoppingStorage } from "@/lib/app-entry";
import { useGuest } from "../components/guest-session";
import { useProfileValue } from "../profile/profile-data";
import { demoDuration, milestones, sampleOrders, type OrderStatus, type StoredOrder } from "./order-data";

export function trackingStart(order: Pick<StoredOrder, "date" | "scheduledAt" | "reference">) {
  return Date.parse(order.scheduledAt ?? "") || Date.parse(order.date) ||
    Number(shoppingStorage().getItem("yespiz-tracking-start-" + order.reference));
}

export function orderStatus(order: StoredOrder, now: number, start = trackingStart(order)): OrderStatus {
  const storage = shoppingStorage();
  if (order.status === "cancelled" || storage.getItem("yespiz-cancelled-" + order.reference) === "yes") return "cancelled";
  if (storage.getItem("yespiz-delivered-" + order.reference) === "yes" ||
      (start && now >= start + demoDuration)) return "completed";
  return order.status ?? "active";
}

function resolveOrders(source: StoredOrder[], now: number) {
  let next = Infinity;
  const orders = source.map(order => {
    const start = trackingStart(order);
    const status = orderStatus(order, now, start);
    const elapsed = now - start;
    const running = status === "active" && !!start;
    const stage = !running ? "received" : elapsed < 0 ? "scheduled" :
      milestones.findLast(step => elapsed >= step.at * demoDuration)!.label;
    if (running) {
      const upcoming = milestones.find(step => elapsed < step.at * demoDuration);
      if (upcoming) next = Math.min(next, start + upcoming.at * demoDuration);
    }
    return { ...order, status, journey: stage, running } as const;
  });
  return { orders, next };
}

export type TrackedOrder = ReturnType<typeof resolveOrders>["orders"][number];

export function useOrders() {
  const guest = useGuest();
  const [saved,,ready] = useProfileValue<StoredOrder[]>("orders", []);
  const [snapshot, setSnapshot] = useState<{ guest: boolean; orders: TrackedOrder[] }>();

  useEffect(() => {
    if (!ready) return;
    const source = guest ? saved : [...saved, ...sampleOrders];
    // One wake-up at the next milestone, even when several deliveries are active.
    function refresh() {
      window.clearTimeout(timer);
      const { orders, next } = resolveOrders(source, Date.now());
      setSnapshot({ guest, orders });
      if (Number.isFinite(next)) timer = window.setTimeout(refresh, Math.min(next - Date.now(), 2147483647));
    }
    let timer = window.setTimeout(refresh, 0);
    window.addEventListener("storage", refresh);
    window.addEventListener("order-cancelled", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("order-cancelled", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [guest, saved, ready]);

  if (!ready || snapshot?.guest !== guest) return { orders: [], ready: false };
  return { orders: snapshot.orders, ready: true };
}

export function useOrder(reference: string) {
  const { orders, ready } = useOrders();
  const order = orders.find(entry => entry.reference === reference);
  return { order, ready, status: order?.status ?? "active" };
}
