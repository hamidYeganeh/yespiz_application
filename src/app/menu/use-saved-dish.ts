"use client";
import { shoppingStorage } from "@/lib/app-entry";
import { useSyncExternalStore } from "react";

import { menu } from "./[id]/catalog";

function subscribeSaved(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("dish-saved", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("dish-saved", listener);
  };
}

export function useSavedDish(id: string) {
  const key = `yespiz-saved-${id}`;
  const saved = useSyncExternalStore(subscribeSaved, () => shoppingStorage().getItem(key) === "1", () => false);
  return [saved, () => toggleSavedDish(id)] as const;
}

export function toggleSavedDish(id: string) {
    
    const key = `yespiz-saved-${id}`;
    if (shoppingStorage().getItem(key) === "1") shoppingStorage().removeItem(key);
    else shoppingStorage().setItem(key, "1");
    window.dispatchEvent(new Event("dish-saved"));
}

function savedIds() {
  return menu.filter(({id}) => shoppingStorage().getItem("yespiz-saved-" + id) === "1").map(({id}) => id).join(",");
}

export function useSavedDishIds() {
  const ids = useSyncExternalStore(subscribeSaved, savedIds, () => null);
  if (ids === null) return null;
  return ids ? ids.split(",") : [];
}

