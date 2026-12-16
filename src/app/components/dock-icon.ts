"use client";

import type { AnimationItem } from "lottie-web";
import { useEffect, useRef } from "react";
import home from "./home.json";
import cart from "./cart.json";
import search from "./search.json";

const assets = { home, cart, search };
const players = new WeakMap<Element, () => void>();

export function useDockPlayer(name: keyof typeof assets) {
  const host = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let disposed = false;
    let animation: AnimationItem | undefined;
    let pending = false;
    const play = () => {
      if (!animation?.isLoaded) {
        pending = true;
        return;
      }
      // The first seven frames of the Home export are still, then the easing barely moves.
      animation.goToAndPlay(name === "home" ? 10 : 0, true);
    };
    players.set(container, play);
    void import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (disposed) return;
      animation = lottie.loadAnimation({
        container, renderer: "svg", loop: false, autoplay: false,
        animationData: structuredClone(assets[name]),
      });
      animation.setSpeed(name === "home" ? 1.4 : animation.getDuration(false) / (name === "search" ? 1.1 : .42));
      animation.addEventListener("complete", () => animation?.goToAndStop(0, true));
      const ready = () => {
        if (pending && !disposed) play();
        pending = false;
      };
      if (animation.isLoaded) ready();
      else animation.addEventListener("DOMLoaded", ready);
    }).catch(() => { /* Keep the static icon if the player is unavailable. */ });
    return () => {
      disposed = true;
      animation?.destroy();
      players.delete(container);
    };
  }, [name]);
  return host;
}

export function playDockIcon(control: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = control.querySelector(".dock-player");
  if (host) {
    players.get(host)?.();
    if (host.parentElement?.classList.contains("dock-home-icon")) {
      host.parentElement.getAnimations().forEach(animation => animation.cancel());
      host.parentElement.animate([
        { transform: "translateY(0)" },
        { transform: "translateY(-2.5px)", offset: .36 },
        { transform: "translateY(0)" },
      ], { duration: 480, easing: "ease-in-out" });
    }
    return;
  }
  const icon = control.querySelector(".dock-pizza-icon");
  if (!icon) return;

  icon.getAnimations().forEach(animation => animation.cancel());
  icon.animate([{ maskPosition: "0% 50%" }, { maskPosition: "100% 50%" }], {
    duration: 1000,
    easing: "steps(33, end)",
  });
}
