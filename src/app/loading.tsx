"use client";

import { usePathname } from "next/navigation";
import { PageSkeleton } from "@/components/ui/loading-skeleton";
import { LaunchArtwork } from "./launch/launch-artwork";

export default function Loading() {
  const path = usePathname();
  // The root boundary can render before the auth segment's own fallback loads.
  if (path === "/auth" || path === "/auth/") return <LaunchArtwork />;
  return <PageSkeleton path={path} />;
}
