"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isNewAppEntry } from "@/lib/app-entry";
import { LaunchArtwork } from "./launch-artwork";

export function LaunchScreen() {
  const router = useRouter();

  useEffect(() => {
    if (window.location.pathname === "/" && !isNewAppEntry()) return;
    router.replace("/auth/");
  }, [router]);

  return <LaunchArtwork />;
}
