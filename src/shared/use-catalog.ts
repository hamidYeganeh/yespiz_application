"use client";

import { useMemo, useSyncExternalStore } from "react";
import { drinks, menu } from "./base-menu";

const key = "yespiz.demo.menu-prices.v1";
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

function snapshot() {
  try { return localStorage.getItem(key) ?? ""; }
  catch { return ""; }
}

function valid(cents: number) {
  return Number.isSafeInteger(cents) && cents >= 1 && cents <= 99999;
}

function readPrices(raw: string): Record<string, number> {
  try {
    const data = JSON.parse(raw);
    return Object.fromEntries(Object.entries(data).filter((pair): pair is [string, number] => typeof pair[1] === "number" && valid(pair[1])));
  } catch { return {}; }
}

export function savePrice(id: string, cents: number | null) {
  const prices = readPrices(snapshot());
  if (cents === null) delete prices[id];
  else if (valid(cents)) prices[id] = cents;
  else throw new Error("Invalid price");
  localStorage.setItem(key, JSON.stringify(prices));
  window.dispatchEvent(new Event("storage"));
}

export function useCatalog() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => {
    const prices = readPrices(raw);
    return {
      prices,
      menu: menu.map(item => prices[item.id] ? {
        ...item, price: prices[item.id] / 100, originalPrice: undefined,
      } : item),
      drinks: drinks.map(item => prices[item.id] ? { ...item, price: prices[item.id] } : item),
    };
  }, [raw]);
}
