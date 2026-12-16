"use client";
import { shoppingStorage } from "@/lib/app-entry";
import { useGuest } from "../components/guest-session";
import { useEffect, useEffectEvent, useState } from "react";

export const initialAccount = { name: "Andrew Ainsley", email: "yespiz@gmail.com", birth: "", gender: "male", photo: "/profile/andrew.png" };

export function useProfileValue<T>(key: string, fallback: T) {
  const guest = useGuest();
  const storageKey = "yespiz.profile." + key;
  const [value, setValue] = useState(fallback);
  const [ready, setReady] = useState(false);
  const initialValue = useEffectEvent(() => fallback);
  useEffect(() => {
    function refresh(event?: StorageEvent) {
      if (event?.key && event.key !== storageKey) return;
      try {
        const saved = shoppingStorage().getItem(storageKey);
        setValue(saved === null ? initialValue() : JSON.parse(saved));
      } catch { setValue(initialValue()); }
      setReady(true);
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [storageKey, guest]);
  function save(next: T | ((current: T) => T)) {
    let updated: T;
    if (typeof next === "function") {
      let current = value;
      try {
        const saved = shoppingStorage().getItem(storageKey);
        current = saved === null ? fallback : JSON.parse(saved);
      } catch { /* Use the visible value if saved data cannot be read. */ }
      updated = (next as (current: T) => T)(current);
    } else updated = next;
    shoppingStorage().setItem(storageKey, JSON.stringify(updated));
    setValue(updated);
    window.dispatchEvent(new StorageEvent("storage", { key: storageKey }));
  }
  return [value, save, ready] as const;
}
