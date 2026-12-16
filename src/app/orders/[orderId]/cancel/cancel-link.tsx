"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

// Keep previously shared cancellation URLs working without a second cancellation UI.
export function CancelLink({ orderId }: { orderId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const reference = orderId === "demo" ? params.get("ref") : orderId;
  useEffect(() => {
    router.replace(reference ? `/orders/?cancel=${encodeURIComponent(reference)}` : "/orders/");
  }, [reference, router]);
  return <LoadingSkeleton page layout="orders" />;
}
