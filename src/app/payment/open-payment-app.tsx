"use client";

import { Capacitor } from "@capacitor/core";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
function canOpenApp() {
  const mobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return mobile && !Capacitor.isNativePlatform();
}

export function OpenPaymentApp({ reference, outcome, german }: {
  reference: string;
  outcome: "return" | "cancelled";
  german: boolean;
}) {
  const show = useSyncExternalStore(subscribe, canOpenApp, () => false);
  if (!show || !/^FIT[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(reference)) return null;
  const query = new URLSearchParams({ reference, outcome });
  return <p><a href={`com.yespiz.application://payment/return?${query}`}>
    {german ? "In der Yespiz-App öffnen" : "Open in the Yespiz app"}
  </a></p>;
}
