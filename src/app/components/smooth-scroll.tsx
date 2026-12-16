"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import "lenis/dist/lenis.css";

let wheelScroll: Lenis | undefined;

export function restoreCatalogScroll(top: number) {
  // A pushState tab change can precede Lenis's click listener. Cancel the
  // outgoing wheel animation before it overwrites the restored scroll offset.
  if (wheelScroll?.isScrolling === "smooth") {
    wheelScroll.stop();
    wheelScroll.start();
  }
  window.scrollTo({ top, behavior: "instant" });
}

export function SmoothScroll() {
  useEffect(() => {
    // Keep touch scrolling on the WebView compositor without a JS frame loop.
    if (matchMedia("(pointer: coarse)").matches) return;
    const scroll = new Lenis({
      autoRaf: true,
      allowNestedScroll: true,
      respectReducedMotion: true,
      stopInertiaOnNavigate: true,
      prevent: element => element.matches('[role="dialog"], dialog, .leaflet-container'),
    });
    wheelScroll = scroll;
    return () => {
      wheelScroll = undefined;
      scroll.destroy();
    };
  }, []);
  return null;
}
