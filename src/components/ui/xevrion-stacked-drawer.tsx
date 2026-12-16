"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { Capacitor } from "@capacitor/core";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type PointerEvent, type Ref } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { X } from "lucide-react";
import { cx } from "tailwind-variants";
import "./xevrion-stacked-drawer.css";

// Adapted from the supplied Xevrion stacked drawer for full-height, scrollable app screens.
// Match the server snapshot during hydration, then follow the device preference.
const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// The first sheet stops this far below the viewport's top, and each nested one
// a step lower, so every layer behind keeps a sliver showing above the next.
const FIRST_TOP = 40;
const STEP = 18;
// Pushed back: the page drops by one step so its top peeks out above the
// first sheet, the way iOS tucks the presenting screen behind a sheet.
const BASE_DROP = 18;
const PUSH_SCALE = 0.94;
const DIM = 0.2;
// Past the viewport's bottom edge, so the sheet's shadow is hidden too.
const OFFSCREEN = 24;
// Upward overdrag tops out here. Sheets extend this far below the viewport, so
// rubber-banding up never opens a gap underneath.
const RUBBER = 36;
// Movement below this still counts as a tap on whatever was pressed.
const DRAG_START = 4;
// Released past 30% of its height, or flicked down faster than this (px/s),
// the sheet dismisses; otherwise it settles back.
const DISMISS_DISTANCE = 0.3;
const DISMISS_VELOCITY = 500;

const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;
const OPEN = { duration: 0.45, ease: EASE_DRAWER };
const CLOSE = { duration: 0.32, ease: EASE_DRAWER };
const RELEASE = { type: "spring", stiffness: 380, damping: 38 } as const;
const FADE = { duration: 0.2, ease: [0.23, 1, 0.32, 1] } as const;

function rubberBand(overdrag: number) {
  return RUBBER * (1 - 1 / (1 + overdrag / 120));
}

function stopSlide(animations: Animation[]) {
  for (const animation of animations.splice(0)) {
    animation.onfinish = null;
    animation.cancel();
  }
}

type BottomSheetProps = {
  ref?: Ref<{ close: () => void }>;
  title: string;
  leading?: ReactNode;
  fitContent?: boolean;
  closeLabel: string;
  onCloseStart?: () => void;
  onClose: () => void;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
};

function SheetContent({ children, close }: Pick<BottomSheetProps, "children"> & { close: () => void }) {
  return <div className="stacked-drawer-body" data-lenis-prevent>
    {typeof children === "function" ? children(close) : children}
  </div>;
}

// Mount inside the presenting main or another BottomSheet. The native modal
// handles background interaction, keyboard focus and restoring the trigger.
export function BottomSheet({ ref, title, leading, closeLabel, onCloseStart, onClose, children, className, fitContent }: BottomSheetProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const glide = useRef<Animation[]>([]);
  const [firstTitle] = useState(title);
  const reduce = useReducedMotion();
  const closing = useRef(false);
  const drag = useRef<{ pointer: number; startY: number; from: number; active: boolean } | null>(null);
  const height = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(0);
  const push = useTransform(() =>
    Math.min(Math.max(1 - y.get() / Math.max(height.get(), 1), 0), opacity.get(), 1),
  );
  const dim = useTransform(push, [0, 1], [0, DIM]);

  // Keep the spring and pointer tracking for direct manipulation. On Android,
  // run unattended transitions on the compositor, including the page behind.
  function slide(surface: HTMLElement, distance: number, opening: boolean, finish?: () => void) {
    const options: KeyframeAnimationOptions = {
      duration: opening ? 380 : 290, easing: `cubic-bezier(${EASE_DRAWER.join(",")})`,
      direction: opening ? "normal" : "reverse", fill: "both",
    };
    const drop = surface.hasAttribute("data-sheet-panel") ? 0 : BASE_DROP;
    const movement = panel.current!.animate(
      { translate: [`0 ${distance}px`, "0 0"] }, options);
    glide.current.push(
      movement,
      surface.animate({ scale: ["1", String(PUSH_SCALE)], translate: ["0 0", `0 ${drop}px`] }, options),
      scrim.current!.animate({ opacity: [0, DIM] }, options),
    );
    movement.onfinish = () => {
      if (finish) finish();
      else stopSlide(glide.current);
    };
  }

  useLayoutEffect(() => {
    const modal = dialog.current!;
    closing.current = false;
    panel.current!.inert = false;
    const web = !Capacitor.isNativePlatform();
    const surface = web ? null : modal.closest<HTMLElement>("[data-sheet-surface], main");
    const nested = surface?.hasAttribute("data-sheet-panel");
    const viewport = window.visualViewport;
    const measure = () => height.set(modal.clientHeight - panel.current!.offsetTop);
    let pending = 0;
    const resize = () => {
      const top = surface && nested ? surface.offsetTop + STEP : FIRST_TOP;
      modal.style.setProperty("--sheet-top", top + "px");
      modal.style.height = (viewport?.height ?? window.innerHeight) + "px";
      modal.style.top = (viewport?.offsetTop ?? 0) + "px";
      measure();
      const focused = document.activeElement;
      if ((focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement) && modal.contains(focused)) {
        focused.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    };
    const scheduleResize = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(resize);
    };
    modal.style.setProperty("--sheet-overdrag", RUBBER + "px");
    modal.showModal();
    resize();
    // Keep dismissal distance in sync with expandable content.
    const observer = fitContent ? new ResizeObserver(measure) : null;
    observer?.observe(panel.current!);
    viewport?.addEventListener("resize", scheduleResize);
    viewport?.addEventListener("scroll", scheduleResize);
    window.addEventListener("resize", scheduleResize);

    const scroll = surface ? Math.max(0, -surface.getBoundingClientRect().top) : 0;
    const paint = (progress: number) => {
      if (!surface || reduce) return;
      surface.style.scale = String(1 - (1 - PUSH_SCALE) * progress);
      surface.style.translate = "0 " + (nested ? 0 : BASE_DROP * progress) + "px";
    };
    if (surface && !reduce) {
      surface.style.setProperty("--sheet-origin", (nested ? 0 : scroll) + "px");
      surface.setAttribute("data-sheet-pushed", "");
    }
    const animations = glide.current;
    const unsubscribe = push.on("change", paint);
    if (web || reduce) {
      y.jump(0);
      opacity.jump(0);
      animate(opacity, 1, FADE);
    } else if (surface && document.documentElement.hasAttribute("data-android")) {
      y.jump(0);
      opacity.jump(1);
      paint(1);
      slide(surface, height.get() + OFFSCREEN, true);
    } else {
      y.jump(height.get() + OFFSCREEN);
      opacity.jump(1);
      animate(y, 0, OPEN);
    }
    return () => {
      unsubscribe();
      cancelAnimationFrame(pending);
      stopSlide(animations);
      observer?.disconnect();
      y.stop();
      opacity.stop();
      surface?.removeAttribute("data-sheet-pushed");
      surface?.style.removeProperty("scale");
      surface?.style.removeProperty("translate");
      surface?.style.removeProperty("--sheet-origin");
      viewport?.removeEventListener("resize", scheduleResize);
      viewport?.removeEventListener("scroll", scheduleResize);
      window.removeEventListener("resize", scheduleResize);
      modal.close();
    };
  }, [fitContent, height, opacity, push, reduce, y]);

  function close(velocity?: number) {
    if (closing.current) return;
    closing.current = true;
    onCloseStart?.();
    drag.current = null;
    // Keep a second tap from submitting a form while it slides out.
    if (panel.current) panel.current.inert = true;
    const surface = dialog.current?.closest<HTMLElement>("[data-sheet-surface], main");
    if (!Capacitor.isNativePlatform() || reduce) {
      animate(opacity, 0, { ...FADE, onComplete: onClose });
    } else if (glide.current.length) {
      glide.current[0].onfinish = onClose;
      glide.current.forEach(animation => animation.reverse());
    } else if (surface && velocity === undefined && y.get() === 0 && document.documentElement.hasAttribute("data-android")) {
      slide(surface, height.get() + OFFSCREEN, false, onClose);
    } else {
      const transition = velocity === undefined ? CLOSE : { ...RELEASE, velocity };
      animate(y, height.get() + OFFSCREEN, { ...transition, onComplete: onClose });
    }
  }

  useImperativeHandle(ref, () => ({ close: () => close() }));

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!Capacitor.isNativePlatform()) return;
    if (!event.isPrimary || event.button !== 0 || drag.current || closing.current ||
      (event.target as Element).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, startY: event.clientY, from: y.get(), active: false };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    const delta = event.clientY - d.startY;
    if (!d.active) {
      if (Math.abs(delta) < DRAG_START) return;
      d.active = true;
      if (glide.current.length) {
        const node = panel.current!;
        y.jump(node.getBoundingClientRect().top - dialog.current!.getBoundingClientRect().top - node.offsetTop);
        stopSlide(glide.current);
      }
      y.stop();
      d.from = y.get();
    }
    const raw = d.from + delta;
    y.set(raw < 0 ? -rubberBand(-raw) : raw);
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    drag.current = null;
    if (!d.active || closing.current) return;
    const velocity = y.getVelocity();
    if (event.type === "pointerup" && (y.get() > height.get() * DISMISS_DISTANCE || velocity > DISMISS_VELOCITY)) {
      close(velocity);
    } else if (reduce) {
      y.jump(0);
    } else {
      animate(y, 0, { ...RELEASE, velocity });
    }
  }

  return <dialog ref={dialog} aria-labelledby={titleId} className="stacked-drawer" data-lenis-prevent
    onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <motion.div ref={scrim} aria-hidden className="stacked-drawer-scrim" style={{ opacity: dim }} />
    <motion.div ref={panel} data-sheet-panel="" data-sheet-surface="" data-fit-content={fitContent || undefined}
      className={cx("stacked-drawer-panel", className)}
      style={{ y, opacity, bottom: -RUBBER, paddingBottom: RUBBER }}>
      <div className="stacked-drawer-head" onPointerDown={start} onPointerMove={move}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <div aria-hidden className="stacked-drawer-handle" />
        {leading}
        <AnimatedTitle as="h2" id={titleId} delay={!reduce && firstTitle === title ? 190 : 0}>{title}</AnimatedTitle>
        <button type="button" aria-label={closeLabel} onClick={() => close()}><X size={19} /></button>
      </div>
      <SheetContent close={() => close()}>{children}</SheetContent>
    </motion.div>
  </dialog>;
}

type Sheet = { title: string; description: string; next?: string };

export function StackedDrawer({ sheets, trigger, children, className }: {
  sheets: Sheet[];
  trigger: string;
  children?: ReactNode;
  className?: string;
}) {
  const [depth, setDepth] = useState(0);
  function layer(index: number): ReactNode {
    const sheet = sheets[index];
    if (!sheet || index >= depth) return null;
    return <BottomSheet title={sheet.title} closeLabel="Done" onClose={() => setDepth(index)}>
      {close => <>
        <p className="text-sm text-muted">{sheet.description}</p>
        <div className="mt-auto flex flex-col gap-2.5">
          {sheet.next && sheets[index + 1] && <button type="button" className="primary-action h-11 rounded-full bg-foreground text-background"
            onClick={() => setDepth(index + 2)}>{sheet.next}</button>}
          <button type="button" className="h-11 rounded-full bg-surface-secondary" onClick={close}>Done</button>
        </div>
        {layer(index + 1)}
      </>}
    </BottomSheet>;
  }
  return <div data-sheet-surface="" className={cx("flex min-h-[560px] flex-col bg-surface p-7", className)}>
    {children}
    <button type="button" className="primary-action mt-auto h-11 rounded-full bg-foreground text-background" onClick={() => setDepth(1)}>{trigger}</button>
    {layer(0)}
  </div>;
}

const SHEETS: Sheet[] = [
  {
    title: "Share draft",
    description:
      "Anyone with the link can view. Invite people to let them edit.",
    next: "Invite people",
  },
  {
    title: "Invite people",
    description: "They'll get an email and can edit right away.",
  },
];

export default function StackedDrawerDemo() {
  return (
    <StackedDrawer sheets={SHEETS} trigger="Share">
      <p className="text-[13px] text-muted">Drafts</p>
      <p className="mt-1.5 text-2xl font-medium tracking-tight">Launch notes</p>
      <p className="mt-4 text-[15px] text-pretty text-muted">
        Three fixes, one new component, and a faster index. Ship Thursday after
        review.
      </p>
    </StackedDrawer>
  );
}
