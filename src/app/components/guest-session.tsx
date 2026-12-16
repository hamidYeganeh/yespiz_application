"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isGuest } from "@/lib/app-entry";
import { PageSkeleton } from "@/components/ui/loading-skeleton";

const Guest = createContext(false);
export const useGuest = () => useContext(Guest);

function subscribe(notify: () => void) {
  window.addEventListener("yespiz-entry", notify);
  window.addEventListener("pageshow", notify);
  return () => {
    window.removeEventListener("yespiz-entry", notify);
    window.removeEventListener("pageshow", notify);
  };
}

export function GuestSession({ children }: { children: ReactNode }) {
  const guest = useSyncExternalStore<boolean | null>(subscribe, isGuest, () => null);
  const path = usePathname().replace(/\/$/, "");
  const router = useRouter();
  const privatePage = /^\/(notifications|orders\/1)(?:\/|$)/.test(path) ||
    (path.startsWith("/profile/") && !/^\/profile\/(favorites|offers|help)(?:\/|$)/.test(path));

  useEffect(() => {
    if (guest && privatePage) router.replace("/auth/");
  }, [guest, privatePage, router]);

  // Avoid showing account data during hydration or when returning via browser history.
  if (privatePage && guest !== false) return <PageSkeleton path={path} />;
  return <Guest.Provider value={guest ?? true}>{children}</Guest.Provider>;
}
