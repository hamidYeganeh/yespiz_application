"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { groups } from "./menu-filters";
import { MenuBrowser } from "./menu-browser";
import { menuViewKey } from "./menu-session";
import "./menu-browser.css";

export function MenuTab() {
  return <Suspense fallback={<LoadingSkeleton layout="menu" />}><MenuRoute /></Suspense>;
}

function MenuRoute() {
  const path = usePathname().replace(/\/$/, "");
  const search = useSearchParams().toString();
  const [menuSearch, setMenuSearch] = useState(path === "/menu" ? search : "");
  if (path === "/menu" && search !== menuSearch) setMenuSearch(search);
  const query = new URLSearchParams(menuSearch);
  const category = query.get("category");
  const taste = query.get("taste");
  return <MenuBrowser key={menuViewKey(menuSearch)} sessionKey={menuSearch} openSearch={query.get("search") === "true" && path === "/menu"}
    recommended={query.get("recommended") === "true"} initialQuery={query.get("q")?.trim() ?? ""}
    promo={query.get("promo") === "true"} category={groups.cuisines.find(group => group === category) ?? ""}
    initialTaste={taste === "spicy" || taste === "vegetarian" ? taste : ""} />;
}
