"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

// Older bookmarks now open the same sheet as the order history.
export function ReviewLink() {
  const router = useRouter();
  const reference = useSearchParams().get("order");
  useEffect(() => {
    const url = new URLSearchParams({ tab: "completed" });
    if (reference) url.set("review", reference);
    router.replace("/orders/?" + url);
  }, [reference, router]);
  return <LoadingSkeleton page layout="orders" />;
}
