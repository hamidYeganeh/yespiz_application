"use client";

import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { isNewAppEntry, website } from "@/lib/app-entry";
import { LaunchScreen } from "./launch-screen";

// The session flag is only set outside the tabs, before entering them again.
const subscribe = () => () => {};
// First paint matches the target even before the client can read session storage.
const initialEntry = () => !website;

export function AppEntry({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const newEntry = useSyncExternalStore(subscribe, isNewAppEntry, initialEntry);
  return pathname === "/" && newEntry ? <LaunchScreen /> : children;
}
