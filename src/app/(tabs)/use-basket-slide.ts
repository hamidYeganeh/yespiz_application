"use client";

import { animate, useMotionValue, useTransform, type MotionStyle } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { Capacitor } from "@capacitor/core";
import { basketMotion } from "./basket-motion";

type Frame = { scroll: number; height: number; viewport: number; panelTop: number; footerHeight: number; initialLift: number };
type Gesture = { id: number; start: number; distance: number; moved: boolean };
export type BasketView = "basket" | "orders";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function attachedProgress(progress: number) {
  return (1 - (1 + 10 * progress) * Math.exp(-10 * progress)) / (1 - 11 * Math.exp(-10));
}

// Invert the detail screen's spring while dragging. The catalog tracks distance directly.
function attachedTime(progress: number) {
  if (progress === 0 || progress === 1) return progress;
  let start = 0;
  let end = 1;
  for (let step = 0; step < 16; step++) {
    const midpoint = (start + end) / 2;
    if (attachedProgress(midpoint) < progress) start = midpoint;
    else end = midpoint;
  }
  return (start + end) / 2;
}

function measureViewport(attached: boolean) {
  const viewport = window.innerHeight;
  const panelTop = attached
    ? Math.min(viewport * .26, Math.max(72, viewport * .15), 134)
    : Math.min(viewport * .18, Math.max(48, viewport * .08), 76);
  return { viewport, panelTop };
}

export function useBasketSlide(catalog: RefObject<HTMLElement | null>, {
  attached = false,
  scrollContainer,
  footer,
  onClosed,
}: {
  attached?: boolean;
  scrollContainer?: RefObject<HTMLElement | null>;
  footer?: RefObject<HTMLElement | null>;
  onClosed?: () => void;
} = {}) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<BasketView>("basket");
  const playhead = useMotionValue(0);
  const reveal = useTransform(playhead, time => attached ? attachedProgress(time) : time);
  const frozen = useRef<Frame | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const native = Capacitor.getPlatform() === "android";
  const [warm, setWarm] = useState(false);
  const layers = useRef<ReturnType<typeof basketMotion> | null>(null);
  const pending = useRef<(() => void) | null>(null);

  // Build the basket controls between interactions, not in the tap handler.
  useEffect(() => {
    if (!native || !window.requestIdleCallback) return;
    const idle = window.requestIdleCallback(() => setWarm(true), { timeout: 1200 });
    return () => window.cancelIdleCallback(idle);
  }, [native]);

  useLayoutEffect(() => {
    if (!native || !frame || !catalog.current) return;
    const motion = basketMotion(catalog.current);
    layers.current = motion;
    motion.seek(attached ? attachedProgress(playhead.get()) : playhead.get());
    const start = pending.current;
    pending.current = null;
    start?.();
    return () => {
      motion.dispose();
      layers.current = null;
    };
  }, [attached, catalog, frame, native, playhead]);

  useEffect(() => () => animation.current?.stop(), []);

  useEffect(() => {
    function resize() {
      if (!frozen.current) return;
      const next = { ...frozen.current, ...measureViewport(attached), footerHeight: footer?.current?.offsetHeight ?? 0 };
      if (next.viewport === frozen.current.viewport && next.footerHeight === frozen.current.footerHeight) return;
      // Android uses viewport-relative keyframes. Updating React's frame here
      // would discard the running animation when the system bars resize.
      if (native) {
        frozen.current = next;
        return;
      }
      next.initialLift = frozen.current.initialLift;
      frozen.current = next;
      setFrame(next);
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [attached, footer, native]);

  function freeze() {
    if (frozen.current) return frozen.current;
    // Continue from the visible Add confirmation instead of dropping it back to zero.
    const dock = !native && !attached && catalog.current?.parentElement?.querySelector(".basket-confirmation")
      ? footer?.current ?? catalog.current.querySelector(".feed-dock") : null;
    const transform = dock && getComputedStyle(dock).transform;
    const initialLift = transform && transform !== "none" ? Math.max(0, -new DOMMatrixReadOnly(transform).m42) : 0;
    const next = {
      ...measureViewport(attached),
      initialLift,
      scroll: scrollContainer?.current?.scrollTop ?? window.scrollY,
      height: native ? 0 : catalog.current?.offsetHeight ?? window.innerHeight,
      footerHeight: native ? 0 : footer?.current?.offsetHeight ?? 0,
    };
    if (initialLift) playhead.set(clamp(initialLift / (next.viewport - next.panelTop)));
    frozen.current = next;
    setFrame(next);
    return next;
  }

  function settle(expand: boolean) {
    animation.current?.stop();
    if (expand) freeze();
    else if (!frozen.current) return;
    // Keep the modal focus scope and backdrop active through dismissal.
    if (expand || !native) setOpen(expand);
    if (native && !layers.current) {
      // Start the clock after the sheet mounts, so rendering cannot eat the slide.
      pending.current = () => settle(expand);
      return;
    }
    const end = expand ? 1 : 0;
    const remaining = Math.abs((layers.current?.progress() ?? playhead.get()) - end);
    const finish = () => {
      if (expand) {
        if (frozen.current?.initialLift) {
          frozen.current = { ...frozen.current, initialLift: 0 };
          setFrame(frozen.current);
        }
        return;
      }
      frozen.current = null;
      setOpen(false);
      setFrame(null);
      setView("basket");
      onClosed?.();
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || remaining < .001) {
      playhead.jump(end);
      layers.current?.seek(end);
      finish();
      return;
    }
    if (layers.current) {
      layers.current.play(expand, () => {
        playhead.jump(end);
        finish();
      });
      return;
    }
    const duration = attached ? .52 / (expand ? 1 : 1.2) : expand ? .5 : .42;
    animation.current = animate(playhead, end, {
      duration: remaining * duration,
      ease: attached ? "linear" : expand ? [.32, .03, .17, 1] : [.42, 0, .28, 1],
      onComplete: finish,
    });
  }

  function cancelGesture(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;
    if (current.moved) settle(open);
  }

  const swipe = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick.current = false;
      const { viewport, panelTop } = frozen.current ?? measureViewport(attached);
      const distance = (layers.current?.progress() ?? reveal.get()) * (viewport - panelTop);
      gesture.current = { id: event.pointerId, start: event.clientY, distance, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      const distance = current.start - event.clientY;
      if (!current.moved) {
        if (open ? distance > -5 : distance < 5) return;
        current.moved = true;
        suppressClick.current = true;
        animation.current?.stop();
        if (!frozen.current) current.distance = freeze().initialLift;
        else if (layers.current) current.distance = layers.current.progress() * (frozen.current.viewport - frozen.current.panelTop);
      }
      const state = freeze();
      const progress = clamp((current.distance + distance) / (state.viewport - state.panelTop));
      layers.current?.seek(progress);
      playhead.set(attached ? attachedTime(progress) : progress);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      gesture.current = null;
      if (!current.moved) return;
      const state = frozen.current!;
      const threshold = Math.min(70, (state.viewport - state.panelTop) * .2);
      const distance = current.start - event.clientY;
      settle(open ? distance > -threshold : distance >= threshold);
    },
    onPointerCancel: cancelGesture,
    onLostPointerCapture: cancelGesture,
    onClick(event: MouseEvent<HTMLElement>) {
      if (event.detail === 0 || !suppressClick.current || (event.target as Element).closest("a, button, [role='tab']") !== event.currentTarget) return;
      suppressClick.current = false;
      event.preventDefault();
    },
  };

  const style = frame && !native ? {
    "--basket-progress": reveal,
    "--basket-start": frame.initialLift / (frame.viewport - frame.panelTop),
    "--basket-scroll": `${frame.scroll}px`,
    "--catalog-height": `${frame.height}px`,
    "--basket-viewport": `${frame.viewport}px`,
    "--basket-top": `${frame.panelTop}px`,
    "--basket-footer-height": `${frame.footerHeight}px`,
  } as MotionStyle : undefined;

  function openBasket(nextView: BasketView = "basket") {
    setView(nextView);
    settle(true);
  }

  // The Android backdrop intercepts touches and FocusScope contains keyboard
  // focus. Toggling inert on the whole catalog also restyles every menu card.
  return { frame, warm, open, hideCatalog: native && open, view, setView, style, swipe, openBasket, closeBasket: () => settle(false) };
}

export type BasketSwipe = ReturnType<typeof useBasketSlide>["swipe"];
