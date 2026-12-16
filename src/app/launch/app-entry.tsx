"use client";

import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { isNewAppEntry } from "@/lib/app-entry";
import { LaunchScreen } from "./launch-screen";

// The session flag is only set outside the tabs, before entering them again.
const subscribe = () => () => {};
// Export the public storefront at / so it is available before hydration.
const initialEntry = () => false;

export function AppEntry({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const newEntry = useSyncExternalStore(subscribe, isNewAppEntry, initialEntry);
  return pathname === "/" && newEntry ? <LaunchScreen /> : children;
}
