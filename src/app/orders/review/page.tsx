import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { ReviewLink } from "./review-link";
export const metadata = { title: "Order review", referrer: "no-referrer" } as const;
export default function Page() {
  return <Suspense fallback={<LoadingSkeleton page layout="orders" />}><ReviewLink /></Suspense>;
}
