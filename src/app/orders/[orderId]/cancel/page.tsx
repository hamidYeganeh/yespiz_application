import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { CancelLink } from "./cancel-link";

export const metadata = { referrer: "no-referrer" } as const;

export default async function Page({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <Suspense fallback={<LoadingSkeleton page layout="orders" />}><CancelLink orderId={orderId} /></Suspense>;
}

export async function generateStaticParams() { return [{orderId:"1"}, {orderId:"demo"}]; }
