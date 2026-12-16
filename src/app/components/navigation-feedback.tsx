"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from "@capacitor/core";
import { useTheme } from "next-themes";
import { Toaster } from "sileo";
import "sileo/styles.css";
import { PageSkeleton } from "@/components/ui/loading-skeleton";
import "./navigation-feedback.css";

function routeKey(path: string, search: string) {
  return path.replace(/\/$/, "") + "?" + search;
}

function handleAndroidBack(event: Event) {
  const sheets = document.querySelectorAll("dialog[open]");
  const top = sheets.item(sheets.length - 1);
  if (top) {
    event.preventDefault();
    const previous = top.querySelector<HTMLButtonElement>("[data-android-back]");
    if (previous) previous.click();
    else top.dispatchEvent(new Event("cancel", { cancelable: true }));
    return;
  }
  const close = document.querySelector<HTMLElement>('[role="dialog"]:not([inert]) [data-android-back]');
  if (close) {
    event.preventDefault();
    close.click();
  }
}

export function NavigationFeedback() {
  const current = routeKey(usePathname(), useSearchParams().toString());
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  const darkHeader = dark || current.startsWith("/auth") || /^\/menu\/\d+\?/.test(current);
  useLayoutEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    document.documentElement.dataset.android = "";
    void SystemBars.setStyle({ bar: SystemBarType.StatusBar, style: darkHeader ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  }, [darkHeader]);
  useLayoutEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    void SystemBars.setStyle({ bar: SystemBarType.NavigationBar, style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  }, [dark]);
  const [pending, setPending] = useState<string | null>(null);

  useLayoutEffect(() => {
    let reveal: number;
    let expiry: number;

    function finish() {
      window.clearTimeout(reveal);
      window.clearTimeout(expiry);
      setPending(null);
    }

    function start(event: Event) {
      const url = new URL((event as CustomEvent<string>).detail, location.href);
      finish();
      if (url.origin !== location.origin || routeKey(url.pathname, url.searchParams.toString()) === current) return;

      // Static exports can wait for the destination bundle before mounting loading.tsx.
      reveal = window.setTimeout(() => setPending(url.pathname), 160);
      // A cancelled or failed transition may never commit another URL.
      expiry = window.setTimeout(finish, 15000);
    }

    window.addEventListener("yespiz-back", handleAndroidBack);
    window.addEventListener("yespiz-navigation", start);
    window.addEventListener("pageshow", finish);
    return () => {
      window.removeEventListener("yespiz-back", handleAndroidBack);
      window.removeEventListener("yespiz-navigation", start);
      window.removeEventListener("pageshow", finish);
      finish();
    };
  }, [current]);

  return <>
    <Toaster position="top-center" theme={dark ? "dark" : "light"}
      offset={{ top: "calc(env(safe-area-inset-top) + 1rem)" }} />
    {pending && <div className="navigation-pending"><PageSkeleton path={pending} /></div>}
  </>;
}
