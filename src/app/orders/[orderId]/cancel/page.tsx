import { CancelOrder } from "./cancel-order";

import { Suspense } from "react";
import { OfflineOrder } from "../offline-order";
import "../../../payment/checkout.css";

export const metadata = { referrer: "no-referrer" } as const;

export default async function Page({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  
  if (orderId === "demo") return <Suspense><OfflineOrder cancel /></Suspense>;
  return <CancelOrder orderId={orderId} />;
}

export async function generateStaticParams() { return [{orderId:"1"}, {orderId:"demo"}]; }
