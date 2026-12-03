import { notFound } from "next/navigation";
import { OrderTracking } from "./tracking";
import "./order.css";

import { Suspense } from "react";
import { OfflineOrder } from "./offline-order";
import "../../payment/checkout.css";

export const metadata = { referrer: "no-referrer" } as const;

export default async function OrderPage({
  params,
}: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  
  if (orderId === "demo") return <Suspense><OfflineOrder /></Suspense>;
  if (orderId !== "1" && !/^FIT\d{10}$/.test(orderId)) notFound();
  return <OrderTracking orderId={orderId} />;
}

export async function generateStaticParams() { return [{orderId:"1"}, {orderId:"demo"}]; }
